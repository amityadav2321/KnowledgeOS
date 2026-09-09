import re
from typing import Any


METADATA_FIELDS = {
    "document_id": r"Document ID:\s*(.+)",
    "department": r"Department:\s*(.+)",
    "document_type": r"Document Type:\s*(.+)",
    "effective_date": r"Effective Date:\s*(.+)",
    "review_date": r"Review Date:\s*(.+)",
    "owner": r"Document Owner:\s*(.+)",
    "confidentiality": r"Confidentiality:\s*(.+)",
}


def clean_metadata_value(value: str) -> str:
    """Clean extracted metadata text."""
    value = re.sub(r"[ \t]+", " ", value)
    value = re.sub(r"\s*\n\s*", " ", value)
    return value.strip()


def extract_metadata(text: str) -> dict[str, Any]:
    """Extract structured metadata from a KnowledgeOS PDF."""

    metadata: dict[str, Any] = {}

    # Extract normal metadata fields
    for field, pattern in METADATA_FIELDS.items():
        match = re.search(pattern, text, re.IGNORECASE)

        if match:
            metadata[field] = clean_metadata_value(match.group(1))
        else:
            metadata[field] = None

    # Extract version and status separately
    version_match = re.search(
        r"Version:\s*([0-9]+(?:\.[0-9]+)*)\s*(?:\(([^)]+)\))?",
        text,
        re.IGNORECASE,
    )

    if version_match:
        metadata["version"] = version_match.group(1)
        metadata["status"] = (
            clean_metadata_value(version_match.group(2))
            if version_match.group(2)
            else None
        )
    else:
        metadata["version"] = None
        metadata["status"] = None

    # Extract document title
    title_match = re.search(
        r"KnowledgeOS Technologies Pvt\. Ltd\.\s*(.+?)\s*Document ID:",
        text,
        re.IGNORECASE | re.DOTALL,
    )

    if title_match:
        metadata["title"] = re.sub(
            r"\s+",
            " ",
            title_match.group(1)
        ).strip()
    else:
        metadata["title"] = None

    return metadata