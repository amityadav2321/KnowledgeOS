import unittest

from app.services.intelligence.request_extraction import (
    classify_action_intent,
    extract_amount,
    extract_device_type,
    extract_item,
    infer_intent,
    looks_like_knowledge_question,
)


class RequestExtractionTests(unittest.TestCase):
    def assert_action(self, text, intent):
        self.assertEqual(infer_intent(text), intent)
        self.assertFalse(looks_like_knowledge_question(text))
        self.assertIn(classify_action_intent(text), {"ACTION_REQUEST", "ACTION_HOW_TO"})

    def test_action_questions_are_not_knowledge_only(self):
        self.assert_action("How do I request a company laptop?", "PURCHASE_REQUEST")
        self.assert_action("How do I apply for leave?", "LEAVE_REQUEST")
        self.assert_action("What are the steps to request access to the production server?", "ACCESS_REQUEST")

    def test_information_questions_remain_knowledge_only(self):
        self.assertTrue(looks_like_knowledge_question("How many sick leaves do I get?"))
        self.assertEqual(classify_action_intent("How many sick leaves do I get?"), "KNOWLEDGE_ONLY")

    def test_purchase_entity_extraction(self):
        text = "I want to purchase a laptop for ₹80,000"
        self.assertEqual(infer_intent(text), "PURCHASE_REQUEST")
        self.assertEqual(extract_amount(text), 80000.0)
        self.assertEqual(extract_device_type(text), "laptop")
        self.assertEqual(extract_item(text), "laptop")

    def test_security_request(self):
        self.assertEqual(infer_intent("Please report a phishing incident"), "SECURITY_INCIDENT")


if __name__ == "__main__":
    unittest.main()
