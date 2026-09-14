"""Request-aware RAG reranking helpers.

Routing relevance is a deterministic post-retrieval signal. It does not
replace semantic retrieval; it boosts evidence that agrees with the
request's already-detected department and action domain.
"""

INTENT_TERMS = {
    "PURCHASE_REQUEST": {"purchase", "procurement", "purchasing", "vendor", "quote", "quotation", "finance", "purchase request"},
    "REIMBURSEMENT_REQUEST": {"reimbursement", "expense", "claim", "finance", "travel", "reimbursable"},
    "LEAVE_REQUEST": {"leave", "holiday", "absence", "hr", "annual leave", "casual leave"},
    "WFH_REQUEST": {"remote", "work from home", "wfh", "hybrid", "hr"},
    "ACCESS_REQUEST": {"access", "permission", "authorization", "manager", "security"},
    "IT_SERVICE_REQUEST": {"it", "service desk", "hardware", "software", "support", "laptop", "desktop", "computer", "not working", "device", "troubleshooting", "repair"},
    "SECURITY_INCIDENT": {"security", "incident", "phishing", "malware", "breach", "soc"},
    "FACILITIES_REQUEST": {"facilities", "maintenance", "hazard", "safety", "repair"},
}

DOMAIN_TERMS = {
    "PURCHASE_REQUEST": {"procurement", "purchase request", "purchasing policy", "vendor quote", "quotation", "purchase order", "approval threshold"},
    "REIMBURSEMENT_REQUEST": {"reimbursement policy", "expense reimbursement", "expense claim", "claim limit", "reimbursable"},
    "LEAVE_REQUEST": {"leave policy", "annual leave", "casual leave", "sick leave", "leave balance"},
    "WFH_REQUEST": {"wfh policy", "work from home policy", "remote work policy", "hybrid"},
    "ACCESS_REQUEST": {"access control", "access request", "permission", "authorization", "account access"},
    "SECURITY_INCIDENT": {"security incident", "incident response", "phishing", "malware", "breach"},
    "IT_SERVICE_REQUEST": {"it service", "service desk", "hardware request", "software support", "laptop", "desktop", "computer support", "device support", "troubleshooting", "repair procedure"},
    "FACILITIES_REQUEST": {"facilities", "maintenance", "safety", "repair"},
}


def rerank_results(results, intent=None, department=None):
    """Boost retrieved records that match the request domain metadata."""
    if not results:
        return []

    terms = INTENT_TERMS.get(intent, set())
    domain_terms = DOMAIN_TERMS.get(intent, set())
    department = str(department or "").strip().lower()

    ranked = []
    for result in results:
        text = str(result.get("text", "")).lower()
        title = str(result.get("title", "")).lower()
        source = str(result.get("source", "")).lower()
        result_department = str(result.get("department", "")).strip().lower()
        document_type = str(result.get("document_type", "")).lower()
        haystack = " ".join((text, title, source, result_department, document_type))

        boost = 0.0

        # Prefer an exact metadata department match over incidental mentions
        # of a department name inside an unrelated document's body text.
        if department and result_department == department:
            boost += 0.22
        elif department and department in haystack:
            boost += 0.05

        if terms:
            matches = sum(1 for term in terms if term in haystack)
            boost += min(matches * 0.025, 0.15)

        if domain_terms:
            domain_matches = sum(1 for term in domain_terms if term in haystack)
            boost += min(domain_matches * 0.05, 0.25)

        # Document identity is a useful deterministic signal when the indexed
        # source follows the enterprise document naming convention.
        if department == "it" and (source.startswith("kos-it-") or "it service" in title):
            boost += 0.12
        elif department == "hr" and source.startswith("kos-hr-"):
            boost += 0.12
        elif department == "finance_procurement" and source.startswith("kos-fin-"):
            boost += 0.12
        elif department == "information_security" and source.startswith("kos-sec-"):
            boost += 0.12

        if intent == "PURCHASE_REQUEST" and any(term in haystack for term in ("travel reimbursement", "expense reimbursement", "travel and expense")):
            boost -= 0.12
        elif intent == "REIMBURSEMENT_REQUEST" and "procurement" in haystack and "reimbursement" not in haystack:
            boost -= 0.08

        result = dict(result)
        result["score"] = float(result.get("score", 0.0)) + boost
        result["routing_relevance_boost"] = round(boost, 4)
        ranked.append(result)

    ranked.sort(key=lambda item: item.get("score", 0.0), reverse=True)
    return ranked
