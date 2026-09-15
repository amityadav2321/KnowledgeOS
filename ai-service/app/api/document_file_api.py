from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse


router = APIRouter(prefix="/knowledge", tags=["Knowledge Documents"])
# Match the ingestion/retrieval corpus at the repository root.
ROOT = Path(__file__).resolve().parents[3] / "data" / "documents"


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
    root = ROOT.resolve()
    candidate = (root / requested).resolve()
    if root not in candidate.parents or not candidate.is_file():
        # Existing metadata historically exposes only pdf.name. Fall back to a
        # recursive basename lookup so old indexed documents remain readable.
        basename = Path(requested).name
        matches = [path for path in root.rglob("*.pdf") if path.name == basename]
        if not matches:
            raise HTTPException(status_code=404, detail="Document not found")
        candidate = matches[0].resolve()
        if root not in candidate.parents or not candidate.is_file():
            raise HTTPException(status_code=404, detail="Document not found")

    return FileResponse(candidate, media_type="application/pdf", filename=candidate.name)
