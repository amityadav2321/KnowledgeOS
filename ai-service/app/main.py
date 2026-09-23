from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import re
from app.api.document_file_api import router as document_file_router
from app.api.intelligence_api import router as intelligence_router
from app.api.knowledge_api import router as knowledge_router
from app.services.intelligence.request_extraction import infer_intent, classify_action_intent, DEPARTMENT_BY_INTENT
from app.services.rag.domain_guard import is_in_scope_question, out_of_scope_message
from app.services.rag.local_generator import generate_local_answer
from app.services.rag.query_optimizer import optimize_query

app=FastAPI(title="KnowledgeOS AI Service",version="1.0.0",description="Knowledge-grounded request intelligence and local RAG service for KnowledgeOS.")
app.add_middleware(CORSMiddleware,allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?$",allow_methods=["*"],allow_headers=["*"],allow_credentials=False)
app.include_router(intelligence_router);app.include_router(knowledge_router);app.include_router(document_file_router)
class SearchRequest(BaseModel):
    question:str
    top_k:int=5
@app.get("/")
def root(): return {"service":"KnowledgeOS AI Service","status":"running"}
@app.get("/health")
def health(): return {"status":"ok","service":"ai-service"}
def confidence_from_score(score,has_source,source=None,runner_up_score=0):
    if not has_source:return "No relevant match"
    value=float(score or 0)
    source=source or {}
    status=str(source.get("status","")).strip().lower()
    # High confidence needs a strong lead and a current source; similarity
    # alone is not enough when retrieval found competing evidence.
    if value>=0.50 and status=="active" and value-float(runner_up_score or 0)>=0.06:
        return "High"
    return "Medium" if value>=0.28 else "Low"
@app.post("/search")
def search(payload:SearchRequest):
    question=payload.question.strip()
    if not question:return {"answer":"Please enter a question.","source":None,"file":None,"sources":[],"score":0,"confidence":"No relevant match","action_required":False,"out_of_scope":False}
    if not is_in_scope_question(question):
        intent="KNOWLEDGE_QUERY";action_kind="KNOWLEDGE_ONLY"
        return {"answer":out_of_scope_message(),"source":None,"file":None,"department":None,"document_id":None,"version":None,"status":None,"effective_date":None,"review_date":None,"related":[],"score":0,"confidence":"Out of scope","sources":[],"action_required":False,"action_kind":action_kind,"intent":intent,"recommended_workflow":None,"retrieval_query":None,"retrieval_optimized":False,"out_of_scope":True}
    retrieval_query=optimize_query(question)
    detected_intent=infer_intent(question)
    device_terms=("laptop", "computer", "monitor", "phone", "device", "equipment", "printer", "desktop", "tablet")
    explicit_purchase=any(re.search(rf"\b{term}\b",question.lower()) for term in ("purchase", "buy", "procure", "order"))
    mentions_device=any(re.search(rf"\b{re.escape(term)}\b",question.lower()) for term in device_terms)
    if detected_intent == "PURCHASE_REQUEST" and mentions_device and not explicit_purchase:
        retrieval_query=f"{retrieval_query} IT hardware procurement purchase request process"
    result=generate_local_answer(question,top_k=max(1,min(payload.top_k,10)),retrieval_query=retrieval_query)
    sources=result.get("sources") or [];best=sources[0] if sources else {}
    intent=infer_intent(question);action_kind=classify_action_intent(question);action_required=action_kind in {"ACTION_REQUEST","ACTION_HOW_TO"};recommendation=None
    if not action_required:
        intent="KNOWLEDGE_QUERY"
    if action_required and intent:
        label_map={"LEAVE_REQUEST":"Leave Request","WFH_REQUEST":"Work From Home Request","IT_SERVICE_REQUEST":"IT Service Request","ACCESS_REQUEST":"Access Request","REIMBURSEMENT_REQUEST":"Reimbursement / Expense Refund","PURCHASE_REQUEST":"Purchase Request","SECURITY_INCIDENT":"Security Incident Report","FACILITIES_REQUEST":"Facilities Request"}
        label=label_map.get(intent,intent.replace("_"," ").title())
        recommendation={"id":intent,"label":f"Start {label}","department":DEPARTMENT_BY_INTENT.get(intent),"action_kind":action_kind,"reason":f"Detected explicit {label.lower()} language in the original request."}
    score=float(best.get("score",0) or 0)
    runner_up_score=float(sources[1].get("score",0) or 0) if len(sources)>1 else 0
    return {"answer":result.get("answer",""),"answer_provider":result.get("answer_provider"),"source":best.get("title"),"file":best.get("source_file") or best.get("file"),"department":best.get("department"),"document_id":best.get("document_id"),"version":best.get("version"),"status":best.get("status"),"effective_date":best.get("effective_date"),"review_date":best.get("review_date"),"related":[item.get("title") for item in sources[1:] if item.get("title")],"score":score,"confidence":confidence_from_score(score,bool(best),best,runner_up_score),"sources":sources,"action_required":action_required,"action_kind":action_kind,"intent":intent,"recommended_workflow":recommendation,"retrieval_query":retrieval_query,"retrieval_optimized":retrieval_query.lower()!=question.lower(),"out_of_scope":False}
