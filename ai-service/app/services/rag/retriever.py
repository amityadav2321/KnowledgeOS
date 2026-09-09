from pathlib import Path
import json
import re

import numpy as np

from app.services.rag.embeddings import generate_embedding


# ==========================================================
# VECTOR STORE
# ==========================================================

VECTOR_STORE_DIR = (
    Path(__file__).resolve().parents[3]
    / "vector_store"
)

EMBEDDINGS_FILE = VECTOR_STORE_DIR / "embeddings.npy"
METADATA_FILE = VECTOR_STORE_DIR / "metadata.json"


# ==========================================================
# STOP WORDS
# ==========================================================

STOP_WORDS = {
    "what", "when", "where", "which", "who", "why",
    "how", "many", "much", "long", "often",

    "can", "could", "should", "would", "may", "might",
    "does", "did", "do", "is", "are", "was", "were",
    "be", "been", "being",

    "have", "has", "had",
    "get", "gets", "got",
    "take", "takes", "took",

    "tell", "please", "me",
    "my", "your", "you",
    "our", "we", "they", "their",

    "it", "this", "that",
    "these", "those",

    "the", "a", "an",
    "to", "of", "for",
    "from", "with", "about",
    "and", "or", "in",
    "on", "at", "by", "as",
    "if", "than", "then",

    "next", "previous",
    "company", "policy"
}


# ==========================================================
# VECTOR STORE LOADING
# ==========================================================

def load_vector_store():
    """
    Load embeddings and metadata from the local vector store.
    """

    if not EMBEDDINGS_FILE.exists():
        raise FileNotFoundError(
            f"Embeddings file not found: {EMBEDDINGS_FILE}"
        )

    if not METADATA_FILE.exists():
        raise FileNotFoundError(
            f"Metadata file not found: {METADATA_FILE}"
        )

    embeddings = np.load(
        EMBEDDINGS_FILE
    )

    with open(
        METADATA_FILE,
        "r",
        encoding="utf-8"
    ) as file:
        metadata = json.load(file)

    # Support multiple metadata formats
    if isinstance(metadata, dict):

        if "chunks" in metadata:
            metadata = metadata["chunks"]

        elif "metadata" in metadata:
            metadata = metadata["metadata"]

        else:
            metadata = list(
                metadata.values()
            )

    if not isinstance(metadata, list):
        raise ValueError(
            "Metadata must contain a list of records."
        )

    if len(embeddings) != len(metadata):
        raise ValueError(
            "Number of embeddings does not match "
            "number of metadata records."
        )

    return embeddings, metadata


# ==========================================================
# TEXT NORMALIZATION
# ==========================================================

def normalize(text):
    """
    Normalize whitespace and safely convert text to string.
    """

    return re.sub(
        r"\s+",
        " ",
        str(text or "")
    ).strip()


def tokenize(text):
    """
    Return normalized word tokens.

    Only tokens with at least three characters
    are retained.
    """

    words = re.findall(
        r"\b[a-zA-Z0-9][a-zA-Z0-9_-]*\b",
        normalize(text).lower()
    )

    return {
        word
        for word in words
        if len(word) >= 3
    }


def query_keywords(query):
    """
    Return meaningful query keywords after
    removing common stop words.
    """

    return (
        tokenize(query)
        - STOP_WORDS
    )


# ==========================================================
# VERSION HANDLING
# ==========================================================

def version_number(version):
    """
    Convert versions such as:

        v3.0
        3.0
        V2.1

    into numeric values.

    Invalid versions return 0.0.
    """

    try:
        value = (
            str(version or "")
            .strip()
            .lower()
            .replace("v", "")
        )

        return float(value)

    except (
        ValueError,
        TypeError
    ):
        return 0.0


