import json

from app.services.intelligence.llm_provider import (
    get_llm_provider
)

from app.services.intelligence.schemas import (
    RequestAnalysis,
    RequestEntities
)

from app.services.rag.context_builder import (
    build_context
)


# ==========================================================
# REQUEST ANALYZER
# ==========================================================

class RequestAnalyzer:

    def __init__(self):

        self.llm = get_llm_provider()

    # ------------------------------------------------------
    # Analyze Request
    # ------------------------------------------------------

    def analyze(
        self,
        request: str,
        top_k: int = 5
    ):

        request = request.strip()

        if not request:

            raise ValueError(
                "Request cannot be empty."
            )

        # --------------------------------------------------
        # RETRIEVE ENTERPRISE KNOWLEDGE
        # --------------------------------------------------

        rag_data = build_context(
            request,
            top_k=top_k
        )

        context = rag_data.get(
            "context",
            ""
        )

        sources = rag_data.get(
            "sources",
            []
        )

        # --------------------------------------------------
        # SYSTEM PROMPT
        # --------------------------------------------------

        system_prompt = """
You are the KnowledgeOS Request Intelligence Engine.

Your job is to understand a natural-language employee
request using the provided enterprise knowledge context.

You must return ONLY valid JSON.

Your responsibilities are:

1. Identify the user's primary intent.
2. Identify the responsible department.
3. Determine whether an organizational action is required.
4. Extract useful entities from the request.
5. Determine request priority.
6. Provide a confidence score.

IMPORTANT:

You are NOT responsible for deciding approval routes.

Do NOT invent workflow steps.

Do NOT invent approval authorities.

Do NOT invent policy thresholds.

Those decisions will be handled later by the
KnowledgeOS policy and workflow engine.

Use the retrieved enterprise context as grounding.

If the context does not clearly identify a department,
use the most reasonable department based on the request
but reduce the confidence score.

Supported departments include:

- HR
- IT
- INFORMATION_SECURITY
- FINANCE_PROCUREMENT
- ADMINISTRATION_FACILITIES
- UNKNOWN

Priority values:

- LOW
- NORMAL
- HIGH
- CRITICAL

The intent should be a concise machine-readable label.

Examples:

LEAVE_REQUEST
WFH_REQUEST
IT_SERVICE_REQUEST
ACCESS_REQUEST
REIMBURSEMENT_REQUEST
PURCHASE_REQUEST
SECURITY_INCIDENT
FACILITIES_REQUEST
KNOWLEDGE_QUERY
OTHER_REQUEST

For knowledge-only questions:

action_required = false

For requests that require an organizational process:

action_required = true

Return JSON in exactly this conceptual structure:

{
    "intent": "...",
    "department": "...",
    "priority": "...",
    "action_required": true,
    "entities": {
        "item": null,
        "amount": null,
        "leave_type": null,
        "leave_days": null,
        "resource": null,
        "device_type": null,
        "reason": null,
        "date": null,
        "severity": null,
        "additional": {}
    },
    "confidence": 0.0,
    "explanation": "..."
}
"""

        # --------------------------------------------------
        # USER PROMPT
        # --------------------------------------------------

        user_prompt = f"""
KnowledgeOS Enterprise Context:

{context if context else "No relevant enterprise context was retrieved."}


Employee Request:

{request}


Analyze the request.

Remember:

- Understand the request.
- Extract entities.
- Ground your interpretation in the context.
- Do not determine approval routing.
- Do not invent organizational rules.

Return ONLY JSON.
"""

        # --------------------------------------------------
        # LLM
        # --------------------------------------------------

        raw_result = self.llm.generate_structured(
            system_prompt=system_prompt,
            user_prompt=user_prompt
        )

        # --------------------------------------------------
        # NORMALIZE ENTITIES
        # --------------------------------------------------

        entities_data = raw_result.get(
            "entities",
            {}
        )

        if not isinstance(
            entities_data,
            dict
        ):
            entities_data = {}

        # --------------------------------------------------
        # BUILD VALIDATED RESULT
        # --------------------------------------------------

        analysis = RequestAnalysis(

            intent=str(
                raw_result.get(
                    "intent",
                    "OTHER_REQUEST"
                )
            ).upper(),

            department=str(
                raw_result.get(
                    "department",
                    "UNKNOWN"
                )
            ).upper(),

            priority=str(
                raw_result.get(
                    "priority",
                    "NORMAL"
                )
            ).upper(),

            action_required=bool(
                raw_result.get(
                    "action_required",
                    False
                )
            ),

            entities=RequestEntities(
                **{
                    key: value
                    for key, value
                    in entities_data.items()
                    if key in RequestEntities.model_fields
                }
            ),

            confidence=float(
                raw_result.get(
                    "confidence",
                    0.0
                )
            ),

            explanation=raw_result.get(
                "explanation"
            )
        )

        return {

            "analysis": analysis,

            "sources": sources,

            "retrieval_available": bool(
                context.strip()
            )
        }


# ==========================================================
# SHARED ANALYZER INSTANCE
# ==========================================================

_analyzer = None


def get_request_analyzer():

    global _analyzer

    if _analyzer is None:

        _analyzer = RequestAnalyzer()

    return _analyzer