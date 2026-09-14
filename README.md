# KnowledgeOS

KnowledgeOS is a knowledge-grounded intelligent workflow orchestration platform for enterprise requests. Employees describe requests in natural language; the system retrieves relevant organizational knowledge, uses a local LLM to understand and extract request attributes, and then applies deterministic policy/workflow rules for routing, approvals, processing, tracking, and audit history.

## Architecture

```text
Employee Natural Language
        ↓
AI Service (RAG + Ollama)
        ↓
Intent + Entities + Department + Priority + Evidence
        ↓
Backend Policy / Workflow Engine
        ↓
Dynamic Routing + Approvals + Processing
        ↓
Workflow Tracking + Audit Trail
```

The design intentionally separates responsibilities:

- **Ollama/LLM:** understand, extract, and ground the request in retrieved enterprise knowledge.
- **RAG:** retrieve relevant policy/SOP evidence and document versions.
- **Backend rules/workflow engine:** decide routing, approval stages, escalation, and execution deterministically.
- **MongoDB:** persist users, requests, workflow stages, decisions, evidence, and audit events.
- **React frontend:** provide the Request Center, workflow queue, tracking timeline, knowledge UI, and role-aware dashboard.

## Supported Departments

1. HR
2. IT
3. Information Security
4. Finance & Procurement
5. Administration & Facilities

## Supported Roles

- Employee
- Reporting Manager
- Department Processor
- Department Head
- HR Administrator
- Knowledge Administrator
- System Administrator

## Supported Workflows

- Leave Request
- Work From Home Request
- IT Service / Laptop Request
- Access Request
- Reimbursement
- Purchase Request
- Security Incident
- Facilities / Safety Request

Purchase routing is policy-driven. For example, different purchase amount tiers can produce different approval stages instead of asking the LLM to invent a route.

## Tech Stack

- Frontend: React 19, Vite, Tailwind CSS, React Router
- Backend: Node.js, Express.js, MongoDB, JWT
- AI Service: Python, FastAPI, sentence-transformers, RAG
- Local LLM: Ollama

## Project Structure

```text
KnowledgeOS/
├── frontend/        # React application
├── backend/         # Express API, auth, workflow/policy engine, MongoDB models
├── ai-service/      # FastAPI, RAG, retrieval, request intelligence
├── data/documents/  # Enterprise knowledge documents
└── documents/       # Project document assets
```

## Requirements

Install:

- Node.js
- pnpm
- Python 3
- MongoDB
- Ollama

The default local LLM configuration uses Ollama at `http://127.0.0.1:11434` with the project-configured model. Make sure the configured model is available before testing request intelligence.

## Environment Variables

### Backend: `backend/.env`

```env
MONGODB_URI=mongodb://127.0.0.1:27017/knowledgeos
JWT_SECRET=replace-with-a-local-secret
PORT=5000
AI_SERVICE_URL=http://127.0.0.1:8000
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

`FRONTEND_ORIGINS` is optional. The backend already allows the normal Vite development/preview origins (`localhost` and `127.0.0.1` on ports 5173 and 4173). Add another frontend origin here if you use a different port or host.

### Frontend: optional `frontend/.env`

```env
VITE_API_URL=http://localhost:5000/api
```

### AI service: `ai-service/.env`

Use the variables supported by the current AI-service configuration. Do not commit secrets or API keys.

**Never commit `.env` files or credentials.**

## Installation

### 1. Frontend

```powershell
cd frontend
pnpm install
```

### 2. Backend

```powershell
cd backend
pnpm install
```

### 3. AI Service

```powershell
cd ai-service
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

If PowerShell blocks activation, use the Python environment through its executable directly or configure the local PowerShell execution policy appropriately.

## Run the Complete System

KnowledgeOS has three application services. Run them in separate terminals.

### Terminal 1 — AI Service

