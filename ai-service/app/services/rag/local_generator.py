import re
from typing import Any

from app.services.rag.context_builder import build_context
from app.services.intelligence.llm_provider import generate_with_fallback


# ==========================================================
# TEXT HELPERS
# ==========================================================

def normalize(text: Any) -> str:
    """
    Normalize whitespace while preserving the actual evidence text.
    """
    return re.sub(
        r"\s+",
        " ",
        str(text or "")
    ).strip()


def strip_non_answer_sections(text: Any) -> str:
    """Remove reference catalogs and retrieval/debug fields from answer text."""
    value = str(text or "")
    for marker in (
        r"related authoritative document references",
        r"related document references",
        r"candidate sources",
        r"retrieved sources",
        r"source metadata",
        r"retrieval metadata",
        r"evidence excerpts",
        r"internal retrieval list",
    ):
        value = re.sub(
            rf"(?is)\b{marker}\b.*?(?=\b\d{{1,2}}\s*[.)]\s+[A-Z]|$)",
            " ",
            value,
        )
    value = re.sub(
        r"(?<!\w)(?:(?:[A-Z][A-Za-z/&,-]*|and|of|for|the)\s+){2,10}(?:\([^)]*\)\s*)?(?=(?:When|If|During|Upon|For|To)\s+[A-Z]|(?:Employees?|Finance|Managers?|Users?)\s+(?:must|should|may|can|will|are|have|is)\b)",
        "",
        value,
    )
    value = re.sub(
        r"(?im)^\s*(?:EVIDENCE\s+\d+|Document ID|Title|Department|Version|Status|Effective Date|Review Date|Relevance Score|Content)\s*:\s*.*$",
        " ",
        value,
    )
    value = re.sub(r"[\x7f\uFFFD]+", " ", value)
    return normalize(value)


def tokenize(text: Any) -> set[str]:
    """
    Convert text into normalized word tokens.
    """
    return set(
        re.findall(
            r"\b[a-zA-Z0-9][a-zA-Z0-9_-]{2,}\b",
            normalize(text).lower()
        )
    )


# ==========================================================
# STOP WORDS
# ==========================================================

STOP_WORDS = {
    "what", "when", "where", "which", "who", "why",
    "how", "many", "much", "long", "often",

    "can", "could", "should", "would", "may", "might",
    "must",

    "does", "did", "do",
    "is", "are", "was", "were",
    "be", "been", "being",

    "have", "has", "had",

    "get", "gets", "got",
    "take", "takes", "took",

    "tell", "please",
    "me", "my", "your", "you",
    "our", "we", "they", "their",

    "it", "this", "that", "these", "those",

    "the", "a", "an",

    "to", "of", "for", "from",
    "with", "about", "and", "or",
    "in", "on", "at", "by", "as",
    "if", "than", "then",

    "company",
    "policy",

    "i",
    "year",
    "next",
    "previous",
}


# ==========================================================
# QUESTION KEYWORDS
# ==========================================================

def question_keywords(question: str) -> set[str]:

    return {
        word
        for word in tokenize(question)
        if word not in STOP_WORDS
    }


# ==========================================================
# QUESTION TYPE
# ==========================================================

def question_type(question: str) -> str:

    q = normalize(question).lower()

    if not q:
        return "unknown"

    if re.search(
        r"\bhow\s+(many|much|often|long)\b",
        q
    ):
        return "quantity"

    if re.search(
        r"\b("
        r"how\s+do\s+i|"
        r"how\s+can\s+i|"
        r"what\s+should\s+i\s+do|"
        r"what\s+do\s+i\s+do|"
        r"what\s+is\s+the\s+process|"
        r"what\s+are\s+the\s+steps?"
        r")\b",
        q
    ):
        return "procedure"

    if re.match(
        r"^\s*("
        r"can|could|may|might|is|are|was|were|"
        r"do|does|did|should|would|will|has|have|"
        r"must"
        r")\b",
        q
    ):
        return "permission"

    if re.match(
        r"^\s*(what|which|who|where|when|why)\b",
        q
    ):
        return "information"

    return "general"


