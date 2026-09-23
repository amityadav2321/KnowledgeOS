# Research evaluation

`gold_dataset.jsonl` retains the original six questions and includes additional corpus-verified examples in five labeled categories: policy/knowledge lookup, procedural/SOP, version/currentness, cross-document knowledge, and out-of-scope/unsupported. Fact phrases and source/version labels are checked against the current indexed PDF text and metadata. Rows without a gold document are explicitly marked `retrieval_evaluable: false`; their abstention behavior remains part of answer-accuracy and grounding denominators.

Run from `ai-service/`:

```powershell
.venv\Scripts\python.exe evaluation/evaluate_rag.py evaluation/gold_dataset.jsonl --k 5 --repeats 3 --output evaluation/results/formal_run.json
```

This invokes the actual FastAPI `POST /search` route and its current query-optimization, retrieval, ranking, answer, and fallback behavior. The evaluation forces the existing Ollama/local provider path and removes hosted API keys from the evaluation process; if local inference is unavailable, the service's existing extractive fallback remains active. No API key is required. It does not rebuild or modify the vector store.

The runner writes a JSON report, per-query JSONL, CSV, and `evaluation_summary.md`. It captures source scores and enriches each returned source with the indexed `document_id`, version, status, effective/review dates, document type, department, and filename. Three real localhost HTTP requests per question are timed by default against an ephemeral Uvicorn server.

Metric definitions are stored in each report. Precision is relevant unique returned source documents divided by unique returned source documents; recall is relevant retrieved documents divided by gold relevant documents. Both are macro-averaged over retrieval-evaluable queries, and F1 is their harmonic mean. Answer correctness requires an exact normalized match for each gold fact group (one listed alternative may satisfy a group) and rejects disallowed contradictions; unsupported questions must meet the labeled refusal criterion. Grounding additionally verifies a listed support phrase per fact group in captured retrieved evidence and that the expected authoritative primary source/version/status is first. This is a deterministic corpus-grounded rubric, not a blinded human assessment; a paper should state that limitation and should not describe the scores as human-judged factuality.

The old `results/starter-results.json` is retained as a historical preliminary run only; it used six questions, a hosted-provider configuration and an earlier metric definition, so it must not be combined with or cited as the formal evaluation. `evaluate_predictions.py` remains for request-intelligence/workflow predictions.
