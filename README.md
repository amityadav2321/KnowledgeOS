# KnowledgeOS

AI-assisted enterprise knowledge intelligence and workflow platform using React, Node.js, MongoDB, FastAPI, Semantic Search, RAG, and Gemini.

> **Status:** Knowledge Intelligence ✅ Completed | Workflow Automation 🔄 In Development

## Tech Stack

- Frontend: React, Vite, Tailwind CSS
- Backend: Node.js, Express.js, MongoDB, Mongoose, JWT
- AI Service: Python, FastAPI, Sentence Transformers, RAG
- AI: Google Gemini
- Embeddings: `all-MiniLM-L6-v2` (384 dimensions)
- Vector Store: NumPy

## Requirements

- Git
- Node.js
- pnpm
- Python 3
- MongoDB

## Installation

### 1. Clone

```bash
git clone <REPOSITORY_URL>
cd KnowledgeOS
```

### 2. Backend

```bash
cd backend
pnpm install
```

Create `backend/.env`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/knowledgeos
JWT_SECRET=your_secret_key
PORT=5000
```

Run:

```bash
pnpm seed
pnpm dev
```

### 3. AI Service

Open a new terminal:

```bash
cd ai-service
python -m venv .venv
```

Windows:

```powershell
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

For Gemini:

```powershell
$env:GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
$env:KNOWLEDGEOS_GENERATOR="gemini"
```

Start:

```powershell
uvicorn main:app --reload --port 8000
```

If Gemini quota is unavailable:

```powershell
$env:KNOWLEDGEOS_GENERATOR="local"
```

### 4. Frontend

Open another terminal:

```bash
cd frontend
pnpm install
pnpm dev
```

Open: http://localhost:5173

## Services

- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- AI Service: http://127.0.0.1:8000
- FastAPI Docs: http://127.0.0.1:8000/docs

## Knowledge Intelligence

```text
PDF Documents
     ↓
Text Extraction
     ↓
Metadata & Version Handling
     ↓
Chunking
     ↓
Embeddings
     ↓
Vector Store
     ↓
Semantic Search
     ↓
RAG Context
     ↓
Gemini / Local Generator
     ↓
Grounded Answer + Source
```

Current dataset: **23 PDFs, 192 chunks, 384-dimensional embeddings.**

Implemented:

- PDF ingestion
- Metadata extraction
- Text cleaning and chunking
- Embeddings and vector store
- Semantic search
- RAG
- Gemini integration
- Version detection
- Reliability analysis
- Textual change detection
- Source-document linking
- Knowledge Assistant UI

## Testing

From `ai-service`:

```bash
python test_ingestion.py
python test_versions.py
python test_reliability.py
python test_conflict.py
python test_rag_handoff.py
python test_vector_store.py
```

Current ingestion result:

```text
PDFs found: 23
Successful: 23
Failed: 0
Total chunks: 192
```

## Backend APIs

```text
GET    /api/health
POST   /api/auth/login
GET    /api/auth/me
POST   /api/requests
GET    /api/requests
PATCH  /api/requests/:id/decision
```

## Project Structure

```text
KnowledgeOS/
├── frontend/
├── backend/
├── ai-service/
├── data/documents/
├── documents/
├── docs/
├── .gitignore
├── package.json
└── README.md
```

## Development Status

- Knowledge Intelligence: ✅ Completed
- Workflow Automation: 🔄 In Development
- Final Integration: ⏳ Pending
- Final Testing: ⏳ Pending

## Security

Never commit `.env` files, API keys, passwords, JWT secrets, or database credentials.

Each developer should use their own Gemini API key.

## License

Academic major project — KnowledgeOS.
