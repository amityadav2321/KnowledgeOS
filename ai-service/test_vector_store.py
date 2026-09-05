from pathlib import Path

from app.services.ingestion_pipeline import ingest_document
from app.services.rag.vector_store import build_vector_store


# --------------------------------------------------
# Document location
# --------------------------------------------------

ROOT = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "documents"
)


# --------------------------------------------------
# Collect chunks from all PDFs
# --------------------------------------------------

all_chunks = []

pdf_files = list(ROOT.rglob("*.pdf"))

print(f"Found {len(pdf_files)} PDF files.")

for pdf in pdf_files:

    try:
        result = ingest_document(pdf)

        document = result["document"]

        for chunk in result["chunks"]:

            all_chunks.append(
                {
                    "text": chunk["text"],

                    "source": (
                        document.get("title")
                        or pdf.stem
                    ),

                    "file": pdf.name,

                    "department": (
                        document.get("department")
                    ),

                    "document_type": (
                        document.get("document_type")
                    ),

                    "document_id": (
                        document.get("document_id")
                    ),

                    "version": (
                        document.get("version")
                    ),

                    "status": (
                        document.get("status")
                    ),

                    "effective_date": (
                        document.get("effective_date")
                    ),

                    "review_date": (
                        document.get("review_date")
                    ),
                }
            )

    except Exception as error:

        print(
            f"Skipped {pdf.name}: {error}"
        )


# --------------------------------------------------
# Results
# --------------------------------------------------

print(
    f"\nTotal chunks collected: "
    f"{len(all_chunks)}"
)


# --------------------------------------------------
# Build Vector Store
# --------------------------------------------------

print("\nBuilding vector store...")

build_vector_store(all_chunks)

print(
    "\nVector store test completed successfully."
)