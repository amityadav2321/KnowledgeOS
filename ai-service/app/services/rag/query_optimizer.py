"""Local Ollama query optimization for KnowledgeOS RAG.

The optimizer only improves the retrieval query. It never answers the
employee's question and never decides workflow routing. The original
question remains the source of truth for generation and intent detection.
"""

import json
import os
import re
import urllib.error
import urllib.request


OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2:3b")

SYSTEM_PROMPT = """You optimize search queries for an enterprise document RAG system.
Rewrite the user's question into ONE concise retrieval query that preserves every
important policy/domain term, acronym, product name, action, number, and constraint.
Add useful synonyms only when they clarify the same intent. Do not invent facts,
policies, numbers, departments, or workflow decisions.
Return JSON only: {\"query\": \"...\"}."""


def _clean_query(value: str, original: str) -> str:
    value = re.sub(r"\s+", " ", str(value or "")).strip()
    if not value:
        return original
    return value[:600]


def optimize_query(question: str) -> str:
    """Return an Ollama-enhanced retrieval query, with safe fallback."""
    original = re.sub(r"\s+", " ", str(question or "")).strip()
    if not original:
        return ""

    payload = {
        "model": OLLAMA_MODEL,
        "stream": False,
        "format": "json",
        "options": {"temperature": 0},
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": original},
        ],
    }

    request = urllib.request.Request(
        f"{OLLAMA_BASE_URL}/api/chat",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(request, timeout=12) as response:
            data = json.loads(response.read().decode("utf-8"))
        content = data.get("message", {}).get("content", "")
        parsed = json.loads(content) if content else {}
        return _clean_query(parsed.get("query"), original)
    except (urllib.error.URLError, TimeoutError, ValueError, json.JSONDecodeError, OSError):
        return original
    except Exception:
        return original
