# KnowledgeOS Phase 1 Prototype

The panel demonstration is deliberately limited to 23 supplied enterprise documents, local document retrieval, a document assistant interface, and two workflow forms (leave request and device request).

Not included: authentication, role permissions, external LLM calls, RAG generation, production deployment, notification/email integrations, analytics, knowledge validation, conflict detection, freshness, or knowledge graphs.

The FastAPI service uses locally extracted PDF text plus chunking and TF-IDF cosine similarity. It is a transparent retrieval implementation, not a trained large language model and it does not make accuracy claims.
