"""
KnowledgeOS AI Service
Local, retrieval-only document assistant.
No external LLM and no invented answers.
"""

from app.api.knowledge_api import router as knowledge_router
from app.services.ingestion_pipeline import ingest_document

from pathlib import Path
from collections import Counter
from math import log, sqrt
import re

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="KnowledgeOS Local Semantic Search")
app.include_router(knowledge_router)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_methods=["*"],
    allow_headers=["*"],
    allow_credentials=False
)

ROOT = (
    Path(__file__).resolve().parents[1]
    / "data"
    / "documents"
)

chunks = []
idf = {}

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

def index_documents():
    global chunks
    global idf

    chunks = []

    for pdf in ROOT.rglob("*.pdf"):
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
        f"{len(list(ROOT.rglob('*.pdf')))} PDFs"
    )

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

def extract_answer(text, question):
    lower = question.lower()

    if any(
        word in lower
        for word in [
            "sick",
            "ill",
            "medical"
        ]
    ):
        match = re.search(
            r"Sick\s*&\s*Medical Leave\s*\(SML\)\s*(\d+)\s*Days",
            text,
            re.I
        )

        if match:
            return (
                f"You can take "
                f"{match.group(1)} sick and medical "
                f"leave days in a fiscal year."
            )

    if "casual" in lower:
        match = re.search(
            r"Casual Leave\s*\(CL\)\s*(\d+)\s*Days",
            text,
            re.I
        )

        if match:
            return (
                f"You can take "
                f"{match.group(1)} casual leave days."
            )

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
        expand(
            query_words
        )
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
    "logged",
    "logging",
    "portal",
    "ticket",
    "submission"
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

        exact_action_matches = 0

        if "report" in lower and "report" in sentence_words:
            exact_action_matches += 5

        if "request" in lower and "request" in sentence_words:
            exact_action_matches += 5

        if "access" in lower and "access" in sentence_words:
            exact_action_matches += 5

        if "claim" in lower and "claim" in sentence_words:
            exact_action_matches += 5

        score = (
            direct_matches * 5
            + expanded_matches
            + action_matches * 2
            + exact_action_matches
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
        return text

    scored_sentences.sort(
        reverse=True,
        key=lambda item: (
            item[0],
            item[1],
            item[2]
        )
    )

    answer = scored_sentences[0][3].strip()

    if len(answer) > 430:
        answer = (
            answer[:430]
            + "..."
        )

    return answer

class Query(BaseModel):
    question: str

@app.on_event("startup")
def startup():
    index_documents()

@app.get("/health")
def health():
    return {
        "status": "ok",
        "indexed_chunks": len(chunks),
        "documents": len(
            set(
                chunk["file"]
                for chunk in chunks
            )
        )
    }

@app.post("/search")
def search(query: Query):

    if not chunks:
        return {
            "answer": "The document index is empty.",
            "source": None,
            "score": 0
        }

    query_terms = features(
        query.question,
        True
    )

    ranked = []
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

    for chunk in chunks:

        content_similarity = cosine(
            query_terms,
            chunk["terms"]
        )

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

        query_words = set(
            tokens(query.question)
        )

        metadata_words = set(
            tokens(metadata_text)
        )

        metadata_overlap = 0.0

        if query_words:
            metadata_overlap = (
                len(
                    query_words.intersection(
                        metadata_words
                    )
                )
                / len(query_words)
            )

        similarity = (
            (content_similarity * 0.65)
            + (metadata_similarity * 0.15)
            + (metadata_overlap * 0.20)
        )

        document_id = chunk.get(
            "document_id"
        )

        candidate_chunks = document_groups.get(
            document_id,
            []
        )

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

        version_number = 0.0

        try:
            version_number = float(
                chunk.get(
                    "version"
                ) or 0
            )
        except (
            TypeError,
            ValueError
        ):
            version_number = 0.0

        ranked.append(
            (
                similarity,
                version_number,
                chunk
            )
        )

    ranked.sort(
        reverse=True,
        key=lambda item: (
            item[0],
            item[1]
        )
    )

    score, version_number, best = (
        ranked[0]
    )

    best_document_id = best.get(
        "document_id"
    )

    document_chunks = [
        item[2]
        for item in ranked
        if item[2].get("document_id")
        == best_document_id
    ]

    context_parts = [
        item["text"]
        for item in document_chunks
    ]

    context_text = "\n\n".join(
        context_parts
    )

    related = []

    for _, _, candidate in ranked[1:12]:

        if (
            candidate["source"]
            != best["source"]
            and candidate["source"]
            not in related
        ):
            related.append(
                candidate["source"]
            )

        if len(related) == 2:
            break

    return {
        "answer": extract_answer(
            context_text,
            query.question
        ),
        "source": best["source"],
        "file": best["file"],
        "department": best["department"],
        "document_id": best.get("document_id"),
        "version": best.get("version"),
        "status": best.get("status"),
        "effective_date": best.get("effective_date"),
        "review_date": best.get("review_date"),
        "excerpt": context_text,
        "related": related,
        "score": round(
            score,
            3
        ),
        "confidence": (
            "High"
            if score > 0.25
            else "Best available match"
        )
    }