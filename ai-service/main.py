"""
KnowledgeOS AI Service
Local, retrieval-only document assistant.
No external LLM and no invented answers.
"""

from app.api.knowledge_api import router as knowledge_router
from app.api.intelligence_api import router as intelligence_router
from app.services.ingestion_pipeline import ingest_document

from pathlib import Path
from collections import Counter
from math import log, sqrt
import re

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


# =========================================================
# APP
# =========================================================

app = FastAPI(title="KnowledgeOS Local Semantic Search")

app.include_router(knowledge_router)
app.include_router(intelligence_router)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_methods=["*"],
    allow_headers=["*"],
    allow_credentials=False
)


# =========================================================
# DOCUMENT ROOT
# =========================================================

ROOT = (
    Path(__file__).resolve().parents[1]
    / "data"
    / "documents"
)


chunks = []
idf = {}


# =========================================================
# SYNONYMS
# =========================================================

SYNONYMS = {
    "leave": [
        "absence",
        "holiday",
        "sick",
        "casual",
        "annual",
        "medical",
        "timeoff"
    ],

    "sick": [
        "ill",
        "illness",
        "health",
        "medical"
    ],

    "laptop": [
        "device",
        "computer",
        "hardware",
        "asset",
        "equipment"
    ],

    "vpn": [
        "remote",
        "network",
        "connection",
        "access",
        "client"
    ],

    "password": [
        "credential",
        "authentication",
        "login",
        "account"
    ],

    "security": [
        "incident",
        "breach",
        "cyber",
        "phishing",
        "information"
    ],

    "reimbursement": [
        "expense",
        "claim",
        "receipt",
        "travel",
        "payment"
    ],

    "report": [
        "notify",
        "escalate",
        "inform",
        "submit"
    ],

    "manager": [
        "supervisor",
        "approval",
        "approver",
        "review"
    ],

    "work": [
        "employment",
        "employee",
        "workplace",
        "office",
        "remote"
    ],

    "policy": [
        "procedure",
        "guideline",
        "rule",
        "sop"
    ]
}


# =========================================================
# TOKENIZATION
# =========================================================

def tokens(text):
    return re.findall(
        r"[a-z]{2,}",
        text.lower()
    )


def expand(words):
    expanded = list(words)

    for word in words:
        for key, values in SYNONYMS.items():

            if word == key or word in values:
                expanded.extend(
                    [key, *values]
                )

    return expanded


# =========================================================
# FEATURE EXTRACTION
# =========================================================

def features(text, query=False):

    words = (
        expand(tokens(text))
        if query
        else tokens(text)
    )

    if query and any(
        word in words
        for word in [
            "how",
            "what",
            "must",
            "should",
            "do"
        ]
    ):
        words.extend(
            [
                "procedure",
                "steps",
                "report",
                "notify"
            ]
        )

    if query and "many" in words:
        words.extend(
            [
                "entitlement",
                "allowed",
                "days",
                "annual"
            ]
        )

    return Counter(
        words
        + [
            " ".join(words[i:i + 2])
            for i in range(
                len(words) - 1
            )
        ]
        + [
            "#" + word[:5]
            for word in words
            if len(word) > 4
        ]
    )


# =========================================================
# INDEX DOCUMENTS
# =========================================================

def index_documents():

    global chunks
    global idf

    chunks = []

    pdf_files = list(
        ROOT.rglob("*.pdf")
    )

    for pdf in pdf_files:

        try:

            result = ingest_document(pdf)

            document = result["document"]

            for chunk in result["chunks"]:

                searchable_text = " ".join(
                    [
                        chunk["text"],
                        document.get("title") or "",
                        document.get("department") or "",
                        document.get("document_type") or "",
                        document.get("document_id") or "",
                    ]
                )

                chunks.append(
                    {
                        "text": chunk["text"],

                        "source": (
                            document.get("title")
                            or pdf.stem
                        ),

                        "file": pdf.name,

                        "department": (
                            document.get("department")
                        ),

                        "document_type": (
                            document.get("document_type")
                        ),

                        "document_id": (
                            document.get("document_id")
                        ),

                        "version": (
                            document.get("version")
                        ),

                        "status": (
                            document.get("status")
                        ),

                        "effective_date": (
                            document.get("effective_date")
                        ),

                        "review_date": (
                            document.get("review_date")
                        ),

                        "terms": features(
                            searchable_text
                        ),
                    }
                )

        except Exception as error:

            print(
                f"Skipped {pdf.name}: {error}"
            )

    frequencies = Counter()

    for chunk in chunks:

        frequencies.update(
            chunk["terms"].keys()
        )

    total = max(
        len(chunks),
        1
    )

    idf = {
        term: (
            log(
                (total + 1)
                / (count + 1)
            )
            + 1
        )
        for term, count in frequencies.items()
    }

    print(
        f"Indexed {len(chunks)} chunks from "
        f"{len(pdf_files)} PDFs"
    )


