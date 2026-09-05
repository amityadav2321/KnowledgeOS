from app.services.rag.retriever import search


questions = [

    "How many casual leaves can I take?",

    "What should I do if my password is compromised?",

]


for question in questions:

    print("\n" + "=" * 70)

    print(
        f"QUESTION: {question}"
    )

    print("=" * 70)

    results = search(
        question,
        top_k=5
    )

    for number, result in enumerate(
        results,
        start=1
    ):

        print(
            f"\nResult {number}"
        )

        print(
            f"Final Score: "
            f"{result.get('score', 0):.4f}"
        )

        print(
            f"Semantic Score: "
            f"{result.get('semantic_score', 0):.4f}"
        )

        print(
            f"Keyword Score: "
            f"{result.get('keyword_score', 0):.4f}"
        )

        print(
            f"Topic Score: "
            f"{result.get('topic_score', 0):.4f}"
        )

        print(
            f"Document ID: "
            f"{result.get('document_id')}"
        )

        print(
            f"Title: "
            f"{result.get('source') or result.get('title')}"
        )

        print(
            f"Version: "
            f"{result.get('version')}"
        )

        print(
            f"Status: "
            f"{result.get('status')}"
        )

        print(
            f"Department: "
            f"{result.get('department')}"
        )

        text = result.get(
            "text",
            ""
        )

        print("Text:")

        print(
            text[:300]
            .replace("\n", " ")
        )