# ==========================================================
# QUESTION INTENT
# ==========================================================

def question_intent(question: str) -> str:

    q = normalize(question).lower()

    if "classif" in q and ("document" in q or "confidentiality" in q):
        return "document_classifications"

    # ------------------------------------------------------
    # Leave intents
    # ------------------------------------------------------

    if "probation" in q:
        return "probation"

    if (
        "carry forward" in q
        or "carried forward" in q
        or "carry-forward" in q
        or "lapse" in q
    ):
        return "carry_forward"

    if (
        "consecutive" in q
        or "continuous" in q
    ):
        return "continuous_leave"

    if (
        "casual leave" in q
        and (
            "how many" in q
            or "how much" in q
            or "available" in q
            or "take" in q
        )
        and "probation" not in q
        and "carry" not in q
        and "consecutive" not in q
        and "continuous" not in q
    ):
        return "casual_leave"

    if (
        "sick leave" in q
        or "medical leave" in q
        or (
            "sick" in q
            and "leave" in q
        )
    ):
        return "sick_leave"

    # ------------------------------------------------------
    # Security intents
    # ------------------------------------------------------

    if (
        "password" in q
        and (
            "compromised" in q
            or "hacked" in q
            or "stolen" in q
        )
    ):
        return "compromised_password"

    if (
        "reset" in q
        and "password" in q
    ):
        return "password_reset"

    if (
        "password" in q
        and (
            "change" in q
            or "changed" in q
            or "expire" in q
            or "expires" in q
            or "rotation" in q
            or "often" in q
        )
    ):
        return "password_rotation"

    # ------------------------------------------------------
    # Finance
    # ------------------------------------------------------

    if (
        "travel" in q
        and (
            "reimburse" in q
            or "reimbursement" in q
            or "expense" in q
        )
    ):
        return "travel_reimbursement"

    return "general"


# ==========================================================
# INTENT KEYWORDS
# ==========================================================

INTENT_TERMS = {

    "probation": [
        "probation",
        "probationary",
        "pro-rata",
        "pro rata",
        "0.5 days/month",
        "0.5",
    ],

    "carry_forward": [
        "carry-forward",
        "carry forward",
        "carried forward",
        "lapses",
        "lapses march 31",
        "0 days",
    ],

    "continuous_leave": [
        "consecutive",
        "continuous",
        "maximum",
        "max continuous",
        "stretch",
    ],

    "casual_leave": [
        "casual leave",
        "casual",
        "cl",
        "6 days",
        "annual quota",
        "annual paid leave",
    ],

    "sick_leave": [
        "sick",
        "medical",
        "sick & medical",
        "sml",
        "5 days",
    ],

    "compromised_password": [
        "compromised",
        "compromised account",
        "report",
        "security breach",
        "credentials",
        "credential",
        "account",
        "soc",
        "incident",
    ],

    "password_reset": [
        "identity portal",
        "password recovery",
        "account recovery",
        "mfa",
        "reset",
        "single-use reset token",
    ],

    "password_rotation": [
        "corporate passwords",
        "passwords expire",
        "password expire",
        "90 calendar days",
        "rotation frequency",
        "calendar days",
    ],

    "travel_reimbursement": [
        "travel",
        "reimbursement",
        "reimburse",
        "expense",
        "receipt",
        "documentation",
        "allowable",
        "authorization",
        "official business",
    ],
}


# ==========================================================
# SENTENCE SPLITTING
# ==========================================================

