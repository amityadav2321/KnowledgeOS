"""
KnowledgeOS AI Service

API layer for:
1. Knowledge Intelligence endpoints
2. RAG-based knowledge search

The retrieval and generation logic is implemented
inside app.services.rag.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.api.knowledge_api import router as knowledge_router
from app.services.rag.generator import generate_answer


# =========================================================
# APP
# =========================================================

app = FastAPI(
    title="KnowledgeOS AI Service"
)


# =========================================================
# KNOWLEDGE INTELLIGENCE ROUTER
# =========================================================

app.include_router(
    knowledge_router
)


# =========================================================
# CORS
# =========================================================

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_methods=["*"],
    allow_headers=["*"],
    allow_credentials=False,
)


# =========================================================
# QUERY MODEL
# =========================================================

class Query(BaseModel):
    question: str


# =========================================================
# HEALTH
# =========================================================

@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "KnowledgeOS AI Service",
        "generator": "Gemini 3.6 Flash",
    }


# =========================================================
# SEARCH
# =========================================================

@app.post("/search")
def search(query: Query):

    question = query.question.strip()

    if not question:
        return {
            "answer": (
                "Please enter a question."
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
            "score": 0,
            "confidence": "No question provided",
        }

    try:

        result = generate_answer(
            question
        )

        answer = result.get(
            "answer",
            ""
        )

        sources = result.get(
            "sources",
            []
        )

        # -------------------------------------------------
        # No relevant sources
        # -------------------------------------------------

        if not sources:

            return {
                "answer": answer,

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

                "score": 0,

                "confidence": (
                    "No relevant match"
                ),
            }

        # -------------------------------------------------
        # Best source
        # -------------------------------------------------

        best_source = sources[0]

        # -------------------------------------------------
        # Related documents
        # -------------------------------------------------

        related = []

        for source in sources[1:]:

            title = source.get(
                "title"
            )

            if (
                title
                and title != best_source.get("title")
                and title not in related
            ):
                related.append(title)

            if len(related) >= 2:
                break

        # -------------------------------------------------
        # Response
        # -------------------------------------------------

        return {
            "answer": answer,

            "source": best_source.get(
                "title"
            ),

            "file": best_source.get("source_file"),

            "department": best_source.get(
                "department"
            ),

            "document_id": best_source.get(
                "document_id"
            ),

            "version": best_source.get(
                "version"
            ),

            "status": best_source.get(
                "status"
            ),

            "effective_date": best_source.get(
                "effective_date"
            ),

            "review_date": best_source.get(
                "review_date"
            ),

            "excerpt": "",

            "related": related,

            "score": round(
                best_source.get(
                    "score",
                    0
                ),
                3
            ),

            "confidence": (
                "High"
                if best_source.get(
                    "score",
                    0
                ) >= 0.50
                else "Best available match"
            ),
        }

    except Exception as error:

        print(
            f"Search error: {error}"
        )

        return {
            "answer": (
                "The KnowledgeOS AI service "
                "could not process the request."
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
            "score": 0,
            "confidence": "Service error",
        }