def get_eligible_versions(metadata):
    """
    Select the newest Active version of every document.

    If a document has no Active version,
    its newest available version is selected.

    Returns the Python object IDs of eligible
    metadata records.
    """

    documents = {}

    for item in metadata:

        document_id = item.get(
            "document_id"
        )

        if not document_id:
            continue

        documents.setdefault(
            document_id,
            []
        ).append(item)

    eligible_ids = set()

    for items in documents.values():

        active_items = [
            item
            for item in items
            if str(
                item.get("status", "")
            )
            .strip()
            .lower()
            == "active"
        ]

        candidates = (
            active_items
            if active_items
            else items
        )

        if not candidates:
            continue

        latest_version = max(
            version_number(
                item.get("version")
            )
            for item in candidates
        )

        for item in candidates:

            if (
                version_number(
                    item.get("version")
                )
                == latest_version
            ):
                eligible_ids.add(
                    id(item)
                )

    return eligible_ids


# ==========================================================
# SEARCHABLE CONTENT
# ==========================================================

def searchable_text(item):
    """
    Combine document text and useful metadata.

    This allows retrieval to match both the
    actual document content and metadata such as
    title, department, document type, and ID.
    """

    fields = [
        item.get("text", ""),
        item.get("title", ""),
        item.get("source", ""),
        item.get("department", ""),
        item.get("document_type", ""),
        item.get("document_id", ""),
    ]

    return normalize(
        " ".join(
            str(field)
            for field in fields
            if field is not None
        )
    ).lower()


# ==========================================================
# KEYWORD MATCHING
# ==========================================================

def keyword_score(query, item):
    """
    Calculate meaningful keyword overlap.

    Example:

        Query:
            casual leave carry forward

        Document:
            Casual Leave ... carry-forward

    receives a strong keyword score.
    """

    keywords = query_keywords(
        query
    )

    if not keywords:
        return 0.0

    words = tokenize(
        searchable_text(item)
    )

    overlap = (
        keywords & words
    )

    return len(overlap) / len(
        keywords
    )


# ==========================================================
# PHRASE MATCHING
# ==========================================================

def extract_phrases(text):
    """
    Extract meaningful two-word and
    three-word phrases.
    """

    words = re.findall(
        r"\b[a-zA-Z0-9][a-zA-Z0-9_-]*\b",
        normalize(text).lower()
    )

    phrases = []

    # ------------------------------------------------------
    # Two-word phrases
    # ------------------------------------------------------

    for i in range(
        len(words) - 1
    ):

        group = words[
            i:i + 2
        ]

        if all(
            word not in STOP_WORDS
            and len(word) >= 3
            for word in group
        ):

            phrases.append(
                " ".join(group)
            )

    # ------------------------------------------------------
    # Three-word phrases
    # ------------------------------------------------------

    for i in range(
        len(words) - 2
    ):

        group = words[
            i:i + 3
        ]

        if all(
            word not in STOP_WORDS
            and len(word) >= 3
            for word in group
        ):

            phrases.append(
                " ".join(group)
            )

    return phrases


def phrase_score(query, item):
    """
    Calculate generic phrase overlap.
    """

    phrases = extract_phrases(
        query
    )

    if not phrases:
        return 0.0

    text = searchable_text(
        item
    )

    matches = sum(
        1
        for phrase in phrases
        if phrase in text
    )

    return min(
        matches / len(phrases),
        1.0
    )


# ==========================================================
# EXACT MATCH
# ==========================================================

def exact_match_score(query, item):
    """
    Detect exact question and meaningful
    phrase matches.

    No domain-specific rules are used.
    """

    q = normalize(
        query
    ).lower()

    text = searchable_text(
        item
    )

    if not q or not text:
        return 0.0

    score = 0.0

    # ------------------------------------------------------
    # Full question match
    # ------------------------------------------------------

    if q in text:
        score += 0.60

    # ------------------------------------------------------
    # Meaningful phrase matches
    # ------------------------------------------------------

    phrases = extract_phrases(
        query
    )

    if phrases:

        matches = sum(
            1
            for phrase in phrases
            if phrase in text
        )

        score += min(
            (
                matches
                / len(phrases)
            ) * 0.40,
            0.40
        )

    return min(
        score,
        1.0
    )


