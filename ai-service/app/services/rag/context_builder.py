import re

from app.services.rag.retriever import search


# ==========================================================
# TEXT HELPERS
# ==========================================================

def normalize(text):
    """
    Normalize whitespace while preserving the actual content.
    """
    return re.sub(
        r"\s+",
        " ",
        str(text or "")
    ).strip()


def tokenize(text):
    """
    Convert text into normalized tokens.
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
    "what", "when", "where", "which",
    "who", "why", "how", "many", "much",
    "can", "could", "should", "would",
    "does", "did", "do", "is", "are",
    "was", "were", "be", "been",
    "have", "has", "had",
    "get", "gets", "got",
    "take", "takes", "took",
    "tell", "please", "me",
    "my", "your", "our", "their",
    "you", "we", "they",
    "it", "this", "that",
    "these", "those",
    "the", "a", "an",
    "to", "of", "for",
    "from", "with", "about",
    "and", "or", "in", "on",
    "at", "by", "as",
    "if", "than", "then",
    "next", "year"
}


# ==========================================================
# QUESTION KEYWORDS
# ==========================================================

def question_keywords(question):
    """
    Extract meaningful words from the question.
    """

    return {
        word
        for word in tokenize(question)
        if word not in STOP_WORDS
    }


# ==========================================================
# EVIDENCE SPLITTING
# ==========================================================

def split_evidence(text):
    """
    Split retrieved chunks into useful evidence pieces.

    The function preserves:
        - normal sentences
        - policy table rows
        - numbered rules
        - short bullet points

    Very large lines are split into sentences.
    """

    text = str(text or "").strip()

    if not text:
        return []

    raw_lines = text.splitlines()

    evidence = []

    for raw_line in raw_lines:

        line = normalize(raw_line)

        if len(line) < 3:
            continue

        # --------------------------------------------------
        # Very large extracted PDF lines
        # --------------------------------------------------

        if len(line) > 700:

            parts = re.split(
                r"(?<=[.!?])\s+",
                line
            )

            for part in parts:

                part = normalize(part)

                if len(part) >= 3:
                    evidence.append(part)

        else:

            evidence.append(line)

    # ------------------------------------------------------
    # If PDF extraction produced one giant line
    # ------------------------------------------------------

    if len(evidence) <= 1:

        evidence = [
            normalize(part)
            for part in re.split(
                r"(?<=[.!?])\s+",
                text
            )
            if len(normalize(part)) >= 3
        ]

    return evidence


# ==========================================================
# EVIDENCE RELEVANCE
# ==========================================================

def evidence_relevance(question, text):
    """
    Calculate lightweight lexical relevance between the
    question and an individual evidence piece.

    This is intentionally generic.

    It does NOT contain:
        - leave rules
        - password rules
        - HR rules
        - finance rules
        - security rules

    It simply checks whether meaningful question words
    occur in the evidence.
    """

    question_words = question_keywords(
        question
    )

    text_words = tokenize(
        text
    )

    if not question_words:
        return 0.0

    overlap = (
        question_words & text_words
    )

    return len(overlap) / len(
        question_words
    )


# ==========================================================
# PHRASE RELEVANCE
# ==========================================================

def phrase_relevance(question, text):
    """
    Give additional weight when meaningful two-word
    phrases from the question occur in the evidence.
    """

    question_words = [
        word
        for word in re.findall(
            r"\b[a-zA-Z0-9][a-zA-Z0-9_-]*\b",
            normalize(question).lower()
        )
        if word not in STOP_WORDS
    ]

    if len(question_words) < 2:
        return 0.0

    text_lower = normalize(
        text
    ).lower()

    phrases = []

    for index in range(
        len(question_words) - 1
    ):

        first = question_words[index]
        second = question_words[index + 1]

        if (
            len(first) >= 3
            and len(second) >= 3
        ):
            phrases.append(
                f"{first} {second}"
            )

    if not phrases:
        return 0.0

    matches = sum(
        1
        for phrase in phrases
        if phrase in text_lower
    )

    return matches / len(
        phrases
    )


# ==========================================================
# FINAL EVIDENCE SCORE
# ==========================================================

def evidence_score(question, text, parent_score):
    """
    Combine:
        - lexical relevance
        - phrase relevance
        - original retriever score

    The original semantic retrieval score remains important,
    while sentence-level filtering removes unrelated content.
    """

    lexical = evidence_relevance(
        question,
        text
    )
    phrase = phrase_relevance(
        question,
        text
    )

    semantic = max(
        0.0,
        min(float(parent_score), 1.0)
    )

    return lexical * 0.55 + phrase * 0.20 + semantic * 0.25


def source_rank_score(question, item, evidence_value):
    """Fuse chunk retrieval and sentence relevance with bounded metadata signals."""
    query = normalize(question).lower()
    text = normalize(item.get("text", "")).lower()
    rank = 0.65 * float(item.get("score", 0)) + 0.35 * evidence_value
    document_type = normalize(item.get("document_type", "")).lower()

    # Authority is query-dependent: rules and entitlements lean toward
    # policies; explicit process/procedure queries can still favor an SOP.
    rule_intent = bool(re.search(
        r"\b(policy|rule|entitlement|benefit|allowance|leave|how many|how much|eligible|entitled)\b",
        query,
    ))
    procedure_intent = bool(re.search(
        r"\b(process|procedure|steps?|workflow|probation|confirmation|how do i|how can i)\b",
        query,
    ))
    if rule_intent and not procedure_intent and "policy" in document_type:
        rank += 0.07
    elif procedure_intent and "sop" in document_type:
        rank += 0.05

    # An explicitly scoped passage should not answer a broader question
    # unless that scope is also present in the question.
    scope_markers = ("probation", "probationary", "contractor", "intern", "temporary")
    for marker in scope_markers:
        if marker in text and marker not in query:
            rank -= 0.06
            break

    if normalize(item.get("status", "")).lower() == "active":
        rank += 0.015
    return max(0.0, rank)

# ==========================================================
# RESULT DEDUPLICATION
# ==========================================================

def deduplicate_results(results):
    """
    Remove duplicate retrieved chunks.
    """

    unique = []
    seen = set()

    for result in results:

        text = normalize(
            result.get(
                "text",
                ""
            )
        )

        key = (
            result.get(
                "document_id",
                "Unknown"
            ),
            result.get(
                "version",
                "Unknown"
            ),
            text.lower()
        )

        if key in seen:
            continue

        seen.add(key)
        unique.append(result)

    return unique


# ==========================================================
# EVIDENCE DEDUPLICATION
# ==========================================================

def deduplicate_evidence(evidence):
    """
    Remove identical evidence sentences while keeping
    the highest relevance score.
    """

    unique = {}

    for item in evidence:

        text_key = normalize(
            item.get(
                "text",
                ""
            )
        ).lower()

        if not text_key:
            continue

        existing = unique.get(
            text_key
        )

        if (
            existing is None
            or item["evidence_score"]
            > existing["evidence_score"]
        ):
            unique[text_key] = item

    return list(
        unique.values()
    )


# ==========================================================
# BUILD CONTEXT
# ==========================================================

def build_context(
    question: str,
    top_k: int = 5
):
    """
    Build a clean, focused RAG context.

    Pipeline:

        Question
           ↓
        Retriever
           ↓
        Top document chunks
           ↓
        Split into evidence pieces
           ↓
        Sentence-level relevance scoring
           ↓
        Remove unrelated evidence
           ↓
        Build final context
    """

    question = normalize(
        question
    )

    if not question:

        return {
            "question": "",
            "context": "",
            "sources": [],
            "results": []
        }

    # ======================================================
    # RETRIEVAL
    # ======================================================

    results = search(
        question,
        top_k=top_k
    )

    if not results:

        return {
            "question": question,
            "context": "",
            "sources": [],
            "results": []
        }

    # ======================================================
    # REMOVE DUPLICATE DOCUMENT CHUNKS
    # ======================================================

    results = deduplicate_results(
        results
    )

    # ======================================================
    # BUILD DOCUMENT METADATA
    # ======================================================

    context_items = []

    for result in results:

        text = normalize(
            result.get(
                "text",
                ""
            )
        )

        if not text:
            continue

        context_items.append({

            "document_id": result.get(
                "document_id",
                "Unknown"
            ),

            "title": (
                result.get("title")
                or result.get("source")
                or "Unknown Document"
            ),

            "department": result.get(
                "department",
                "Unknown"
            ),

            "file": result.get("file") or result.get("source_file"),

            "version": result.get(
                "version",
                "Unknown"
            ),

            "status": result.get(
                "status",
                "Unknown"
            ),

            "effective_date": result.get(
                "effective_date",
                "Unknown"
            ),

            "document_type": result.get("document_type", ""),

            "text": text,

            "score": float(
                result.get(
                    "score",
                    0
                )
            )
        })

    # ======================================================
    # SPLIT INTO EVIDENCE
    # ======================================================

    evidence_items = []

    for source_index, item in enumerate(
        context_items,
        start=1
    ):

        pieces = split_evidence(
            item["text"]
        )

        for piece_index, piece in enumerate(
            pieces,
            start=1
        ):

            score = evidence_score(
                question,
                piece,
                item["score"]
            )

            # Classification questions usually ask for a complete set, while
            # each bullet may have little lexical overlap with the question.
            # Keep every explicit category bullet as evidence so generation
            # cannot silently omit the low-overlap members of that set.
            if "classif" in question.lower() or "confidentiality" in question.lower():
                piece_lower = piece.lower()
                if any(label in piece_lower for label in (
                    "public:", "internal use only:", "restricted / confidential:",
                )):
                    score = max(score, 2.0)

            evidence_items.append({

                "source_index": source_index,

                "piece_index": piece_index,

                "document_id": item[
                    "document_id"
                ],

                "title": item[
                    "title"
                ],

                "department": item[
                    "department"
                ],

                "file": item.get("file") or item.get("source_file"),

                "version": item[
                    "version"
                ],

                "status": item[
                    "status"
                ],

                "effective_date": item[
                    "effective_date"
                ],

                "document_type": item.get("document_type", ""),

                "text": piece,

                "score": item[
                    "score"
                ],

                "evidence_score": score
            })

    # ======================================================
    # REMOVE VERY WEAK EVIDENCE
    # ======================================================

    relevant_evidence = [
        item
        for item in evidence_items
        if item["evidence_score"] >= 0.20
    ]

    # ======================================================
    # FALLBACK
    #
    # If lexical filtering removes everything but the
    # retriever itself found useful documents, retain the
    # strongest evidence rather than returning nothing.
    # ======================================================

    if not relevant_evidence:

        relevant_evidence = sorted(
            evidence_items,
            key=lambda item:
                item["evidence_score"],
            reverse=True
        )[:3]

    # ======================================================
    # DEDUPLICATE EVIDENCE
    # ======================================================

    relevant_evidence = deduplicate_evidence(
        relevant_evidence
    )

    for item in relevant_evidence:
        item["source_rank_score"] = source_rank_score(
            question, item, item["evidence_score"]
        )

    # ======================================================
    # SORT BY EVIDENCE RELEVANCE
    # ======================================================

    relevant_evidence.sort(
        key=lambda item: (item["source_rank_score"], item["evidence_score"]),
        reverse=True,
    )

    # ======================================================
    # LIMIT CONTEXT SIZE
    # ======================================================

    # Keep the context focused.
    relevant_evidence = relevant_evidence[:12]

    # ======================================================
    # FORMAT CONTEXT
    # ======================================================

    formatted_parts = []

    for number, item in enumerate(
        relevant_evidence,
        start=1
    ):

        formatted_parts.append(
            f"""
