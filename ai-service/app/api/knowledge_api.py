from pathlib import Path
import base64
import re
from itertools import combinations

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.services.rag_handoff import prepare_chunks_for_rag
from app.services.ingestion_pipeline import ingest_document
from app.services.version_detector import group_by_document_id, analyze_version_group
from app.services.conflict_detector import compare_versions
from app.services.rag.vector_store_manager import rebuild_vector_store

router = APIRouter(prefix="/knowledge", tags=["Knowledge Intelligence"])
PROJECT_ROOT = Path(__file__).resolve().parents[3]
ROOT = PROJECT_ROOT / "documents"
LEGACY_ROOT = PROJECT_ROOT / "data" / "documents"


def iter_pdfs():
    return sorted(
        {pdf.resolve() for root in (ROOT, LEGACY_ROOT) if root.exists() for pdf in root.rglob("*.pdf")},
        key=lambda path: str(path).lower(),
    )

DEPARTMENT_FOLDERS = {
    "HR": "HR",
    "IT": "IT",
    "INFORMATION_SECURITY": "Security",
    "FINANCE_PROCUREMENT": "Finance",
    "ADMINISTRATION_FACILITIES": "Administration",
}

class DocumentUpload(BaseModel):
    filename: str
    content_base64: str
    department: str


def normalize_department(value: str) -> str:
    normalized = str(value or "").strip().upper().replace("&", "AND").replace("-", "_")
    normalized = re.sub(r"\s+", "_", normalized)
    aliases = {
        "HUMAN_RESOURCES": "HR",
        "INFORMATION_TECHNOLOGY": "IT",
        "SECURITY": "INFORMATION_SECURITY",
        "INFOSEC": "INFORMATION_SECURITY",
        "FINANCE": "FINANCE_PROCUREMENT",
        "PROCUREMENT": "FINANCE_PROCUREMENT",
        "FINANCE_AND_PROCUREMENT": "FINANCE_PROCUREMENT",
        "ADMINISTRATION": "ADMINISTRATION_FACILITIES",
        "FACILITIES": "ADMINISTRATION_FACILITIES",
        "ADMINISTRATION_AND_FACILITIES": "ADMINISTRATION_FACILITIES",
    }
    return aliases.get(normalized, normalized)


def safe_filename(filename: str) -> str:
    name = Path(str(filename or "")).name
    if not name.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF documents are supported")
    if not re.fullmatch(r"[A-Za-z0-9._() -]+\.pdf", name, re.IGNORECASE):
        raise HTTPException(status_code=400, detail="Filename contains unsupported characters")
    return name


def title_key(value: str) -> str:
    value = Path(str(value or "")).stem
    value = re.sub(r"\bv?\d+(?:\.\d+)*\b", " ", value, flags=re.IGNORECASE)
    value = re.sub(r"[_-]+", " ", value)
    value = re.sub(r"[^a-zA-Z0-9 ]+", " ", value)
    return re.sub(r"\s+", " ", value).strip().lower()


def version_key(value: str) -> tuple[int, ...]:
    match = re.search(r"(\d+(?:\.\d+)*)", str(value or ""))
    return tuple(int(part) for part in match.group(1).split(".")) if match else (0,)


