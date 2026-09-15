import re


# Deterministic intent patterns are deliberately conservative. The LLM may
# understand a request, but this layer supplies explicit lexical guardrails.
INTENT_PATTERNS = {
    "LEAVE_REQUEST": [
        r"\b(?:apply|request|take|need|want)\b.*\b(?:leave|vacation|holiday)\b",
        r"\b(?:leave|vacation|holiday)\b.*\b(?:apply|request|need|want)\b",
    ],
    "WFH_REQUEST": [
        r"\b(?:work from home|wfh|remote work)\b",
        r"\b(?:request|apply|need|want)\b.*\b(?:work from home|wfh|remote work)\b",
    ],
    "REIMBURSEMENT_REQUEST": [
        r"\b(?:reimburse\w*|reimbursement|expense claim|claim.*expense|claim.*reimburse\w*)\b",
        r"\b(?:request|apply|submit|need|want|get)\b.*\b(?:reimbursement|expense claim|expense.*reimburse\w*)\b",
    ],
    # IT support is checked before generic device-purchase language so that
    # "technical support for my laptop" cannot become a purchase request.
    "IT_SERVICE_REQUEST": [
        r"\b(?:it support|service desk|technical support|computer not working|laptop not working)\b",
        r"\b(?:request|raise|report|need)\b.*\b(?:it support|technical support|service desk)\b",
    ],
    "PURCHASE_REQUEST": [
        r"\b(?:purchase|buy|procure|order)\b",
        r"\b(?:want|need|would like|get|request|apply for)\b.*\b(?:laptop|computer|monitor|phone|device|equipment|printer|desktop|tablet)\b",
        r"\b(?:request|apply for)\b.*\b(?:purchase|procurement)\b",
    ],
    "ACCESS_REQUEST": [
        r"\b(?:access|permission|authorize|grant access)\b",
        r"\b(?:request|need|want|apply for)\b.*\b(?:access|permission)\b",
    ],
    "SECURITY_INCIDENT": [
        r"\b(?:security incident|phishing|malware|ransomware|data breach|suspicious activity|account compromised|compromised my account|someone .*access(?:ing)? .*account|hack(?:ed|ing)?)\b",
        r"\b(?:report|raise|submit)\b.*\b(?:phishing|security incident|breach|malware|ransomware|suspicious activity)\b",
    ],
    "FACILITIES_REQUEST": [
        r"\b(?:facilities|facility|maintenance|repair|broken|hazard|cable|air conditioner|ac)\b",
        r"\b(?:request|raise|report|need|want)\b.*\b(?:maintenance|repair|facility|facilities|hazard)\b",
    ],
}

DEPARTMENT_BY_INTENT = {
    "LEAVE_REQUEST": "HR",
    "WFH_REQUEST": "HR",
    "IT_SERVICE_REQUEST": "IT",
    "ACCESS_REQUEST": "IT",
    "REIMBURSEMENT_REQUEST": "FINANCE_PROCUREMENT",
    "PURCHASE_REQUEST": "FINANCE_PROCUREMENT",
    "SECURITY_INCIDENT": "INFORMATION_SECURITY",
    "FACILITIES_REQUEST": "ADMINISTRATION_FACILITIES",
}

QUESTION_STARTS = (
    "what ", "why ", "how ", "when ", "where ", "which ", "who ", "is ", "are ",
    "can ", "could ", "does ", "do ", "will ", "would ", "should ", "tell me ",
    "explain ", "what's ", "whats ",
)

ACTION_QUESTION_PATTERNS = (
    r"^how\s+(?:do|can)\s+i\s+(?:request|apply|submit|raise|report|claim|buy|purchase|order|get|access|take)\b",
    r"^how\s+(?:do|can)\s+i\s+(?:work\s+from\s+home|wfh|remote\s+work)\b",
    r"^what\s+(?:do\s+i|are\s+the\s+steps)\s+(?:to|for)\s+(?:request|apply|submit|raise|report|claim|buy|purchase|order|get|access)\b",
    r"^what\s+is\s+the\s+process\s+to\s+.*\b(?:reimburse\w*|expense\s+claim)\b",
)

ACTION_PREFIXES = (
    "i want to ", "i need to ", "i need ", "i would like to ",
    "please approve ", "please process ", "please report ", "please submit ",
    "please raise ", "please request ", "apply for ", "request ", "report ",
    "purchase ", "buy ", "submit ", "claim ", "raise ",
)


def looks_like_knowledge_question(text):
    """Return True for informational questions, not questions starting an action."""
    value = str(text or "").strip().lower()
    if not value:
        return False
    if any(re.match(pattern, value) for pattern in ACTION_QUESTION_PATTERNS):
        return False
    return value.startswith(QUESTION_STARTS) and not value.startswith(ACTION_PREFIXES)


