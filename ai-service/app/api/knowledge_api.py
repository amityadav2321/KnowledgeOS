from pathlib import Path
import base64
import re

from app.services.rag_handoff import prepare_chunks_for_rag
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.services.ingestion_pipeline import ingest_document
from app.services.version_detector import (
    group_by_document_id,
    analyze_version_group,
)
from app.services.conflict_detector import compare_versions
from app.services.rag.vector_store_manager import rebuild_vector_store


router = APIRouter(
    prefix="/knowledge",
    tags=["Knowledge Intelligence"],
)

# The governed corpus is shared at the repository root, not under ai-service.
ROOT = Path(__file__).resolve().parents[3] / "data" / "documents"


class DocumentUpload(BaseModel):
    filename: str
    content_base64: str


def safe_filename(filename: str) -> str:
    name = Path(str(filename or "")).name
    if not name.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF documents are supported")
    if not re.fullmatch(r"[A-Za-z0-9._() -]+\.pdf", name, re.IGNORECASE):
        raise HTTPException(status_code=400, detail="Filename contains unsupported characters")
    return name


@router.post("/upload")
def upload_document(payload: DocumentUpload):
    """Store a PDF in the repository and immediately rebuild the RAG index."""
    filename = safe_filename(payload.filename)
    try:
        content = base64.b64decode(payload.content_base64, validate=True)
    except Exception as error:
        raise HTTPException(status_code=400, detail="Invalid base64 document content") from error

    if not content.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Uploaded file is not a valid PDF")
    if len(content) > 20 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="PDF must be 20 MB or smaller")

    ROOT.mkdir(parents=True, exist_ok=True)
    destination = ROOT / filename
    destination.write_bytes(content)

    try:
        ingestion = ingest_document(destination)
        index = rebuild_vector_store()
    except Exception as error:
        destination.unlink(missing_ok=True)
        raise HTTPException(status_code=422, detail=f"Document could not be indexed: {error}") from error

    return {
        "message": "Document uploaded and indexed successfully",
        "document": ingestion["document"],
        "source_file": ingestion["source_file"],
        "chunk_count": ingestion["chunk_count"],
        "index": index,
    }


@router.post("/reindex")
def reindex_knowledge_base():
    try:
        return {"message": "Knowledge index rebuilt", "index": rebuild_vector_store()}
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error)) from error


@router.get("/document")
def get_document(file_name: str):
    matching_files = list(ROOT.rglob(file_name))
    if not matching_files:
        raise HTTPException(status_code=404, detail="Document not found")
    result = ingest_document(matching_files[0])
    return {
        "document": result["document"],
        "source_file": result["source_file"],
        "chunk_count": result["chunk_count"],
        "chunks": result["chunks"],
    }


@router.get("/reliability")
def get_reliability(document_id: str):
    documents = []
    for pdf in ROOT.rglob("*.pdf"):
        result = ingest_document(pdf)
        document = result["document"].copy()
        document["source_file"] = pdf.name
        documents.append(document)
    versions = group_by_document_id(documents).get(document_id)
    if not versions:
        raise HTTPException(status_code=404, detail="Document ID not found")
    analysis = analyze_version_group(versions)
    return {
        "document_id": document_id,
        "latest_version": analysis["latest_version"],
        "latest_status": analysis["latest_status"],
        "total_versions": analysis["total_versions"],
        "active_version_count": analysis["active_version_count"],
        "multiple_active_versions": analysis["multiple_active_versions"],
        "requires_review": analysis["requires_review"],
    }


@router.get("/conflict")
def get_conflict(document_id: str, version_1: str, version_2: str):
    documents = []
    for pdf in ROOT.rglob("*.pdf"):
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
    for pdf in ROOT.rglob("*.pdf"):
        try:
            result = ingest_document(pdf)
            documents.append({
                "document": result["document"],
                "source_file": result["source_file"],
                "chunk_count": result["chunk_count"],
                "chunks": result["chunks"],
            })
            total_chunks += result["chunk_count"]
        except Exception as error:
            print(f"Failed to process {pdf.name}: {error}")
    return {"total_documents": len(documents), "total_chunks": total_chunks, "documents": documents}


@router.get("/documents")
def get_documents():
    documents = []
    for pdf in ROOT.rglob("*.pdf"):
        try:
            result = ingest_document(pdf)
            documents.append({
                "document_id": result["document"].get("document_id"),
                "title": result["document"].get("title"),
                "department": result["document"].get("department"),
                "document_type": result["document"].get("document_type"),
                "version": result["document"].get("version"),
                "status": result["document"].get("status"),
                "effective_date": result["document"].get("effective_date"),
                "review_date": result["document"].get("review_date"),
                "owner": result["document"].get("owner"),
                "source_file": result["source_file"],
            })
        except Exception as error:
            print(f"Failed to process {pdf.name}: {error}")
    return {"total_documents": len(documents), "documents": documents}


@router.get("/chunks")
def get_chunks(department: str | None = None):
    all_chunks = []
    for pdf in ROOT.rglob("*.pdf"):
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
