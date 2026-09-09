from pathlib import Path

from app.services.ingestion_pipeline import ingest_document


ROOT = Path("../data/documents")


def main():
    pdfs = list(ROOT.rglob("*.pdf"))

    print(f"PDFs found: {len(pdfs)}")
    print("-" * 60)

    successful = 0
    failed = 0
    total_chunks = 0

    for pdf in pdfs:
        try:
            result = ingest_document(pdf)

            successful += 1
            total_chunks += result["chunk_count"]

            print(
                f"OK: {pdf.name} "
                f"-> {result['chunk_count']} chunks"
            )

        except Exception as error:
            failed += 1
            print(
                f"FAILED: {pdf.name} "
                f"-> {error}"
            )

    print("-" * 60)
    print(f"Successful: {successful}")
    print(f"Failed: {failed}")
    print(f"Total chunks: {total_chunks}")


if __name__ == "__main__":
    main()