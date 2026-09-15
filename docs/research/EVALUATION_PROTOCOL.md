# KnowledgeOS Evaluation Protocol

This protocol defines the reproducible evaluation required for the KnowledgeOS research paper. It deliberately separates model understanding from deterministic workflow correctness.

## 1. Retrieval evaluation

Create a labeled JSONL dataset where each query contains:

- `query`: user question
- `relevant_document_ids`: gold documents that contain supporting evidence
- `relevant_chunk_ids`: optional gold chunks when chunk-level evaluation is available
- `expected_version`: expected document version when the query is version-sensitive

Report:

- Precision@K
- Recall@K
- F1@K
- Mean Reciprocal Rank (MRR) when a single best evidence item is defined

Evaluate multiple K values, at minimum K=3 and K=5.

## 2. Grounded answer evaluation

For each labeled question, retain the retrieved evidence and generated answer. Human or rubric-based review should score:

- factual correctness
- evidence support / grounding
- completeness
- unsupported claims / hallucination
- version correctness for version-sensitive questions

Do not treat fluent wording as correctness.

## 3. Request intelligence evaluation

Each request should have gold labels for:

- intent
- department
- priority
- action-vs-knowledge classification
- extracted entities where applicable

Report accuracy and macro Precision/Recall/F1. Keep ambiguous cases separately labeled rather than silently forcing a class.

## 4. Workflow evaluation

Workflow correctness is evaluated independently from the LLM. For each actionable request, compare the selected workflow and complete ordered stage sequence with the deterministic gold route.

Report:

- workflow selection accuracy
- stage-sequence accuracy
- routing correctness
- policy-tier correctness for purchase requests
- escalation correctness for security incidents
- false-routing rate

A request is considered correctly routed only when the complete applicable route is correct, not merely the first department.

## 5. Low-confidence evaluation

Track requests below the configured confidence threshold and report:

- low-confidence rate
- false-routing rate among accepted requests
- percentage of ambiguous requests safely rejected for clarification

## 6. Latency evaluation

Measure end-to-end request latency and separately record:

- query optimization time
- embedding/retrieval time
- answer-generation time
- request-intelligence time
- workflow resolution time

Report median and p95 latency on the same local hardware/model configuration used for experiments.

## 7. Reproducibility rules

Record the following for every experiment:

- corpus/document version
- embedding model and version
- local LLM/model name
- retrieval K
- scoring weights
- confidence threshold
- workflow configuration version
- experiment date
- hardware/runtime environment

Never publish metrics without the dataset split and configuration that produced them.

## 8. Minimum dataset target

The initial research evaluation should contain balanced examples across all eight workflows plus knowledge-only and out-of-domain queries. Include paraphrases and realistic edge cases rather than repeating one canonical sentence per intent.

No metric should be claimed until the labels are created, predictions are captured, and the evaluation script is run against that exact dataset.
