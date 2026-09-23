from app.services.intelligence.llm_provider import get_llm_provider
from app.services.intelligence.schemas import RequestAnalysis, RequestEntities
from app.services.intelligence.request_extraction import deterministic_enrichment
from app.services.rag.request_context import build_request_context


VALID_INTENTS = {
    "LEAVE_REQUEST",
    "WFH_REQUEST",
    "IT_SERVICE_REQUEST",
    "ACCESS_REQUEST",
    "REIMBURSEMENT_REQUEST",
    "PURCHASE_REQUEST",
    "SECURITY_INCIDENT",
    "FACILITIES_REQUEST",
    "KNOWLEDGE_QUERY",
    "OTHER_REQUEST",
}

VALID_DEPARTMENTS = {
    "HR",
    "IT",
    "INFORMATION_SECURITY",
    "FINANCE_PROCUREMENT",
    "ADMINISTRATION_FACILITIES",
    "UNKNOWN",
}

VALID_PRIORITIES = {"LOW", "NORMAL", "HIGH", "CRITICAL"}

INTENT_ALIASES = {
    "LEAVE": "LEAVE_REQUEST",
    "LEAVE": "LEAVE_REQUEST",
    "WFH": "WFH_REQUEST",
    "WORK_FROM_HOME": "WFH_REQUEST",
    "WORK_FROM_HOME_REQUEST": "WFH_REQUEST",
    "IT_SUPPORT": "IT_SERVICE_REQUEST",
    "IT_REQUEST": "IT_SERVICE_REQUEST",
    "ACCESS": "ACCESS_REQUEST",
    "REIMBURSEMENT": "REIMBURSEMENT_REQUEST",
    "PURCHASE": "PURCHASE_REQUEST",
    "SECURITY": "SECURITY_INCIDENT",
    "SECURITY_INCIDENT_REPORT": "SECURITY_INCIDENT",
    "FACILITIES": "FACILITIES_REQUEST",
    "FACILITY_REQUEST": "FACILITIES_REQUEST",
    "KNOWLEDGE": "KNOWLEDGE_QUERY",
    "QUESTION": "KNOWLEDGE_QUERY",
    "INFORMATION_QUERY": "KNOWLEDGE_QUERY",
}

DEPARTMENT_ALIASES = {
    "FINANCE": "FINANCE_PROCUREMENT",
    "PROCUREMENT": "FINANCE_PROCUREMENT",
    "FINANCE_AND_PROCUREMENT": "FINANCE_PROCUREMENT",
    "SECURITY": "INFORMATION_SECURITY",
    "INFOSEC": "INFORMATION_SECURITY",
    "INFORMATION_SECURITY": "INFORMATION_SECURITY",
    "FACILITIES": "ADMINISTRATION_FACILITIES",
    "ADMINISTRATION": "ADMINISTRATION_FACILITIES",
    "ADMIN": "ADMINISTRATION_FACILITIES",
}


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


def normalize_intent(value):
    value = normalize_text_value(value, "OTHER_REQUEST").upper().replace("-", "_").replace(" ", "_")
    value = INTENT_ALIASES.get(value, value)
    return value if value in VALID_INTENTS else "OTHER_REQUEST"


def normalize_department(value):
    value = normalize_text_value(value, "UNKNOWN").upper().replace("-", "_").replace(" ", "_")
    value = DEPARTMENT_ALIASES.get(value, value)
    return value if value in VALID_DEPARTMENTS else "UNKNOWN"


def normalize_priority(value):
    value = normalize_text_value(value, "NORMAL").upper()
    return value if value in VALID_PRIORITIES else "NORMAL"


def looks_like_knowledge_question(request):
    text = request.strip().lower()
    if not text:
        return False

    question_starts = (
        "what ", "why ", "how ", "when ", "where ", "which ", "who ",
        "is ", "are ", "can ", "could ", "does ", "do ", "will ",
        "would ", "should ", "tell me ", "explain ", "what's ", "whats ",
    )
    action_phrases = (
        "i want to ", "i need to ", "i need ", "i would like to ",
        "please approve ", "please process ", "apply for ", "request ",
        "report ", "purchase ", "buy ", "submit ", "claim ", "raise ",
    )

    return text.startswith(question_starts) and not text.startswith(action_phrases)


def build_source_evidence(rag_data):
    """Return source metadata together with the exact retrieved excerpt used for grounding."""
    results = rag_data.get("results", [])
    sources = rag_data.get("sources", [])
    evidence = {}

    for result in results:
        document_id = result.get("document_id", "Unknown")
        version = result.get("version", "Unknown")
        key = (document_id, version)
        excerpt = str(result.get("text", "")).strip()
        if not excerpt:
            continue

        try:
            score = float(result.get("evidence_score", result.get("score", 0.0)))
        except (TypeError, ValueError):
            score = 0.0

        if key not in evidence or score > evidence[key]["relevance"]:
            evidence[key] = {
                "excerpt": excerpt,
                "relevance": round(score, 4),
            }

    enriched = []
    for source in sources:
        key = (
            source.get("document_id", "Unknown"),
            source.get("version", "Unknown"),
        )
        item = evidence.get(key, {})
        try:
            source_score = float(source.get("score", 0.0))
        except (TypeError, ValueError):
            source_score = 0.0

        enriched.append({
            "document_id": source.get("document_id", "Unknown"),
            "title": source.get("title", source.get("document_id", "Unknown")),
            "version": source.get("version", "Unknown"),
            "status": source.get("status"),
            "source": source.get("source"),
            "department": source.get("department"),
            "document_type": source.get("document_type"),
            "excerpt": item.get("excerpt", ""),
            "relevance": item.get("relevance", source_score),
        })

    return enriched


