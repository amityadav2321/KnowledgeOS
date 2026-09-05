from app.services.rag.context_builder import (
    build_context
)


questions = [

    "How many casual leaves can I take?",

    "What should I do if my password is compromised?",

]


for question in questions:

    print("\n" + "=" * 80)

    print(
        f"QUESTION: {question}"
    )

    print("=" * 80)

    result = build_context(
        question,
        top_k=3
    )

    print("\n--- SOURCES ---")

    for source in result["sources"]:

        print(
            f"{source['document_id']} | "
            f"{source['title']} | "
            f"v{source['version']} | "
            f"{source['status']} | "
            f"Score: {source['score']}"
        )

    print("\n--- RAG CONTEXT ---")

    print(
        result["context"]
    )