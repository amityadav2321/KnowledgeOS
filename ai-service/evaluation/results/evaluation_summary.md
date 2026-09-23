# KnowledgeOS RAG evaluation

- Evaluation date (UTC): 2026-09-23
- Dataset SHA-256: `b00e3d441ca680cc0ec8bb0b2256640ea83377a48783aa29830d92fa85d4610e`
- Corpus: 57 PDFs, 49 document IDs, 1654 chunks
- Queries: 32 (cross_document_knowledge: 3, out_of_scope_or_unsupported: 4, policy_knowledge_lookup: 13, procedural_sop: 7, version_currentness: 5)
- Answer provider counts: `{"extractive-fallback": 29, "extractive-structured": 1, "not_applicable": 2}`

| Metric | Actual Result |
|---|---:|
| Queries Evaluated | 32 |
| Retrieval Precision | 60.4167% (28 judged) |
| Retrieval Recall | 98.2143% (28 judged) |
| F1 Score | 74.8124% |
| Answer Accuracy | 75.0000% (24/32) |
| Grounding Rate | 68.7500% (22/32) |
| Average Response Latency | 4445.579 ms (96 requests) |
| Passed / Failed | 22 / 10 |
| Retrieval-unevaluable | 4 |

## Method

Precision and recall are calculated per query over unique returned source documents, then macro-averaged over retrieval-evaluable rows. F1 is the harmonic mean of those macro averages. Answer correctness requires an exact normalized phrase match for every labeled fact group (one explicitly listed alternative may satisfy a group), with disallowed contradictions rejected; unsupported rows require abstention. Grounding additionally checks a listed support phrase per fact group in the context captured by the actual `/search` call and validates the expected primary source/version/status. Latency is wall-clock time for real localhost HTTP requests to the running FastAPI `/search` route, with three requests per question by default.

This is a deterministic dataset-rubric evaluation, not a blinded human study. See the JSON report for exact per-query outputs, source metadata, scores, repetitions, errors, configuration, and limitations.