def split_sentences(text: str) -> list[str]:

    text = normalize(text)

    if not text:
        return []

    # Handle common bullet characters.
    text = re.sub(
        r"[•▪●◦◆]\s*",
        ". ",
        text
    )

    # Handle common flattened table separators.
    text = re.sub(
        r"\s+\|\s+",
        ". ",
        text
    )

    sentences = re.split(
        r"(?<=[.!?])\s+",
        text
    )

    return [
        normalize(sentence)
        for sentence in sentences
        if normalize(sentence)
    ]


# ==========================================================
# DIRECT EVIDENCE SEARCH
# ==========================================================

def all_evidence_text(selected: list[dict]) -> list[str]:
    """
    Return unique evidence blocks.
    """
    result = []
    seen = set()

    for item in selected:

        text = normalize(
            item.get("text", "")
        )

        if not text:
            continue

        key = text.lower()

        if key in seen:
            continue

        seen.add(key)
        result.append(text)

    return result


def find_text_containing(
    selected: list[dict],
    required_terms: list[str]
) -> list[str]:
    """
    Find sentences containing at least one of the requested terms.
    """

    matches = []
    seen = set()

    for text in all_evidence_text(selected):

        sentences = split_sentences(text)

        for sentence in sentences:

            lower = sentence.lower()

            if any(
                term.lower() in lower
                for term in required_terms
            ):

                key = lower

                if key not in seen:
                    seen.add(key)
                    matches.append(sentence)

    return matches


# ==========================================================
# INTENT-AWARE ANSWER EXTRACTION
# ==========================================================

