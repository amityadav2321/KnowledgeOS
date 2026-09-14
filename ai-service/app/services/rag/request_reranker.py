"""Request-aware RAG reranking helpers.

Routing relevance is a deterministic post-retrieval signal. It does not
replace semantic retrieval; it boosts evidence that agrees with the
request's already-detected department and action domain.
"""

INTENT_TERMS = {
    "PURCHASE_REQUEST": {"purchase", "procurement", "purchasing", "vendor", "quote", "finance"},
    "REIMBURSEMENT_REQUEST": {"reimbursement", "expense", "claim", "finance", "travel"},
    "LEAVE_REQUEST": {"leave", "holiday", "absence", "hr"},
    "WFH_REQUEST": {"remote", "work from home", "wfh", "hybrid", "hr"},
    "ACCESS_REQUEST": {"access", "permission", "authorization", "manager", "security"},
    "IT_SERVICE_REQUEST": {"it", "service desk", "hardware", "software", "support"},
    "SECURITY_INCIDENT": {"security", "incident", "phishing", "malware", "breach", "soc"},
    "FACILITIES_REQUEST": {"facilities", "maintenance", "hazard", "safety", "repair"},
}


def rerank_results(results, intent=None, department=None):
    """Boost retrieved records that match request domain metadata."""
    if not results:
        return []

    terms = INTENT_TERMS.get(intent, set())
    department = str(department or "").strip().lower()

    ranked = []
    for result in results:
        haystack = " ".join(str(result.get(key, "")) for key in (
            "text", "title", "source", "department", "document_type"
        )).lower()
        boost = 0.0
        if department and department in haystack:
            boost += 0.12
        if terms:
            matches = sum(1 for term in terms if term in haystack)
            boost += min(matches * 0.025, 0.15)
        result = dict(result)
        result["score"] = float(result.get("score", 0.0)) + boost
        result["routing_relevance_boost"] = round(boost, 4)
        ranked.append(result)

    ranked.sort(key=lambda item: item.get("score", 0.0), reverse=True)
    return ranked
