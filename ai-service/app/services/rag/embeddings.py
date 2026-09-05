from sentence_transformers import SentenceTransformer


MODEL_NAME = "all-MiniLM-L6-v2"

model = SentenceTransformer(MODEL_NAME)


def generate_embedding(text: str):
    """
    Generate an embedding vector for a single text.
    """
    return model.encode(
        text,
        normalize_embeddings=True
    ).tolist()


def generate_embeddings(texts: list[str]):
    """
    Generate embedding vectors for multiple texts.
    """
    return model.encode(
        texts,
        normalize_embeddings=True
    ).tolist()