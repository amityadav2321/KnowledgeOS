from pathlib import Path
import json

import numpy as np

from app.services.ingestion_pipeline import ingest_document
from app.services.rag.embeddings import generate_embeddings


VECTOR_STORE_DIR = Path(__file__).resolve().parents[3] / "vector_store"
EMBEDDINGS_FILE = VECTOR_STORE_DIR / "embeddings.npy"
METADATA_FILE = VECTOR_STORE_DIR / "metadata.json"
PROJECT_ROOT = Path(__file__).resolve().parents[4]
DOCUMENT_ROOTS = (
    PROJECT_ROOT / "documents",
    PROJECT_ROOT / "data" / "documents",
)


def rebuild_vector_store() -> dict:
    """Rebuild the local RAG index from every PDF in the knowledge repository."""
    records = []

    pdfs = sorted(
        {pdf.resolve() for root in DOCUMENT_ROOTS if root.exists() for pdf in root.rglob("*.pdf")},
        key=lambda path: str(path).lower(),
    )
    for pdf in pdfs:
        try:
            result = ingest_document(pdf)
            document = result["document"]
            for chunk in result["chunks"]:
                records.append({
                    "text": chunk["text"],
                    "source": document.get("title") or pdf.stem,
                    "file": pdf.name,
                    "source_file": pdf.name,
                    "department": document.get("department"),
                    "document_type": document.get("document_type"),
                    "document_id": document.get("document_id"),
                    "version": document.get("version"),
                    "status": document.get("status"),
                    "effective_date": document.get("effective_date"),
                    "review_date": document.get("review_date"),
                })
        except Exception as error:
            print(f"Skipped {pdf.name} while rebuilding vector store: {error}")

    VECTOR_STORE_DIR.mkdir(parents=True, exist_ok=True)

    texts = [
        " ".join(str(record.get(field) or "") for field in (
            "text", "source", "department", "document_type", "document_id"
        ))
        for record in records
    ]

    embeddings = generate_embeddings(texts) if texts else []
    np.save(EMBEDDINGS_FILE, np.asarray(embeddings, dtype=np.float32))

    with open(METADATA_FILE, "w", encoding="utf-8") as file:
        json.dump(records, file, ensure_ascii=False, indent=2)

    return {
        "documents": len({record.get("document_id") or record.get("file") for record in records}),
        "chunks": len(records),
    }


if __name__ == "__main__":
    print(json.dumps(rebuild_vector_store(), indent=2))
