from fastapi import APIRouter, HTTPException

from app.services.intelligence.schemas import (
    RequestAnalysisInput,
    RequestAnalysisResponse
)

from app.services.intelligence.request_analyzer import get_request_analyzer
from app.services.intelligence.request_extraction import (
    DEPARTMENT_BY_INTENT,
    classify_action_intent,
    deterministic_enrichment,
    infer_intent,
    looks_like_knowledge_question,
)

router = APIRouter(
    prefix="/intelligence",
    tags=["Request Intelligence"]
)


@router.post(
    "/analyze-request",
    response_model=RequestAnalysisResponse
)
def analyze_request(payload: RequestAnalysisInput):
    try:
        analyzer = get_request_analyzer()
        result = analyzer.analyze(
            request=payload.request,
            top_k=payload.top_k
        )

        analysis = deterministic_enrichment(
            payload.request,
            result["analysis"]
        )

        # Final deterministic guardrail. This runs after the LLM and the
        # analyzer so action questions cannot be permanently downgraded to
        # KNOWLEDGE_QUERY by a small-model or wording ambiguity.
        explicit_intent = infer_intent(payload.request)
        action_type = classify_action_intent(payload.request)
        if explicit_intent and action_type != "KNOWLEDGE_ONLY" and not looks_like_knowledge_question(payload.request):
            analysis.intent = explicit_intent
            analysis.action_required = True
            analysis.department = DEPARTMENT_BY_INTENT.get(explicit_intent, analysis.department)

        result["analysis"] = analysis
        return result

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
