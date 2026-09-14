import re
from typing import Any


METADATA_FIELDS = {
    "document_id": r"Document ID:\s*(KOS-[A-Z]+-[A-Z]+-\d+)",
    "department": r"Department:\s*(.+?)(?=\s+(?:Document Type|Effective Date|Review Date|Document Owner|Confidentiality):|$)",
    "document_type": r"Document Type:\s*(.+?)(?=\s+(?:Version|Effective Date|Review Date|Document Owner|Confidentiality):|$)",
    "effective_date": r"Effective Date:\s*(.+?)(?=\s+(?:Review Date|Document Owner|Confidentiality):|$)",
    "review_date": r"Review Date:\s*(.+?)(?=\s+(?:Document Owner|Confidentiality):|$)",
    "owner": r"Document Owner:\s*(.+?)(?=\s+Confidentiality:|$)",
    "confidentiality": r"Confidentiality:\s*(.+?)(?=\s+(?:Purpose|Scope|Roles|Responsibilities|1\.\s|2\.\s|3\.\s|4\.\s|5\.\s)|$)",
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

    # Extract the document title from the title block.
    # The PDF contains the company name followed by the actual document title.
    title_match = re.search(
        r"KnowledgeOS Technologies Pvt\. Ltd\.\s*\n\s*([^\r\n]+)",
        text,
        re.IGNORECASE,
    )

    if title_match:
        title = re.sub(r"\s+", " ", title_match.group(1)).strip()

        # Ignore accidental metadata/header text.
        if title and not re.search(
            r"^(Document ID|Department|Document Type|Effective Date|Review Date|Document Owner|Confidentiality)\s*:",
            title,
            re.IGNORECASE,
        ):
            metadata["title"] = title
        else:
            metadata["title"] = None
    else:
        metadata["title"] = None

    return metadata