def extract_answer(
    question: str,
    selected: list[dict]
) -> str:

    intent = question_intent(question)

    texts = all_evidence_text(
        selected
    )

    if not texts:
        return ""

    combined = " ".join(texts)
    lower = combined.lower()

    if intent == "document_classifications":
        categories = find_text_containing(
            selected,
            ["Public:", "Internal Use Only:", "Restricted / Confidential:"],
        )
        if len(categories) >= 3:
            return "Document classifications include: " + " ".join(categories[:3])

    # ======================================================
    # PROBATION CASUAL LEAVE
    # ======================================================

    if intent == "probation":

        patterns = [

            r"under\s+probation.*?"
            r"receive\s+"
            r"(\d+(?:\.\d+)?)\s*"
            r"days?\s*/\s*month"
            r".{0,100}?"
            r"casual\s+leave",

            r"probation.*?"
            r"(\d+(?:\.\d+)?)\s*"
            r"days?\s*/\s*month"
            r".{0,100}?"
            r"(?:casual\s+leave|CL)",

            r"(\d+(?:\.\d+)?)\s*"
            r"days?\s*/\s*month"
            r".{0,80}?"
            r"(?:casual\s+leave|CL)",
        ]

        for pattern in patterns:

            match = re.search(
                pattern,
                combined,
                re.IGNORECASE
            )

            if match:

                value = match.group(1)

                return (
                    "Employees under probation receive "
                    f"{value} days/month of Casual Leave (CL) "
                    "on a pro-rata basis."
                )

        if (
            "probation" in lower
            and "0.5" in lower
            and (
                "casual leave" in lower
                or " cl " in f" {lower} "
            )
        ):

            return (
                "Employees under probation receive "
                "0.5 days/month of Casual Leave (CL) "
                "on a pro-rata basis."
            )

    # ======================================================
    # CASUAL LEAVE CARRY FORWARD
    # ======================================================

    if intent == "carry_forward":

        if "casual leave" in lower:

            if (
                "0 days" in lower
                and "lapses" in lower
            ):

                return (
                    "No. Casual Leave (CL) cannot be "
                    "carried forward to the next year. "
                    "Its carry-forward limit is 0 days, "
                    "and unused CL lapses on March 31."
                )

            if "lapses march 31" in lower:

                return (
                    "No. Casual Leave (CL) cannot be "
                    "carried forward to the next year. "
                    "Unused CL lapses on March 31."
                )

            if (
                "carry-forward limit" in lower
                and "0 days" in lower
            ):

                return (
                    "No. Casual Leave (CL) cannot be "
                    "carried forward to the next year. "
                    "Its carry-forward limit is 0 days."
                )

    # ======================================================
    # CONSECUTIVE LEAVE
    # ======================================================

    if intent == "continuous_leave":

        if "casual leave" in lower:

            patterns = [

                r"casual\s+leave\s*\(CL\).*?"
                r"(\d+)\s*"
                r"consecutive\s+days",

                r"casual\s+leave.*?"
                r"(\d+)\s*"
                r"consecutive\s+days",
            ]

            for pattern in patterns:

                match = re.search(
                    pattern,
                    combined,
                    re.IGNORECASE
                )

                if match:

                    maximum = match.group(1)

                    return (
                        "Yes. Casual Leave (CL) can be "
                        f"taken for up to {maximum} "
                        "consecutive days."
                    )

            if "2 consecutive days" in lower:

                return (
                    "Yes. Casual Leave (CL) can be "
                    "taken for up to 2 consecutive days."
                )

    # ======================================================
    # CASUAL LEAVE ANNUAL ENTITLEMENT
    # ======================================================

    if intent == "casual_leave":

        patterns = [

            r"casual\s+leave\s*\(CL\).*?"
            r"(\d+)\s*days",

            r"casual\s+leave.*?"
            r"(\d+)\s*days",

            r"CL.*?"
            r"(\d+)\s*days",
        ]

        for pattern in patterns:

            match = re.search(
                pattern,
                combined,
                re.IGNORECASE
            )

            if match:

                value = match.group(1)

                return (
                    f"You can take {value} days "
                    "of Casual Leave (CL) per year."
                )

    # ======================================================
    # SICK LEAVE
    # ======================================================

    if intent == "sick_leave":

        patterns = [

            r"sick\s*&\s*medical\s*leave\s*"
            r"\(SML\).*?"
            r"(\d+)\s*days",

            r"sick\s+and\s+medical\s+leave\s*"
            r"\(SML\).*?"
            r"(\d+)\s*days",

            r"sick\s+leave.*?"
            r"(\d+)\s*days",

            r"SML.*?"
            r"(\d+)\s*days",
        ]

        for pattern in patterns:

            match = re.search(
                pattern,
                combined,
                re.IGNORECASE
            )

            if match:

                value = match.group(1)

                return (
                    f"You have {value} days of "
                    "Sick & Medical Leave (SML) per year."
                )

    # ======================================================
    # COMPROMISED PASSWORD
    # ======================================================

    if intent == "compromised_password":

        # First preference:
        # exact compromised-account reporting evidence.

        sentences = split_sentences(
            combined
        )

        strong = []

        for sentence in sentences:

            sl = sentence.lower()

            if (
                "compromised" in sl
                and (
                    "report" in sl
                    or "account" in sl
                    or "security" in sl
                    or "soc" in sl
                )
            ):
                strong.append(sentence)

        if strong:

            return " ".join(
                strong[:2]
            )

        # Second preference:
        # account / credential incident evidence.

        relevant = []

        for sentence in sentences:

            sl = sentence.lower()

            if (
                (
                    "report" in sl
                    and (
                        "account" in sl
                        or "credential" in sl
                        or "password" in sl
                    )
                )
                or "security breach" in sl
                or "compromised account" in sl
            ):
                relevant.append(sentence)

        if relevant:

            return " ".join(
                relevant[:2]
            )

    # ======================================================
    # PASSWORD RESET
    # ======================================================

    if intent == "password_reset":

        if (
            "identity portal" in lower
            and "mfa" in lower
        ):

            # Extract the direct reset instruction,
            # not the unrelated password-complexity section.

            sentences = split_sentences(
                combined
            )

            relevant = []

            for sentence in sentences:

                sl = sentence.lower()

                if (
                    "identity portal" in sl
                    or (
                        "password recovery" in sl
                        and "mfa" in sl
                    )
                ):
                    relevant.append(sentence)

            if relevant:

                return " ".join(
                    relevant[:2]
                )

            return (
                "Use the identity portal to perform "
                "self-service password recovery and "
                "complete the required verified MFA verification."
            )

    # ======================================================
    # PASSWORD ROTATION
    # ======================================================

    if intent == "password_rotation":

        # IMPORTANT:
        # Prefer the normal corporate password rule.
        # Do NOT accidentally return the privileged
        # administrative 60-day rule.

        patterns = [

            r"corporate\s+passwords?"
            r".{0,80}?"
            r"expire\s+every\s+"
            r"(\d+)\s*"
            r"calendar\s+days",

            r"standard\s+corporate\s+passwords?"
            r".{0,100}?"
            r"(\d+)\s*"
            r"calendar\s+days",

            r"corporate\s+passwords?"
            r".{0,100}?"
            r"(\d+)\s*"
            r"days",
        ]

        for pattern in patterns:

            match = re.search(
                pattern,
                combined,
                re.IGNORECASE
            )

            if match:

                value = match.group(1)

                return (
                    "Corporate passwords expire every "
                    f"{value} calendar days."
                )

        # Direct fallback for the repository rule.

        if (
            "corporate passwords expire every 90" in lower
            or "90 calendar days" in lower
        ):

            return (
                "Corporate passwords expire every "
                "90 calendar days."
            )

    # ======================================================
    # TRAVEL REIMBURSEMENT
    # ======================================================

    if intent == "travel_reimbursement":

        sentences = split_sentences(
            combined
        )

        relevant = []

        for sentence in sentences:

            sl = sentence.lower()

            if any(
                term in sl
                for term in [
                    "reimbursement",
                    "reimburse",
                    "travel expense",
                    "travel expenses",
                    "allowable",
                    "documentation",
                    "receipt",
                    "authorization",
                    "emergency expenses",
                    "official business",
                    "reimbursement workflow",
                ]
            ):

                relevant.append(sentence)

        if relevant:

            # Remove duplicates.
            unique = []
            seen = set()

            for sentence in relevant:

                key = sentence.lower()

                if key in seen:
                    continue

                seen.add(key)
                unique.append(sentence)

            return " ".join(
                unique[:4]
            )

    # ======================================================
    # NO SPECIAL EXTRACTION
    # ======================================================

    return ""


