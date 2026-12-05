# KnowledgeOS

## AI-Assisted Enterprise Knowledge Intelligence & Dynamic Workflow Automation Platform Using Semantic Search and Retrieval-Augmented Generation (RAG)

KnowledgeOS is an enterprise-focused platform that connects **organizational knowledge, semantic search, Retrieval-Augmented Generation (RAG), local LLM intelligence, deterministic policy evaluation, dynamic workflow routing, approvals, processing, tracking, and audit trails** in one system.

The core idea is simple:

> An employee describes what they need in natural language. KnowledgeOS uses enterprise knowledge to understand and ground the request, extracts structured information with AI, and then lets the backend apply deterministic organizational policies to decide the actual workflow.

KnowledgeOS is deliberately designed around a clear separation of responsibilities:

- **AI understands** the request.
- **RAG retrieves** relevant organizational knowledge and evidence.
- **The backend decides and executes** the business workflow according to configured policies.
- **The database records** requests, decisions, workflow state, and audit history.

This makes the platform suitable for demonstrating an explainable and auditable approach to AI-assisted enterprise automation.

---

## 👥 Team Members:

- Amit Yadav
- Akshay Aute
- Abhijit Bamdale

___

## Table of Contents

- [Project Overview](#project-overview)
- [Why KnowledgeOS Was Built](#why-knowledgeos-was-built)
- [Problem Statement](#problem-statement)
- [Solution](#solution)
- [Purpose](#purpose)
- [Key Benefits](#key-benefits)
- [Core Features](#core-features)
- [How the System Works](#how-the-system-works)
- [Overall Architecture](#overall-architecture)
- [Architecture Components](#architecture-components)
- [RAG Pipeline](#rag-pipeline)
- [Dynamic Workflow Automation](#dynamic-workflow-automation)
- [AI vs Backend Responsibilities](#ai-vs-backend-responsibilities)
- [Enterprise Departments](#enterprise-departments)
- [Roles and Access](#roles-and-access)
- [Supported Request Types](#supported-request-types)
- [End-to-End Example](#end-to-end-example)
- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Clone the Repository](#clone-the-repository)
- [Environment Configuration](#environment-configuration)
- [Install Dependencies](#install-dependencies)
- [MongoDB Setup](#mongodb-setup)
- [Ollama and Local LLM Setup](#ollama-and-local-llm-setup)
- [Run KnowledgeOS](#run-knowledgeos)
- [Verify Services](#verify-services)
- [Seed Demo Users](#seed-demo-users)
- [Demo Accounts](#demo-accounts)
- [Knowledge Base and Documents](#knowledge-base-and-documents)
- [Using the Application](#using-the-application)
- [API Overview](#api-overview)
- [Testing](#testing)
- [CI / Quality](#ci--quality)
- [Security Design](#security-design)
- [Research and Academic Purpose](#research-and-academic-purpose)
- [Design Decisions](#design-decisions)
- [Future Improvements](#future-improvements)
- [Troubleshooting](#troubleshooting)
- [Project Status](#project-status)
- [Contributors](#contributors)
- [License](#license)

---

# Project Overview

KnowledgeOS is designed as an **AI-assisted enterprise knowledge and workflow platform**, rather than as a simple chatbot.

A traditional enterprise knowledge system may help an employee find a policy. A traditional workflow system may let an employee submit a structured request. KnowledgeOS connects these two ideas:

```text
Enterprise Knowledge
        +
AI Request Understanding
        +
Semantic Retrieval / RAG
        +
Policy Evaluation
        +
Dynamic Workflow
        +
Approvals & Processing
        +
Tracking & Audit
        ↓
KnowledgeOS
```

The platform is intended to demonstrate how local AI can assist enterprise processes while keeping important business decisions under deterministic backend control.

---

# Why KnowledgeOS Was Built

Organizations store important information across many sources, including:

- HR policies
- Leave and attendance rules
- IT procedures
- Access policies
- Information-security procedures
- Procurement rules
- Reimbursement policies
- Facilities procedures
- Standard Operating Procedures (SOPs)
- Internal knowledge documents

Employees may need to search several documents before they can understand:

1. What policy applies.
2. Which department handles the request.
3. Whether approval is required.
4. Which person or role should act.
5. What information must be provided.
6. What happens after submission.
7. How the request can be tracked.

KnowledgeOS attempts to reduce this fragmentation by bringing knowledge understanding and workflow execution into a single application.

---

# Problem Statement

Many systems solve only one part of the enterprise process.

### Knowledge systems

They can provide document search and information retrieval, but may stop after answering the employee's question.

### Chatbots

They can understand natural-language questions, but an LLM alone should not be trusted to independently determine sensitive organizational workflow decisions.

### Traditional workflow systems

They can execute predefined processes, but usually require employees to know the correct form, category, department, and structured inputs before starting.

### The gap

The missing connection is:

```text
Natural Language
      ↓
Knowledge Understanding
      ↓
Business Policy
      ↓
Actual Workflow
```

KnowledgeOS addresses this gap by combining:

**Natural Language + Local LLM + Semantic Search + RAG + Policy Engine + Dynamic Workflow + Auditability**

---

# Solution

An employee can describe a request naturally, for example:

```text
I want to purchase a laptop for ₹80,000 for development work.
```

KnowledgeOS can use the AI layer to identify information such as:

- Intent
- Request type
- Relevant entities
- Amount
- Purpose
- Department
- Action intent
- Relevant enterprise knowledge
- Supporting evidence

The backend then evaluates the extracted information against configured policies and generates the appropriate workflow.

Conceptually:

```text
Employee Request
       ↓
AI Request Intelligence
       ↓
Query Optimization
       ↓
Semantic Retrieval / RAG
       ↓
Relevant Knowledge + Evidence
       ↓
Structured Request Information
       ↓
Deterministic Policy Evaluation
       ↓
Dynamic Workflow Route
       ↓
Approval / Processing
       ↓
Completion
       ↓
Audit Trail
```

---

# Purpose

KnowledgeOS has five primary objectives.

### 1. Enterprise Knowledge Management

Provide a structured way to store, process, index, search, and retrieve organizational documents and policies.

### 2. Semantic Search and RAG

Find information based on semantic meaning rather than depending only on exact keyword matches.

### 3. AI-Assisted Request Understanding

Use a local LLM to understand employee requests and convert natural language into structured information.

### 4. Dynamic Workflow Automation

Use AI-extracted information together with deterministic business policies to generate the appropriate workflow path.

### 5. Governance and Auditability

Maintain evidence, decisions, workflow stages, status transitions, and audit events so that actions can be inspected later.

---

# Key Benefits

## Employees

- Submit requests in natural language.
- Avoid needing to understand internal routing rules.
- Search organizational knowledge semantically.
- Receive knowledge-grounded answers.
- See relevant supporting evidence.
- Start recommended workflows for actionable requests.
- Track request status and workflow progress.

## Managers

- View requests that require approval.
- Review request context and evidence.
- Approve or reject requests.
- Maintain a decision history.

## Department Processors

- Receive requests routed to their department.
- Process requests through defined workflow stages.
- Perform authorized actions.
- Escalate requests when required.

## Administrators

- Manage enterprise knowledge.
- Upload and reindex documents.
- Manage organizational workflows and policies.
- Control role-based access.
- Inspect audit history.

## Research / Academic Use

KnowledgeOS demonstrates the integration of:

- Large Language Models
- Local AI inference
- Retrieval-Augmented Generation
- Embeddings
- Semantic Search
- Query Optimization
- Reranking
- Enterprise Knowledge Management
- Policy-Based Decision Systems
- Dynamic Workflow Automation
- Role-Based Access Control
- Evidence-based explainability
- Auditability

---

# Core Features

### Knowledge Intelligence

- Enterprise document ingestion
- PDF processing
- Text cleaning
- Chunking
- Metadata extraction
- Semantic embeddings
- Vector-store based retrieval
- Query optimization
- Result reranking
- Context construction
- Knowledge-grounded responses
- Source/evidence information
- Domain/out-of-scope protection

### AI Request Intelligence

- Natural-language request analysis
- Intent inference
- Action-intent classification
- Entity/request attribute extraction
- Department inference
- Structured request intelligence
- Local LLM integration through Ollama

### Dynamic Workflow

- Request creation
- Policy evaluation
- Department routing
- Approval stages
- Processing stages
- State transitions
- Escalation
- Completion
- Workflow tracking

### Enterprise Governance

- JWT authentication
- Password hashing
- Role-based authorization
- Department-aware access control
- Audit trail
- Evidence associated with decisions
- Backend-controlled workflow execution

---

# How the System Works

At a high level, KnowledgeOS follows this architecture:

```text
┌───────────────────────────────┐
│          Employee             │
│   Natural Language Request    │
└───────────────┬───────────────┘
                │
                ▼
┌───────────────────────────────┐
│        React Frontend         │
│ Request Center / Dashboard    │
└───────────────┬───────────────┘
                │ REST API
                ▼
┌───────────────────────────────┐
│      Node.js + Express        │
│ Auth / Requests / Policies    │
│ Workflow / Audit / MongoDB    │
└───────────────┬───────────────┘
                │
                │ AI request analysis / RAG
                ▼
┌───────────────────────────────┐
│        FastAPI AI Service     │
│ Intelligence / RAG / Search   │
└───────────────┬───────────────┘
                │
        ┌───────┴────────┐
        ▼                ▼
┌───────────────┐  ┌───────────────┐
│ Sentence      │  │   Ollama      │
│ Transformers  │  │ Local LLM     │
│ Embeddings    │  │ llama3.2:3b   │
└───────┬───────┘  └───────────────┘
        │
        ▼
┌───────────────────────────────┐
│ Knowledge / Vector Store      │
│ Documents + Indexed Chunks    │
└───────────────────────────────┘
```

---

# Overall Architecture

```text
                             KNOWLEDGEOS

 ┌─────────────────────────────────────────────────────────────┐
 │                         FRONTEND                            │
 │                         React + Vite                        │
 │                                                             │
 │  Authentication | Request Center | Dashboard | Knowledge   │
 │  Workflow Queue | Request Details | Tracking | Admin UI    │
 └───────────────────────────┬─────────────────────────────────┘
                             │ HTTP / REST
                             ▼
 ┌─────────────────────────────────────────────────────────────┐
 │                          BACKEND                            │
 │                      Node.js + Express                      │
 │                                                             │
 │ Auth | Authorization | Request APIs | Policy Engine        │
 │ Workflow Engine | Approvals | Processing | Audit Trail     │
 └───────────────┬──────────────────────────┬──────────────────┘
                 │                          │
                 │ Mongoose                 │ HTTP
                 ▼                          ▼
        ┌──────────────────┐      ┌───────────────────────────┐
        │     MongoDB      │      │      FASTAPI AI SERVICE   │
        │                  │      │                           │
        │ Users            │      │ Request Intelligence      │
        │ Requests         │      │ Embeddings                │
        │ Workflows        │      │ Semantic Search           │
        │ Decisions        │      │ RAG                       │
        │ Evidence         │      │ Query Optimization        │
        │ Audit Events     │      │ Reranking                 │
        └──────────────────┘      └─────────────┬─────────────┘
                                                │
                          ┌─────────────────────┴──────────────┐
                          │                                    │
                          ▼                                    ▼
                ┌───────────────────┐             ┌────────────────────┐
                │ Sentence          │             │      Ollama        │
                │ Transformers      │             │    Local LLM       │
                │ Embedding Model   │             │    llama3.2:3b      │
                └─────────┬─────────┘             └────────────────────┘
                          │
                          ▼
                ┌──────────────────────────────┐
                │ Enterprise Knowledge Base   │
                │ documents/ + vector_store/  │
                └──────────────────────────────┘
```

### Architectural principle

The AI service is responsible for **understanding and retrieval**. The Node.js backend remains responsible for **authorization, policy evaluation, workflow execution, persistence, and auditability**.

---

# Architecture Components

## 1. React Frontend

The frontend is the user-facing application.

It is built with React and Vite and provides interfaces for:

- Authentication
- Employee request submission
- Knowledge search
- Request analysis
- Recommended workflows
- Workflow queue
- Approvals
- Processing
- Request tracking
- Knowledge/document administration
- Role-aware dashboards

The frontend communicates with the Node.js backend through REST APIs.

The frontend is not responsible for making authoritative business decisions.

---

## 2. Node.js + Express Backend

The backend is the central application and business layer.

It handles:

- Authentication
- JWT verification
- Authorization
- Role checks
- Department checks
- Request creation
- Request retrieval
- Workflow generation
- Policy evaluation
- Approval handling
- Processing actions
- Escalation
- Audit logging
- MongoDB persistence
- AI-service communication

The backend is the final authority for enterprise workflow execution.

Important implementation areas include:

```text
backend/server.js
backend/config/
backend/middleware/
backend/models/
backend/services/
backend/scripts/
backend/tests/
```

---

## 3. FastAPI AI Service

The AI service is isolated from the main application backend so that AI functionality can evolve independently.

Current application areas include:

```text
ai-service/app/api/
ai-service/app/services/intelligence/
ai-service/app/services/rag/
ai-service/app/services/
```

The FastAPI application exposes knowledge, intelligence, document-file, search, and health functionality.

The service includes components for:

- Request extraction
- Request analysis
- Intent inference
- Action-intent classification
- Embeddings
- Retrieval
- Reranking
- Query optimization
- RAG context construction
- Local generation
- Domain guarding
- Document ingestion
- PDF processing
- Metadata extraction
- Knowledge governance
- Version detection
- Conflict detection

---

## 4. AI model providers

KnowledgeOS supports local Ollama and hosted Gemini or OpenAI-compatible chat APIs. Set these values in `ai-service/.env`; changing the API key or model does not require a code change:

```dotenv
LLM_PROVIDER=auto
LLM_API_KEY=
LLM_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-4o-mini
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=llama3.2:3b
```

With `LLM_PROVIDER=auto`, a configured API key selects the hosted provider; without one, KnowledgeOS uses Ollama. For Gemini, use `LLM_PROVIDER=gemini` and `GEMINI_API_KEY`; the current default model is `gemini-3.6-flash`. Set `LLM_PROVIDER=openai-compatible` for a compatible hosted endpoint and configure its key, base URL, and model. If hosted inference fails, the AI service attempts Ollama, then uses the grounded extractive answer path if Ollama is unavailable. Keep API keys only in the ignored `.env` file.

Indexing reads PDFs from both repository `documents/` and legacy `data/documents/`. See [AI research evaluation](ai-service/evaluation/README.md) for the labeled dataset format, reproducible report command, and limitations of automatic answer scores.

---

## 5. MongoDB

MongoDB stores application state and enterprise workflow data.

The backend uses Mongoose for MongoDB integration.

The database can contain information such as:

- Users
- Roles
- Departments
- Requests
- Workflow state
- Decisions
- Evidence
- Audit events

The connection string is configured through `MONGODB_URI`.

---

# RAG Pipeline

RAG stands for **Retrieval-Augmented Generation**.

KnowledgeOS does not depend only on the general knowledge of an LLM. It first searches the enterprise knowledge base and uses relevant retrieved information as context.

The pipeline is approximately:

```text
User Question / Request
          ↓
Text Normalization
          ↓
Question / Intent Analysis
          ↓
Query Optimization
          ↓
Embedding Generation
          ↓
Semantic Retrieval
          ↓
Candidate Documents / Chunks
          ↓
Reranking / Relevance Filtering
          ↓
Context Construction
          ↓
Local Generation / Structured Intelligence
          ↓
Answer + Evidence + Metadata
```

Important RAG implementation areas include:

```text
ai-service/app/services/rag/embeddings.py
ai-service/app/services/rag/retriever.py
ai-service/app/services/rag/request_reranker.py
ai-service/app/services/rag/query_optimizer.py
ai-service/app/services/rag/context_builder.py
ai-service/app/services/rag/request_context.py
ai-service/app/services/rag/local_generator.py
ai-service/app/services/rag/vector_store.py
ai-service/app/services/rag/vector_store_manager.py
ai-service/app/services/rag/domain_guard.py
```

The knowledge ingestion side includes:

```text
ai-service/app/services/chunker.py
ai-service/app/services/pdf_processor.py
ai-service/app/services/text_cleaner.py
ai-service/app/services/metadata_extractor.py
ai-service/app/services/ingestion_pipeline.py
ai-service/app/services/knowledge_governance.py
ai-service/app/services/version_detector.py
ai-service/app/services/conflict_detector.py
```

---

# Dynamic Workflow Automation

Dynamic workflow automation is one of the main ideas behind KnowledgeOS.

The workflow does not have to be a single hard-coded path for every request. The backend can use structured request information and configured enterprise policies to determine the appropriate stages.

Example:

```text
Employee Request
       ↓
Identify Request Type
       ↓
Extract Important Attributes
       ↓
Retrieve Relevant Policy
       ↓
Evaluate Backend Policy
       ↓
Determine Department
       ↓
Determine Approval Requirements
       ↓
Create Workflow Stages
       ↓
Approval
       ↓
Department Processing
       ↓
Completion
```

For example, a purchase request may require different processing or approval stages depending on its attributes such as amount, purpose, or category.

The authoritative policy implementation is maintained in:

```text
backend/config/policies.js
```

The workflow logic is implemented through backend services, including:

```text
backend/services/policyWorkflowEngine.js
```

The exact rules should always be read from the current repository configuration rather than assumed from the README.

---

# AI vs Backend Responsibilities

This separation is a central design decision in KnowledgeOS.

| Layer | Responsibility |
|---|---|
| React | User interface and interaction |
| FastAPI AI Service | AI request intelligence and knowledge retrieval |
| Embeddings | Semantic representation of text |
| RAG | Retrieve relevant enterprise context |
| Ollama | Local LLM inference |
| Node.js / Express | Business logic and application APIs |
| Policy Engine | Deterministic business-policy evaluation |
| Workflow Engine | Workflow creation and state transitions |
| MongoDB | Persistent application data |
| Audit Layer | Traceability of actions and decisions |

### What the LLM can do

- Understand natural language.
- Extract relevant information.
- Infer request intent.
- Classify action intent.
- Generate structured intelligence.
- Use retrieved enterprise context.

### What the LLM should not control

- Final authorization decisions.
- Access control.
- Enterprise policy configuration.
- Approval authority.
- Workflow state transitions.
- Audit records.
- Security-sensitive backend rules.

The backend validates and executes the actual business process.

---

# Enterprise Departments

The current project models the following enterprise areas:

1. **HR**
2. **IT**
3. **Information Security**
4. **Finance & Procurement**
5. **Administration & Facilities**

Department values are represented in the application configuration and user data.

---

# Roles and Access

KnowledgeOS includes role-aware workflows for:

| Role | Typical responsibility |
|---|---|
| Employee | Create and track personal requests |
| Reporting Manager | Review and approve employee requests |
| Department Processor | Process requests assigned to a department |
| Department Head | Handle department-level decisions |
| HR Administrator | Manage HR-related administrative workflows |
| Knowledge Administrator | Manage enterprise knowledge |
| System Administrator | System-level administration |

The frontend may hide actions that a user cannot perform, but authorization is enforced by the backend as well.

---

# Supported Request Types

The current system models enterprise requests including:

- Leave Request
- Work From Home Request
- IT Service / Laptop Request
- Access Request
- Reimbursement / Expense Refund
- Purchase Request
- Security Incident
- Facilities Request

The AI layer includes intent handling for these request categories, while the backend policy layer controls the resulting workflow behavior.

---

# End-to-End Example

Consider:

```text
I want to purchase a laptop for ₹80,000 for development work.
```

### 1. Employee submits the request

The request is entered through the React frontend.

### 2. Backend receives the request

The Node.js API authenticates the user and forwards the relevant AI operation to the FastAPI service.

### 3. AI understands the request

The AI layer can identify structured information such as:

```text
Intent: Purchase Request
Entity: Laptop
Amount: ₹80,000
Purpose: Development
```

### 4. Knowledge retrieval

The RAG layer searches the enterprise knowledge base for relevant procurement information.

### 5. Evidence is returned

Relevant document/chunk metadata can be associated with the result so the information can be traced back to enterprise knowledge.

### 6. Backend evaluates policy

The Node.js backend evaluates the applicable policy configuration.

### 7. Dynamic workflow is generated

The workflow engine creates the appropriate approval and processing stages according to the configured policy.

### 8. Authorized users act

Depending on the workflow, authorized users can approve, reject, process, or escalate the request.

### 9. Audit history is recorded

Important workflow actions and decisions are recorded.

### 10. Employee tracks the request

The employee can view the request status and workflow progress.

---

# Technology Stack

## Frontend

- React 19
- Vite
- React Router 7
- Tailwind CSS 4
- Framer Motion
- Lucide React

## Backend

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- bcryptjs
- CORS
- dotenv

## AI Service

- Python 3
- FastAPI
- Uvicorn
- Pydantic
- pypdf
- python-dotenv
- python-multipart
- sentence-transformers

## Local AI

- Ollama
- `llama3.2:3b` by default

## Development

- Git
- GitHub
- pnpm / npm-compatible Node package workflow
- Python virtual environment
- GitHub Actions

The repository's current package manifests should be treated as the source of truth for dependency versions.

---

# Repository Structure

The repository is organized as a multi-service application:

```text
KnowledgeOS/
│
├── .github/
│   └── workflows/
│       └── quality.yml
│
├── ai-service/
│   ├── app/
│   │   ├── api/
│   │   │   ├── document_file_api.py
│   │   │   ├── intelligence_api.py
│   │   │   └── knowledge_api.py
│   │   │
│   │   ├── services/
│   │   │   ├── intelligence/
│   │   │   ├── rag/
│   │   │   ├── chunker.py
│   │   │   ├── conflict_detector.py
│   │   │   ├── ingestion_pipeline.py
│   │   │   ├── knowledge_governance.py
│   │   │   ├── metadata_extractor.py
│   │   │   ├── pdf_processor.py
│   │   │   ├── rag_handoff.py
│   │   │   ├── text_cleaner.py
│   │   │   └── version_detector.py
│   │   │
│   │   └── main.py
│   ├── evaluation/
│   ├── vector_store/
│   └── requirements.txt
│
├── backend/
│   ├── config/
│   ├── middleware/
│   ├── models/
│   ├── scripts/
│   ├── services/
│   ├── tests/
│   ├── .env.example
│   ├── package.json
│   ├── pnpm-lock.yaml
│   └── server.js
│
├── data/
│   └── documents/
│
├── documents/
│
├── docs/
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── .gitignore
├── package.json
├── pnpm-lock.yaml
└── README.md
```

The repository structure may grow as development continues; use the actual repository tree as the source of truth for newly added files.

---

# Prerequisites

Before running KnowledgeOS locally, install:

### Required

- Git
- Node.js
- npm or pnpm
- Python 3
- MongoDB
- Ollama

### Recommended

- VS Code
- Python virtual environments
- A machine with enough RAM for the selected local LLM

The project is intended to run locally without requiring a paid external LLM API.

---

# Clone the Repository

```bash
git clone https://github.com/amityadav2321/KnowledgeOS.git
cd KnowledgeOS
```

If the repository is private, make sure your GitHub account has access before cloning.

---

# Environment Configuration

The backend includes an environment template:

```text
backend/.env.example
```

Create the real environment file:

### Windows PowerShell

```powershell
Copy-Item backend/.env.example backend/.env
```

### macOS / Linux

```bash
cp backend/.env.example backend/.env
```

Then configure:

```env
MONGODB_URI=your_mongodb_connection_string_here
JWT_SECRET=replace_with_a_long_random_secret
PORT=5000
```

For local MongoDB, a typical connection string is:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/knowledgeos
```

Use a strong random value for `JWT_SECRET` outside of demo environments.

### AI environment variables

The AI service reads the following configuration:

```env
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=llama3.2:3b
```

If these variables are not supplied, the current implementation defaults to Ollama, the local Ollama endpoint above, and `llama3.2:3b`.

Do **not** commit real `.env` files or secrets to GitHub. The repository's `.gitignore` excludes `.env` files while keeping `.env.example` available as a template.

---

# Install Dependencies

KnowledgeOS currently contains separate Node.js applications for the frontend and backend plus a Python AI service.

## 1. Frontend

```bash
cd frontend
pnpm install
```

Or:

```bash
npm install
```

## 2. Backend

Open another terminal:

```bash
cd backend
pnpm install
```

Or:

```bash
npm install
```

## 3. AI Service

Open another terminal from the repository root:

```bash
cd ai-service
python -m venv .venv
```

Activate the environment.

### Windows PowerShell

```powershell
.venv\Scripts\Activate.ps1
```

### Windows CMD

```cmd
.venv\Scripts\activate
```

### macOS / Linux

```bash
source .venv/bin/activate
```

Install Python dependencies:

```bash
pip install -r requirements.txt
```

---

# MongoDB Setup

KnowledgeOS requires MongoDB for the backend application data.

You can use either:

- A local MongoDB installation, or
- A MongoDB deployment that provides a connection URI.

For local MongoDB, the default seed script can fall back to:

```text
mongodb://127.0.0.1:27017/knowledgeos
```

When using a configured connection string, put it in:

```text
backend/.env
```

as:

```env
MONGODB_URI=your_connection_string
```

Make sure MongoDB is running before starting the backend or seed script.

---

# Ollama and Local LLM Setup

KnowledgeOS uses Ollama for local LLM inference.

Install Ollama from the official Ollama distribution for your operating system, then make sure the Ollama service is running.

Pull the model used by the current implementation:

```bash
ollama pull llama3.2:3b
```

Start Ollama if it is not already running:

```bash
ollama serve
```

The expected default endpoint is:

```text
http://127.0.0.1:11434
```

You can verify the model is available with:

```bash
ollama list
```

### Important

If you see an error such as:

```text
listen tcp 127.0.0.1:11434: bind: Only one usage of each socket address ...
```

it generally means another Ollama process is already listening on port `11434`. In that situation, you normally do not need to start a second `ollama serve` process; check that the existing Ollama service is running and accessible.

---

# Run KnowledgeOS

KnowledgeOS uses three main services during local development.

```text
Frontend  →  http://localhost:5173
Backend   →  http://localhost:5000
AI        →  http://localhost:8000
Ollama    →  http://127.0.0.1:11434
MongoDB   →  configured MongoDB URI
```

The exact frontend port can change if Vite selects another available port.

## Terminal 1 — Backend

```bash
cd KnowledgeOS/backend
pnpm dev
```

Or:

```bash
npm run dev
```

The backend uses the `PORT` value from `.env`, with the repository template using `5000`.

## Terminal 2 — AI Service

```bash
cd KnowledgeOS/ai-service
```

Activate the virtual environment and run:

```bash
uvicorn app.main:app --reload --port 8000
```

## Terminal 3 — Frontend

```bash
cd KnowledgeOS/frontend
pnpm dev
```

Or:

```bash
npm run dev
```

Open the Vite URL shown in the terminal, normally:

```text
http://localhost:5173
```

---

# Verify Services

## Backend

Check the backend URL configured by the application, normally:

```text
http://localhost:5000
```

## AI Service

The FastAPI service provides:

```text
GET /
GET /health
POST /search
```

The health endpoint is:

```text
http://localhost:8000/health
```

Expected response:

```json
{
  "status": "ok",
  "service": "ai-service"
}
```

The root endpoint also identifies the service as the KnowledgeOS AI Service.

---

# Seed Demo Users

The backend contains a seed script:

```text
backend/scripts/seed.js
```

From the backend directory run:

```bash
pnpm seed
```

Or:

```bash
npm run seed
```

The script creates or updates the demo organizational accounts and associates employee accounts with the demo reporting manager.

---

# Demo Accounts

The current seed script defines these demonstration accounts.

| Name | Email | Password | Role | Department |
|---|---|---|---|---|
| Amit Yadav | `amit.yadav@knowledgeos.demo` | `employee123` | Employee | IT |
| Akshay Aute | `akshay.aute@knowledgeos.demo` | `employee123` | Employee | IT |
| Abhijit Bamdale | `abhijit.bamdale@knowledgeos.demo` | `employee123` | Employee | IT |
| Meera Manager | `manager@knowledgeos.demo` | `manager123` | Reporting Manager | IT |
| Priya Admin | `admin@knowledgeos.demo` | `admin123` | System Administrator | IT |
| Rohan HR | `hr@knowledgeos.demo` | `hrrole123` | HR Administrator | HR |
| Neha IT Processor | `it.processor@knowledgeos.demo` | `itprocessor123` | Department Processor | IT |
| Vikram Security Head | `security.head@knowledgeos.demo` | `securityhead123` | Department Head | INFORMATION_SECURITY |
| Sameer Security Processor | `security.processor@knowledgeos.demo` | `securityprocessor123` | Department Processor | INFORMATION_SECURITY |
| Kabir Finance Processor | `finance.processor@knowledgeos.demo` | `financeprocessor123` | Department Processor | FINANCE_PROCUREMENT |
| Nisha Finance Head | `finance.head@knowledgeos.demo` | `financehead123` | Department Head | FINANCE_PROCUREMENT |
| Arjun Facilities Processor | `facilities.processor@knowledgeos.demo` | `facilitiesprocessor123` | Department Processor | ADMINISTRATION_FACILITIES |
| Isha Facilities Head | `facilities.head@knowledgeos.demo` | `facilitieshead123` | Department Head | ADMINISTRATION_FACILITIES |
| Ananya Knowledge Admin | `knowledge@knowledgeos.demo` | `knowledge123` | Knowledge Administrator | HR |

> These credentials are for the project's local/demo environment only. Change or remove demo credentials before using the application in a real environment.

---

# Knowledge Base and Documents

KnowledgeOS is designed around enterprise knowledge documents.

The repository contains knowledge-related locations including:

```text
data/documents/
documents/
ai-service/vector_store/
```

### Source documents

Enterprise-style demo documents can be placed in the project's document directories according to the current ingestion implementation.

### Processing pipeline

Documents can go through stages such as:

```text
Document
   ↓
PDF/Text Processing
   ↓
Cleaning
   ↓
Metadata Extraction
   ↓
Chunking
   ↓
Embedding
   ↓
Vector Store
   ↓
Semantic Retrieval
```

### Vector store

The AI service contains a vector-store implementation and vector-store manager for indexed knowledge.

When documents change, the knowledge index should be regenerated/reindexed using the repository's current ingestion and indexing workflow.

Do not assume that simply adding a PDF automatically makes it searchable unless the current ingestion pipeline has been executed.

---

# Using the Application

A typical demonstration flow is:

### Step 1 — Start all services

Start MongoDB, Ollama, the AI service, backend, and frontend.

### Step 2 — Seed demo accounts

Run:

```bash
cd backend
pnpm seed
```

### Step 3 — Log in

Use one of the seeded accounts.

### Step 4 — Search enterprise knowledge

Ask questions related to the loaded enterprise policies and documents.

For example:

```text
How many casual leaves are available?
```

or:

```text
What is the process for requesting work from home?
```

The AI service retrieves relevant knowledge and returns an answer with source/evidence information where available.

### Step 5 — Submit an actionable request

Example:

```text
I want to purchase a laptop for ₹80,000 for development work.
```

The system can identify the request intent and recommend the relevant workflow.

### Step 6 — Workflow processing

The backend evaluates the applicable policy and creates the workflow stages.

### Step 7 — Approval / processing

Log in with the relevant manager, department processor, or department-head account to perform authorized workflow actions.

### Step 8 — Tracking

Return to the employee account and inspect the request status and workflow timeline.

---

# API Overview

The application consists of frontend APIs, backend APIs, and a separate FastAPI AI service.

## AI Service

The current FastAPI entry point is:

```text
ai-service/app/main.py
```

### Health

```http
GET /health
```

### Search / RAG

```http
POST /search
```

Example request:

```json
{
  "question": "What is the leave policy?",
  "top_k": 5
}
```

The current implementation can return information including:

- Answer
- Best source
- File
- Department
- Document ID
- Version
- Status
- Effective date
- Review date
- Related sources
- Score
- Confidence
- Sources
- Action-required flag
- Action kind
- Intent
- Recommended workflow
- Retrieval query
- Whether the query was optimized
- Out-of-scope status

### FastAPI application routers

The AI application currently includes routers for:

```text
/api/document_file_api.py
/api/intelligence_api.py
/api/knowledge_api.py
```

Refer to the current router files for the exact endpoint paths and request/response schemas.

## Backend API

The Node.js backend is the main application API and handles authentication, requests, workflow operations, policy evaluation, persistence, and audit functionality.

Because backend routes may evolve during development, the current `backend/server.js` and service files should be treated as the authoritative API specification.

---

# Testing

The backend includes automated tests under:

```text
backend/tests/
```

Run backend tests with:

```bash
cd backend
pnpm test
```

Or:

```bash
npm test
```

The current backend test command uses Node's built-in test runner:

```text
node --test tests/*.test.js
```

When adding features, tests should cover important business rules such as:

- Authentication
- Authorization
- Policy evaluation
- Workflow generation
- Workflow state transitions
- Department routing
- Request validation
- Audit behavior

---

# CI / Quality

The repository includes GitHub Actions configuration under:

```text
.github/workflows/quality.yml
```

The workflow is intended to provide automated quality checks for repository changes.

The exact commands executed by CI should be read from the current workflow file because they may change as the project evolves.

---

# Security Design

KnowledgeOS is designed around several security principles.

### Authentication

JWT-based authentication is used for backend sessions/API authorization.

### Password security

Passwords are hashed with `bcryptjs` rather than stored as plaintext in the database.

### Role-Based Access Control

Backend authorization checks user roles before protected operations.

### Department-aware access

Workflow actions can also depend on the user's department and role.

### Environment secrets

Sensitive configuration belongs in `.env` files and should not be committed.

### Backend authority

The frontend should not be trusted to enforce authorization by itself. Important business decisions are validated on the backend.

### AI isolation

The local LLM is used as an intelligence component rather than as an unrestricted enterprise decision-maker.

---

# Research and Academic Purpose

KnowledgeOS is designed as a substantial academic and research-oriented system around the intersection of:

- Artificial Intelligence
- Natural Language Processing
- Retrieval-Augmented Generation
- Semantic Search
- Enterprise Knowledge Systems
- Local LLMs
- Policy-Based Systems
- Workflow Automation
- Explainable AI
- Enterprise Governance

The project provides a practical architecture for studying how AI-generated understanding can be combined with deterministic business rules.

A major research-oriented idea is the separation between:

```text
Probabilistic AI Understanding
              ↓
       Structured Output
              ↓
Deterministic Business Policy
              ↓
       Workflow Execution
```

This separation can be evaluated for accuracy, consistency, explainability, retrieval quality, and workflow correctness.

---

# Design Decisions

## Why a separate AI service?

Keeping FastAPI/Python separate from Node.js allows the AI and application layers to evolve independently.

Python provides a natural ecosystem for embeddings, document processing, NLP, and RAG experimentation, while Node.js/Express remains focused on enterprise application logic.

## Why local LLM inference?

Ollama allows the project to run a local model without requiring every request to be sent to a paid external LLM provider.

This is useful for:

- Academic demonstrations
- Local development
- Cost control
- Offline/local experimentation
- Privacy-oriented architecture experiments

## Why RAG?

Enterprise questions should be grounded in organization-specific knowledge rather than relying only on a general-purpose model's training knowledge.

## Why deterministic policies?

AI outputs can be probabilistic. Enterprise workflow rules often need predictable behavior.

Therefore:

```text
AI → Understand
RAG → Ground
Backend → Decide
Workflow Engine → Execute
Audit → Record
```

## Why dynamic workflows?

Different requests can require different departments, approvals, and processing stages. Dynamic workflow generation makes the platform more adaptable than a single fixed workflow.

---

# Future Improvements

Potential future work includes:

- Improved embedding models
- Better retrieval and reranking evaluation
- More advanced document parsing
- OCR for scanned documents
- Hybrid keyword + semantic retrieval
- More robust citation/evidence handling
- Document version comparison
- Policy conflict resolution improvements
- Human-in-the-loop AI review
- More workflow templates
- Workflow analytics
- SLA monitoring
- Notifications
- Email integration
- Enterprise directory integration
- Fine-grained permissions
- Containerized deployment
- Production observability
- Distributed vector databases
- Evaluation datasets and benchmark metrics
- Automated RAG quality evaluation
- Model comparison experiments

These are future directions and are not necessarily implemented in the current version.

---

# Troubleshooting

## MongoDB connection failure

Check that:

1. MongoDB is running.
2. `MONGODB_URI` is correct.
3. The backend `.env` file exists.
4. The MongoDB host and port are reachable.

For local MongoDB, try:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/knowledgeos
```

## Ollama connection failure

If the AI service reports that it cannot connect to Ollama:

1. Check that Ollama is running.
2. Check port `11434`.
3. Verify the model exists.

```bash
ollama list
```

If necessary:

```bash
ollama pull llama3.2:3b
```

## Port 11434 already in use

If `ollama serve` reports that port `11434` is already in use, another Ollama process may already be running. Check whether Ollama is already available before starting another server process.

## AI service does not start

Verify Python dependencies:

```bash
cd ai-service
pip install -r requirements.txt
```

Then run:

```bash
uvicorn app.main:app --reload --port 8000
```

## Frontend cannot connect to backend

Check:

- Backend is running.
- Frontend is using the correct backend URL.
- Backend port matches the frontend configuration.
- Browser console for CORS/network errors.

## Search returns no useful result

Check:

1. The relevant enterprise document exists.
2. The document has been processed.
3. The vector store contains indexed content.
4. The query is inside the supported knowledge domain.
5. The AI service is running.
6. The correct retrieval/indexing configuration is being used.

## Demo login does not work

Run the seed script again:

```bash
cd backend
pnpm seed
```

Then verify that MongoDB is connected successfully.

---

# Project Status

KnowledgeOS is an actively developed academic/research project.

The current repository contains working implementations for the major architectural layers, including:

- React frontend
- Node.js/Express backend
- MongoDB persistence
- FastAPI AI service
- Local Ollama provider
- Sentence-transformer embeddings
- Semantic retrieval
- RAG components
- Request intelligence
- Policy-driven workflow logic
- Role-aware enterprise workflows
- Audit-oriented data handling
- Backend tests
- GitHub Actions quality workflow

The system is still evolving, so implementation details, API contracts, UI screens, policies, and deployment configuration may change.

For the most accurate behavior, always use the source code and configuration in the current `main` branch as the final source of truth.

---

# Contributors

KnowledgeOS is developed as a team-based academic project.

Contributions should follow the repository's development workflow and preserve the separation between:

```text
Frontend
   ↓
Backend Business Logic
   ↓
AI / RAG Services
   ↓
Data + Knowledge Layer
```

When adding functionality, keep authentication, authorization, policy evaluation, and workflow decisions on trusted backend services.

---

# License

No explicit open-source license is currently defined in the repository.

Unless a license is added to the project, the repository should not be assumed to grant general permission to copy, modify, or redistribute the source code.

---

# Quick Start Summary

For a quick local setup:

```bash
# 1. Clone
git clone https://github.com/amityadav2321/KnowledgeOS.git
cd KnowledgeOS

# 2. Backend environment
# Create backend/.env from backend/.env.example

# 3. Frontend
cd frontend
pnpm install

# 4. Backend — use another terminal
cd ../backend
pnpm install
pnpm seed
pnpm dev

# 5. AI service — use another terminal
cd ../ai-service
python -m venv .venv

# Windows PowerShell
.venv\Scripts\Activate.ps1

# macOS/Linux
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 6. Frontend — use another terminal
cd ../frontend
pnpm dev
```

Also make sure MongoDB and Ollama are running, and that the Ollama model is available:

```bash
ollama pull llama3.2:3b
```

Then open the Vite development URL shown in the frontend terminal.

---

## KnowledgeOS in One Sentence

> **KnowledgeOS is an AI-assisted enterprise knowledge platform that uses local LLM intelligence and RAG to understand employee requests, while deterministic backend policies dynamically route and execute the correct organizational workflow with evidence and auditability.**
