from pathlib import Path
from typing import Any

from app.services.pdf_processor import extract_text_from_pdf
from app.services.metadata_extractor import extract_metadata
from app.services.text_cleaner import clean_text
from app.services.chunker import split_into_chunks

FOLDER_DEPARTMENTS = {
    "HR": "HR",
    "IT": "IT",
    "SECURITY": "INFORMATION_SECURITY",
    "FINANCE": "FINANCE_PROCUREMENT",
    "ADMINISTRATION": "ADMINISTRATION_FACILITIES",
}


def filename_title(pdf_path: Path) -> str:
    """Return a readable title when the PDF has no embedded title metadata."""
    return pdf_path.stem.replace("_", " ").replace("-", " ").strip() or pdf_path.name


def ingest_document(pdf_path: str | Path) -> dict[str, Any]:
    pdf_path = Path(pdf_path)
    raw_text = extract_text_from_pdf(pdf_path)
    metadata = extract_metadata(raw_text)

    # Repository placement is authoritative for the document's department.
    # This keeps filtering and retrieval aligned with the administrator's
    # department selection even when a PDF contains different metadata text.
    folder_department = FOLDER_DEPARTMENTS.get(pdf_path.parent.name.upper())
    if folder_department:
        metadata["department"] = folder_department

    # Uploaded PDFs are not required to contain KnowledgeOS metadata. Keep the
    # actual uploaded filename as the visible identity instead of rendering an
    # empty card when title/document-id/version fields are absent.
    metadata["title"] = metadata.get("title") or filename_title(pdf_path)
    metadata["document_id"] = metadata.get("document_id") or pdf_path.stem
    metadata["version"] = metadata.get("version") or "1.0"
    metadata["status"] = metadata.get("status") or "Active"
    metadata["document_type"] = metadata.get("document_type") or "General"

    cleaned_text = clean_text(raw_text)
    text_chunks = split_into_chunks(cleaned_text)
    chunks = []

    for index, chunk_text in enumerate(text_chunks, start=1):
        chunks.append({
            "chunk_id": f"{metadata.get('document_id', pdf_path.stem)}-chunk-{index:03d}",
            "text": chunk_text,
            "document_id": metadata.get("document_id"),
            "title": metadata.get("title"),
            "department": metadata.get("department"),
            "document_type": metadata.get("document_type"),
            "version": metadata.get("version"),
            "status": metadata.get("status"),
            "effective_date": metadata.get("effective_date"),
            "review_date": metadata.get("review_date"),
            "owner": metadata.get("owner"),
            "confidentiality": metadata.get("confidentiality"),
            "source_file": pdf_path.name,
        })

    return {
        "document": metadata,
        "source_file": pdf_path.name,
        "raw_text_length": len(raw_text),
        "cleaned_text_length": len(cleaned_text),
        "chunk_count": len(chunks),
        "chunks": chunks,
    }
