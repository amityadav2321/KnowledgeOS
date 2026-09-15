from pathlib import Path

from app.services.ingestion_pipeline import ingest_document
from app.services.version_detector import (
    detect_latest_version,
    group_by_document_id,
)


ROOT = Path(__file__).resolve().parents[2] / "data" / "documents"


def main():
    documents = []

    pdfs = list(ROOT.rglob("*.pdf"))

    print(f"PDFs found: {len(pdfs)}")
    print("-" * 60)

    for pdf in pdfs:
        try:
            result = ingest_document(pdf)

            document = result["document"].copy()
            document["source_file"] = pdf.name

            documents.append(document)

        except Exception as error:
            print(f"FAILED: {pdf.name} -> {error}")

    groups = group_by_document_id(documents)

    print(f"Unique document IDs: {len(groups)}")
    print("-" * 60)

    for document_id, versions in groups.items():
        if len(versions) > 1:
            latest = detect_latest_version(versions)

            print(f"Document ID: {document_id}")

            for version in versions:
                print(
                    f"  Version: {version.get('version')} | "
                    f"Status: {version.get('status')} | "
                    f"File: {version.get('source_file')}"
                )

            print(
                f"  LATEST: {latest.get('version')} "
                f"({latest.get('status')})"
            )

            print("-" * 60)


if __name__ == "__main__":
    main()
