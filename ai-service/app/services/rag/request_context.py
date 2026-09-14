"""Request-aware RAG context construction for KnowledgeOS."""

from app.services.rag.context_builder import split_evidence, normalize
from app.services.rag.retriever import search
from app.services.rag.request_reranker import rerank_results


INTENT_DEPARTMENT = {
    "LEAVE_REQUEST": "HR",
    "WFH_REQUEST": "HR",
    "IT_SERVICE_REQUEST": "IT",
    "ACCESS_REQUEST": "IT",
    "REIMBURSEMENT_REQUEST": "FINANCE_PROCUREMENT",
    "PURCHASE_REQUEST": "FINANCE_PROCUREMENT",
    "SECURITY_INCIDENT": "INFORMATION_SECURITY",
    "FACILITIES_REQUEST": "ADMINISTRATION_FACILITIES",
}


def infer_request_intent(request: str):
    text = normalize(request).lower()

    patterns = (
        ("PURCHASE_REQUEST", (
            "purchase", "buy ", "procure", "order a ", "order an "
        )),
        ("REIMBURSEMENT_REQUEST", (
            "reimbursement", "reimburse", "expense claim"
        )),
        ("LEAVE_REQUEST", (
            "leave", "casual leave", "annual leave", "sick leave"
        )),
        ("WFH_REQUEST", (
            "work from home", "wfh", "remote work", "hybrid work"
        )),
        ("ACCESS_REQUEST", (
            "access request", "access to", "permission to", "grant access"
        )),
        ("SECURITY_INCIDENT", (
            "security incident", "phishing", "malware",
            "breach", "suspicious email"
        )),
        ("FACILITIES_REQUEST", (
            "facility", "facilities", "maintenance",
            "hazard", "safety issue"
        )),
        ("IT_SERVICE_REQUEST", (
            "laptop", "desktop", "computer", "it support",
            "service desk", "software issue"
        )),
    )

    for intent, terms in patterns:
        if any(term in text for term in terms):
            return intent

    return None


def build_request_context(question: str, top_k: int = 5):
    """Retrieve and rerank enterprise evidence for an employee request."""

    question = normalize(question)

    if not question:
        return {
            "question": "",
            "context": "",
            "sources": [],
            "results": []
        }

    intent = infer_request_intent(question)
    department = INTENT_DEPARTMENT.get(intent)

    results = search(
        question,
        top_k=max(top_k, 8)
    )

    # Request-aware reranking
    results = rerank_results(
        results,
        intent=intent,
        department=department
    )

    evidence = []
    seen = set()

    for result in results:
        document_key = (
            result.get("document_id", "Unknown"),
            result.get("version", "Unknown")
        )

        for piece in split_evidence(
            result.get("text", "")
        ):
            piece = normalize(piece)

            if not piece:
                continue

            key = (
                document_key,
                piece.lower()
            )

            if key in seen:
                continue

            seen.add(key)

            evidence.append({
                "document_id": document_key[0],
                "title": (
                    result.get("title")
                    or result.get("source")
                    or "Unknown Document"
                ),
                "department": result.get(
                    "department",
                    "Unknown"
                ),
                "version": document_key[1],
                "status": result.get(
                    "status",
                    "Unknown"
                ),
                "effective_date": result.get(
                    "effective_date",
                    "Unknown"
                ),
                "text": piece,
                "score": float(
                    result.get("score", 0.0)
                ),
                "routing_relevance_boost": float(
                    result.get(
                        "routing_relevance_boost",
                        0.0
                    )
                )
            })

    # Highest request-aware relevance first
    evidence.sort(
        key=lambda item: (
            item["routing_relevance_boost"],
            item["score"]
        ),
        reverse=True
    )

    evidence = evidence[:12]

    formatted = []

    sources = []
    seen_sources = set()

    for number, item in enumerate(
        evidence,
        start=1
    ):
        formatted.append(
            f"EVIDENCE {number}\n"
            f"Document ID: {item['document_id']}\n"
            f"Title: {item['title']}\n"
            f"Department: {item['department']}\n"
            f"Version: {item['version']}\n"
            f"Status: {item['status']}\n"
            f"Effective Date: {item['effective_date']}\n\n"
            f"Content:\n{item['text']}"
        )

        source_key = (
            item["document_id"],
            item["version"]
        )

        if source_key not in seen_sources:
            seen_sources.add(source_key)

            sources.append({
                "document_id": item["document_id"],
                "title": item["title"],
                "department": item["department"],
                "version": item["version"],
                "status": item["status"],
                "effective_date": item["effective_date"],
                "score": round(
                    item["score"],
                    4
                )
            })

    return {
        "question": question,
        "context": "\n\n".join(formatted),
        "sources": sources,
        "results": evidence
    }