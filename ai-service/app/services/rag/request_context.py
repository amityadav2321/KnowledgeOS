"""Request-aware RAG context construction for KnowledgeOS."""

import re

from app.services.rag.context_builder import (
    deduplicate_evidence,
    deduplicate_results,
    evidence_score,
    normalize,
    split_evidence,
)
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
    if not text:
        return None

    patterns = (
        ("PURCHASE_REQUEST", ("purchase", "buy ", "procure", "order a ", "order an ")),
        ("REIMBURSEMENT_REQUEST", ("reimbursement", "reimburse", "expense claim")),
        ("LEAVE_REQUEST", ("leave", "casual leave", "annual leave", "sick leave")),
        ("WFH_REQUEST", ("work from home", "wfh", "remote work", "hybrid work")),
        ("ACCESS_REQUEST", ("access request", "access to", "permission to", "grant access")),
        ("SECURITY_INCIDENT", ("security incident", "phishing", "malware", "breach", "suspicious email")),
        ("FACILITIES_REQUEST", ("facility", "facilities", "maintenance", "hazard", "safety issue")),
        ("IT_SERVICE_REQUEST", ("laptop", "desktop", "computer", "it support", "service desk", "software issue")),
    )

    for intent, terms in patterns:
        if any(term in text for term in terms):
            return intent

    return None


def _is_heading_like(piece: str, title: str = "") -> bool:
    """Reject document titles and short heading fragments as grounding evidence."""
    normalized_piece = normalize(piece)
    normalized_title = normalize(title)

    if not normalized_piece:
        return True

    if normalized_title and normalized_piece.lower() == normalized_title.lower():
        return True

    words = re.findall(r"\b\w+\b", normalized_piece)

    # Short, punctuation-free labels such as section headings are useful for
    # navigation but are not strong enough to support an answer or workflow.
    if len(words) <= 8 and not re.search(r"[.!?:;%₹$]", normalized_piece):
        return True

    return False


def build_request_context(question: str, top_k: int = 5):
    """Build focused RAG context while preserving generic evidence scoring."""
    question = normalize(question)

    if not question:
        return {"question": "", "context": "", "sources": [], "results": []}

    intent = infer_request_intent(question)
    department = INTENT_DEPARTMENT.get(intent)

    # Retrieve a wider candidate set so request-aware reranking can improve
    # ordering without replacing the underlying semantic/lexical retrieval.
    results = search(question, top_k=max(top_k, 8))
    if not results:
        return {"question": question, "context": "", "sources": [], "results": []}

    results = deduplicate_results(results)
    results = rerank_results(results, intent=intent, department=department)

    evidence = []
    seen = set()

    for result in results:
        document_id = result.get("document_id", "Unknown")
        version = result.get("version", "Unknown")
        title = result.get("title") or result.get("source") or "Unknown Document"

        for piece in split_evidence(result.get("text", "")):
            piece = normalize(piece)
            if not piece or _is_heading_like(piece, title):
                continue

            key = (document_id, version, piece.lower())
            if key in seen:
                continue
            seen.add(key)

            parent_score = float(result.get("score", 0.0))
            base_evidence_score = evidence_score(question, piece, parent_score)
            routing_boost = float(result.get("routing_relevance_boost", 0.0))

            # Reranking is an additional signal, not a replacement for
            # sentence-level evidence relevance.
            combined_score = min(
                1.0,
                base_evidence_score + (routing_boost * 0.35)
            )

            evidence.append({
                "document_id": document_id,
                "title": title,
                "department": result.get("department", "Unknown"),
                "version": version,
                "status": result.get("status", "Unknown"),
                "effective_date": result.get("effective_date", "Unknown"),
                "text": piece,
                "score": parent_score,
                "evidence_score": combined_score,
                "base_evidence_score": base_evidence_score,
                "routing_relevance_boost": routing_boost,
            })

    # Remove weak sentence-level evidence. This prevents fragments such as
    # headings or isolated words from becoming the sole grounding excerpt.
    relevant_evidence = [
        item for item in evidence
        if item["base_evidence_score"] >= 0.20
    ]

    if not relevant_evidence:
        relevant_evidence = sorted(
            evidence,
            key=lambda item: item["evidence_score"],
            reverse=True,
        )[:3]

    relevant_evidence = deduplicate_evidence(relevant_evidence)
    relevant_evidence.sort(
        key=lambda item: item["evidence_score"],
        reverse=True,
    )
    relevant_evidence = relevant_evidence[:12]

    formatted = []
    sources = []
    seen_sources = set()

    for number, item in enumerate(relevant_evidence, start=1):
        formatted.append(
            f"EVIDENCE {number}\n"
            f"Document ID: {item['document_id']}\n"
            f"Title: {item['title']}\n"
            f"Department: {item['department']}\n"
            f"Version: {item['version']}\n"
            f"Status: {item['status']}\n"
            f"Effective Date: {item['effective_date']}\n"
            f"Relevance Score: {item['evidence_score']:.4f}\n\n"
            f"Content:\n{item['text']}"
        )

        source_key = (item["document_id"], item["version"])
        if source_key not in seen_sources:
            seen_sources.add(source_key)
            sources.append({
                "document_id": item["document_id"],
                "title": item["title"],
                "department": item["department"],
                "version": item["version"],
                "status": item["status"],
                "effective_date": item["effective_date"],
                "score": round(item["evidence_score"], 4),
            })

    return {
        "question": question,
        "context": "\n\n".join(formatted),
        "sources": sources,
        "results": relevant_evidence,
    }
