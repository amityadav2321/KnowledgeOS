# KnowledgeOS

## AI-Powered Enterprise Knowledge, RAG & Dynamic Workflow Automation Platform

KnowledgeOS is an AI-powered enterprise knowledge and workflow automation platform designed to help organizations manage employee requests using **enterprise knowledge, Retrieval-Augmented Generation (RAG), semantic search, local LLM intelligence, deterministic policy rules, dynamic workflow routing, approvals, processing, tracking, and audit trails**.

The main idea is simple:

> An employee should be able to describe what they need in normal language, while KnowledgeOS uses organizational knowledge and predefined business policies to determine what the request means, where it should go, who needs to approve it, what evidence supports the decision, and how the request should be tracked until completion.

KnowledgeOS is intentionally designed so that the **LLM understands the request, but the backend controls the actual enterprise decision and workflow**. This makes the system more predictable, explainable, secure, and auditable than allowing an LLM to independently decide organizational processes.

---

## Table of Contents

- [Why We Built KnowledgeOS](#why-we-built-knowledgeos)
- [Problem Statement](#problem-statement)
- [Our Solution](#our-solution)
- [Purpose](#purpose)
- [Key Benefits](#key-benefits)
- [How KnowledgeOS Works](#how-knowledgeos-works)
- [Overall Architecture](#overall-architecture)
- [Core Components](#core-components)
- [RAG Architecture](#rag-architecture)
- [Dynamic Workflow Automation](#dynamic-workflow-automation)
- [Important Design Principle](#important-design-principle)
- [Departments](#supported-departments)
- [Roles](#supported-roles)
- [Supported Workflows](#supported-workflows)
- [Example End-to-End Flow](#example-end-to-end-flow)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Clone the Repository](#clone-the-repository)
- [Environment Configuration](#environment-configuration)
- [Installation](#installation)
- [Ollama Setup](#ollama-setup)
- [MongoDB Setup](#mongodb-setup)
- [Run the Project](#run-the-project)
- [Verify the Services](#verify-the-services)
- [Seed Demo Users](#seed-demo-users)
- [How to Use the Application](#how-to-use-the-application)
- [API Overview](#api-overview)
- [Knowledge Management](#knowledge-management)
- [Workflow Engine](#workflow-engine)
- [Security](#security)
- [Testing](#testing)
- [Research and Academic Purpose](#research-and-academic-purpose)
- [Future Improvements](#future-improvements)
- [Development Notes](#development-notes)
- [Troubleshooting](#troubleshooting)
- [Project Status](#project-status)
- [License](#license)

---

# Why We Built KnowledgeOS

Organizations usually have a large amount of information distributed across HR policies, IT procedures, security policies, procurement rules, reimbursement policies, SOPs, internal documents, and other knowledge sources.

Employees often have to:

1. Find the correct document.
2. Read several pages of policy.
3. Understand which department is responsible.
4. Determine whether approval is required.
5. Contact the correct person.
6. Submit the request.
7. Track the request manually.
8. Follow up when the request is delayed.

This process can become slow and inconsistent as the organization grows.

KnowledgeOS was created to combine **enterprise knowledge retrieval and workflow automation** into one platform.

Instead of only answering questions from documents, KnowledgeOS connects knowledge understanding with actual business processes.

---

# Problem Statement

Traditional enterprise knowledge systems and simple chatbots often have a separation between:

- Knowledge search
- Policy understanding
- Employee requests
- Department routing
- Approval management
- Workflow execution
- Tracking
- Audit history

A chatbot may tell an employee what a policy says, but it does not necessarily execute the complete organizational process.

A traditional workflow system can execute processes, but usually requires structured forms and predefined inputs.

KnowledgeOS addresses this gap by combining:

**Natural Language + RAG + Local LLM + Policy Engine + Dynamic Workflow + Auditability**

---

# Our Solution

KnowledgeOS allows an employee to submit a request using natural language.

For example:

```text
I want to purchase a laptop for ₹80,000 for development work.
```

The system can extract information such as:

- Intent
- Request type
- Department
- Priority
- Amount
- Resource/entity information
- Other relevant attributes
- Supporting enterprise knowledge evidence

The backend then uses deterministic policies to determine the workflow route.

The result is a complete workflow containing:

```text
Request
   ↓
Understanding
   ↓
Knowledge Retrieval
   ↓
Policy Evaluation
   ↓
Dynamic Routing
   ↓
Approval
   ↓
Processing
   ↓
Completion
   ↓
Audit Trail
```

---

# Purpose

The purpose of KnowledgeOS is to demonstrate how AI can be integrated into enterprise software without allowing AI to make uncontrolled business decisions.

The platform focuses on five major areas:

### 1. Enterprise Knowledge Management

Store and retrieve organizational documents and policies.

### 2. Semantic Search and RAG

Retrieve relevant information based on meaning rather than only exact keywords.

### 3. AI Request Understanding

Use a local LLM to understand natural-language employee requests and extract structured information.

### 4. Dynamic Workflow Automation

Use extracted information and deterministic enterprise policies to dynamically create the correct workflow route.

### 5. Governance and Auditability

Store evidence, decisions, workflow stages, and audit events so that important actions can be inspected later.

---

# Key Benefits

## For Employees

- Submit requests using natural language.
- Do not need to understand internal routing rules.
- Get relevant policy information.
- See why a workflow route was selected.
- Track requests from submission to completion.

## For Managers

- View requests requiring approval.
- Approve or reject requests.
- See request context and supporting evidence.
- Maintain a clear decision history.

## For Departments

- Receive requests routed to the appropriate department.
- Reduce manual request classification.
- Process requests through defined workflow stages.
- Escalate requests when required.

## For Administrators

- Manage enterprise knowledge.
- Upload and reindex documents.
- Maintain policy-driven workflows.
- Control access through roles and permissions.
- Inspect audit history.

## For Research and Development

KnowledgeOS demonstrates the combination of:

- Large Language Models
- Retrieval-Augmented Generation
- Semantic Search
- Enterprise Knowledge Management
- Policy-Based Decision Systems
- Workflow Automation
- Role-Based Access Control
- Explainability through evidence
- Auditability

---

# How KnowledgeOS Works

At a high level:

```text
Employee Natural Language Request
                ↓
        AI Request Intelligence
                ↓
       RAG / Semantic Retrieval
                ↓
 Intent + Entities + Department + Priority + Evidence
                ↓
       Backend Policy Engine
                ↓
       Dynamic Workflow Route
                ↓
     Approvals / Processing
                ↓
      Tracking + Audit Trail
```

The most important concept is the separation between **AI understanding** and **business execution**.

The AI can understand:

> "I need a laptop worth ₹80,000 for development."

But the AI does not decide:

> "Send it to these three people because I think they should approve it."

Instead, the backend applies configured enterprise policies.

---

# Overall Architecture

```text
                           KNOWLEDGEOS

 ┌───────────────────────────────────────────────────────────┐
 │                     React Frontend                        │
 │                                                           │
 │ Request Center | Workflow Queue | Tracking | Knowledge UI │
 │ Role-Aware Dashboard | Authentication                    │
 └──────────────────────────┬────────────────────────────────┘
                            │ HTTP / REST
                            ▼
 ┌───────────────────────────────────────────────────────────┐
 │                    Node.js + Express                      │
 │                                                           │
 │ Authentication | Authorization | Request API              │
 │ Policy Engine | Workflow Engine | Audit Trail             │
 │ MongoDB Integration | AI Service Integration              │
 └───────────────┬───────────────────────┬───────────────────┘
                 │                       │
                 │ MongoDB               │ Server-to-server
                 ▼                       ▼
       ┌──────────────────┐     ┌──────────────────────────┐
       │     MongoDB      │     │      FastAPI AI Service  │
       │                  │     │                          │
       │ Users            │     │ RAG                      │
       │ Requests         │     │ Embeddings               │
       │ Workflow Stages  │     │ Semantic Search          │
       │ Decisions        │     │ Request Intelligence     │
       │ Evidence         │     │                          │
       │ Audit Events     │     └────────────┬─────────────┘
       └──────────────────┘                  │
                                             ▼
                                  ┌────────────────────────┐
                                  │        Ollama           │
                                  │      Local LLM          │
                                  └────────────────────────┘
                                             │
                                             ▼
                                  ┌────────────────────────┐
                                  │   Enterprise Knowledge │
                                  │                         │
                                  │ data/documents/         │
                                  │ ai-service/vector_store │
                                  └────────────────────────┘
```

---

# Core Components

## 1. React Frontend

The frontend provides the user interface for the platform.

Major areas include:

- Login and authentication
- Request Center
- Request analysis
- Workflow Queue
- Workflow tracking
- Knowledge/document management
- Role-aware dashboards
- Request details
- Decision and action interfaces

The frontend communicates with the Express backend.

It does **not** directly communicate with the AI service.

---

## 2. Node.js + Express Backend

The backend is the central application layer.

Responsibilities include:

- Authentication
- JWT validation
- Authorization
- Role checks
- Department checks
- Request creation
- Workflow management
- Policy evaluation
- Approval handling
- Processing
- Escalation
- Audit logging
- MongoDB persistence
- Communication with the AI service

The backend is the final authority for workflow execution.

---

## 3. FastAPI AI Service

The AI service is separated from the main backend.

Responsibilities include:

- Document processing
- Embeddings
- Semantic retrieval
- RAG context generation
- Request intelligence
- Structured extraction
- Knowledge-grounded AI responses

This separation allows the AI layer to evolve independently from the business application.

---

## 4. Ollama

Ollama provides the local LLM runtime.

KnowledgeOS uses a locally hosted model instead of requiring every request to be sent to a paid external LLM API.

Default Ollama endpoint:

```text
http://127.0.0.1:11434
```

The exact model should match the model configured by the current AI-service implementation.

---

## 5. RAG Layer

RAG means **Retrieval-Augmented Generation**.

Instead of asking an LLM to answer only from its general training knowledge, KnowledgeOS first retrieves relevant enterprise documents and uses that retrieved context when generating or analyzing a result.

This helps ground responses and request analysis in the organization's own knowledge.

---

## 6. Policy / Workflow Engine

The policy workflow engine converts AI-extracted information into deterministic workflow behavior.

The authoritative implementation is:

```text
backend/services/policyWorkflowEngine.js
```

Policy configuration is maintained in:

```text
backend/config/policies.js
```

The workflow engine controls:

- Department routing
- Approval requirements
- Approval stages
- Processing stages
- Escalation
- Workflow state transitions
- Role authorization

---

# RAG Architecture

The RAG pipeline follows this general flow:

```text
User Query / Request
        ↓
Text Processing
        ↓
Embedding Generation
        ↓
Semantic / Vector Search
        ↓
Relevant Documents and Chunks
        ↓
Context Construction
        ↓
Local LLM
        ↓
Grounded Result / Request Intelligence
```

The indexed knowledge store is located at:

```text
ai-service/vector_store/
```

Source enterprise documents are located at:

```text
data/documents/
```

The same knowledge layer can support both knowledge questions and request-aware workflow analysis.

---

# Dynamic Workflow Automation

Dynamic workflow automation means the workflow is not necessarily identical for every request type.

The route can depend on structured request attributes and configured policies.

For example, a purchase request can have different approval requirements based on the purchase amount.

Conceptually:

```text
Purchase Request
       ↓
Extract Purchase Amount
       ↓
Policy Evaluation
       ↓
Determine Approval Requirement
       ↓
Generate Workflow Stages
       ↓
Manager / Finance / Procurement
       ↓
Processing
       ↓
Completion
```

The exact thresholds and stages are defined by the project's policy configuration.

This is why KnowledgeOS is more than a document chatbot: **knowledge helps understand and ground the request, while the workflow engine executes the enterprise process.**

---

# Important Design Principle

## The LLM Does Not Control the Enterprise Workflow

This is one of the most important architectural decisions in KnowledgeOS.

### LLM responsibilities

The LLM can help with:

- Understanding natural language
- Identifying intent
- Extracting entities
- Classifying request information
- Producing structured request intelligence
- Using retrieved enterprise knowledge as context

### RAG responsibilities

RAG provides:

- Relevant policy documents
- SOP information
- Supporting evidence
- Document/version context

### Backend responsibilities

The backend controls:

- Routing
- Approval requirements
- Authorization
- Department validation
- Workflow state
- Escalation
- Processing
- Audit history

This architecture reduces the risk of unpredictable workflow decisions and makes business behavior reproducible and auditable.

---

# Supported Departments

KnowledgeOS currently supports these enterprise areas:

1. **HR**
2. **IT**
3. **Information Security**
4. **Finance & Procurement**
5. **Administration & Facilities**

---

# Supported Roles

The platform includes role-aware access for:

- **Employee** — creates and tracks personal requests.
- **Reporting Manager** — reviews requests requiring manager approval.
- **Department Processor** — processes requests assigned to a department.
- **Department Head** — handles department-level decisions and approvals.
- **HR Administrator** — manages HR-related workflows.
- **Knowledge Administrator** — manages enterprise knowledge documents.
- **System Administrator** — manages system-level administration.

Permissions are enforced on the backend rather than relying only on frontend visibility.

---

# Supported Workflows

KnowledgeOS currently models workflows such as:

- Leave Request
- Work From Home Request
- IT Service / Laptop Request
- Access Request
- Reimbursement
- Purchase Request
- Security Incident
- Facilities / Safety Request

The workflow engine can route requests differently based on their extracted attributes and configured policies.

---

# Example End-to-End Flow

Consider this employee request:

```text
I want to purchase a laptop for ₹80,000 for development work.
```

### Step 1 — Employee submits request

The employee enters the request naturally in the Request Center.

### Step 2 — AI understands the request

The AI service extracts relevant information such as:

```text
Intent: Purchase Request
Entity: Laptop
Amount: ₹80,000
Purpose: Development
```

### Step 3 — RAG retrieves enterprise knowledge

The system searches the knowledge base for relevant procurement policies and supporting documents.

### Step 4 — Evidence is attached

Relevant document/chunk information is returned as supporting evidence.

### Step 5 — Backend evaluates policy

The backend reads the configured purchase policy.

### Step 6 — Workflow is generated

The system determines the appropriate approval and processing stages based on the configured policy.

### Step 7 — Authorized users act

The active workflow role can:

- Approve
- Reject
- Process
- Escalate

### Step 8 — Audit trail is created

Actions and decisions are recorded for tracking and governance.

### Step 9 — Employee tracks the request

The employee can see the workflow status and timeline.

---

# Technology Stack

## Frontend

- React 19
- Vite
- Tailwind CSS
- React Router
- JavaScript / JSX

## Backend

- Node.js
- Express.js
- MongoDB
- JWT Authentication

## AI Service

- Python 3
- FastAPI
- sentence-transformers
- RAG
- Semantic Search

## Local AI Runtime

- Ollama

## Development / Infrastructure

- Git
- GitHub
- pnpm
- Python virtual environment
- Local MongoDB

---

# Project Structure

```text
KnowledgeOS/
│
├── frontend/
│   ├── public/
│   │   └── logo.png
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── services/
│       ├── App.jsx
│       ├── main.jsx
│       └── index.css
│
├── backend/
│   ├── config/
│   │   └── policies.js
│   ├── models/
│   ├── routes/
│   ├── services/
│   │   └── policyWorkflowEngine.js
│   ├── scripts/
│   │   └── seed.js
│   ├── tests/
│   ├── server.js
│   └── package.json
│
├── ai-service/
│   ├── app/
│   │   ├── api/
│   │   ├── services/
│   │   └── main.py
│   ├── vector_store/
│   ├── tests/
│   ├── evaluation/
│   ├── requirements.txt
│   └── .env
│
├── data/
│   └── documents/
│       ├── HR/
│       ├── IT/
│       ├── Security/
│       ├── Finance/
│       └── Administration/
│
├── docs/
│   ├── development/
│   └── research/
│
└── README.md
```

---

# Prerequisites

Before running KnowledgeOS, install the following:

- Git
- Node.js
- pnpm
- Python 3
- MongoDB
- Ollama

Recommended environment:

```text
Windows / Linux / macOS
Node.js
Python 3
MongoDB
Ollama
Git
```

---

# Clone the Repository

Clone the project using:

```bash
git clone https://github.com/amityadav2321/KnowledgeOS.git
```

Enter the project:

```bash
cd KnowledgeOS
```

---

# Environment Configuration

## Backend `.env`

Create:

```text
backend/.env
```

Example:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/knowledgeos
JWT_SECRET=replace-with-a-local-secret
PORT=5000
AI_SERVICE_URL=http://127.0.0.1:8000
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

### Variable explanation

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used for JWT authentication |
| `PORT` | Express backend port |
| `AI_SERVICE_URL` | FastAPI AI service address |
| `FRONTEND_ORIGINS` | Allowed frontend origins for CORS |

Use a strong local secret for `JWT_SECRET`.

---

## Frontend `.env`

The frontend can optionally contain:

```text
frontend/.env
```

Example:

```env
VITE_API_URL=http://localhost:5000/api
```

If the frontend already uses the project's default API configuration, this may not need to be changed.

---

## AI Service `.env`

Create the AI-service environment configuration expected by the current AI-service implementation.

The AI service should point to the locally running Ollama instance and the configured model.

Do not commit API keys, secrets, passwords, or `.env` files.

---

# Installation

## 1. Install Frontend Dependencies

From the project root:

```powershell
cd frontend
pnpm install
```

---

## 2. Install Backend Dependencies

```powershell
cd ../backend
pnpm install
```

---

## 3. Create Python Environment

```powershell
cd ../ai-service
python -m venv .venv
```

Activate it on Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

Install Python dependencies:

```powershell
pip install -r requirements.txt
```

If PowerShell blocks environment activation, use the virtual environment's Python executable directly or configure PowerShell appropriately.

---

# Ollama Setup

KnowledgeOS uses Ollama for the local LLM runtime.

Start Ollama using:

```powershell
ollama serve
```

Default endpoint:

```text
http://127.0.0.1:11434
```

Make sure the model configured in the AI service is installed and available.

Check available models with:

```powershell
ollama list
```

If your project configuration requires a model that is not installed, install that configured model before running AI-backed features.

### Important

If you see an error similar to:

```text
bind: Only one usage of each socket address is normally permitted
```

it usually means an Ollama server is already running on the default port. Do not start another Ollama server; use the existing running instance.

---

# MongoDB Setup

Start your local MongoDB server using the installation's normal MongoDB service or local server command.

KnowledgeOS expects the default local connection:

```text
mongodb://127.0.0.1:27017/knowledgeos
```

The database can be created automatically when the backend connects and writes data, depending on the MongoDB setup.

---

# Run the Project

KnowledgeOS contains three application services:

1. AI Service — FastAPI
2. Backend — Node.js / Express
3. Frontend — React / Vite

Run them in **three separate terminals**.

Recommended startup order:

```text
MongoDB
   ↓
Ollama
   ↓
AI Service
   ↓
Backend
   ↓
Frontend
```

---

## Terminal 1 — Start AI Service

```powershell
cd KnowledgeOS\ai-service
.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

AI service:

```text
http://127.0.0.1:8000
```

---

## Terminal 2 — Start Backend

```powershell
cd KnowledgeOS\backend
pnpm dev
```

Backend:

```text
http://localhost:5000
```

Health endpoint:

```text
http://localhost:5000/api/health
```

---

## Terminal 3 — Start Frontend

```powershell
cd KnowledgeOS\frontend
pnpm dev
```

Frontend:

```text
http://localhost:5173
```

Open the frontend URL in your browser.

---

# Service URLs

| Service | Default URL |
|---|---|
| Frontend | `http://localhost:5173` |
| Backend | `http://localhost:5000` |
| Backend Health | `http://localhost:5000/api/health` |
| AI Service | `http://127.0.0.1:8000` |
| Ollama | `http://127.0.0.1:11434` |
| MongoDB | `mongodb://127.0.0.1:27017` |

---

# Verify the Services

## Backend

Open:

```text
http://localhost:5000/api/health
```

The endpoint should return the backend health response.

## AI Service

Open:

```text
http://127.0.0.1:8000
```

The response depends on the FastAPI application configuration.

## Frontend

Open:

```text
http://localhost:5173
```

The KnowledgeOS frontend should load.

---

# Seed Demo Users

The project contains a seed script for development/demo accounts.

From the backend directory:

```powershell
cd backend
pnpm run seed
```

The seed implementation contains demo users for the configured enterprise roles.

Use the credentials defined by the current seed implementation rather than placing production credentials in this README.

---

# How to Use the Application

## 1. Login

Open the frontend and log in using a configured user account.

The interface is role-aware, so available actions depend on the authenticated user's role and permissions.

---

## 2. Employee — Create a Request

Go to:

```text
Request Center
```

Enter a natural-language request.

Example:

```text
I want to purchase a laptop for ₹80,000 for development work.
```

KnowledgeOS analyzes the request and can display:

- Detected intent
- Department
- Priority
- Confidence
- Extracted entities
- Retrieved knowledge evidence
- Policy/workflow route
- Workflow stages

The analysis endpoint is designed as a preview and does not create a persistent request.

After reviewing the analysis, use **Create Workflow** to create the actual request.

---

## 3. Workflow Queue

Users with workflow responsibilities can open:

```text
Workflow Queue
```

They can inspect requests assigned to their role/department and perform permitted actions.

Supported actions include:

```text
APPROVE
REJECT
PROCESS
ESCALATE
```

---

## 4. Track Workflow

The tracking view provides information such as:

- Current workflow stage
- Previous stages
- Decisions
- Audit events
- Supporting knowledge evidence
- Request status

This provides visibility from request creation to completion.

---

# API Overview

## Authentication

```text
POST /api/auth/login
GET  /api/auth/me
```

### Login

Creates an authenticated session/token according to the project's JWT implementation.

### Current user

Returns information about the authenticated user.

---

## Knowledge APIs

```text
POST /api/knowledge/upload
POST /api/knowledge/reindex
GET  /api/knowledge/documents
POST /api/knowledge/search
GET  /api/knowledge/file/:filename
```

Knowledge upload and reindex operations require appropriate administrator authorization.

Document listing, search, and protected document retrieval require an authenticated session according to the backend authorization rules.

---

## Request Intelligence

```text
POST /api/requests/analyze
```

This endpoint analyzes a request using the AI/RAG pipeline and returns information such as analysis, evidence, and the deterministic workflow route.

It is a **preview operation** and does not create a persistent database request.

---

## Create Request

```text
POST /api/requests
```

The request is analyzed, grounded with knowledge, passed through the policy workflow engine, and persisted with workflow stages and the initial audit event.

---

## Request List

```text
GET /api/requests
```

The response is filtered according to the authenticated user's access and workflow responsibilities.

---

## Request Details

```text
GET /api/requests/:id
```

Returns the details of a specific request and its workflow information according to authorization rules.

---

## Workflow Action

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

Before applying an action, the backend verifies the active workflow stage and the user's role/department authorization.

Every important action is recorded in decision history and the audit trail.

---

## Legacy Decision Endpoint

For compatibility, the project also maintains:

```text
POST /api/requests/:id/decision
```

It uses the same workflow action handling logic.

---

# Knowledge Management

KnowledgeOS treats enterprise documents as an important source of system intelligence.

Documents can contain information such as:

- HR policies
- IT policies
- Security procedures
- Procurement rules
- Finance policies
- Administrative procedures
- Safety information
- SOPs

Source documents are stored under:

```text
data/documents/
```

The AI service indexes/retrieves knowledge through:

```text
ai-service/vector_store/
```

Knowledge administrators can upload and reindex documents through the appropriate application functionality/API.

---

# Workflow Engine

The workflow engine is the core deterministic business logic of KnowledgeOS.

Primary implementation:

```text
backend/services/policyWorkflowEngine.js
```

Policy configuration:

```text
backend/config/policies.js
```

The workflow engine is responsible for converting structured request information into workflow stages.

Examples of policy-driven behavior include:

- Purchase approval thresholds
- Department routing
- Access request classification
- Security incident escalation
- Role-based workflow actions

For access requests, routing can be determined from the extracted resource classification.

For security incidents, High/Critical cases can be escalated after security triage according to the configured workflow behavior.

The frontend and LLM do not independently define these enterprise routes.

---

# Security

KnowledgeOS includes multiple layers of application security.

## JWT Authentication

Users authenticate through JWT-based authentication.

## Role-Based Authorization

Actions are checked against the user's role.

## Department Validation

Workflow actions can be restricted based on department ownership.

## Protected Knowledge

Knowledge/document operations require appropriate authentication and authorization.

## Server-Side Business Rules

Important workflow decisions are made on the backend instead of trusting frontend input.

## Environment Secrets

Secrets and credentials should be stored in environment variables.

Never commit:

```text
.env
passwords
JWT secrets
API keys
private credentials
```

---

# Testing

The project contains testing/evaluation areas including:

```text
backend/tests/
ai-service/tests/
ai-service/evaluation/
```

Testing areas include:

- Workflow engine behavior
- Request extraction
- Knowledge governance
- Retrieval quality
- Knowledge/document versioning
- Backend behavior

The evaluation layer can also be extended to measure retrieval and request-intelligence accuracy as the system evolves.

---

# Research and Academic Purpose

KnowledgeOS is also designed as a research-oriented B.Tech final-year project.

The project explores the practical integration of AI with enterprise process automation.

The main research/technical areas are:

- Retrieval-Augmented Generation
- Semantic Search
- Enterprise Knowledge Management
- Local Large Language Models
- Natural Language Request Understanding
- Policy-Based Decision Systems
- Dynamic Workflow Automation
- Role-Based Access Control
- Explainable evidence retrieval
- Auditability

A major design question explored by the project is:

> How can natural-language AI improve enterprise workflow automation while keeping business decisions deterministic, policy-driven, and auditable?

KnowledgeOS addresses this by separating:

```text
AI Understanding
        ≠
Business Decision Authority
```

The AI helps understand the request and retrieve evidence, while the backend policy engine remains responsible for enterprise workflow execution.

---

# Future Improvements

The current system is functional and can be extended further.

Possible future improvements include:

- Higher retrieval accuracy
- Better document chunking
- Improved embedding models
- Retrieval evaluation benchmarks
- Reranking
- Better request/entity extraction
- More enterprise workflow templates
- More granular policy configuration
- Document version comparison
- Improved knowledge governance
- Advanced analytics
- Workflow SLA monitoring
- Notification systems
- More comprehensive automated testing
- Production deployment
- Scalable vector infrastructure
- More advanced audit and compliance features

These improvements are intended to increase accuracy, scalability, and enterprise readiness without changing the core architectural principle of separating AI understanding from deterministic workflow execution.

---

# Development Notes

## CORS

The browser communicates with the **Express backend**, not directly with FastAPI.

The backend communicates server-to-server with the AI service.

Default frontend origins include:

```text
http://localhost:5173
http://127.0.0.1:5173
http://localhost:4173
http://127.0.0.1:4173
```

Additional origins can be configured using:

```env
FRONTEND_ORIGINS=...
```

If the Vite port changes, add the new exact origin and restart the backend.

---

## Package Manager

Use **pnpm** for the Node.js services in this repository.

```powershell
pnpm install
pnpm dev
```

---

## Recommended Startup Order

Always prefer:

```text
1. MongoDB
2. Ollama
3. AI Service
4. Backend
5. Frontend
```

This avoids connection failures between services.

---

# Troubleshooting

## Backend cannot connect to MongoDB

Check that MongoDB is running and that:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/knowledgeos
```

matches your local setup.

---

## AI requests fail

Check:

1. Ollama is running.
2. The configured Ollama model exists.
3. FastAPI is running on port `8000`.
4. `AI_SERVICE_URL` points to the correct address.

---

## Ollama port already in use

If you see:

```text
Only one usage of each socket address is normally permitted
```

another Ollama process is likely already using port `11434`.

Use the existing Ollama server instead of starting a second one.

---

## CORS error in browser

Verify:

```env
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Then restart the backend.

If using a different frontend port, add that exact origin.

---

## AI service cannot start

Make sure the Python virtual environment is active:

```powershell
cd ai-service
.venv\Scripts\Activate.ps1
```

Then reinstall dependencies if necessary:

```powershell
pip install -r requirements.txt
```

Start FastAPI with:

```powershell
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

---

## Frontend cannot reach backend

Check:

```text
Frontend → http://localhost:5000/api
Backend → running on port 5000
```

If using a custom frontend API URL, verify:

```env
VITE_API_URL=http://localhost:5000/api
```

---

# Project Status

The current project version contains the major functional architecture and workflow implementation.

Current status:

- Frontend implemented
- Backend implemented
- Authentication implemented
- Role-aware workflow implemented
- Knowledge/RAG layer implemented
- Local Ollama integration implemented
- Policy workflow engine implemented
- Dynamic routing implemented
- Workflow actions implemented
- Audit trail implemented
- Demo knowledge documents available
- Testing/evaluation structure available

The current implementation is suitable for demonstration and further research/accuracy improvements.

---

# Complete System in One Diagram

```text
                         EMPLOYEE
                            │
                            ▼
                 Natural Language Request
                            │
                            ▼
                 ┌─────────────────────┐
                 │     React UI        │
                 │   Request Center    │
                 └──────────┬──────────┘
                            │
                            ▼
                 ┌─────────────────────┐
                 │   Express Backend   │
                 └──────────┬──────────┘
                            │
                     Request Analysis
                            │
                            ▼
                 ┌─────────────────────┐
                 │    FastAPI AI       │
                 │                     │
                 │ RAG + Embeddings    │
                 │ Request Intelligence│
                 └──────────┬──────────┘
                            │
                            ▼
                     ┌──────────────┐
                     │    Ollama    │
                     │   Local LLM  │
                     └──────┬───────┘
                            │
                            ▼
                 Enterprise Knowledge Base
                            │
                            ▼
          Intent + Entities + Department + Priority
                            + Evidence
                            │
                            ▼
              ┌───────────────────────────┐
              │ Deterministic Policy     │
              │ + Workflow Engine        │
              └─────────────┬─────────────┘
                            │
                            ▼
                 Dynamic Workflow Route
                            │
              ┌─────────────┼─────────────┐
              ▼             ▼             ▼
           Approval      Processing    Escalation
              │             │             │
              └─────────────┼─────────────┘
                            ▼
                    Workflow Completion
                            │
                            ▼
                     Audit + Tracking
                            │
                            ▼
                         Employee
```

---

# Why KnowledgeOS Is Different

KnowledgeOS is not designed as only:

```text
Document Search
```

and it is not designed as only:

```text
AI Chatbot
```

and it is not designed as only:

```text
Traditional Workflow Software
```

It combines the three concepts:

```text
Enterprise Knowledge
        +
AI Understanding
        +
Deterministic Workflow Automation
        =
KnowledgeOS
```

The key idea is:

> **Use AI to understand and ground the request, use enterprise policies to make reliable business decisions, and use workflow automation to execute and track the process.**

---

# License

This project is currently developed as an academic and research project.

Add the project's final license information here if/when a specific open-source license is selected.

---

# Repository

GitHub repository:

https://github.com/amityadav2321/KnowledgeOS

---

## KnowledgeOS

**AI-Powered Enterprise Knowledge, RAG & Dynamic Workflow Automation Platform**

```text
Understand with AI.
Ground with Knowledge.
Decide with Policy.
Automate with Workflows.
Track with Auditability.
```
