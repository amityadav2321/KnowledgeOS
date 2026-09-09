# KnowledgeOS

KnowledgeOS is an enterprise knowledge management system that provides answers from internal company documents using a RAG-based AI service.

## Tech Stack

- Frontend: React, Vite, Tailwind CSS
- Backend: Node.js, Express.js, MongoDB
- AI Service: Python, FastAPI, RAG
- Authentication: JWT

## Project Structure

KnowledgeOS/
├── frontend/        # React frontend
├── backend/         # Express backend + MongoDB
├── ai-service/      # FastAPI + RAG service
├── data/documents/  # Enterprise PDF documents
└── documents/       # Document files

## Requirements

Install the following:

- Node.js
- pnpm
- Python 3
- MongoDB

## Environment Variables

Create `backend/.env`:

MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
PORT=5000

Create/configure `ai-service/.env` with the required AI service configuration.

Do not commit `.env` files or API keys.

## Installation

### Frontend

    cd frontend
    pnpm install

### Backend

    cd backend
    pnpm install

### AI Service

    cd ai-service
    python -m venv .venv
    .venv\Scripts\Activate.ps1
    pip install -r requirements.txt

## Running the Project

KnowledgeOS uses three services. Run each service in a separate terminal.

### 1. Backend

    cd backend
    pnpm dev

Backend:

    http://localhost:5000

Health check:

    http://localhost:5000/api/health

Expected response:

    {"status":"ok"}

### 2. AI Service

    cd ai-service
    .venv\Scripts\Activate.ps1

Start the FastAPI service using the current project configuration.

AI Service:

    http://127.0.0.1:8000

Knowledge Search API:

    POST http://127.0.0.1:8000/search

### 3. Frontend

    cd frontend
    pnpm dev

Frontend:

    http://localhost:5173

## Using the Application

After starting all three services, open:

    http://localhost:5173

Login and open the AI Knowledge Assistant.

Example questions:

- How many annual privilege leave days do employees get?
- Can casual leave be carried forward?
- When do I need a medical certificate?
- How do I request a company laptop?
- What is the reimbursement policy?
- How do I configure the VPN?

The frontend sends questions to the FastAPI AI service, which retrieves relevant information from the indexed enterprise documents and returns the answer with source and document metadata.

## RAG Knowledge Store

The current indexed knowledge store is located at:

    ai-service/vector_store/

It contains:

    embeddings.npy
    metadata.json

The enterprise documents are stored under:

    data/documents/

## Backend APIs

    GET  /api/health
    POST /api/auth/login
    GET  /api/auth/me
    POST /api/requests
    GET  /api/requests
    PATCH /api/requests/:id/decision

## Important

- Keep `.env` files private.
- Do not commit API keys or database credentials.
- The current RAG/retrieval implementation is the completed baseline for the project.
- Do not modify the RAG/retrieval logic unless required during final review.