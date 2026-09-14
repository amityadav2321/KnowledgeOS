import os
import time

from dotenv import load_dotenv
from google import genai

from app.services.rag.context_builder import build_context
from app.services.rag.local_generator import generate_local_answer


# ==========================================================
# LOAD ENVIRONMENT VARIABLES
# ==========================================================

load_dotenv()


# ==========================================================
# GENERATOR MODE
# ==========================================================

# Supported values:
#
#   gemini -> Gemini 3.5 Flash
#   local  -> local generator
#
# Default is Gemini.

GENERATOR_MODE = os.getenv(
    "KNOWLEDGEOS_GENERATOR",
    "gemini"
).strip().lower()


if GENERATOR_MODE not in {
    "gemini",
    "local"
}:
    raise RuntimeError(
        "Invalid KNOWLEDGEOS_GENERATOR value. "
        "Use 'gemini' or 'local'."
    )


# ==========================================================
# GEMINI CLIENT
# ==========================================================

API_KEY = os.getenv(
    "GEMINI_API_KEY"
)


client = None


if GENERATOR_MODE == "gemini":

    if not API_KEY:
        raise RuntimeError(
            "GEMINI_API_KEY is not configured. "
            "Add it to ai-service/.env"
        )

    client = genai.Client(
        api_key=API_KEY
    )


# ==========================================================
# MODEL
# ==========================================================

MODEL_NAME = "gemini-3.5-flash"


# ==========================================================
# KNOWLEDGEOS REFUSAL MESSAGE
# ==========================================================

NO_KNOWLEDGE_MESSAGE = (
    "The requested information is not available "
    "in the KnowledgeOS knowledge repository."
)


# ==========================================================
# GEMINI SYSTEM PROMPT
# ==========================================================

SYSTEM_PROMPT = """
You are the KnowledgeOS Enterprise Knowledge Assistant.

Answer the user's question using ONLY the
provided KnowledgeOS context.

Strict Rules:

1. Do not invent information.

2. Do not use outside knowledge.

3. If the context does not contain enough
   information to answer the question, clearly say:

   "The requested information is not available
   in the KnowledgeOS knowledge repository."

4. Prefer the latest Active document version.

5. Do not use Superseded documents when an
   Active version is provided.

6. Give a concise and direct answer.

7. When useful, mention the relevant policy,
   document ID, document title, or version.

8. Do not infer missing procedures from
   unrelated information.

9. Treat the provided KnowledgeOS documents
   as the authoritative source for this
   demonstration.
"""


# ==========================================================
# GEMINI GENERATION
# ==========================================================

def generate_gemini_answer(
    question: str,
    context: str
):
    """
    Generate a grounded answer using
    Gemini 3.5 Flash and KnowledgeOS context.
    """

    user_prompt = f"""
KnowledgeOS Knowledge Context:

{context}


User Question:

{question}


Answer the question using ONLY the
KnowledgeOS Knowledge Context above.
"""

    response = None

    # ------------------------------------------------------
    # Retry temporary Gemini 503 errors
    # ------------------------------------------------------

    for attempt in range(3):

        try:

            response = client.models.generate_content(
                model=MODEL_NAME,
                contents=[
                    SYSTEM_PROMPT,
                    user_prompt
                ]
            )

            break

        except Exception as error:

            error_text = str(error).upper()

            # --------------------------------------------------
            # Quota exhausted - do NOT retry
            # --------------------------------------------------

            if "429" in error_text or "RESOURCE_EXHAUSTED" in error_text:

                raise RuntimeError(
                    "Gemini API quota has been exhausted. "
                    "Please wait for the quota to reset or "
                    "switch KNOWLEDGEOS_GENERATOR to local mode."
                )

            # --------------------------------------------------
            # Temporary Gemini availability error - retry
            # --------------------------------------------------

            if "503" not in error_text:

                raise

            if attempt == 2:

                raise

            wait_seconds = 2 ** (
                attempt + 1
            )

            print(
                f"Gemini temporarily unavailable. "
                f"Retrying in {wait_seconds} seconds..."
            )

            time.sleep(
                wait_seconds
            )

    if response is None:
        raise RuntimeError(
            "Gemini did not return a response."
        )

    answer = (
        response.text or ""
    ).strip()

    if not answer:
        return NO_KNOWLEDGE_MESSAGE

    return answer


# ==========================================================
# MAIN RAG GENERATION FUNCTION
# ==========================================================

def generate_answer(
    question: str,
    top_k: int = 5
):
    """
    Generate a KnowledgeOS RAG answer.

    Pipeline:

        Question
            ↓
        Context Builder
            ↓
        Relevant Knowledge
            ↓
        Gemini / Local Generator
            ↓
        Grounded Answer
    """

    question = str(question or "").strip()

    # ------------------------------------------------------
    # Validate question
    # ------------------------------------------------------

    if not question:
        return {
            "answer": "Please enter a question.",
            "sources": []
        }

    # ------------------------------------------------------
    # Retrieve KnowledgeOS context
    # ------------------------------------------------------

    rag_data = build_context(
        question,
        top_k=top_k
    )

    context = rag_data.get(
        "context",
        ""
    )

    sources = rag_data.get(
        "sources",
        []
    )

    # ------------------------------------------------------
    # Never generate when no relevant context exists
    # ------------------------------------------------------

    if not context.strip():
        return {
            "answer": NO_KNOWLEDGE_MESSAGE,
            "sources": []
        }

    # ------------------------------------------------------
    # Explicit generator selection
    # ------------------------------------------------------

    if GENERATOR_MODE == "gemini":

        result = generate_gemini_answer(
            question,
            context
        )

    elif GENERATOR_MODE == "local":

        result = generate_local_answer(
            question,
            context
        )

    else:

        raise RuntimeError(
            f"Unsupported KnowledgeOS generator mode: "
            f"{GENERATOR_MODE}"
        )

    # ------------------------------------------------------
    # Normalize generator response
    # ------------------------------------------------------

    if isinstance(result, dict):

        return {
            "answer": result.get(
                "answer",
                ""
            ),
            "sources": result.get(
                "sources",
                sources
            )
        }

    return {
        "answer": str(result),
        "sources": sources
    }