# ==========================================================
# GENERIC SENTENCE SCORING
# ==========================================================

def sentence_score(
    question: str,
    sentence: str,
    evidence_score: float = 0.0
) -> float:

    q_words = question_keywords(
        question
    )

    if not q_words:
        return 0.0

    sentence_words = tokenize(
        sentence
    )

    overlap = (
        len(q_words & sentence_words)
        / len(q_words)
    )

    score = overlap * 0.55

    # Intent bonus.
    intent = question_intent(
        question
    )

    for term in INTENT_TERMS.get(
        intent,
        []
    ):

        if term.lower() in sentence.lower():
            score += 0.10

    # Retrieval score.
    try:

        retrieval = float(
            evidence_score
        )

    except (
        TypeError,
        ValueError
    ):

        retrieval = 0.0

    score += min(
        max(retrieval, 0.0) * 0.20,
        0.20
    )

    # Quantity compatibility.
    if question_type(question) == "quantity":

        if re.search(
            r"\b\d+(?:\.\d+)?\s*"
            r"(?:days?|weeks?|months?|years?|"
            r"hours?|minutes?|times?|"
            r"percent|%)\b",
            sentence,
            re.IGNORECASE
        ):

            score += 0.15

    # Procedure compatibility.
    elif question_type(question) == "procedure":

        if re.search(
            r"\b("
            r"must|should|required|"
            r"submit|report|contact|"
            r"request|approval|verify|"
            r"process|procedure|reset|"
            r"notify|apply|complete|"
            r"follow"
            r")\b",
            sentence,
            re.IGNORECASE
        ):

            score += 0.15

    # Permission compatibility.
    elif question_type(question) == "permission":

        if re.search(
            r"\b("
            r"allowed|permitted|eligible|"
            r"maximum|minimum|limit|"
            r"cannot|may|must|"
            r"prohibited|restricted|"
            r"required|consecutive"
            r")\b",
            sentence,
            re.IGNORECASE
        ):

            score += 0.15

    return score