```powershell
cd ai-service
.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

AI service:

```text
http://127.0.0.1:8000
```

### Terminal 2 — Backend

```powershell
cd backend
pnpm dev
```

Backend:

```text
http://localhost:5000
```

Health check:

```text
http://localhost:5000/api/health
```

### Terminal 3 — Frontend

```powershell
cd frontend
pnpm dev
```

Frontend:

```text
http://localhost:5173
```

Open the frontend URL in the browser.

## CORS Configuration

The browser communicates with the **Express backend**, not directly with the AI service. The backend communicates server-to-server with FastAPI.

The backend CORS configuration allows:

- `http://localhost:5173`
- `http://127.0.0.1:5173`
- `http://localhost:4173`
- `http://127.0.0.1:4173`
- Any additional origins listed in `FRONTEND_ORIGINS`

If you change the Vite port, add that exact origin to `FRONTEND_ORIGINS` and restart the backend.

## Seed Demo Users

From the backend directory:

```powershell
cd backend
pnpm run seed
```

The project seed contains demo accounts for the configured roles, including employee, manager, processors, HR, security, knowledge administration, and system administration users.

## Main API Flow

### Authentication

```text
POST /api/auth/login
GET  /api/auth/me
```

### Knowledge administration

```text
POST /api/knowledge/upload
POST /api/knowledge/reindex
GET  /api/knowledge/documents
POST /api/knowledge/search
GET  /api/knowledge/file/:filename
```

Upload and reindex require Knowledge Administrator or System Administrator authorization. Document listing, grounded search, and PDF retrieval require an authenticated session; PDF retrieval accepts only a filename ending in `.pdf` and is resolved by the AI service against its knowledge root.

### Request intelligence

```text
POST /api/requests/analyze
```

This is a preview operation. It runs RAG + request intelligence and returns analysis, evidence, and the deterministic workflow route without creating a database request.

### Create a workflow

```text
POST /api/requests
```

The employee's natural-language request is analyzed again, grounded, resolved through the policy workflow engine, and persisted with its workflow stages and initial audit event.

### Request list and tracking

```text
GET  /api/requests
GET  /api/requests/:id
```

Employees see their own requests. Workflow roles can access the workflow queue.

### Workflow action

```text
POST /api/requests/:id/action
```

Supported actions:

```text
APPROVE
REJECT
PROCESS
ESCALATE
```

The backend verifies the active stage's role and department before advancing the workflow. Every action is recorded in decision history and the audit trail.

The authoritative workflow engine is `backend/services/policyWorkflowEngine.js`. It reads its configured purchase thresholds from `backend/config/policies.js`; no React component or LLM prompt decides a route. Access requests are deterministically sent to IT or Information Security from the extracted resource classification, and High/Critical incidents are escalated after security triage.

The legacy `/api/requests/:id/decision` endpoint remains available for compatibility and uses the same workflow action handler.

## RAG Knowledge Store

The AI service maintains its indexed knowledge store under:

```text
ai-service/vector_store/
```

The enterprise source documents are stored under:

```text
data/documents/
```

The retrieval layer is used both for knowledge answers and request-aware workflow grounding.

## Using the Application

### Employee

Go to **Request Center** and describe a request naturally, for example:

```text
I want to purchase a laptop for ₹80,000
```

KnowledgeOS should show:

- detected intent
- department
- priority
- confidence
- extracted entities
- retrieved knowledge evidence
- policy/workflow route
- workflow stages

Then choose **Create Workflow** to persist it.

### Workflow roles

Managers, processors, department heads, and HR administrators can open the **Workflow Queue**, inspect the active stage, and perform an authorized action. **Track Workflow** opens the full timeline, decision history, audit trail, and attached knowledge evidence.

## Important Design Rule

The LLM does **not** decide enterprise routing on its own. It supplies structured understanding and grounded evidence. The deterministic policy/workflow engine controls the actual workflow route. This keeps approval thresholds and routing behavior reproducible and auditable.

## Local Development Notes

- Use **pnpm**, not npm, for the Node services in this repository.
- MongoDB must be reachable before starting the backend.
- Ollama should already be running and expose its configured model; do not start a second Ollama server on the same port.
- Start FastAPI before testing AI-backed request analysis.
- Start the backend before opening the frontend request workflow.
- If the browser reports a CORS error after changing ports, verify `FRONTEND_ORIGINS` and restart the backend.
- Do not commit secrets, `.env` files, database credentials, or API keys.
