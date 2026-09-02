from typing import Any


def prepare_chunks_for_rag(chunks: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """
    Prepare processed KnowledgeOS chunks for the RAG pipeline.

    Keeps the chunk text and important document metadata
    required by embedding, retrieval, and source attribution.
    """

    rag_chunks = []

    for chunk in chunks:
        rag_chunks.append({
            "id": chunk.get("chunk_id"),
            "text": chunk.get("text"),

            "metadata": {
                "document_id": chunk.get("document_id"),
                "title": chunk.get("title"),
                "department": chunk.get("department"),
                "document_type": chunk.get("document_type"),
                "version": chunk.get("version"),
                "status": chunk.get("status"),
                "effective_date": chunk.get("effective_date"),
                "review_date": chunk.get("review_date"),
                "owner": chunk.get("owner"),
                "confidentiality": chunk.get("confidentiality"),
                "source_file": chunk.get("source_file"),
            }
        })

    return rag_chunks