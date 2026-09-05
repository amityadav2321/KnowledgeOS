import os

from dotenv import load_dotenv
from openai import OpenAI

from app.services.rag.context_builder import build_context


# --------------------------------------------------
# Load Environment Variables
# --------------------------------------------------

load_dotenv()


# --------------------------------------------------
# OpenAI Client
# --------------------------------------------------

API_KEY = os.getenv(
    "OPENAI_API_KEY"
)

if not API_KEY:

    raise RuntimeError(
        "OPENAI_API_KEY is not configured. "
        "Add it to ai-service/.env"
    )


client = OpenAI(
    api_key=API_KEY
)


# --------------------------------------------------
# Model
# --------------------------------------------------

MODEL_NAME = "gpt-4o-mini"


# --------------------------------------------------
# Generate RAG Answer
# --------------------------------------------------

def generate_answer(
    question: str,
    top_k: int = 5
):
    """
    Generate a grounded answer using
    retrieved KnowledgeOS context.
    """

    rag_data = build_context(
        question,
        top_k=top_k
    )

    context = rag_data["context"]

    sources = rag_data["sources"]

    # --------------------------------------------------
    # No relevant knowledge found
    # --------------------------------------------------

    if not context.strip():

        return {
            "answer": (
                "I could not find relevant information "
                "in the KnowledgeOS knowledge repository."
            ),
            "sources": []
        }

    # --------------------------------------------------
    # RAG Prompt
    # --------------------------------------------------

    system_prompt = """
You are the KnowledgeOS Enterprise Knowledge Assistant.

Answer the user's question using ONLY the
provided KnowledgeOS context.

Rules:

1. Do not invent information.
2. Do not use outside knowledge.
3. If the context does not contain enough
   information, clearly say that the information
   is not available in the knowledge repository.
4. Prefer the latest Active document version.
5. Do not use Superseded documents when an
   Active version is provided.
6. Give a concise and direct answer.
7. When useful, mention the relevant policy,
   document ID, or version.
8. Treat the provided documents as the
   authoritative knowledge source for this
   demonstration.
"""

    user_prompt = f"""
KnowledgeOS Context:

{context}


User Question:

{question}


Answer the question using only the
KnowledgeOS Context above.
"""

    # --------------------------------------------------
    # Call LLM
    # --------------------------------------------------

    response = client.chat.completions.create(

        model=MODEL_NAME,

        temperature=0,

        messages=[
            {
                "role": "system",
                "content": system_prompt
            },
            {
                "role": "user",
                "content": user_prompt
            }
        ]
    )

    answer = (
        response
        .choices[0]
        .message
        .content
        .strip()
    )

    # --------------------------------------------------
    # Return Answer + Sources
    # --------------------------------------------------

    return {
        "answer": answer,
        "sources": sources
    }