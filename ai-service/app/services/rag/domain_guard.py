import re
from typing import Any


# KnowledgeOS is an organization-knowledge assistant, not a general chatbot.
# This guard runs before answer generation and prevents unrelated questions
# from reaching the answer-generation layer.

DOMAIN_TERMS = {
    # Organization / people / structure
    "company", "organization", "employee", "employees", "staff", "team",
    "manager", "reporting manager", "department", "head", "hr", "human resources",
    "admin", "administrator", "procurement", "finance", "it", "infosec",
    "security", "facilities", "operations", "policy", "policies", "sop",
    "procedure", "procedures", "guideline", "guidelines", "rule", "rules",
    "process", "workflow", "approval", "approver", "request", "requests",
    "portal", "internal", "corporate", "workplace", "office",

    # HR
    "leave", "casual", "sick", "medical", "vacation", "holiday", "probation",
    "attendance", "wfh", "work from home", "remote work", "maternity", "paternity",
    "payroll", "benefits", "benefit", "onboarding", "offboarding", "recruitment",
    "resignation", "notice period", "employee handbook", "working hours",

    # Finance / procurement
    "reimbursement", "expense", "expenses", "purchase", "purchasing", "budget",
    "invoice", "receipt", "vendor", "laptop", "equipment", "asset", "assets",
    "procurement", "allowance", "financial", "payment",

    # IT / security
    "access", "permission", "permissions", "account", "password", "mfa", "vpn",
    "software", "hardware", "device", "devices", "server", "production",
    "incident", "security incident", "cybersecurity", "credential", "credentials",
    "phishing", "malware", "breach", "soc", "service desk", "ticket", "support",

    # Facilities / safety
    "facility", "facilities", "maintenance", "workspace", "building", "safety",
    "emergency", "fire", "evacuation", "access card", "badge", "transport",
}


def normalize(text: Any) -> str:
    return re.sub(r"\s+", " ", str(text or "")).strip().lower()


def question_terms(question: str) -> set[str]:
    return set(
        re.findall(r"\b[a-zA-Z0-9][a-zA-Z0-9_-]{2,}\b", normalize(question))
    )


def has_domain_signal(question: str) -> bool:
    """Return True only when the question contains an organizational signal."""
    q = normalize(question)
    words = question_terms(q)

    # Multi-word organization phrases need substring matching.
    for term in DOMAIN_TERMS:
        if " " in term and term in q:
            return True

    return any(term in words for term in DOMAIN_TERMS if " " not in term)


def is_in_scope_question(question: str) -> bool:
    """
    Conservative domain gate for KnowledgeOS.

    Questions without an organization/policy/workflow signal are treated as
    out of scope. This deliberately favors refusing an unrelated question
    over allowing Ollama to behave like a general-purpose chatbot.
    """
    q = normalize(question)
    if not q:
        return False

    return has_domain_signal(q)


def out_of_scope_message() -> str:
    return (
        "I can only help with information contained in the KnowledgeOS "
        "organizational knowledge repository, such as company policies, "
        "procedures, departments, employee processes, and workflows."
    )
