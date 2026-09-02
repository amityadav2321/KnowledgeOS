import re
from difflib import SequenceMatcher, unified_diff
from typing import Any


def normalize_text(text: str) -> str:
    """Normalize text before comparing document versions."""

    if not text:
        return ""

    text = text.lower()
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def calculate_similarity(
    text1: str,
    text2: str,
) -> float:
    """Calculate similarity between two text versions."""

    normalized1 = normalize_text(text1)
    normalized2 = normalize_text(text2)

    if not normalized1 or not normalized2:
        return 0.0

    return SequenceMatcher(
        None,
        normalized1,
        normalized2,
    ).ratio()


def detect_content_change(
    text1: str,
    text2: str,
    threshold: float = 0.99,
) -> bool:
    """Detect whether two document versions have meaningful changes."""

    similarity = calculate_similarity(text1, text2)

    return similarity < threshold


def get_text_diff(
    text1: str,
    text2: str,
) -> dict[str, list[str]]:
    """Return added and removed text between two versions."""

    old_lines = text1.splitlines()
    new_lines = text2.splitlines()

    diff = unified_diff(
        old_lines,
        new_lines,
        lineterm="",
    )

    added = []
    removed = []

    for line in diff:
        if line.startswith("+++") or line.startswith("---"):
            continue

        if line.startswith("+"):
            added.append(line[1:].strip())

        elif line.startswith("-"):
            removed.append(line[1:].strip())

    return {
        "added": added,
        "removed": removed,
    }


def compare_versions(
    document1: dict[str, Any],
    document2: dict[str, Any],
) -> dict[str, Any]:
    """Compare two versions of a document."""

    text1 = document1.get("text", "")
    text2 = document2.get("text", "")

    similarity = calculate_similarity(text1, text2)

    diff = get_text_diff(text1, text2)

    return {
        "document_id": (
            document1.get("document_id")
            or document2.get("document_id")
        ),
        "version_1": document1.get("version"),
        "version_2": document2.get("version"),
        "similarity": round(similarity, 4),
        "content_changed": similarity < 0.99,
        "added_text": diff["added"],
        "removed_text": diff["removed"],
    }