def infer_intent(text):
    value = str(text or "").lower().strip()
    for intent, patterns in INTENT_PATTERNS.items():
        if any(re.search(pattern, value) for pattern in patterns):
            return intent
    return None


def classify_action_intent(text):
    """Deterministic UX classification; workflow authority remains in Node."""
    value = str(text or "").strip().lower()
    intent = infer_intent(value)
    if not intent:
        return "KNOWLEDGE_ONLY"
    if any(re.match(pattern, value) for pattern in ACTION_QUESTION_PATTERNS):
        return "ACTION_HOW_TO"
    if value.startswith(ACTION_PREFIXES) or re.match(
        r"^(apply|request|buy|purchase|claim|report|raise|submit)\b", value
    ):
        return "ACTION_REQUEST"
    return "KNOWLEDGE_ONLY"


def extract_amount(text):
    for pattern in (
        r"(?:₹|rs\.?|inr)\s*([0-9]+(?:,[0-9]{2,3})*(?:\.[0-9]+)?)",
        r"([0-9]+(?:,[0-9]{2,3})*(?:\.[0-9]+)?)\s*(?:₹|rs\.?|inr)",
    ):
        match = re.search(pattern, str(text or ""), re.IGNORECASE)
        if match:
            return float(match.group(1).replace(",", ""))
    return None


def extract_item(text):
    patterns = (
        r"\b(?:purchase|buy|procure|order|get|request)\s+(?:a|an|the)?\s*([a-z][a-z0-9-]*(?:\s+[a-z][a-z0-9-]*){0,3}?)(?=\s+(?:for|with|from|under|at|worth|costing)\b|\s*[₹]|\s+(?:rs\.?|inr)\b|[,.!?]|$)",
        r"\b(?:for|of)\s+(?:a|an|the)?\s*(laptop|computer|desktop|monitor|mobile|phone|tablet|printer|equipment)\b",
    )
    stop = {"for", "with", "from", "under", "at", "costing", "worth"}
    for pattern in patterns:
        match = re.search(pattern, str(text or ""), re.IGNORECASE)
        if not match:
            continue
        words = [word for word in match.group(1).strip(" .,;:").split() if word.lower() not in stop]
        value = " ".join(words).strip()
        if value:
            return value
    return None


def extract_device_type(text):
    value = str(text or "").lower()
    for device in ("laptop", "desktop", "computer", "monitor", "mobile", "phone", "tablet", "printer"):
        if re.search(rf"\b{re.escape(device)}\b", value):
            return device
    return None


def extract_resource(text):
    match = re.search(
        r"\b(?:access to|access|permission for|permission to)\s+(?:the\s+)?(.+?)(?:[.!?]|$)",
        str(text or ""),
        re.IGNORECASE,
    )
    return match.group(1).strip() if match else None


def deterministic_enrichment(request, analysis):
    """Fill explicit request fields and enforce deterministic safety guardrails."""
    knowledge_question = looks_like_knowledge_question(request)
    intent = infer_intent(request)
    amount = extract_amount(request)
    item = extract_item(request)
    device = extract_device_type(request)
    resource = extract_resource(request)

    if knowledge_question or analysis.intent == "KNOWLEDGE_QUERY":
        analysis.intent = "KNOWLEDGE_QUERY"
        analysis.action_required = False
    elif intent:
        analysis.intent = intent
        analysis.action_required = True
        expected_department = DEPARTMENT_BY_INTENT.get(intent)
        if expected_department:
            analysis.department = expected_department

    if amount is not None:
        analysis.entities.amount = amount
    if item and not analysis.entities.item:
        analysis.entities.item = item
    if device and not analysis.entities.device_type:
        analysis.entities.device_type = device
    if resource and not analysis.entities.resource:
        analysis.entities.resource = resource

    if analysis.intent == "SECURITY_INCIDENT" and analysis.priority not in {"HIGH", "CRITICAL"}:
        analysis.priority = "HIGH"

    explicit = int(intent is not None) + int(amount is not None) + int(item is not None)
    if explicit >= 2:
        analysis.confidence = max(analysis.confidence, 0.9)
    elif explicit == 1:
        analysis.confidence = max(analysis.confidence, 0.75)

    if knowledge_question or analysis.intent == "KNOWLEDGE_QUERY":
        analysis.explanation = "This is an informational policy/process question; no organizational workflow is being started."
    elif intent == "PURCHASE_REQUEST" and amount is not None:
        item_text = analysis.entities.item or "item"
        analysis.explanation = f"Detected a purchase request for {item_text} with amount ₹{amount:,.0f}; workflow routing is handled by the policy engine."
    elif intent:
        analysis.explanation = f"Detected {intent.replace('_', ' ').lower()}; workflow routing is handled by the policy engine."

    return analysis