# =========================================================
# COSINE SIMILARITY
# =========================================================

def cosine(query, document):

    dot = sum(
        query[term]
        * document.get(term, 0)
        * idf.get(term, 1) ** 2
        for term in query
    )

    query_norm = sqrt(
        sum(
            (
                count
                * idf.get(term, 1)
            ) ** 2
            for term, count in query.items()
        )
    )

    document_norm = sqrt(
        sum(
            (
                count
                * idf.get(term, 1)
            ) ** 2
            for term, count in document.items()
        )
    )

    if not query_norm or not document_norm:
        return 0

    return dot / (
        query_norm
        * document_norm
    )


# =========================================================
# QUESTION TYPE DETECTION
# =========================================================

def question_type(question):

    lower = question.lower()

    if any(
        phrase in lower
        for phrase in [
            "carry forward",
            "carried forward",
            "carry-forward",
            "next year",
            "lapse",
            "laps"
        ]
    ):
        return "carry_forward"

    if any(
        word in lower
        for word in [
            "how many",
            "how much",
            "quota",
            "entitlement",
            "days"
        ]
    ):
        return "quota"

    if any(
        word in lower
        for word in [
            "how do i",
            "how can i",
            "what is the process",
            "what are the steps",
            "procedure",
            "apply",
            "request"
        ]
    ):
        return "procedure"

    if any(
        word in lower
        for word in [
            "report",
            "notify",
            "escalate",
            "raise"
        ]
    ):
        return "report"

    if any(
        word in lower
        for word in [
            "access",
            "login",
            "connect",
            "vpn"
        ]
    ):
        return "access"

    return "general"


# =========================================================
# ANSWER EXTRACTION
# =========================================================