# ==========================================================
# EVIDENCE SELECTION
# ==========================================================

def select_evidence(
    question: str,
    evidence_items: list[dict],
    limit: int = 6
) -> list[dict]:

    intent = question_intent(
        question
    )

    intent_terms = INTENT_TERMS.get(
        intent,
        []
    )

    scored = []

    for item in evidence_items:

        text = normalize(
            item.get(
                "text",
                ""
            )
        )

        if not text:
            continue

        text_lower = text.lower()

        score = sentence_score(
            question,
            text,
            item.get(
                "score",
                0.0
            )
        )

        # --------------------------------------------------
        # Strong intent boost
        #
        # This is important because the retriever may return
        # multiple related HR/security sections.
        # --------------------------------------------------

        intent_matches = sum(
            1
            for term in intent_terms
            if term.lower() in text_lower
        )

        score += min(
            intent_matches * 0.12,
            0.60
        )

        copied = dict(item)

        copied["evidence_score"] = score

        scored.append(
            copied
        )

    scored.sort(
        key=lambda item: item[
            "evidence_score"
        ],
        reverse=True
    )

    selected = []

    seen = set()

    for item in scored:

        text_key = normalize(
            item.get(
                "text",
                ""
            )
        ).lower()

        if not text_key:
            continue

        if text_key in seen:
            continue

        seen.add(text_key)

        selected.append(
            item
        )

        if len(selected) >= limit:
            break

    return selected


# ==========================================================
# RELEVANCE CHECK
# ==========================================================

def evidence_is_relevant(
    selected: list[dict],
    question: str
) -> bool:

    if not selected:
        return False

    intent = question_intent(
        question
    )

    # ------------------------------------------------------
    # Intent-specific direct evidence
    # ------------------------------------------------------

    if intent in INTENT_TERMS:

        terms = INTENT_TERMS[
            intent
        ]

        for item in selected[:4]:

            text = normalize(
                item.get(
                    "text",
                    ""
                )
            ).lower()

            if any(
                term.lower() in text
                for term in terms
            ):
                return True

    # ------------------------------------------------------
    # Generic lexical relevance
    # ------------------------------------------------------

    q_words = question_keywords(
        question
    )

    if not q_words:
        return False

    for item in selected[:3]:

        text_words = tokenize(
            item.get(
                "text",
                ""
            )
        )

        overlap = (
            len(q_words & text_words)
            / len(q_words)
        )

        if overlap >= 0.20:
            return True

    # ------------------------------------------------------
    # Strong retrieval score
    # ------------------------------------------------------

    best = float(
        selected[0].get(
            "evidence_score",
            0.0
        )
    )

    return best >= 0.30


# ==========================================================
# GENERIC FALLBACK ANSWER
# ==========================================================