class RequestAnalyzer:
    def __init__(self):
        self.llm = get_llm_provider()

    def analyze(self, request: str, top_k: int = 5):
        request = request.strip()
        if not request:
            raise ValueError("Request cannot be empty.")

        rag_data = build_request_context(request, top_k=top_k)
        context = rag_data.get("context", "")
        sources = build_source_evidence(rag_data)

        system_prompt = """
You are the KnowledgeOS Request Intelligence Engine.
Return ONLY valid JSON. Do not add markdown or extra text.

Your job is to understand the employee's request, not to decide workflow routing.
Identify:
1. primary intent
2. responsible department
3. whether organizational action is required
4. useful entities
5. priority
6. confidence

IMPORTANT BOUNDARIES:
- Do NOT decide approval routes, workflow steps, approval authorities, or policy thresholds.
- Those decisions are made later by the deterministic KnowledgeOS policy/workflow engine.
- Use the retrieved enterprise context only as grounding evidence.
- Never invent a policy, threshold, workflow, SLA, or organizational rule that is not in the supplied context.
- If the employee is only asking for information, classify as KNOWLEDGE_QUERY and action_required=false.
- If the employee is asking KnowledgeOS to perform or start an organizational process, action_required=true.
- Confidence must reflect uncertainty. Do not use 0.9+ merely because a request sounds plausible.

Departments: HR, IT, INFORMATION_SECURITY, FINANCE_PROCUREMENT, ADMINISTRATION_FACILITIES, UNKNOWN.
Priority: LOW, NORMAL, HIGH, CRITICAL.

Intents: LEAVE_REQUEST, WFH_REQUEST, IT_SERVICE_REQUEST, ACCESS_REQUEST, REIMBURSEMENT_REQUEST, PURCHASE_REQUEST, SECURITY_INCIDENT, FACILITIES_REQUEST, KNOWLEDGE_QUERY, OTHER_REQUEST.

Entity extraction rules:
- amount must be numeric when an amount is explicitly present.
- leave_days must be numeric when the number of days is explicitly present.
- severity should capture explicit incident severity when present.
- Keep unknown entity fields null.
- Put other useful request-specific facts in additional.

Return exactly this JSON shape:
{
  "intent":"...",
  "department":"...",
  "priority":"...",
  "action_required":true,
  "entities":{
    "item":null,
    "amount":null,
    "leave_type":null,
    "leave_days":null,
    "resource":null,
    "device_type":null,
    "reason":null,
    "date":null,
    "severity":null,
    "additional":{}
  },
  "confidence":0.0,
  "explanation":"..."
}
"""

        user_prompt = f"""
Retrieved Enterprise Context:
{context if context else "No relevant enterprise context was retrieved."}

Employee Request:
{request}

Before answering, distinguish between:
- a knowledge question (asking what/how/when/why a policy or process works), and
- an action request (asking the organization to start, approve, process, report, purchase, access, reimburse, or otherwise perform something).

If this is a knowledge question, do not turn it into an action request just because the topic matches a workflow.
Use only the supplied context for enterprise-specific facts.
Return ONLY JSON.
"""

        try:
            raw_result = self.llm.generate_structured(
                system_prompt=system_prompt,
                user_prompt=user_prompt,
            )
            if not isinstance(raw_result, dict):
                raise ValueError("LLM returned an invalid structured response.")
        except Exception:
            fallback_analysis = RequestAnalysis(
                intent="OTHER_REQUEST",
                department="UNKNOWN",
                priority="NORMAL",
                action_required=False,
                entities=RequestEntities(),
                confidence=0.0,
                explanation="The configured language model was unavailable; deterministic request rules were used.",
            )
            fallback_analysis = deterministic_enrichment(request, fallback_analysis)
            return {
                "analysis": fallback_analysis,
                "sources": sources,
                "retrieval_available": bool(context.strip()),
                "analysis_provider": "deterministic-fallback",
            }

        entities_data = raw_result.get("entities", {})
        if not isinstance(entities_data, dict):
            entities_data = {}

        intent = normalize_intent(raw_result.get("intent"))
        action_required = normalize_bool(raw_result.get("action_required"), False)

        # Deterministic guardrail for the most common small-model failure:
        # a plain policy/process question being treated as a workflow request.
        if intent == "KNOWLEDGE_QUERY" or looks_like_knowledge_question(request):
            intent = "KNOWLEDGE_QUERY"
            action_required = False

        analysis = RequestAnalysis(
            intent=intent,
            department=normalize_department(raw_result.get("department")),
            priority=normalize_priority(raw_result.get("priority")),
            action_required=action_required,
            entities=RequestEntities(**{
                key: value
                for key, value in entities_data.items()
                if key in RequestEntities.model_fields
            }),
            confidence=normalize_confidence(raw_result.get("confidence", 0.0)),
            explanation=(
                str(raw_result.get("explanation")).strip()
                if raw_result.get("explanation") is not None
                else None
            ),
        )

        return {
            "analysis": analysis,
            "sources": sources,
            "retrieval_available": bool(context.strip()),
            "analysis_provider": type(self.llm).__name__,
        }


_analyzer = None


def get_request_analyzer():
    global _analyzer
    if _analyzer is None:
        _analyzer = RequestAnalyzer()
    return _analyzer
