import re

INTENT_PATTERNS = {
    "LEAVE_REQUEST": [r"\b(?:apply|request|take|need|want)\b.*\b(?:leave|vacation|holiday)\b", r"\b(?:leave|vacation)\b.*\b(?:apply|request|need|want)\b"],
    "WFH_REQUEST": [r"\b(?:work from home|wfh|remote work)\b"],
    "REIMBURSEMENT_REQUEST": [r"\b(?:reimburse|reimbursement|expense claim|claim.*expense|claim.*reimburse)\b"],
    "PURCHASE_REQUEST": [r"\b(?:purchase|buy|procure|order)\b", r"\b(?:want|need)\b.*\b(?:laptop|computer|monitor|phone|device|equipment)\b"],
    "ACCESS_REQUEST": [r"\b(?:access|permission|authorize|grant access)\b"],
    "SECURITY_INCIDENT": [r"\b(?:security incident|phishing|malware|ransomware|data breach|suspicious activity|account compromised)\b"],
    "FACILITIES_REQUEST": [r"\b(?:facilities|facility|maintenance|repair|broken|hazard|cable|air conditioner|ac)\b"],
    "IT_SERVICE_REQUEST": [r"\b(?:it support|service desk|technical support|computer not working|laptop not working)\b"],
}

DEPARTMENT_BY_INTENT = {
    "LEAVE_REQUEST": "HR", "WFH_REQUEST": "HR", "IT_SERVICE_REQUEST": "IT",
    "ACCESS_REQUEST": "IT", "REIMBURSEMENT_REQUEST": "FINANCE_PROCUREMENT",
    "PURCHASE_REQUEST": "FINANCE_PROCUREMENT", "SECURITY_INCIDENT": "INFORMATION_SECURITY",
    "FACILITIES_REQUEST": "ADMINISTRATION_FACILITIES",
}


def looks_like_knowledge_question(text):
    text = str(text or "").strip().lower()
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


def infer_intent(text):
    text = text.lower().strip()
    for intent, patterns in INTENT_PATTERNS.items():
        if any(re.search(pattern, text) for pattern in patterns):
            return intent
    return None


def extract_amount(text):
    patterns = [
        r"(?:₹|rs\.?|inr)\s*([0-9]+(?:,[0-9]{2,3})*(?:\.[0-9]+)?)",
        r"([0-9]+(?:,[0-9]{2,3})*(?:\.[0-9]+)?)\s*(?:₹|rs\.?|inr)",
    ]
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            return float(match.group(1).replace(",", ""))
    return None


def extract_item(text):
    patterns = [
        r"\b(?:purchase|buy|procure|order|get)\s+(?:a|an|the)?\s*([a-z][a-z0-9-]*(?:\s+[a-z][a-z0-9-]*){0,3}?)(?=\s+(?:for|with|from|under|at|worth|costing)\b|\s*[₹]|\s+(?:rs\.?|inr)\b|[,.!?]|$)",
        r"\b(?:for|of)\s+(?:a|an|the)?\s*(laptop|computer|desktop|monitor|mobile|phone|tablet|printer|equipment)\b",
    ]
    stop = {"for", "with", "from", "under", "at", "costing", "worth"}
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if not match:
            continue
        value = match.group(1).strip(" .,;:")
        words = value.split()
        while words and words[-1].lower() in stop:
            words.pop()
        value = " ".join(words)
        if value:
            return value
    return None


def extract_device_type(text):
    lower = text.lower()
    for device in ("laptop", "desktop", "computer", "monitor", "mobile", "phone", "tablet", "printer"):
        if re.search(rf"\b{re.escape(device)}\b", lower):
            return device
    return None


def deterministic_enrichment(request, analysis):
    """Fill high-confidence fields explicitly present in the employee request."""
    knowledge_question = looks_like_knowledge_question(request)
    intent = infer_intent(request)
    amount = extract_amount(request)
    item = extract_item(request)
    device = extract_device_type(request)

    # A policy/process question must remain informational even when it
    # contains workflow vocabulary such as "leave" or "access".
    if knowledge_question or analysis.intent == "KNOWLEDGE_QUERY":
        analysis.intent = "KNOWLEDGE_QUERY"
        analysis.action_required = False
    elif intent and (not analysis.intent or analysis.intent == "OTHER_REQUEST"):
        analysis.intent = intent

    if not knowledge_question and analysis.intent != "KNOWLEDGE_QUERY":
        if intent in DEPARTMENT_BY_INTENT and analysis.department == "UNKNOWN":
            analysis.department = DEPARTMENT_BY_INTENT[intent]
        if intent:
            analysis.action_required = True

    if amount is not None:
        analysis.entities.amount = amount
    if item and not analysis.entities.item:
        analysis.entities.item = item
    if device and not analysis.entities.device_type:
        analysis.entities.device_type = device

    explicit = int(intent is not None) + int(amount is not None) + int(item is not None)
    if explicit >= 2:
        analysis.confidence = max(analysis.confidence, 0.9)
    elif explicit == 1:
        analysis.confidence = max(analysis.confidence, 0.75)

    if not analysis.explanation or analysis.explanation == "No explanation available":
        if knowledge_question:
            analysis.explanation = "This is an informational policy/process question; no organizational workflow is being started."
        elif intent == "PURCHASE_REQUEST" and amount is not None:
            item_text = analysis.entities.item or "item"
            analysis.explanation = f"Detected a purchase request for {item_text} with amount ₹{amount:,.0f}; workflow routing is handled by the policy engine."
        elif intent:
            analysis.explanation = f"Detected {intent.replace('_', ' ').lower()}; workflow routing is handled by the policy engine."

    return analysis