def generic_answer(
    question: str,
    selected: list[dict]
) -> str:

    candidates = []

    for item in selected:

        text = normalize(
            item.get(
                "text",
                ""
            )
        )

        if not text:
            continue

        base = float(
            item.get(
                "evidence_score",
                0.0
            )
        )

        for sentence in split_sentences(
            text
        ):

            # PDF extraction sometimes flattens section headings into the
            # following sentence (for example, "...Mandatory Fields Employees
            # must..."). Drop a title-cased heading when a complete sentence
            # clearly starts immediately after it.
            sentence_start = re.search(
                r"\b(?:Employees?|Finance|Managers?|Users?|The company|The employee|All employees)\s+(?:must|should|may|can|will|are|have|is)\b",
                sentence,
            )
            if sentence_start and sentence_start.start() > 0 and sentence[:sentence_start.start()].strip().istitle():
                sentence = sentence[sentence_start.start():]

            score = sentence_score(
                question,
                sentence,
                base
            )

            if score < 0.15:
                continue

            candidates.append(
                (
                    score,
                    sentence
                )
            )

    candidates.sort(
        key=lambda x: x[0],
        reverse=True
    )

    result = []
    seen = set()

    for _, sentence in candidates:

        key = sentence.lower()

        if key in seen:
            continue

        seen.add(key)
        result.append(sentence)

        if len(result) >= 2:
            break

    return " ".join(result)


# ==========================================================
# SOURCE CLEANING
# ==========================================================

def clean_sources(
    sources: list[dict]
) -> list[dict]:

    if not sources:
        return []

    cleaned = []
    seen = set()

    for source in sources:

        if not isinstance(
            source,
            dict
        ):
            continue

        document_id = source.get(
            "document_id",
            source.get(
                "id",
                ""
            )
        )

        version = source.get(
            "version",
            ""
        )

        title = source.get(
            "title",
            ""
        )

        key = (
            str(document_id).lower(),
            str(version).lower(),
            str(title).lower()
        )

        if key in seen:
            continue

        seen.add(key)

        cleaned.append(
            source
        )

    return cleaned


# ==========================================================
# GENERATE LOCAL ANSWER
# ==========================================================

