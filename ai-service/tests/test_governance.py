import unittest

from app.services.knowledge_governance import normalize_document_title, find_document_alerts


class GovernanceTests(unittest.TestCase):
    def test_normalizes_versioned_titles(self):
        self.assertEqual(normalize_document_title("Leave Policy v3.0.pdf"), "leave policy")
        self.assertEqual(normalize_document_title("leave-policy-V2.pdf"), "leave policy")

    def test_detects_duplicate_versions_and_multiple_active(self):
        documents = [
            {"document_id": "KOS-HR-001", "title": "Leave Policy", "source_file": "leave-v2.pdf", "version": "2.0", "status": "Active", "department": "HR", "text": "Annual leave is 20 days."},
            {"document_id": "KOS-HR-001", "title": "Leave Policy", "source_file": "leave-v3.pdf", "version": "3.0", "status": "Active", "department": "HR", "text": "Annual leave is 24 days."},
        ]
        alerts = find_document_alerts(documents)
        kinds = {alert["type"] for alert in alerts}
        self.assertIn("multiple_versions", kinds)
        self.assertIn("multiple_active_versions", kinds)
        self.assertIn("content_conflict", kinds)


if __name__ == "__main__":
    unittest.main()
