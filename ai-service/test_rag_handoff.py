from pathlib import Path

from app.services.ingestion_pipeline import ingest_document
from app.services.rag_handoff import prepare_chunks_for_rag


ROOT = Path("../data/documents")


def main():
    pdf = ROOT / "HR" / "KOS-HR-POL-001_v3.0_Enterprise.pdf"

    result = ingest_document(pdf)

    rag_chunks = prepare_chunks_for_rag(result["chunks"])

    print("RAG Handoff Test")
    print("-" * 60)

    print(f"Document ID : {result['document']['document_id']}")
    print(f"Version     : {result['document']['version']}")
    print(f"Status      : {result['document']['status']}")
    print(f"Chunks      : {len(rag_chunks)}")

    print("-" * 60)

    first_chunk = rag_chunks[0]

    print("Chunk ID:")
    print(first_chunk["id"])

    print("-" * 60)

    print("Metadata:")
    for key, value in first_chunk["metadata"].items():
        print(f"{key}: {value}")

    print("-" * 60)

    print("RAG handoff successful.")


if __name__ == "__main__":
    main()