def scan_governance() -> list[dict]:
    """Scan the repository for duplicate names, versions and content conflicts."""
    records = []
    for pdf in iter_pdfs():
        try:
            result = ingest_document(pdf)
            document = result["document"].copy()
            document["source_file"] = pdf.name
            document["department"] = document.get("department") or next(
                (key for key, folder in DEPARTMENT_FOLDERS.items() if folder.lower() == pdf.parent.name.lower()),
                None,
            )
            document["text"] = " ".join(chunk.get("text", "") for chunk in result["chunks"])
            records.append(document)
        except Exception as error:
            print(f"Governance scan skipped {pdf.name}: {error}")

    alerts = []
    seen_pairs = set()

    by_filename = {}
    for record in records:
        key = (record.get("department"), str(record.get("source_file", "")).lower())
        by_filename.setdefault(key, []).append(record)

    for (department, filename), items in by_filename.items():
        if len(items) > 1:
            alerts.append({
                "type": "duplicate_filename",
                "severity": "warning",
                "department": department,
                "title": items[0].get("title") or filename,
                "message": f"Multiple copies use the filename '{filename}' in this department.",
                "versions": sorted({str(item.get("version") or "Unknown") for item in items}, key=version_key),
                "files": [item.get("source_file") for item in items],
            })

    groups = {}
    for record in records:
        document_id = record.get("document_id")
        if document_id:
            groups.setdefault((str(document_id).strip().lower(), record.get("department")), []).append(record)

    for (document_id, department), items in groups.items():
        versions = sorted(items, key=lambda item: version_key(item.get("version")), reverse=True)
        version_values = [str(item.get("version") or "Unknown") for item in versions]
        active = [item for item in versions if str(item.get("status", "")).lower() == "active"]
        if len(versions) > 1:
            alerts.append({
                "type": "multiple_versions",
                "severity": "warning",
                "department": department,
                "document_id": versions[0].get("document_id"),
                "title": versions[0].get("title") or versions[0].get("source_file"),
                "message": f"{len(versions)} versions of this document are present: {', '.join(version_values)}.",
                "versions": version_values,
                "files": [item.get("source_file") for item in versions],
                "active_versions": [str(item.get("version")) for item in active],
            })
        if len(active) > 1:
            alerts.append({
                "type": "multiple_active_versions",
                "severity": "critical",
                "department": department,
                "document_id": versions[0].get("document_id"),
                "title": versions[0].get("title") or versions[0].get("source_file"),
                "message": "Multiple versions are marked Active. Review which policy should govern retrieval.",
                "versions": [str(item.get("version")) for item in active],
                "files": [item.get("source_file") for item in active],
            })

        for first, second in combinations(versions, 2):
            pair = (first.get("source_file"), second.get("source_file"))
            if pair in seen_pairs:
                continue
            seen_pairs.add(pair)
            comparison = compare_versions(first, second)
            if comparison.get("content_changed"):
                alerts.append({
                    "type": "content_conflict",
                    "severity": "warning",
                    "department": department,
                    "document_id": versions[0].get("document_id"),
                    "title": versions[0].get("title") or versions[0].get("source_file"),
                    "message": f"Content differs between versions {comparison.get('version_1')} and {comparison.get('version_2')}; review the change before relying on it.",
                    "versions": [comparison.get("version_1"), comparison.get("version_2")],
                    "similarity": comparison.get("similarity"),
                    "files": [first.get("source_file"), second.get("source_file")],
                })

    by_title = {}
    for record in records:
        key = (record.get("department"), title_key(record.get("title") or record.get("source_file")))
        if key[1]:
            by_title.setdefault(key, []).append(record)
    for (department, key), items in by_title.items():
        ids = {str(item.get("document_id")) for item in items if item.get("document_id")}
        if len(items) > 1 and len(ids) > 1:
            alerts.append({
                "type": "similar_document_name",
                "severity": "warning",
                "department": department,
                "title": items[0].get("title") or items[0].get("source_file"),
                "message": "Multiple documents have the same normalized title but different document IDs. Verify that they are intentionally separate documents.",
                "files": [item.get("source_file") for item in items],
                "document_ids": sorted(ids),
            })

    return alerts


@router.post("/upload")
def upload_document(payload: DocumentUpload):
    filename = safe_filename(payload.filename)
    department = normalize_department(payload.department)
    folder_name = DEPARTMENT_FOLDERS.get(department)
    if not folder_name:
        raise HTTPException(status_code=400, detail="Select a valid document department")

    destination_dir = ROOT / folder_name
    destination_dir.mkdir(parents=True, exist_ok=True)
    destination = destination_dir / filename
    if destination.exists():
        raise HTTPException(status_code=409, detail=f"A document named '{filename}' already exists in {department}. Rename the file or review the existing version first.")

    try:
        content = base64.b64decode(payload.content_base64, validate=True)
    except Exception as error:
        raise HTTPException(status_code=400, detail="Invalid base64 document content") from error
    if not content.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Uploaded file is not a valid PDF")
    if len(content) > 20 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="PDF must be 20 MB or smaller")

    destination.write_bytes(content)
    try:
        ingestion = ingest_document(destination)
        index = rebuild_vector_store()
    except Exception as error:
        destination.unlink(missing_ok=True)
        raise HTTPException(status_code=422, detail=f"Document could not be indexed: {error}") from error

    alerts = scan_governance()
    document = ingestion["document"]
    document_title = document.get("title") or Path(filename).stem
    related_alerts = [alert for alert in alerts if filename in (alert.get("files") or []) or alert.get("title") == document_title]
    return {
        "message": "Document uploaded and indexed successfully",
        "department": department,
        "document": document,
        "source_file": ingestion["source_file"],
        "chunk_count": ingestion["chunk_count"],
        "index": index,
        "governance_alerts": related_alerts,
    }


@router.delete("/document")
def delete_document(file_name: str, department: str):
    clean_name = safe_filename(file_name)
    normalized_department = normalize_department(department)
    folder_name = DEPARTMENT_FOLDERS.get(normalized_department)
    if not folder_name:
        raise HTTPException(status_code=400, detail="Invalid document department")
    target = (ROOT / folder_name / clean_name).resolve()
    department_root = (ROOT / folder_name).resolve()
    if department_root not in target.parents or not target.is_file():
        raise HTTPException(status_code=404, detail="Document not found in the selected department")
    target.unlink()
    try:
        index = rebuild_vector_store()
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Document deleted, but index rebuild failed: {error}") from error
    return {"message": "Document deleted successfully", "source_file": clean_name, "department": normalized_department, "index": index}