def generate_local_answer(
    question: str,
    top_k: int = 5,
    retrieval_query: str | None = None,
):

    question = normalize(
        question
    )

    if not question:

        return {
            "answer": "Please provide a question.",
            "sources": []
        }

    # ------------------------------------------------------
    # Retrieve knowledge
    # ------------------------------------------------------

    try:

        rag_data = build_context(
            retrieval_query or question,
            top_k=top_k
        )

    except Exception as exc:

        print(
            "RAG retrieval error:",
            exc
        )

        return {
            "answer": (
                "I could not retrieve information "
                "from the KnowledgeOS knowledge repository."
            ),
            "sources": []
        }

    context = normalize(
        rag_data.get(
            "context",
            ""
        )
    )

    evidence_items = rag_data.get(
        "results",
        []
    )

    sources = rag_data.get(
        "sources",
        []
    )

    # ------------------------------------------------------
    # No knowledge
    # ------------------------------------------------------

    if (
        not context
        or not evidence_items
    ):

        return {
            "answer": (
                "I could not find a specific answer "
                "to this question in the KnowledgeOS "
                "knowledge repository."
            ),
            "sources": []
        }

    # ------------------------------------------------------
    # Select strongest evidence
    # ------------------------------------------------------

    selected = select_evidence(
        question,
        evidence_items,
        limit=6
    )

    if question_intent(question) == "document_classifications":
        category_evidence = [
            item for item in evidence_items
            if any(label in normalize(item.get("text", "")).lower() for label in (
                "public:", "internal use only:", "restricted / confidential:",
            ))
        ]
        if category_evidence:
            selected = category_evidence

    # Keep metadata catalogs out of the answer context while preserving the
    # original records separately for source attribution and display.
    answer_evidence = []
    for item in selected:
        cleaned_text = strip_non_answer_sections(item.get("text", ""))
        if cleaned_text:
            answer_evidence.append({**item, "text": cleaned_text})

    # ------------------------------------------------------
    # Relevance gate
    # ------------------------------------------------------

    if not evidence_is_relevant(
        answer_evidence,
        question
    ):

        return {
            "answer": (
                "I could not find a specific answer "
                "to this question in the KnowledgeOS "
                "knowledge repository."
            ),
            "sources": []
        }

    # ------------------------------------------------------
    # IMPORTANT:
    #
    # Try intent-aware extraction FIRST.
    #
    # Generic sentence ranking is only the fallback.
    # ------------------------------------------------------

    # Ground generation in the retrieved excerpts. Keep the deterministic
    # extractive path as an offline fallback when no model is reachable.
    evidence_context = "\n\n".join(
        f"[{index}] {normalize(item.get('text', ''))}"
        for index, item in enumerate(answer_evidence, 1)
    )
    answer = ""
    answer_provider = "extractive-fallback"
    if question_intent(question) == "document_classifications":
        answer = extract_answer(question, answer_evidence)
        answer_provider = "extractive-structured"
    else:
        try:
            answer, answer_provider = generate_with_fallback(
                "You are KnowledgeOS, an enterprise policy assistant. Answer the user's question "
                "using only the supplied evidence. Answer every part of the question. If asked for a "
                "list or set of categories, include every item stated in the relevant evidence. Cite "
                "evidence inline as [1], [2]. If the evidence does not answer the question, say so "
                "clearly. Distinguish versions and dates when they matter. Never invent policy details. "
                "Keep the answer concise and direct.",
                f"Question: {question}\n\nEvidence excerpts:\n{evidence_context}",
            )
        except Exception:
            pass

    # Deterministic extraction is retained for environments without a running
    # local model and as a final guard if model output is empty.
    if not normalize(answer):
        answer = extract_answer(question, answer_evidence)

    # ------------------------------------------------------
    # Generic fallback
    # ------------------------------------------------------

    if not answer:

        answer = generic_answer(
            question,
            answer_evidence
        )

    answer = strip_non_answer_sections(answer)

    # ------------------------------------------------------
    # Final safety check
    # ------------------------------------------------------

    if not answer:

        return {
            "answer": (
                "I could not find a specific answer "
                "to this question in the KnowledgeOS "
                "knowledge repository."
            ),
            "sources": []
        }

    # ------------------------------------------------------
    # Clean sources
    # ------------------------------------------------------

    # Attribute the response only to excerpts passed to the answer generator.
    selected_sources = []
    answer_lower = normalize(answer).lower()
    answer_words = tokenize(answer_lower)
    query_words = question_keywords(question)
    citations = {int(value) for value in re.findall(r"\[(\d+)\]", answer)}
    for position, item in enumerate(answer_evidence, 1):
        source_file = item.get("source_file") or item.get("file")
        document_id = item.get("document_id")
        excerpt_words = tokenize(item.get("text", ""))
        answer_overlap = len(answer_words & excerpt_words) / max(len(answer_words), 1)
        title_words = tokenize(item.get("title") or item.get("source") or "")
        title_match = len(query_words & title_words) / max(len(query_words), 1)
        answer_title_match = len(answer_words & title_words) / max(len(title_words), 1)
        attribution = answer_overlap + (0.5 * title_match) + (0.35 * answer_title_match) + (2 if position in citations else 0)
        selected_sources.append({
            "document_id": document_id,
            "title": item.get("title") or item.get("source"),
            "department": item.get("department"),
            "file": source_file,
            "source_file": source_file,
            "version": item.get("version"),
            "status": item.get("status"),
            "effective_date": item.get("effective_date"),
            "review_date": item.get("review_date"),
            "score": round(float(item.get("source_rank_score", item.get("evidence_score", item.get("score", 0))) or 0), 4),
            "_answer_attribution": attribution,
        })
    selected_sources.sort(key=lambda source: source["_answer_attribution"], reverse=True)
    for source in selected_sources:
        source.pop("_answer_attribution", None)
    cleaned_sources = clean_sources(selected_sources)

    # ------------------------------------------------------
    # Final response
    # ------------------------------------------------------

    return {
        "answer": (
            "According to the KnowledgeOS "
            "knowledge repository:\n\n"
            + answer
        ),
        "sources": cleaned_sources,
        "answer_provider": answer_provider,
    }
