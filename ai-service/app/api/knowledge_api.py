from pathlib import Path
from app.services.rag_handoff import prepare_chunks_for_rag
from fastapi import APIRouter, HTTPException

from app.services.ingestion_pipeline import ingest_document
from app.services.version_detector import (
    group_by_document_id,
    analyze_version_group,
)
from app.services.conflict_detector import compare_versions


router = APIRouter(
    prefix="/knowledge",
    tags=["Knowledge Intelligence"],
)


ROOT = ROOT = Path(__file__).resolve().parents[3] / "data" / "documents"


@router.get("/document")
def get_document(file_name: str):
    """Get metadata and chunks for a PDF document."""

    matching_files = list(ROOT.rglob(file_name))

    if not matching_files:
        raise HTTPException(
            status_code=404,
            detail="Document not found",
        )

    result = ingest_document(matching_files[0])

    return {
        "document": result["document"],
        "source_file": result["source_file"],
        "chunk_count": result["chunk_count"],
        "chunks": result["chunks"],
    }


@router.get("/reliability")
def get_reliability(document_id: str):
    """Analyze versions and reliability of a document."""

    documents = []

    pdfs = list(ROOT.rglob("*.pdf"))

    for pdf in pdfs:
        result = ingest_document(pdf)

        document = result["document"].copy()
        document["source_file"] = pdf.name

        documents.append(document)

    groups = group_by_document_id(documents)

    versions = groups.get(document_id)

    if not versions:
        raise HTTPException(
            status_code=404,
            detail="Document ID not found",
        )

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
def get_conflict(
    document_id: str,
    version_1: str,
    version_2: str,
):
    """Compare two versions of a document."""

    documents = []

    for pdf in ROOT.rglob("*.pdf"):
        result = ingest_document(pdf)

        document = result["document"].copy()

        if document.get("document_id") == document_id:
            document["text"] = " ".join(
                chunk["text"]
                for chunk in result["chunks"]
            )

            documents.append(document)

    document1 = next(
        (
            document
            for document in documents
            if document.get("version") == version_1
        ),
        None,
    )

    document2 = next(
        (
            document
            for document in documents
            if document.get("version") == version_2
        ),
        None,
    )

    if not document1 or not document2:
        raise HTTPException(
            status_code=404,
            detail="Requested versions not found",
        )

    return compare_versions(
        document1,
        document2,
    )


@router.get("/knowledge-base")
def get_knowledge_base():
    documents = []
    total_chunks = 0

    pdfs = list(ROOT.rglob("*.pdf"))

    for pdf in pdfs:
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

    return {
        "total_documents": len(documents),
        "total_chunks": total_chunks,
        "documents": documents,
    }

@router.get("/documents")
def get_documents():
    documents = []

    pdfs = list(ROOT.rglob("*.pdf"))

    for pdf in pdfs:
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

    return {
        "total_documents": len(documents),
        "documents": documents,
    }

@router.get("/chunks")
def get_chunks(department: str | None = None):
    all_chunks = []

    pdfs = list(ROOT.rglob("*.pdf"))

    for pdf in pdfs:
        try:
            result = ingest_document(pdf)

            filtered_chunks = result["chunks"]

            if department:
                filtered_chunks = [
                    chunk
                    for chunk in filtered_chunks
                    if chunk.get("department", "").lower() == department.lower()
                ]

            all_chunks.extend(filtered_chunks)

        except Exception as error:
            print(f"Failed to process {pdf.name}: {error}")

    rag_chunks = prepare_chunks_for_rag(all_chunks)

    return {
        "total_chunks": len(rag_chunks),
        "department_filter": department,
        "chunks": rag_chunks,
    }