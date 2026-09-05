import json
from pathlib import Path

import numpy as np

from app.services.rag.embeddings import generate_embeddings


# --------------------------------------------------
# Paths
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parents[3]

VECTOR_DIR = BASE_DIR / "vector_store"

EMBEDDINGS_FILE = VECTOR_DIR / "embeddings.npy"
METADATA_FILE = VECTOR_DIR / "metadata.json"


# --------------------------------------------------
# Create vector store directory
# --------------------------------------------------

VECTOR_DIR.mkdir(parents=True, exist_ok=True)


# --------------------------------------------------
# Build Vector Store
# --------------------------------------------------

def build_vector_store(chunks: list[dict]):
    """
    Generate embeddings for document chunks
    and save them locally.
    """

    if not chunks:
        raise ValueError("No chunks provided.")

    texts = [
        chunk.get("text", "")
        for chunk in chunks
    ]

    print(f"Generating embeddings for {len(texts)} chunks...")

    embeddings = generate_embeddings(texts)

    embeddings_array = np.array(
        embeddings,
        dtype=np.float32
    )

    # Save embeddings
    np.save(
        EMBEDDINGS_FILE,
        embeddings_array
    )

    # Save chunk metadata/text
    with open(
        METADATA_FILE,
        "w",
        encoding="utf-8"
    ) as file:
        json.dump(
            chunks,
            file,
            ensure_ascii=False,
            indent=2
        )

    print("Vector store created successfully.")

    print(
        f"Embeddings shape: {embeddings_array.shape}"
    )

    print(
        f"Saved embeddings: {EMBEDDINGS_FILE}"
    )

    print(
        f"Saved metadata: {METADATA_FILE}"
    )


# --------------------------------------------------
# Load Vector Store
# --------------------------------------------------

def load_vector_store():
    """
    Load previously generated embeddings
    and metadata.
    """

    if not EMBEDDINGS_FILE.exists():
        raise FileNotFoundError(
            "Embeddings file not found. "
            "Build the vector store first."
        )

    if not METADATA_FILE.exists():
        raise FileNotFoundError(
            "Metadata file not found. "
            "Build the vector store first."
        )

    embeddings = np.load(
        EMBEDDINGS_FILE
    )

    with open(
        METADATA_FILE,
        "r",
        encoding="utf-8"
    ) as file:
        metadata = json.load(file)

    return embeddings, metadata
