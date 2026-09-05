from app.services.rag.local_generator import (
    generate_local_answer
)

questions = [

    # 1. Exact factual query
    "How many casual leaves can I take?",

    # 2. Procedural query
    "What should I do if my password is compromised?",

    # 3. Another HR factual query
    "How many sick leaves are available?",

    # 4. Leave rule query
    "Can casual leave be carried forward to the next year?",

    # 5. Probation query
    "How much casual leave do probation employees receive?",

    # 6. Security procedural query
    "How do I reset my password?",

    # 7. Security policy query
    "How often must corporate passwords be changed?",

    # 8. Unrelated but valid-domain query
    "What is the reimbursement policy for travel expenses?",

    # 9. Ambiguous/unseen query
    "Can I take leave for two consecutive days?",

    # 10. Out-of-domain / hallucination test
    "What is the company's policy for flying to Mars?"

]


for question in questions:

    print("\n" + "=" * 80)

    print(
        f"QUESTION: {question}"
    )

    print("=" * 80)

    try:

        result = generate_local_answer(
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