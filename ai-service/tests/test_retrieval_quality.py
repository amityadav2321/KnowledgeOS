import sys
import types
import unittest

# Retriever imports NumPy and SentenceTransformer, but these unit tests exercise
# only deterministic scoring helpers. Stub the heavy runtime modules so CI can
# validate the retrieval logic without downloading a model.
numpy_stub = types.ModuleType("numpy")
sys.modules.setdefault("numpy", numpy_stub)
transformers_stub = types.ModuleType("sentence_transformers")
transformers_stub.SentenceTransformer = type("SentenceTransformer", (), {})
sys.modules.setdefault("sentence_transformers", transformers_stub)

from app.services.rag.retriever import calculate_score, question_type


class RetrievalQualityTests(unittest.TestCase):
    def test_semantic_similarity_is_part_of_final_score(self):
        item = {"text": "Sick and medical leave entitlement is 5 days per year.", "title": "Leave Policy", "department": "HR"}
        strong = calculate_score("How many sick leaves do I get?", item, 0.90)
        weak = calculate_score("How many sick leaves do I get?", item, 0.20)
        self.assertGreater(strong["score"], weak["score"])
        self.assertEqual(strong["semantic_score"], 0.90)

    def test_question_type_is_detected(self):
        self.assertEqual(question_type("How many sick leaves do I get?"), "quantity")
        self.assertEqual(question_type("How do I request a laptop?"), "procedure")
        self.assertEqual(question_type("What is the reimbursement policy?"), "information")

    def test_metadata_can_strengthen_retrieval(self):
        item = {"text": "Employees submit expense receipts through the reimbursement workflow.", "title": "Finance Reimbursement Policy", "department": "FINANCE_PROCUREMENT"}
        score = calculate_score("What is the reimbursement policy?", item, 0.65)
        self.assertGreater(score["keyword_score"], 0.0)
        self.assertGreater(score["score"], 0.35)


if __name__ == "__main__":
    unittest.main()
