from pathlib import Path

from app.services.ingestion_pipeline import ingest_document
from app.services.conflict_detector import compare_versions


ROOT = Path("../data/documents/HR")


def main():
    pdfs = [
        ROOT / "KOS-HR-POL-001_v1.0.pdf",
        ROOT / "KOS-HR-POL-001_v2.0.pdf",
        ROOT / "KOS-HR-POL-001_v3.0_Enterprise.pdf",
    ]

    documents = []

    for pdf in pdfs:
        result = ingest_document(pdf)

        documents.append({
            "document_id": result["document"]["document_id"],
            "version": result["document"]["version"],
            "status": result["document"]["status"],
            "text": " ".join(
                chunk["text"]
                for chunk in result["chunks"]
            ),
        })

    for i in range(len(documents) - 1):
        result = compare_versions(
            documents[i],
            documents[i + 1],
        )

        print(
            f"{result['version_1']} → "
            f"{result['version_2']}"
        )
        print(
            f"Similarity: {result['similarity']}"
        )
        print(
            f"Content changed: "
            f"{result['content_changed']}"
        )
        print("-" * 50)


if __name__ == "__main__":
    main()