@router.post("/reindex")
def reindex_knowledge_base():
    try:
        return {"message": "Knowledge index rebuilt", "index": rebuild_vector_store()}
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error)) from error


@router.get("/governance")
def get_governance():
    alerts = scan_governance()
    return {
        "alert_count": len(alerts),
        "critical_count": sum(alert["severity"] == "critical" for alert in alerts),
        "warning_count": sum(alert["severity"] == "warning" for alert in alerts),
        "alerts": alerts,
    }


@router.get("/document")
def get_document(file_name: str):
    matching_files = [pdf for pdf in iter_pdfs() if pdf.name == file_name]
    if not matching_files:
        raise HTTPException(status_code=404, detail="Document not found")
    result = ingest_document(matching_files[0])
    return {"document": result["document"], "source_file": result["source_file"], "chunk_count": result["chunk_count"], "chunks": result["chunks"]}


@router.get("/reliability")
def get_reliability(document_id: str):
    documents = []
    for pdf in iter_pdfs():
        result = ingest_document(pdf)
        document = result["document"].copy()
        document["source_file"] = pdf.name
        documents.append(document)
    versions = group_by_document_id(documents).get(document_id)
    if not versions:
        raise HTTPException(status_code=404, detail="Document ID not found")
    analysis = analyze_version_group(versions)
    return {"document_id": document_id, "latest_version": analysis["latest_version"], "latest_status": analysis["latest_status"], "total_versions": analysis["total_versions"], "active_version_count": analysis["active_version_count"], "multiple_active_versions": analysis["multiple_active_versions"], "requires_review": analysis["requires_review"]}


@router.get("/conflict")
def get_conflict(document_id: str, version_1: str, version_2: str):
    documents = []
    for pdf in iter_pdfs():
        result = ingest_document(pdf)
        document = result["document"].copy()
        if document.get("document_id") == document_id:
            document["text"] = " ".join(chunk["text"] for chunk in result["chunks"])
            documents.append(document)
    document1 = next((document for document in documents if document.get("version") == version_1), None)
    document2 = next((document for document in documents if document.get("version") == version_2), None)
    if not document1 or not document2:
        raise HTTPException(status_code=404, detail="Requested versions not found")
    return compare_versions(document1, document2)


@router.get("/knowledge-base")
def get_knowledge_base():
    documents = []
    total_chunks = 0
    for pdf in iter_pdfs():
        try:
            result = ingest_document(pdf)
            documents.append({"document": result["document"], "source_file": result["source_file"], "chunk_count": result["chunk_count"], "chunks": result["chunks"]})
            total_chunks += result["chunk_count"]
        except Exception as error:
            print(f"Failed to process {pdf.name}: {error}")
    return {"total_documents": len(documents), "total_chunks": total_chunks, "documents": documents}


@router.get("/documents")
def get_documents():
    documents = []
    # The repository's current corpus is data/documents. `documents/` is a
    # mirrored legacy tree; scanning both reports every asset twice.
    document_root = LEGACY_ROOT if LEGACY_ROOT.exists() else ROOT
    pdfs = sorted(document_root.rglob("*.pdf"), key=lambda path: str(path).lower()) if document_root.exists() else []
    for pdf in pdfs:
        try:
            result = ingest_document(pdf)
            document = result["document"]
            documents.append({
                "document_id": document.get("document_id"),
                "title": document.get("title") or Path(pdf.name).stem,
                "department": document.get("department"),
                "document_type": document.get("document_type"),
                "version": document.get("version"),
                "status": document.get("status"),
                "effective_date": document.get("effective_date"),
                "review_date": document.get("review_date"),
                "owner": document.get("owner"),
                "source_file": result["source_file"],
            })
        except Exception as error:
            print(f"Failed to process {pdf.name}: {error}")
    return {"total_documents": len(documents), "documents": documents}


@router.get("/chunks")
def get_chunks(department: str | None = None):
    all_chunks = []
    for pdf in iter_pdfs():
        try:
            result = ingest_document(pdf)
            filtered_chunks = result["chunks"]
            if department:
                filtered_chunks = [chunk for chunk in filtered_chunks if chunk.get("department", "").lower() == department.lower()]
            all_chunks.extend(filtered_chunks)
        except Exception as error:
            print(f"Failed to process {pdf.name}: {error}")
    rag_chunks = prepare_chunks_for_rag(all_chunks)
    return {"total_chunks": len(rag_chunks), "department_filter": department, "chunks": rag_chunks}