EVIDENCE {number}
Document ID: {item["document_id"]}
Title: {item["title"]}
Department: {item["department"]}
Version: {item["version"]}
Status: {item["status"]}
Effective Date: {item["effective_date"]}
Relevance Score: {item["evidence_score"]:.4f}

Content:
{item["text"]}
""".strip()
        )

    context = "\n\n".join(
        formatted_parts
    )

    # ======================================================
    # BUILD SOURCES
    # ======================================================

    source_map = {}
    for item in relevant_evidence:
        key = (item["document_id"], item["version"])
        candidate = {

            "document_id": item[
                "document_id"
            ],

            "title": item[
                "title"
            ],

            "department": item[
                "department"
            ],

            "file": item.get("file") or item.get("source_file"),

            "version": item[
                "version"
            ],

            "status": item[
                "status"
            ],

            "effective_date": item[
                "effective_date"
            ],

            "score": round(item["source_rank_score"], 4),
        }
        if key not in source_map or candidate["score"] > source_map[key]["score"]:
            source_map[key] = candidate

    sources = sorted(source_map.values(), key=lambda source: source["score"], reverse=True)

    # ======================================================
    # FINAL RESULT
    # ======================================================

    return {

        "question": question,

        "context": context,

        "sources": sources,

        "results": relevant_evidence
    }