def extract_answer(text, question):

    lower = question.lower()

    qtype = question_type(
        question
    )

    # -----------------------------------------------------
    # CASUAL LEAVE
    # -----------------------------------------------------

    if "casual" in lower:

        if qtype == "carry_forward":

            match = re.search(
                r"Casual Leave\s*\(CL\)"
                r"\s*\d+\s*Days"
                r".*?"
                r"0\s*days\s*\("
                r"Lapses\s*March\s*31"
                r"\)",
                text,
                re.I | re.S
            )

            if match:

                return (
                    "No. Casual Leave cannot be "
                    "carried forward to the next year. "
                    "Unused Casual Leave lapses on "
                    "March 31."
                )

        quota_match = re.search(
            r"Casual Leave\s*\(CL\)"
            r"\s*(\d+)\s*Days",
            text,
            re.I
        )

        if quota_match:

            return (
                f"Casual Leave entitlement is "
                f"{quota_match.group(1)} days "
                f"per fiscal year."
            )

    # -----------------------------------------------------
    # ANNUAL PRIVILEGE LEAVE
    # -----------------------------------------------------

    if (
        "annual privilege" in lower
        or re.search(
            r"\bAPL\b",
            question,
            re.I
        )
    ):

        if qtype == "carry_forward":

            carry_match = re.search(
                r"Annual Privilege Leave\s*\(APL\)"
                r".*?"
                r"Up to\s+(\d+)\s*days",
                text,
                re.I | re.S
            )

            if carry_match:

                return (
                    "Up to "
                    f"{carry_match.group(1)} "
                    "unutilized Annual Privilege Leave "
                    "days can be carried forward on "
                    "March 31."
                )

        quota_match = re.search(
            r"Annual Privilege Leave\s*\(APL\)"
            r"\s*(\d+)\s*Days",
            text,
            re.I
        )

        if quota_match:

            return (
                "Annual Privilege Leave (APL) "
                f"entitlement is "
                f"{quota_match.group(1)} days "
                "per fiscal year."
            )

    # -----------------------------------------------------
    # SICK / MEDICAL LEAVE
    # -----------------------------------------------------

    if any(
        word in lower
        for word in [
            "sick",
            "medical",
            "ill",
            "certificate"
        ]
    ):

        # -------------------------------------------------
        # MEDICAL CERTIFICATE RULE
        # -------------------------------------------------

        if any(
            phrase in lower
            for phrase in [
                "medical certificate",
                "certificate",
                "doctor certificate",
                "practitioner certificate"
            ]
        ):

            certificate_match = re.search(
            r"Any continuous medical absence"
            r".*?"
            r"2\s+or\s+more\s+consecutive\s+working\s+days"
            r".*?"
            r"valid practitioner certificate"
            r".*?"
            r"upon return",
            text,
            re.I | re.S
        )

            if certificate_match:

                return (
                    "A medical certificate is required "
                    "when a continuous medical absence "
                    "extends to 2 or more consecutive "
                    "working days. A valid practitioner "
                    "certificate must be provided upon return."
                )

        # -------------------------------------------------
        # SML QUOTA
        # -------------------------------------------------

        quota_match = re.search(
        r"Sick\s*&\s*Medical Leave\s*\(SML\)"
        r"\s*(\d+)\s*Days",
        text,
        re.I
    )

        if quota_match:

            if qtype == "carry_forward":

                carry_match = re.search(
                r"Sick\s*&\s*Medical Leave\s*\(SML\)"
                r"\s*\d+\s*Days"
                r".*?"
                r"(?:Up to\s+)?(\d+)"
                r"\s*days\s+cumulative",
                text,
                re.I | re.S
            )

                if carry_match:

                    return (
                        "Sick & Medical Leave has a "
                        "cumulative limit of "
                        f"{carry_match.group(1)} days."
                    )

            return (
                "Sick & Medical Leave (SML) "
                f"entitlement is "
                f"{quota_match.group(1)} days "
                "per fiscal year."
            )

    # -----------------------------------------------------
    # GENERAL SENTENCE EXTRACTION
    # -----------------------------------------------------

    sentences = re.split(
        r"(?<=[.!?])\s+",
        text
    )

    query_words = {
        word
        for word in tokens(question)
        if word not in {
            "how",
            "what",
            "where",
            "when",
            "why",
            "should",
            "would",
            "could",
            "can",
            "do",
            "does",
            "did",
            "is",
            "are",
            "the",
            "a",
            "an",
            "i",
            "me",
            "my",
            "to",
            "for",
            "of",
            "it"
        }
    }

    expanded_words = set(
        expand(query_words)
    )

    action_words = {
        "report": {
            "report",
            "notify",
            "submit",
            "raise",
            "escalate",
            "contact",
            "log",
            "portal",
            "ticket"
        },

        "request": {
            "request",
            "apply",
            "submit",
            "approval",
            "approve"
        },

        "access": {
            "access",
            "connect",
            "login",
            "authenticate",
            "credentials"
        },

        "claim": {
            "claim",
            "submit",
            "reimburse",
            "reimbursement",
            "expense"
        },

        "procedure": {
            "follow",
            "steps",
            "procedure",
            "process",
            "submit",
            "contact",
            "report",
            "notify"
        }
    }

    question_actions = set()

    if any(
        word in lower
        for word in [
            "report",
            "notify",
            "raise",
            "escalate"
        ]
    ):
        question_actions.update(
            action_words["report"]
        )

    if any(
        word in lower
        for word in [
            "request",
            "apply",
            "approval"
        ]
    ):
        question_actions.update(
            action_words["request"]
        )

    if any(
        word in lower
        for word in [
            "access",
            "connect",
            "login"
        ]
    ):
        question_actions.update(
            action_words["access"]
        )

    if any(
        word in lower
        for word in [
            "claim",
            "reimbursement",
            "expense"
        ]
    ):
        question_actions.update(
            action_words["claim"]
        )

    if any(
        word in lower
        for word in [
            "how",
            "what",
            "where",
            "when",
            "should",
            "do"
        ]
    ):
        question_actions.update(
            action_words["procedure"]
        )

    scored_sentences = []

    for sentence in sentences:

        sentence_words = set(
            tokens(sentence)
        )

        if len(sentence_words) < 5:
            continue

        direct_matches = len(
            query_words.intersection(
                sentence_words
            )
        )

        expanded_matches = len(
            expanded_words.intersection(
                sentence_words
            )
        )

        action_matches = len(
            question_actions.intersection(
                sentence_words
            )
        )

        score = (
            direct_matches * 5
            + expanded_matches
            + action_matches * 2
        )

        scored_sentences.append(
            (
                score,
                direct_matches,
                action_matches,
                sentence
            )
        )

    if not scored_sentences:

        return (
            "I could not find a specific answer "
            "in the available documents."
        )

    scored_sentences.sort(
        reverse=True,
        key=lambda item: (
            item[0],
            item[1],
            item[2]
        )
    )

    answer = (
        scored_sentences[0][3]
        .strip()
    )

    if len(answer) > 430:

        answer = (
            answer[:430]
            + "..."
        )

    return answer


# =========================================================
# QUERY MODEL
# =========================================================

class Query(BaseModel):
    question: str


