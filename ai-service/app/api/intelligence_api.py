from fastapi import APIRouter, HTTPException

from app.services.intelligence.schemas import (
    RequestAnalysisInput,
    RequestAnalysisResponse
)

from app.services.intelligence.request_analyzer import (
    get_request_analyzer
)


router = APIRouter(
    prefix="/intelligence",
    tags=["Request Intelligence"]
)


# ==========================================================
# ANALYZE REQUEST
# ==========================================================

@router.post(
    "/analyze-request",
    response_model=RequestAnalysisResponse
)
def analyze_request(
    payload: RequestAnalysisInput
):

    try:

        analyzer = get_request_analyzer()

        result = analyzer.analyze(
            request=payload.request,
            top_k=payload.top_k
        )

        return result

    except ValueError as exc:

        raise HTTPException(
            status_code=400,
            detail=str(exc)
        )

    except Exception as exc:

        raise HTTPException(
            status_code=500,
            detail=str(exc)
        )