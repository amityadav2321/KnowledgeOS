from app.services.rag.generator import (
    generate_answer
)


questions = [

    "How many casual leaves can I take?",

    "What should I do if my password is compromised?",

    "What is the company's policy for flying to Mars?",

]


for question in questions:

    print("\n" + "=" * 80)

    print(
        f"QUESTION: {question}"
    )

    print("=" * 80)

    try:

        result = generate_answer(
            question,
            top_k=5
        )

        print("\nANSWER:")

        print(
            result["answer"]
        )

        print("\nSOURCES:")

        for source in result["sources"]:

            print(
                f"- "
                f"{source['document_id']} | "
                f"{source['title']} | "
                f"v{source['version']} | "
                f"{source['status']}"
            )

    except Exception as error:

        print(
            f"\nERROR: {error}"
        )