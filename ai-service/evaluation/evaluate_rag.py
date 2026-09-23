"""Run a reproducible, offline-capable, end-to-end KnowledgeOS RAG evaluation."""

from __future__ import annotations

import argparse
from collections import Counter
from datetime import datetime, timezone
import hashlib
import json
import math
import os
from pathlib import Path
import re
import statistics
import socket
import sys
import threading
import time
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))


def normalize(value: str) -> str:
    return re.sub(r"\s+", " ", str(value or "")).strip().lower()


def load_dataset(path: Path) -> list[dict]:
    rows = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    if not rows:
        raise ValueError("Evaluation dataset is empty")
    ids = [row.get("id") for row in rows]
    if any(not row.get("question") or not row.get("id") for row in rows) or len(ids) != len(set(ids)):
        raise ValueError("Each dataset row needs a unique id and a question")
    return rows


def verify_answer(answer: str, row: dict) -> tuple[bool, list[str]]:
    answer_text = normalize(answer)
    required = row.get("required_answer_facts") or []
    if row.get("expected_abstention"):
        markers = row.get("abstention_markers") or ["only help with information contained"]
        missing = [marker for marker in markers if normalize(marker) not in answer_text]
        return not missing, missing
    missing = []
    for fact in required:
        alternatives = fact if isinstance(fact, list) else [fact]
        if not any(normalize(option) in answer_text for option in alternatives):
            missing.append(" OR ".join(alternatives))
    contradicted = [fact for fact in row.get("disallowed_answer_facts", []) if normalize(fact) in answer_text]
    return bool(required) and not missing and not contradicted, missing + [f"contradiction:{fact}" for fact in contradicted]


def verify_grounding(answer_correct: bool, answer: str, retrieved_evidence: str,
                     retrieved_sources: list[dict], row: dict) -> tuple[bool, list[str]]:
    if row.get("expected_abstention"):
        return answer_correct and not retrieved_sources, [] if answer_correct and not retrieved_sources else ["expected refusal without sources"]

    issues = []
    evidence = normalize(retrieved_evidence)
    for fact in row.get("supporting_evidence_facts") or []:
        alternatives = fact if isinstance(fact, list) else [fact]
        if not any(normalize(option) in evidence for option in alternatives):
            issues.append(f"evidence_missing:{' OR '.join(alternatives)}")
    expected_primary = row.get("expected_primary_source")
    if expected_primary:
        primary = retrieved_sources[0] if retrieved_sources else {}
        for field in ("document_id", "version", "status"):
            wanted = expected_primary.get(field)
            if wanted is not None and str(primary.get(field, "")).lower() != str(wanted).lower():
                issues.append(f"primary_{field}_mismatch")
    return answer_correct and not issues, issues


