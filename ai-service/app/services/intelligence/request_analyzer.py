from app.services.intelligence.llm_provider import get_llm_provider
from app.services.intelligence.schemas import RequestAnalysis, RequestEntities
from app.services.rag.context_builder import build_context


def normalize_bool(value, default=False):
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return bool(value)
    if isinstance(value, str):
        value = value.strip().lower()
        if value in {"true", "1", "yes", "y", "required"}:
            return True
        if value in {"false", "0", "no", "n", "not required"}:
            return False
    return default


def normalize_confidence(value):
    try:
        value = float(value)
    except (TypeError, ValueError):
        return 0.0
    return max(0.0, min(value, 1.0))


def normalize_text_value(value, default):
    if value is None:
        return default
    value = str(value).strip()
    return value or default


def build_source_evidence(rag_data):
    results = rag_data.get("results", [])
    sources = rag_data.get("sources", [])
    evidence = {}

    for result in results:
        key = (result.get("document_id", "Unknown"), result.get("version", "Unknown"))
        excerpt = str(result.get("text", "")).strip()
        if not excerpt:
            continue
        score = float(result.get("evidence_score", result.get("score", 0.0)))
        if key not in evidence or score > evidence[key]["relevance"]:
            evidence[key] = {"excerpt": excerpt, "relevance": round(score, 4)}

    enriched = []
    for source in sources:
        key = (source.get("document_id", "Unknown"), source.get("version", "Unknown"))
        item = evidence.get(key, {})
        enriched.append({
            **source,
            "excerpt": item.get("excerpt", ""),
            "relevance": item.get("relevance", source.get("score", 0.0)),
        })
    return enriched


class RequestAnalyzer:
    def __init__(self):
        self.llm = get_llm_provider()

    def analyze(self, request: str, top_k: int = 5):
        request = request.strip()
        if not request:
            raise ValueError("Request cannot be empty.")

        rag_data = build_context(request, top_k=top_k)
        context = rag_data.get("context", "")
        sources = build_source_evidence(rag_data)

        system_prompt = """
You are the KnowledgeOS Request Intelligence Engine.
Return ONLY valid JSON.

Identify:
1. primary intent
2. responsible department
3. whether organizational action is required
4. useful entities
5. priority
6. confidence

You are NOT responsible for approval routes, workflow steps, approval authorities, or policy thresholds. Those are handled by the deterministic KnowledgeOS policy and workflow engine.

Use enterprise context as grounding. If department is unclear, choose the most reasonable department and reduce confidence.

Departments: HR, IT, INFORMATION_SECURITY, FINANCE_PROCUREMENT, ADMINISTRATION_FACILITIES, UNKNOWN.
Priority: LOW, NORMAL, HIGH, CRITICAL.

Intents: LEAVE_REQUEST, WFH_REQUEST, IT_SERVICE_REQUEST, ACCESS_REQUEST, REIMBURSEMENT_REQUEST, PURCHASE_REQUEST, SECURITY_INCIDENT, FACILITIES_REQUEST, KNOWLEDGE_QUERY, OTHER_REQUEST.

Knowledge-only questions require action_required=false. Organizational processes require action_required=true.

Return:
{"intent":"...","department":"...","priority":"...","action_required":true,"entities":{"item":null,"amount":null,"leave_type":null,"leave_days":null,"resource":null,"device_type":null,"reason":null,"date":null,"severity":null,"additional":{}},"confidence":0.0,"explanation":"..."}
"""

        user_prompt = f"""
Enterprise Context:
{context if context else "No relevant enterprise context was retrieved."}

Employee Request:
{request}

Return ONLY JSON. Do not determine routing or invent rules.
"""

        raw_result = self.llm.generate_structured(system_prompt=system_prompt, user_prompt=user_prompt)
        if not isinstance(raw_result, dict):
            raise ValueError("LLM returned an invalid structured response.")

        entities_data = raw_result.get("entities", {})
        if not isinstance(entities_data, dict):
            entities_data = {}

        analysis = RequestAnalysis(
            intent=normalize_text_value(raw_result.get("intent"), "OTHER_REQUEST").upper(),
            department=normalize_text_value(raw_result.get("department"), "UNKNOWN").upper(),
            priority=normalize_text_value(raw_result.get("priority"), "NORMAL").upper(),
            action_required=normalize_bool(raw_result.get("action_required"), False),
            entities=RequestEntities(**{
                key: value for key, value in entities_data.items()
                if key in RequestEntities.model_fields
            }),
            confidence=normalize_confidence(raw_result.get("confidence", 0.0)),
            explanation=(str(raw_result.get("explanation")).strip() if raw_result.get("explanation") is not None else None),
        )

        return {
            "analysis": analysis,
            "sources": sources,
            "retrieval_available": bool(context.strip()),
        }


_analyzer = None


def get_request_analyzer():
    global _analyzer
    if _analyzer is None:
        _analyzer = RequestAnalyzer()
    return _analyzer