# =========================================================
# STARTUP
# =========================================================

@app.on_event("startup")
def startup():

    index_documents()


# =========================================================
# HEALTH
# =========================================================

@app.get("/health")
def health():

    return {
        "status": "ok",

        "indexed_chunks": len(
            chunks
        ),

        "documents": len(
            set(
                chunk["file"]
                for chunk in chunks
            )
        )
    }


# =========================================================
# SEARCH
# =========================================================

@app.post("/search")
def search(query: Query):

    if not chunks:

        return {
            "answer": "The document index is empty.",
            "source": None,
            "score": 0,
            "confidence": "No documents indexed"
        }

    question_text = (
        query.question.strip()
    )

    question_words = set(
        tokens(question_text)
    )

    # -----------------------------------------------------
    # GENERIC WORDS
    # -----------------------------------------------------

    generic_words = {
        "company",
        "organization",
        "policy",
        "policies",
        "procedure",
        "procedures",
        "rule",
        "rules",
        "guideline",
        "guidelines",
        "sop",
        "standard",
        "information",
        "document",
        "documents",
        "what",
        "how",
        "where",
        "when",
        "why",
        "should",
        "would",
        "could",
        "can",
        "do",
        "does",
        "did",
        "is",
        "are",
        "the",
        "a",
        "an",
        "i",
        "me",
        "my",
        "to",
        "for",
        "of",
        "it",
        "about"
    }

    # -----------------------------------------------------
    # CORE QUESTION WORDS
    # -----------------------------------------------------

    core_question_words = {
        word
        for word in question_words
        if (
            word not in generic_words
            and len(word) >= 3
        )
    }

    expanded_core_words = set(
        expand(
            core_question_words
        )
    )

    query_terms = features(
        question_text,
        True
    )

    # -----------------------------------------------------
    # DOCUMENT GROUPS
    # -----------------------------------------------------

    document_groups = {}

    for chunk in chunks:

        document_id = chunk.get(
            "document_id"
        )

        if document_id:

            document_groups.setdefault(
                document_id,
                []
            ).append(chunk)

    # -----------------------------------------------------
    # RANKING
    # -----------------------------------------------------

    ranked = []

    for chunk in chunks:

        document_id = chunk.get(
            "document_id"
        )

        candidate_chunks = (
            document_groups.get(
                document_id,
                []
            )
        )

        # -------------------------------------------------
        # VERSION FILTER
        # -------------------------------------------------

        active_versions = [
            candidate
            for candidate in candidate_chunks
            if candidate.get(
                "status",
                ""
            ).lower() == "active"
        ]

        if active_versions:

            latest_active_version = max(
                active_versions,
                key=lambda candidate: float(
                    candidate.get(
                        "version"
                    ) or 0
                )
            )

            latest_version = (
                latest_active_version.get(
                    "version"
                )
            )

            if (
                chunk.get(
                    "status",
                    ""
                ).lower() != "active"
                or chunk.get(
                    "version"
                ) != latest_version
            ):
                continue

        # -------------------------------------------------
        # CONTENT SIMILARITY
        # -------------------------------------------------

        content_similarity = cosine(
            query_terms,
            chunk["terms"]
        )

        # -------------------------------------------------
        # METADATA
        # -------------------------------------------------

        metadata_text = " ".join(
            [
                chunk.get("source") or "",
                chunk.get("department") or "",
                chunk.get("document_type") or "",
                chunk.get("document_id") or "",
            ]
        )

        metadata_terms = features(
            metadata_text
        )

        metadata_similarity = cosine(
            query_terms,
            metadata_terms
        )

        metadata_words = set(
            tokens(metadata_text)
        )

        metadata_overlap = 0.0

        if question_words:

            metadata_overlap = (
                len(
                    question_words.intersection(
                        metadata_words
                    )
                )
                / len(question_words)
            )

        # -------------------------------------------------
        # TOPIC MATCH
        # -------------------------------------------------

        chunk_words = set(
            tokens(
                chunk["text"]
            )
        )

        searchable_words = (
            chunk_words
            | metadata_words
        )

        direct_core_matches = (
            core_question_words.intersection(
                searchable_words
            )
        )

        expanded_core_matches = (
            expanded_core_words.intersection(
                searchable_words
            )
        )

        core_match_count = len(
            direct_core_matches
            | expanded_core_matches
        )

        # -------------------------------------------------
        # SCORE
        # -------------------------------------------------

        similarity = (
            (content_similarity * 0.65)
            + (metadata_similarity * 0.15)
            + (metadata_overlap * 0.20)
        )

        if core_match_count > 0:

            similarity += min(
                core_match_count * 0.05,
                0.20
            )

        ranked.append(
            (
                similarity,
                core_match_count,
                len(direct_core_matches),
                len(expanded_core_matches),
                chunk
            )
        )

    # -----------------------------------------------------
    # NO RESULTS
    # -----------------------------------------------------

    if not ranked:

        return {
            "answer": (
                "No relevant information was found "
                "in the available documents."
            ),
            "source": None,
            "score": 0,
            "confidence": "No relevant match"
        }

    # -----------------------------------------------------
    # SORT
    # -----------------------------------------------------

    ranked.sort(
        reverse=True,
        key=lambda item: (
            item[0],
            item[1],
            item[2],
            item[3]
        )
    )

    (
        score,
        core_match_count,
        direct_core_match_count,
        expanded_core_match_count,
        best
    ) = ranked[0]

    # -----------------------------------------------------
    # RELEVANCE GATE
    # -----------------------------------------------------

    if (
        core_question_words
        and core_match_count == 0
    ):

        return {
            "answer": (
                "I could not find a relevant policy "
                "or document for that question."
            ),

            "source": None,
            "file": None,
            "department": None,
            "document_id": None,
            "version": None,
            "status": None,
            "effective_date": None,
            "review_date": None,
            "excerpt": "",
            "related": [],

            "score": round(
                score,
                3
            ),

            "confidence": "No relevant match"
        }

    # -----------------------------------------------------
    # LOW RELEVANCE
    # -----------------------------------------------------

    if (
        score < 0.12
        and direct_core_match_count <= 1
    ):

        return {
            "answer": (
                "I could not find a sufficiently "
                "relevant document to answer that question."
            ),

            "source": None,
            "file": None,
            "department": None,
            "document_id": None,
            "version": None,
            "status": None,
            "effective_date": None,
            "review_date": None,
            "excerpt": "",
            "related": [],

            "score": round(
                score,
                3
            ),

            "confidence": "Low relevance"
        }

    # =====================================================
    # SELECT RELEVANT CHUNKS FROM BEST DOCUMENT
    # =====================================================

    best_document_id = best.get(
        "document_id"
    )

    same_document = []

    for item in ranked:

        candidate = item[4]

        if (
            candidate.get(
                "document_id"
            )
            == best_document_id
        ):

            same_document.append(
                item
            )

    # -----------------------------------------------------
    # Rank chunks specifically for the question
    # -----------------------------------------------------

    relevant_chunks = []

    for item in same_document:

        (
            item_score,
            item_core_count,
            item_direct_count,
            item_expanded_count,
            candidate
        ) = item

        candidate_words = set(
            tokens(
                candidate["text"]
            )
        )

        direct_matches = len(
            core_question_words.intersection(
                candidate_words
            )
        )

        expanded_matches = len(
            expanded_core_words.intersection(
                candidate_words
            )
        )

        question_relevance = (
            item_score
            + direct_matches * 0.10
            + expanded_matches * 0.03
        )

        relevant_chunks.append(
            (
                question_relevance,
                candidate
            )
        )

    relevant_chunks.sort(
        reverse=True,
        key=lambda item: item[0]
    )

    # Keep only the best 3 chunks.
    selected_chunks = [
        item[1]
        for item in relevant_chunks[:3]
    ]

    # -----------------------------------------------------
    # CONTEXT
    # -----------------------------------------------------

    context_parts = [
        chunk["text"]
        for chunk in selected_chunks
    ]

    context_text = "\n\n".join(
        context_parts
    )

    # =====================================================
    # RELATED DOCUMENTS
    # =====================================================

    related = []

    for item in ranked[1:12]:

        candidate = item[4]

        candidate_source = (
            candidate.get("source")
        )

        if (
            candidate_source
            != best.get("source")
            and candidate_source
            not in related
        ):

            related.append(
                candidate_source
            )

        if len(related) == 2:
            break

    # =====================================================
    # FINAL ANSWER
    # =====================================================

    answer = extract_answer(
        context_text,
        question_text
    )

    return {
        "answer": answer,

        "source": best.get(
            "source"
        ),

        "file": best.get(
            "file"
        ),

        "department": best.get(
            "department"
        ),

        "document_id": best.get(
            "document_id"
        ),

        "version": best.get(
            "version"
        ),

        "status": best.get(
            "status"
        ),

        "effective_date": best.get(
            "effective_date"
        ),

        "review_date": best.get(
            "review_date"
        ),

        "excerpt": context_text,

        "related": related,

        "score": round(
            score,
            3
        ),

        "confidence": (
            "High"
            if (
                score > 0.25
                and direct_core_match_count > 0
            )
            else "Best available match"
        )
    }