# ==========================================================
# QUESTION TYPE
# ==========================================================

def question_type(query):
    """
    Identify the general type of question.

    Types:

        quantity
        procedure
        yes_no
        information
        general
        unknown
    """

    q = normalize(
        query
    ).lower()

    if not q:
        return "unknown"

    # ------------------------------------------------------
    # Quantity
    # ------------------------------------------------------

    if re.search(
        r"\bhow\s+(many|much|long|often)\b",
        q
    ):
        return "quantity"

    # ------------------------------------------------------
    # Procedure
    # ------------------------------------------------------

    if re.search(
        r"\b("
        r"how\s+do\s+i|"
        r"how\s+can\s+i|"
        r"what\s+should\s+i\s+do|"
        r"what\s+do\s+i\s+do|"
        r"what\s+is\s+the\s+process"
        r")\b",
        q
    ):
        return "procedure"

    # ------------------------------------------------------
    # Yes / No
    # ------------------------------------------------------

    if re.match(
        r"^\s*("
        r"can|could|may|might|is|are|was|were|"
        r"do|does|did|should|would|will|has|have|"
        r"must"
        r")\b",
        q
    ):
        return "yes_no"

    # ------------------------------------------------------
    # Information
    # ------------------------------------------------------

    if re.match(
        r"^\s*(what|which|who|where|when|why)\b",
        q
    ):
        return "information"

    return "general"


def detect_question_type_from_text(text):
    """
    Estimate the type of information contained
    in a document chunk.
    """

    value = normalize(
        text
    ).lower()

    # ------------------------------------------------------
    # Quantity evidence
    # ------------------------------------------------------

    if re.search(
        r"\b\d+(?:\.\d+)?\s*"
        r"(days?|weeks?|months?|years?|hours?|"
        r"minutes?|times?|percent|%)\b",
        value
    ):
        return "quantity"

    # ------------------------------------------------------
    # Procedure evidence
    # ------------------------------------------------------

    if re.search(
        r"\b("
        r"must|should|required|"
        r"procedure|process|steps?|"
        r"submit|complete|follow|"
        r"contact|request|apply|"
        r"reset|report|notify"
        r")\b",
        value
    ):
        return "procedure"

    # ------------------------------------------------------
    # Yes / No evidence
    # ------------------------------------------------------

    if re.search(
        r"\b("
        r"allowed|permitted|prohibited|"
        r"not allowed|cannot|"
        r"eligible|ineligible|"
        r"may be|may not"
        r")\b",
        value
    ):
        return "yes_no"

    return "general"


def question_type_score(query, item):
    """
    Compare the user's question type with
    the evidence type.
    """

    q_type = question_type(
        query
    )

    if q_type == "unknown":
        return 0.0

    text_type = (
        detect_question_type_from_text(
            searchable_text(item)
        )
    )

    if q_type == text_type:
        return 1.0

    if q_type in {
        "information",
        "general"
    }:
        return 0.5

    return 0.0


# ==========================================================
# FINAL SCORE
# ==========================================================

def calculate_score(
    query,
    item,
    semantic_score
):
    """
    Calculate final retrieval relevance.

    Weighting:

        Semantic similarity : 50%
        Keyword overlap     : 25%
        Phrase matching     : 10%
        Question type       : 10%
        Exact matching      : 5%
    """

    semantic = max(
        0.0,
        min(
            float(semantic_score),
            1.0
        )
    )

    keyword = keyword_score(
        query,
        item
    )

    phrase = phrase_score(
        query,
        item
    )

    qtype = question_type_score(
        query,
        item
    )

    exact = exact_match_score(
        query,
        item
    )

    score = (
        semantic * 0.50
        + keyword * 0.25
        + phrase * 0.10
        + qtype * 0.10
        + exact * 0.05
    )

    return {
        "score": float(score),
        "semantic_score": float(semantic),
        "keyword_score": float(keyword),
        "phrase_score": float(phrase),
        "question_type_score": float(qtype),
        "exact_match_score": float(exact),
    }


