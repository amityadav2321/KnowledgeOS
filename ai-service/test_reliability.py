from pathlib import Path

from app.services.ingestion_pipeline import ingest_document
from app.services.version_detector import (
    group_by_document_id,
    analyze_version_group,
)


ROOT = Path("../data/documents")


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
            analysis = analyze_version_group(versions)

            print(f"Document ID: {document_id}")
            print(f"  Total versions: {analysis['total_versions']}")
            print(f"  Latest version: {analysis['latest_version']}")
            print(f"  Latest status: {analysis['latest_status']}")
            print(
                f"  Active versions: "
                f"{analysis['active_version_count']}"
            )
            print(
                f"  Multiple active: "
                f"{analysis['multiple_active_versions']}"
            )
            print(
                f"  Requires review: "
                f"{analysis['requires_review']}"
            )

            if analysis["requires_review"]:
                print("  ⚠️ REVIEW REQUIRED")

            print("-" * 60)


if __name__ == "__main__":
    main()