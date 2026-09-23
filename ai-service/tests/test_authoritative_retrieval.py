import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.main import app
from app.services.rag.context_builder import build_context


class AuthoritativeRetrievalTests(unittest.TestCase):
    def test_casual_leave_prefers_current_leave_policy_and_search_api(self):
        question = "How many casual leaves do employees get?"
        context = build_context(question)
        self.assertTrue(context["sources"])
        primary = context["sources"][0]
        self.assertEqual(primary["document_id"], "KOS-HR-POL-001")
        self.assertEqual(str(primary["version"]).lower().lstrip("v"), "3.0")
        self.assertEqual(primary["status"], "Active")

        with patch("app.main.optimize_query", side_effect=lambda value: value):
            with patch("app.services.rag.local_generator.generate_with_fallback",
                       return_value=("6 days per year [1]", "test")):
                response = TestClient(app).post("/search", json={"question": question})
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["document_id"], "KOS-HR-POL-001")
        self.assertEqual(str(body["version"]).lower().lstrip("v"), "3.0")
        self.assertEqual(body["status"], "Active")

    def test_probation_query_keeps_relevant_sop_primary(self):
        context = build_context("How does employee probation and confirmation work?")
        self.assertTrue(context["sources"])
        self.assertEqual(context["sources"][0]["document_id"], "KOS-HR-SOP-017")

    def test_superseded_leave_policy_versions_are_not_selected(self):
        context = build_context("How many casual leaves do employees get?")
        leave_sources = [s for s in context["sources"] if s["document_id"] == "KOS-HR-POL-001"]
        self.assertTrue(leave_sources)
        self.assertTrue(all(s["status"] == "Active" for s in leave_sources))
        self.assertTrue(all(str(s["version"]).lower().lstrip("v") == "3.0" for s in leave_sources))

    def test_attendance_query_retrieves_attendance_policy(self):
        context = build_context("What is the attendance policy for working hours?")
        self.assertTrue(context["sources"])
        self.assertEqual(context["sources"][0]["document_id"], "KOS-HR-POL-003")


if __name__ == "__main__":
    unittest.main()
