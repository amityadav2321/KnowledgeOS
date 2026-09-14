from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse


router = APIRouter(prefix="/knowledge", tags=["Knowledge Documents"])
# Match the ingestion/retrieval corpus at the repository root.
ROOT = Path(__file__).resolve().parents[3] / "data" / "documents"


@router.get("/file/{file_name}")
def get_document_file(file_name: str):
    safe_name = Path(file_name).name
    if safe_name != file_name or not safe_name.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Invalid PDF filename")

    document = (ROOT / safe_name).resolve()
    root = ROOT.resolve()
    if root not in document.parents or not document.is_file():
        raise HTTPException(status_code=404, detail="Document not found")

    return FileResponse(document, media_type="application/pdf", filename=safe_name)