# ==========================================================
# RESULT DEDUPLICATION
# ==========================================================

def deduplicate_results(results):
    """
    Remove duplicate document chunks.

    The highest-scoring copy is retained.
    """

    unique = {}

    for result in results:

        document_id = result.get(
            "document_id",
            "Unknown"
        )

        version = result.get(
            "version",
            "Unknown"
        )

        text = normalize(
            result.get(
                "text",
                ""
            )
        )

        key = (
            document_id,
            version,
            text.lower()
        )

        if key not in unique:

            unique[key] = result

        elif (
            float(result.get("score", 0))
            > float(
                unique[key].get(
                    "score",
                    0
                )
            )
        ):

            unique[key] = result

    return list(
        unique.values()
    )


# ==========================================================
# SEARCH
# ==========================================================

def search(
    query: str,
    top_k: int = 5
):
    """
    Generic KnowledgeOS RAG retriever.

    Retrieval uses:

        1. Semantic similarity
        2. Keyword overlap
        3. Phrase matching
        4. Question type
        5. Exact matching
        6. Latest Active document version

    There are no question-specific hardcoded
    retrieval rules.
    """

    # ------------------------------------------------------
    # Validate query
    # ------------------------------------------------------

    if not query or not query.strip():
        return []

    # ------------------------------------------------------
    # Validate top_k
    # ------------------------------------------------------

    try:
        top_k = int(top_k)
    except (
        ValueError,
        TypeError
    ):
        top_k = 5

    if top_k <= 0:
        return []

    # ------------------------------------------------------
    # Load vector store
    # ------------------------------------------------------

    embeddings, metadata = (
        load_vector_store()
    )

    if not metadata:
        return []

    # ------------------------------------------------------
    # Select latest Active versions
    # ------------------------------------------------------

    eligible_ids = (
        get_eligible_versions(
            metadata
        )
    )

    # ------------------------------------------------------
    # Generate query embedding
    # ------------------------------------------------------

    query_vector = np.array(
        generate_embedding(
            query
        ),
        dtype=np.float32
    )

    # ------------------------------------------------------
    # Normalize query vector
    # ------------------------------------------------------

    query_norm = np.linalg.norm(
        query_vector
    )

    if query_norm > 0:

        query_vector = (
            query_vector
            / query_norm
        )

    # ------------------------------------------------------
    # Normalize stored embeddings
    # ------------------------------------------------------

    embedding_norms = np.linalg.norm(
        embeddings,
        axis=1,
        keepdims=True
    )

    safe_norms = np.where(
        embedding_norms == 0,
        1.0,
        embedding_norms
    )

    normalized_embeddings = (
        embeddings
        / safe_norms
    )

    # ------------------------------------------------------
    # Cosine similarity
    # ------------------------------------------------------

    semantic_scores = (
        normalized_embeddings
        @ query_vector
    )

    # ------------------------------------------------------
    # Score eligible chunks
    # ------------------------------------------------------

    results = []

    for index, item in enumerate(
        metadata
    ):

        # Ignore superseded versions
        if id(item) not in eligible_ids:
            continue

        semantic = float(
            semantic_scores[index]
        )

        score_data = calculate_score(
            query,
            item,
            semantic
        )

        result = dict(
            item
        )

        result.update(
            score_data
        )

        results.append(
            result
        )

    # ------------------------------------------------------
    # Remove duplicates
    # ------------------------------------------------------

    results = deduplicate_results(
        results
    )

    # ------------------------------------------------------
    # Sort by relevance
    # ------------------------------------------------------

    results.sort(
        key=lambda item: (
            float(
                item.get(
                    "score",
                    0
                )
            ),
            float(
                item.get(
                    "semantic_score",
                    0
                )
            )
        ),
        reverse=True
    )
    

    # ------------------------------------------------------
    # Return top K
    # ------------------------------------------------------

    return results[:top_k]