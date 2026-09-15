from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.api.document_file_api import router as document_file_router
from app.api.intelligence_api import router as intelligence_router
from app.api.knowledge_api import router as knowledge_router
from app.services.intelligence.request_extraction import infer_intent, classify_action_intent, DEPARTMENT_BY_INTENT
from app.services.rag.domain_guard import is_in_scope_question, out_of_scope_message
from app.services.rag.local_generator import generate_local_answer
from app.services.rag.query_optimizer import optimize_query

app = FastAPI(title="KnowledgeOS AI Service", version="1.0.0", description="Knowledge-grounded request intelligence and local RAG service for KnowledgeOS.")
app.add_middleware(CORSMiddleware, allow_origin_regex=r"https?://(localhost|127\\.0\\.0\\.1)(:\\d+)?$", allow_methods=["*"], allow_headers=["*"], allow_credentials=False)
app.include_router(intelligence_router)
app.include_router(knowledge_router)
app.include_router(document_file_router)

class SearchRequest(BaseModel):
    question: str
    top_k: int = 5

@app.get("/")
def root():
    return {"service": "KnowledgeOS AI Service", "status": "running"}

@app.get("/health")
def health():
    return {"status": "ok", "service": "ai-service"}

def confidence_from_score(score, has_source):
    """Calibrate UI confidence from the hybrid retrieval score instead of treating every match as high confidence."""
    if not has_source:
        return "No relevant match"
    value = float(score or 0)
    if value >= 0.45:
        return "High"
    if value >= 0.28:
        return "Medium"
    return "Low"

@app.post("/search")
def search(payload: SearchRequest):
    question = payload.question.strip()
    if not question:
        return {"answer": "Please enter a question.", "source": None, "file": None, "sources": [], "score": 0, "confidence": "No relevant match", "action_required": False, "out_of_scope": False}
    if not is_in_scope_question(question):
        intent = infer_intent(question)
        action_kind = classify_action_intent(question)
        return {"answer": out_of_scope_message(), "source": None, "file": None, "department": None, "document_id": None, "version": None, "status": None, "effective_date": None, "review_date": None, "related": [], "score": 0, "confidence": "Out of scope", "sources": [], "action_required": False, "action_kind": action_kind, "intent": intent, "recommended_workflow": None, "retrieval_query": None, "retrieval_optimized": False, "out_of_scope": True}

    retrieval_query = optimize_query(question)
    result = generate_local_answer(retrieval_query, top_k=max(1, min(payload.top_k, 10)))
    sources = result.get("sources") or []
    best = sources[0] if sources else {}
    intent = infer_intent(question)
    action_kind = classify_action_intent(question)
    action_required = action_kind in {"ACTION_REQUEST", "ACTION_HOW_TO"}
    recommendation = None
    if action_required and intent:
        label_map = {"LEAVE_REQUEST":"Leave Request", "WFH_REQUEST":"Work From Home Request", "IT_SERVICE_REQUEST":"IT Service Request", "ACCESS_REQUEST":"Access Request", "REIMBURSEMENT_REQUEST":"Reimbursement / Expense Refund", "PURCHASE_REQUEST":"Purchase Request", "SECURITY_INCIDENT":"Security Incident Report", "FACILITIES_REQUEST":"Facilities Request"}
        label = label_map.get(intent, intent.replace("_", " ").title())
        recommendation = {"id": intent, "label": f"Start {label}", "department": DEPARTMENT_BY_INTENT.get(intent), "action_kind": action_kind, "reason": f"Detected explicit {label.lower()} language in the original request."}

    score = float(best.get("score", 0) or 0)
    return {"answer": result.get("answer", ""), "source": best.get("title"), "file": best.get("source_file") or best.get("file"), "department": best.get("department"), "document_id": best.get("document_id"), "version": best.get("version"), "status": best.get("status"), "effective_date": best.get("effective_date"), "review_date": best.get("review_date"), "related": [item.get("title") for item in sources[1:] if item.get("title")], "score": score, "confidence": confidence_from_score(score, bool(best)), "sources": sources, "action_required": action_required, "action_kind": action_kind, "intent": intent, "recommended_workflow": recommendation, "retrieval_query": retrieval_query, "retrieval_optimized": retrieval_query.lower() != question.lower(), "out_of_scope": False}
