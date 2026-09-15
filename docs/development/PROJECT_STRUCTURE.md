# KnowledgeOS Project Structure

KnowledgeOS is organized as three application layers plus data and documentation.

```text
KnowledgeOS/
├── frontend/                 # React presentation layer
│   └── src/
│       ├── components/       # Reusable UI components
│       ├── pages/            # Route-level screens
│       ├── services/         # API/client integration
│       ├── hooks/             # Reusable React hooks
│       ├── utils/             # UI/client helpers
│       ├── constants/         # Frontend constants
│       └── data/              # Static UI/demo data
│
├── backend/                  # Enterprise API and workflow layer
│   ├── config/               # Policies and workflow definitions
│   ├── middleware/           # Express middleware/auth
│   ├── models/               # MongoDB models
│   ├── services/             # Business services
│   └── scripts/              # Maintenance/seed scripts
│
├── ai-service/               # Python AI/RAG layer
│   ├── app/
│   │   ├── api/              # FastAPI endpoints
│   │   └── services/         # RAG and request intelligence
│   └── tests/                # AI/RAG tests
│
├── data/documents/           # Enterprise knowledge source documents
├── documents/                # Research/project artifacts
└── docs/                     # Architecture, research and development docs
```

## Dependency direction

`frontend → backend → ai-service`.

The frontend does not make workflow decisions. The AI service provides grounded understanding/evidence, while the backend's deterministic policy/workflow engine remains authoritative for routing, approvals and execution.

## Refactoring rule

Files are grouped by responsibility, not by feature name. Workflow configuration and the workflow engine are intentionally kept in their existing authoritative locations so structural cleanup does not change workflow behavior.
