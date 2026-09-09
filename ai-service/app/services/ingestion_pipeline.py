from pathlib import Path
from typing import Any

from app.services.pdf_processor import extract_text_from_pdf
from app.services.metadata_extractor import extract_metadata
from app.services.text_cleaner import clean_text
from app.services.chunker import split_into_chunks


def ingest_document(pdf_path: str | Path) -> dict[str, Any]:
    pdf_path = Path(pdf_path)

    # 1. Extract PDF text
    raw_text = extract_text_from_pdf(pdf_path)

    # 2. Extract metadata
    metadata = extract_metadata(raw_text)

    # 3. Clean text
    cleaned_text = clean_text(raw_text)

    # 4. Split text into chunks
    text_chunks = split_into_chunks(cleaned_text)

    # 5. Attach metadata to every chunk
    chunks = []

    for index, chunk_text in enumerate(text_chunks, start=1):
        chunks.append({
            "chunk_id": f"{metadata.get('document_id', pdf_path.stem)}-chunk-{index:03d}",
            "text": chunk_text,

            # Document identification
            "document_id": metadata.get("document_id"),
            "title": metadata.get("title"),

            # Classification
            "department": metadata.get("department"),
            "document_type": metadata.get("document_type"),

            # Version and reliability
            "version": metadata.get("version"),
            "status": metadata.get("status"),

            # Dates
            "effective_date": metadata.get("effective_date"),
            "review_date": metadata.get("review_date"),

            # Ownership and security
            "owner": metadata.get("owner"),
            "confidentiality": metadata.get("confidentiality"),

            # Original file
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