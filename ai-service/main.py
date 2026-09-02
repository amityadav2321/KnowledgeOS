"""
Local, retrieval-only document assistant.
No external LLM and no invented answers.
"""
from app.api.knowledge_api import router as knowledge_router

from pathlib import Path
from collections import Counter
from math import log, sqrt
import re

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pypdf import PdfReader


app = FastAPI(title="KnowledgeOS Local Semantic Search")
app.include_router(knowledge_router)

# Allow requests from any local Vite development server.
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
    return re.findall(r"[a-z]{2,}", text.lower())


def expand(words):
    expanded = list(words)

    for word in words:
        for key, values in SYNONYMS.items():
            if word == key or word in values:
                expanded.extend([key, *values])

    return expanded


def split_sections(text):
    text = re.sub(r"\s+", " ", text).strip()

    sections = []

    for section in re.split(
        r"(?=\b\d+\.\s+[A-Z][A-Za-z &/-]{2,70})",
        text
    ):
        for start in range(0, len(section), 780):
            chunk = section[start:start + 940].strip()

            if len(chunk) > 80:
                sections.append(chunk)

    return sections


def features(text, query=False):
    words = expand(tokens(text)) if query else tokens(text)

    if query and any(
        word in words
        for word in ["how", "what", "must", "should", "do"]
    ):
        words.extend(
            ["procedure", "steps", "report", "notify"]
        )

    if query and "many" in words:
        words.extend(
            ["entitlement", "allowed", "days", "annual"]
        )

    return Counter(
        words
        + [
            " ".join(words[i:i + 2])
            for i in range(len(words) - 1)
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
            text = " ".join(
                page.extract_text() or ""
                for page in PdfReader(str(pdf)).pages
            )

            match = re.search(
                r"KnowledgeOS Technologies Pvt\. Ltd\.\s*(.+?)\s*Document ID:",
                text,
                re.S
            )

            title = (
                re.sub(r"\s+", " ", match.group(1)).strip()
                if match
                else pdf.stem
            )

            body_start = re.search(
                r"\b1\.\s+Purpose\b",
                text,
                re.I
            )

            body = (
                text[body_start.start():]
                if body_start
                else text
            )

            for chunk in split_sections(body):
                chunks.append(
                    {
                        "text": chunk,
                        "source": title,
                        "file": pdf.name,
                        "department": pdf.parent.name,
                        "terms": features(chunk)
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

    total = max(len(chunks), 1)

    idf = {
        term: log((total + 1) / (count + 1)) + 1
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
            (count * idf.get(term, 1)) ** 2
            for term, count in query.items()
        )
    )

    document_norm = sqrt(
        sum(
            (count * idf.get(term, 1)) ** 2
            for term, count in document.items()
        )
    )

    if not query_norm or not document_norm:
        return 0

    return dot / (query_norm * document_norm)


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

    terms = set(
        expand(tokens(question))
    )

    ranked = sorted(
        sentences,
        key=lambda sentence: len(
            terms.intersection(
                tokens(sentence)
            )
        ),
        reverse=True
    )

    answer = next(
        (
            sentence
            for sentence in ranked
            if len(sentence) > 35
        ),
        text
    )

    if len(answer) > 430:
        answer = answer[:430] + "..."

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
            set(chunk["file"] for chunk in chunks)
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

    ranked = sorted(
        (
            (
                cosine(
                    query_terms,
                    chunk["terms"]
                ),
                chunk
            )
            for chunk in chunks
        ),
        reverse=True,
        key=lambda item: item[0]
    )

    score, best = ranked[0]

    related = []

    for _, candidate in ranked[1:12]:
        if (
            candidate["source"] != best["source"]
            and candidate["source"] not in related
        ):
            related.append(
                candidate["source"]
            )

        if len(related) == 2:
            break

    return {
        "answer": extract_answer(
            best["text"],
            query.question
        ),
        "source": best["source"],
        "file": best["file"],
        "department": best["department"],
        "excerpt": best["text"],
        "related": related,
        "score": round(score, 3),
        "confidence": (
            "High"
            if score > 0.25
            else "Best available match"
        )
    }