def aggregate(rows: list[dict], key: str) -> float | None:
    values = [row[key] for row in rows if row.get(key) is not None]
    return statistics.mean(values) if values else None


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset", type=Path)
    parser.add_argument("--k", type=int, default=5, help="Existing /search top_k setting")
    parser.add_argument("--repeats", type=int, default=3, help="Real /search requests per query for latency")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if args.k < 1 or args.repeats < 1:
        parser.error("--k and --repeats must be positive")
    dataset_path = args.dataset if args.dataset.is_absolute() else ROOT / args.dataset
    rows = load_dataset(dataset_path)

    # Keep answer generation offline and key-free. The service's own
    # extractive fallback remains active when local Ollama is unavailable.
    os.environ["LLM_PROVIDER"] = "ollama"
    for name in ("LLM_API_KEY", "OPENAI_API_KEY", "GEMINI_API_KEY"):
        os.environ.pop(name, None)

    import uvicorn
    from app.main import app
    from app.services.rag import local_generator

    original_context_builder = local_generator.build_context
    captured_context: dict = {}

    def capture_context(question: str, top_k: int = 5):
        context = original_context_builder(question, top_k)
        captured_context["context"] = context
        return context

    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as port_socket:
        port_socket.bind(("127.0.0.1", 0))
        port = port_socket.getsockname()[1]
    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port, log_level="error", lifespan="off"))
    server_thread = threading.Thread(target=server.run, daemon=True)
    predictions = []
    all_latencies = []
    errors = []
    provider_counts = Counter()
    local_generator.build_context = capture_context
    server_thread.start()
    try:
        startup_deadline = time.monotonic() + 15
        while not server.started and server_thread.is_alive() and time.monotonic() < startup_deadline:
            time.sleep(0.05)
        if not server.started:
            raise RuntimeError("FastAPI evaluation server failed to start")
        for index, row in enumerate(rows, 1):
            attempts = []
            for repeat in range(args.repeats):
                captured_context.clear()
                started = time.perf_counter()
                try:
                    request = urllib.request.Request(
                        f"http://127.0.0.1:{port}/search",
                        data=json.dumps({"question": row["question"], "top_k": args.k}).encode("utf-8"),
                        headers={"Content-Type": "application/json"},
                        method="POST",
                    )
                    try:
                        with urllib.request.urlopen(request, timeout=180) as response:
                            status_code = response.status
                            payload = json.loads(response.read().decode("utf-8"))
                    except urllib.error.HTTPError as http_error:
                        status_code = http_error.code
                        payload = json.loads(http_error.read().decode("utf-8", errors="replace"))
                    elapsed = (time.perf_counter() - started) * 1000
                    all_latencies.append(elapsed)
                    attempt = {"http_status": status_code, "latency_ms": round(elapsed, 3), "payload": payload}
                    attempts.append(attempt)
                    if status_code >= 400:
                        errors.append({"id": row["id"], "repeat": repeat + 1, "error": f"HTTP {status_code}"})
                except Exception as exc:  # retain failed rows in the report
                    elapsed = (time.perf_counter() - started) * 1000
                    all_latencies.append(elapsed)
                    attempt = {"http_status": None, "latency_ms": round(elapsed, 3), "error": f"{type(exc).__name__}: {exc}"}
                    attempts.append(attempt)
                    errors.append({"id": row["id"], "repeat": repeat + 1, "error": attempt["error"]})

            first = attempts[0]
            payload = first.get("payload", {})
            sources = payload.get("sources") or []
            context = captured_context.get("context", {})
            evidence_text = "\n".join(item.get("text", "") for item in context.get("results", []))
            retrieved_ids = list(dict.fromkeys(str(source.get("document_id") or "") for source in sources if source.get("document_id")))
            gold_ids = set(row.get("relevant_document_ids") or [])
            retrieval_evaluable = row.get("retrieval_evaluable", bool(gold_ids))
            hits = len(set(retrieved_ids) & gold_ids)
            precision = hits / len(retrieved_ids) if retrieval_evaluable and retrieved_ids else (0.0 if retrieval_evaluable else None)
            recall = hits / len(gold_ids) if retrieval_evaluable and gold_ids else None
            f1 = (2 * precision * recall / (precision + recall)) if precision is not None and recall is not None and precision + recall else (0.0 if retrieval_evaluable else None)
            answer = payload.get("answer", "")
            answer_correct, answer_issues = verify_answer(answer, row)
            grounded, grounding_issues = verify_grounding(answer_correct, answer, evidence_text, sources, row)
            provider = payload.get("answer_provider") or "not_applicable"
            provider_counts[provider] += 1
            predictions.append({
                "id": row["id"], "category": row.get("category", "uncategorized"),
                "question": row["question"], "expected_answer": row.get("expected_answer"),
                "expected_document_ids": sorted(gold_ids), "retrieval_evaluable": retrieval_evaluable,
                "retrieved_documents": sources, "retrieved_document_ids": retrieved_ids,
                "primary_source": sources[0] if sources else None,
                "expected_primary_source": row.get("expected_primary_source"),
                "retrieved_scores": [source.get("score") for source in sources],
                "answer": answer, "answer_provider": provider,
                "answer_correct": answer_correct, "answer_issues": answer_issues,
                "retrieval_precision": precision, "retrieval_recall": recall, "retrieval_f1": f1,
                "grounding_correct": grounded, "grounding_issues": grounding_issues,
                "supporting_evidence_facts": row.get("supporting_evidence_facts", []),
                "latency_ms": round(first["latency_ms"], 3),
                "latency_repeats_ms": [attempt["latency_ms"] for attempt in attempts],
                "latency_mean_ms": round(statistics.mean(attempt["latency_ms"] for attempt in attempts), 3),
                "attempt_errors": [attempt.get("error") for attempt in attempts if attempt.get("error")],
            })

    finally:
        local_generator.build_context = original_context_builder
        server.should_exit = True
        server_thread.join(timeout=15)

    judged = [item for item in predictions if item["retrieval_evaluable"]]
    mean_precision = aggregate(judged, "retrieval_precision")
    mean_recall = aggregate(judged, "retrieval_recall")
    retrieval_f1 = 2 * mean_precision * mean_recall / (mean_precision + mean_recall) if mean_precision is not None and mean_recall is not None and mean_precision + mean_recall else 0.0
    answer_correct_count = sum(item["answer_correct"] for item in predictions)
    grounded_count = sum(item["grounding_correct"] for item in predictions)
    metadata_path = ROOT / "vector_store" / "metadata.json"
    metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
    metadata = metadata.get("chunks", metadata.get("metadata", metadata)) if isinstance(metadata, dict) else metadata
    indexed_files = {str(item.get("source_file") or item.get("file") or "") for item in metadata}
    unique_doc_ids = {item.get("document_id") for item in metadata if item.get("document_id")}
    metadata_by_key = {}
    for item in metadata:
        key = (str(item.get("document_id") or ""), str(item.get("version") or ""))
        metadata_by_key.setdefault(key, {
            field: item.get(field) for field in (
                "document_id", "version", "status", "effective_date", "review_date",
                "document_type", "department", "source_file",
            )
        })
    for prediction in predictions:
        for source in prediction["retrieved_documents"]:
            key = (str(source.get("document_id") or ""), str(source.get("version") or ""))
            source["metadata"] = metadata_by_key.get(key, {})
    pdf_files = list((ROOT.parent / "data" / "documents").rglob("*.pdf"))
    latencies = sorted(all_latencies)
    report = {
        "created_at_utc": datetime.now(timezone.utc).isoformat(),
        "evaluation_date": datetime.now(timezone.utc).date().isoformat(),
        "dataset": str(dataset_path.relative_to(ROOT)),
        "dataset_sha256": hashlib.sha256(dataset_path.read_bytes()).hexdigest(),
        "query_count": len(predictions), "repeats_per_query": args.repeats,
        "configuration": {
            "endpoint": "FastAPI POST /search over localhost HTTP", "top_k": args.k,
            "embedding_model": "sentence-transformers/all-MiniLM-L6-v2",
            "retrieval": "current vector store; semantic + lexical retrieval and metadata-aware context source ranking",
            "answer_mode": "existing local Ollama provider when available; existing extractive fallback otherwise",
            "external_api_keys_used": False,
        },
        "corpus": {
            "pdf_count_on_disk": len(pdf_files), "unique_indexed_filenames": len(indexed_files),
            "unique_document_ids": len(unique_doc_ids), "indexed_chunks": len(metadata),
            "missing_pdf_count_by_filename": len({path.name for path in pdf_files} - {Path(name).name for name in indexed_files}),
        },
        "metric_definitions": {
            "retrieval_precision": "Per query: relevant unique retrieved source documents / unique retrieved source documents; macro-average over retrieval-evaluable queries.",
            "retrieval_recall": "Per query: relevant unique retrieved source documents / gold relevant document IDs; macro-average over retrieval-evaluable queries.",
            "retrieval_f1": "Harmonic mean of macro retrieval precision and macro retrieval recall.",
            "answer_accuracy": "Every dataset-labeled required fact group has an exact, case-insensitive normalized phrase match in the final answer (one listed alternative may satisfy a group), and no disallowed contradictory phrase occurs; unsupported questions require the configured abstention marker.",
            "grounding_rate": "Answer passes its fact-group and contradiction rubric, at least one listed supporting phrase per fact group occurs in captured retrieved evidence, and the expected primary document/version/status is first; unsupported questions pass only with refusal and no source.",
            "latency": "Wall-clock duration of real localhost HTTP POST /search requests to an ephemeral Uvicorn server; all repeats included in the aggregate.",
            "retrieval_exclusion": "Queries explicitly labeled retrieval_evaluable=false (unanswerable/OOS) are excluded from precision/recall/F1, not counted as zero-recall retrieval failures.",
        },
        "providers": dict(provider_counts),
        "metrics": {
            "retrieval_evaluable_queries": len(judged), "retrieval_precision": mean_precision,
            "retrieval_recall": mean_recall, "retrieval_f1": retrieval_f1,
            "answer_correct_count": answer_correct_count, "answer_accuracy": answer_correct_count / len(predictions) if predictions else None,
            "grounded_count": grounded_count, "grounding_rate": grounded_count / len(predictions) if predictions else None,
            "passed_queries": sum(item["answer_correct"] and item["grounding_correct"] for item in predictions),
            "failed_queries": sum(not item["answer_correct"] or not item["grounding_correct"] for item in predictions),
            "retrieval_unevaluable_queries": sum(not item["retrieval_evaluable"] for item in predictions),
        },
        "latency_ms": {
            "requests": len(latencies), "mean": statistics.mean(latencies) if latencies else None,
            "median": statistics.median(latencies) if latencies else None,
            "p95": latencies[max(0, math.ceil(0.95 * len(latencies)) - 1)] if latencies else None,
        },
        "errors": errors, "predictions": predictions,
        "limitations": [
            "Answer accuracy and grounding are deterministic lexical/source-label checks against corpus-verified gold facts, not independent blinded human judgments.",
            "The paper's own Table IV/V document was not present in the repository; the repository evaluation protocol was used as the available methodology reference.",
        ],
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    jsonl_path = args.output.with_suffix(".jsonl")
    jsonl_path.write_text("".join(json.dumps(item, ensure_ascii=False) + "\n" for item in predictions), encoding="utf-8")
    csv_path = args.output.with_suffix(".csv")
    import csv
    with csv_path.open("w", encoding="utf-8-sig", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=(
            "id", "category", "question", "expected_document_ids", "retrieved_document_ids",
            "primary_source", "retrieved_scores", "answer", "expected_answer", "retrieval_precision",
            "retrieval_recall", "retrieval_f1", "answer_correct", "grounding_correct", "latency_ms",
        ))
        writer.writeheader()
        for item in predictions:
            writer.writerow({key: json.dumps(item.get(key), ensure_ascii=False) if isinstance(item.get(key), (list, dict)) else item.get(key) for key in writer.fieldnames})
    summary_path = args.output.parent / "evaluation_summary.md"
    m = report["metrics"]
    latency = report["latency_ms"]
    category_counts = Counter(item["category"] for item in predictions)
    summary_path.write_text(
        "# KnowledgeOS RAG evaluation\n\n"
        f"- Evaluation date (UTC): {report['evaluation_date']}\n"
        f"- Dataset SHA-256: `{report['dataset_sha256']}`\n"
        f"- Corpus: {report['corpus']['pdf_count_on_disk']} PDFs, {report['corpus']['unique_document_ids']} document IDs, {report['corpus']['indexed_chunks']} chunks\n"
        f"- Queries: {report['query_count']} ({', '.join(f'{name}: {count}' for name, count in sorted(category_counts.items()))})\n"
        f"- Answer provider counts: `{json.dumps(report['providers'], sort_keys=True)}`\n\n"
        "| Metric | Actual Result |\n|---|---:|\n"
        f"| Queries Evaluated | {report['query_count']} |\n"
        f"| Retrieval Precision | {m['retrieval_precision']:.4%} ({m['retrieval_evaluable_queries']} judged) |\n"
        f"| Retrieval Recall | {m['retrieval_recall']:.4%} ({m['retrieval_evaluable_queries']} judged) |\n"
        f"| F1 Score | {m['retrieval_f1']:.4%} |\n"
        f"| Answer Accuracy | {m['answer_accuracy']:.4%} ({m['answer_correct_count']}/{report['query_count']}) |\n"
        f"| Grounding Rate | {m['grounding_rate']:.4%} ({m['grounded_count']}/{report['query_count']}) |\n"
        f"| Average Response Latency | {latency['mean']:.3f} ms ({latency['requests']} requests) |\n"
        f"| Passed / Failed | {m['passed_queries']} / {m['failed_queries']} |\n"
        f"| Retrieval-unevaluable | {m['retrieval_unevaluable_queries']} |\n\n"
        "## Method\n\n"
        "Precision and recall are calculated per query over unique returned source documents, then macro-averaged over retrieval-evaluable rows. F1 is the harmonic mean of those macro averages. Answer correctness requires an exact normalized phrase match for every labeled factual group (one explicitly listed alternative may satisfy a group), with disallowed contradictions rejected; unsupported rows require abstention. Grounding additionally checks a listed supporting phrase per fact group in the context captured by the actual `/search` call and validates the expected primary source/version/status. Latency is wall-clock time for real localhost HTTP requests to the running FastAPI `/search` route, with three requests per question by default.\n\n"
        "This is a deterministic dataset-rubric evaluation, not a blinded human study. See the JSON report for exact per-query outputs, source metadata, scores, repetitions, errors, configuration, and limitations.\n",
        encoding="utf-8",
    )
    print(json.dumps({"output": str(args.output), "jsonl": str(jsonl_path), "csv": str(csv_path), "summary": str(summary_path), "corpus": report["corpus"], "metrics": report["metrics"], "latency_ms": report["latency_ms"], "providers": report["providers"], "errors": errors}, indent=2))


if __name__ == "__main__":
    main()
