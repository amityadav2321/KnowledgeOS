import unittest

from app.services.intelligence.request_extraction import classify_action_intent, extract_amount, extract_device_type, extract_item, infer_intent, looks_like_knowledge_question


class RequestExtractionTests(unittest.TestCase):
    def assert_action(self, text, intent):
        self.assertEqual(infer_intent(text), intent, text)
        self.assertFalse(looks_like_knowledge_question(text), text)
        self.assertIn(classify_action_intent(text), {"ACTION_REQUEST", "ACTION_HOW_TO"}, text)

    def test_action_questions_are_not_knowledge_only(self):
        cases = [
            ("How do I request a company laptop?", "PURCHASE_REQUEST"),
            ("How do I apply for leave?", "LEAVE_REQUEST"),
            ("What are the steps to request access to the production server?", "ACCESS_REQUEST"),
            ("How can I work from home tomorrow?", "WFH_REQUEST"),
            ("What is the process to get my travel expense reimbursed?", "REIMBURSEMENT_REQUEST"),
            ("How do I get a refund for my business expense?", "REIMBURSEMENT_REQUEST"),
            ("Please submit my medical expense for reimbursement", "REIMBURSEMENT_REQUEST"),
            ("Please report a broken air conditioner in the office", "FACILITIES_REQUEST"),
            ("I need technical support for my laptop", "IT_SERVICE_REQUEST"),
            ("I need to report a phishing incident", "SECURITY_INCIDENT"),
        ]
        for text, intent in cases:
            with self.subTest(text=text): self.assert_action(text, intent)

    def test_information_questions_remain_knowledge_only(self):
        cases = ["How many sick leaves do I get?", "What is the work from home policy?", "Can I carry forward my annual leave?", "What is the reimbursement limit?", "What is the refund policy?"]
        for text in cases:
            with self.subTest(text=text):
                self.assertTrue(looks_like_knowledge_question(text), text)
                self.assertEqual(classify_action_intent(text), "KNOWLEDGE_ONLY", text)

    def test_purchase_entity_extraction(self):
        text = "I want to purchase a laptop for ₹80,000"
        self.assertEqual(infer_intent(text), "PURCHASE_REQUEST")
        self.assertEqual(extract_amount(text), 80000.0)
        self.assertEqual(extract_device_type(text), "laptop")
        self.assertEqual(extract_item(text), "laptop")

    def test_amount_formats_are_normalized(self):
        for text, expected in [("buy a laptop for Rs. 1,20,000", 120000.0), ("request a phone for INR 30000", 30000.0)]:
            with self.subTest(text=text): self.assertEqual(extract_amount(text), expected)

    def test_security_request(self):
        self.assertEqual(infer_intent("Please report a phishing incident"), "SECURITY_INCIDENT")
        self.assertEqual(infer_intent("There is a malware infection on my workstation"), "SECURITY_INCIDENT")


if __name__ == "__main__": unittest.main()
