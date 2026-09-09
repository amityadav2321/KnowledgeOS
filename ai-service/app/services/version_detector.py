import re
from typing import Any


def parse_version(version: str | None) -> tuple[int, ...]:
    """Convert a version string into comparable numbers."""

    if not version:
        return (0,)

    match = re.search(r"(\d+(?:\.\d+)*)", version)

    if not match:
        return (0,)

    return tuple(
        int(part)
        for part in match.group(1).split(".")
    )


def is_active(status: str | None) -> bool:
    """Check whether a document is marked Active."""

    if not status:
        return False

    return status.strip().lower() == "active"


def detect_latest_version(
    documents: list[dict[str, Any]]
) -> dict[str, Any] | None:
    """Return the document with the highest version number."""

    if not documents:
        return None

    sorted_documents = sorted(
        documents,
        key=lambda document: parse_version(
            document.get("version")
        ),
        reverse=True,
    )

    return sorted_documents[0]


def detect_active_versions(
    documents: list[dict[str, Any]]
) -> list[dict[str, Any]]:
    """Return all documents currently marked Active."""

    return [
        document
        for document in documents
        if is_active(document.get("status"))
    ]


def has_multiple_active_versions(
    documents: list[dict[str, Any]]
) -> bool:
    """Check whether multiple versions are marked Active."""

    active_versions = detect_active_versions(documents)

    return len(active_versions) > 1


def analyze_version_group(
    documents: list[dict[str, Any]]
) -> dict[str, Any]:
    """Analyze versions of the same document."""

    latest = detect_latest_version(documents)
    active_versions = detect_active_versions(documents)

    return {
        "document_id": (
            documents[0].get("document_id")
            if documents
            else None
        ),
        "total_versions": len(documents),
        "latest_version": (
            latest.get("version")
            if latest
            else None
        ),
        "latest_status": (
            latest.get("status")
            if latest
            else None
        ),
        "active_version_count": len(active_versions),
        "multiple_active_versions": (
            len(active_versions) > 1
        ),
        "requires_review": (
            len(active_versions) > 1
        ),
    }


def group_by_document_id(
    documents: list[dict[str, Any]]
) -> dict[str, list[dict[str, Any]]]:
    """Group documents by their document ID."""

    groups: dict[str, list[dict[str, Any]]] = {}

    for document in documents:
        document_id = document.get("document_id")

        if not document_id:
            continue

        groups.setdefault(
            document_id,
            []
        ).append(document)

    return groups