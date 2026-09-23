from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse


router = APIRouter(prefix="/knowledge", tags=["Knowledge Documents"])
# Match the ingestion/retrieval corpus at the repository root.
PROJECT_ROOT = Path(__file__).resolve().parents[3]
ROOTS = (PROJECT_ROOT / "documents", PROJECT_ROOT / "data" / "documents")


@router.get("/file/{file_name:path}")
def get_document_file(file_name: str):
    """Serve a governed PDF from the corpus, including department subfolders."""
    requested = str(file_name or "").strip()
    if not requested or not requested.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Invalid PDF filename")

    # Resolve both URL styles:
    #   /knowledge/file/report.pdf
    #   /knowledge/file/Finance/report.pdf
    # The second form is preferred when the caller knows the relative path.
    candidate = None
    for root_path in ROOTS:
        root = root_path.resolve()
        possible = (root / requested).resolve()
        if root in possible.parents and possible.is_file():
            candidate = possible
            break
    if candidate is None:
        basename = Path(requested).name
        matches = [path for root in ROOTS if root.exists() for path in root.rglob("*.pdf") if path.name == basename]
        if not matches:
            raise HTTPException(status_code=404, detail="Document not found")
        candidate = matches[0].resolve()

    return FileResponse(candidate, media_type="application/pdf", filename=candidate.name)
