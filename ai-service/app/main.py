from fastapi import FastAPI

from app.api.intelligence_api import router as intelligence_router
from app.api.knowledge_api import router as knowledge_router


app = FastAPI(
    title="KnowledgeOS AI Service",
    version="1.0.0",
    description="Knowledge-grounded request intelligence and RAG service for KnowledgeOS.",
)

app.include_router(intelligence_router)
app.include_router(knowledge_router)


@app.get("/")
def root():
    return {
        "service": "KnowledgeOS AI Service",
        "status": "running",
    }


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "ai-service",
    }
