from app.services.rag.embeddings import generate_embedding


text = "How many sick leaves do I get?"

embedding = generate_embedding(text)

print("Text:")
print(text)

print("\nEmbedding dimensions:")
print(len(embedding))

print("\nFirst 10 values:")
print(embedding[:10])