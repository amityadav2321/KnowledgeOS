# KnowledgeOS — Review Prototype

AI-assisted enterprise knowledge intelligence and workflow automation demo for the college panel review.

## Demo paths

- `/` — platform overview
- `/documents` — 23-document knowledge repository
- `/chat` — local semantic-style document assistant
- `/requests` — leave and device request workflows
- `/dashboard` — simple prototype statistics

## Run

Install dependencies in each service, then start `frontend`, `backend`, and `ai-service` in separate terminals. The frontend has an offline demo search fallback so the presentation is usable before the Python service is started.

```powershell
cd frontend; pnpm install; pnpm dev
cd ../backend; pnpm install; pnpm dev
cd ../ai-service; pip install -r requirements.txt; uvicorn main:app --reload --port 8000
```

The supplied PDFs are currently in `documents/`; move/copy them into the matching folders under `data/documents/` before final packaging if the panel needs downloadable source files.

## Scope

This is intentionally a limited prototype: no authentication, RBAC, external LLM API, production deployment, analytics, or notifications.
