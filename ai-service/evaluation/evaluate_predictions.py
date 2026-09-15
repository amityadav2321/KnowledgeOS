"""Evaluate exported KnowledgeOS predictions against labeled JSONL data.

The script is intentionally dependency-free so research runs can be reproduced
without adding a separate ML evaluation package.

Input: one JSON object per line. Supported fields:
  expected_intent, predicted_intent
  expected_department, predicted_department
  expected_action, predicted_action
  expected_workflow, predicted_workflow
  relevant_document_ids, retrieved_document_ids
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Iterable


def f1_score(tp: int, fp: int, fn: int) -> float:
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    return 2 * precision * recall / (precision + recall) if precision + recall else 0.0


def classification_metrics(rows: list[dict], expected_key: str, predicted_key: str) -> dict:
    labels = sorted({row.get(expected_key) for row in rows} | {row.get(predicted_key) for row in rows})
    labels = [label for label in labels if label is not None]
    per_label = {}
    macro_precision = macro_recall = macro_f1 = 0.0

    for label in labels:
        tp = sum(row.get(expected_key) == label and row.get(predicted_key) == label for row in rows)
        fp = sum(row.get(expected_key) != label and row.get(predicted_key) == label for row in rows)
        fn = sum(row.get(expected_key) == label and row.get(predicted_key) != label for row in rows)
        precision = tp / (tp + fp) if tp + fp else 0.0
        recall = tp / (tp + fn) if tp + fn else 0.0
        f1 = f1_score(tp, fp, fn)
        per_label[str(label)] = {"precision": precision, "recall": recall, "f1": f1, "support": tp + fn}
        macro_precision += precision
        macro_recall += recall
        macro_f1 += f1

    count = len(labels) or 1
    return {
        "accuracy": sum(row.get(expected_key) == row.get(predicted_key) for row in rows) / len(rows) if rows else 0.0,
        "macro_precision": macro_precision / count,
        "macro_recall": macro_recall / count,
        "macro_f1": macro_f1 / count,
        "per_label": per_label,
    }


def retrieval_metrics(rows: Iterable[dict], k: int) -> dict:
    precisions = []
    recalls = []
    reciprocal_ranks = []

    for row in rows:
        gold = set(row.get("relevant_document_ids") or [])
        retrieved = list(row.get("retrieved_document_ids") or [])[:k]
        if not gold:
            continue
        hits = [doc_id for doc_id in retrieved if doc_id in gold]
        precision = len(hits) / k if k else 0.0
        recall = len(set(hits)) / len(gold)
        precisions.append(precision)
        recalls.append(recall)
        rank = next((index + 1 for index, doc_id in enumerate(retrieved) if doc_id in gold), None)
        reciprocal_ranks.append(1 / rank if rank else 0.0)

    precision = sum(precisions) / len(precisions) if precisions else 0.0
    recall = sum(recalls) / len(recalls) if recalls else 0.0
    return {
        "queries": len(precisions),
        "precision_at_k": precision,
        "recall_at_k": recall,
        "f1_at_k": f1_score(precision, recall, 1 - recall),
        "mrr": sum(reciprocal_ranks) / len(reciprocal_ranks) if reciprocal_ranks else 0.0,
    }


def load_rows(path: Path) -> list[dict]:
    rows = []
    with path.open("r", encoding="utf-8") as handle:
        for line_number, line in enumerate(handle, 1):
            line = line.strip()
            if not line:
                continue
            try:
                row = json.loads(line)
            except json.JSONDecodeError as exc:
                raise ValueError(f"Invalid JSON on line {line_number}: {exc}") from exc
            if not isinstance(row, dict):
                raise ValueError(f"Line {line_number} must contain a JSON object")
            rows.append(row)
    return rows


def main() -> None:
    parser = argparse.ArgumentParser(description="Evaluate KnowledgeOS prediction exports")
    parser.add_argument("dataset", type=Path, help="Labeled prediction JSONL file")
    parser.add_argument("--k", type=int, action="append", default=[3, 5], help="Retrieval K value (repeatable)")
    args = parser.parse_args()

    if any(k <= 0 for k in args.k):
        parser.error("K must be positive")

    rows = load_rows(args.dataset)
    report = {"samples": len(rows), "classification": {}, "retrieval": {}}

    for name, expected, predicted in (
        ("intent", "expected_intent", "predicted_intent"),
        ("department", "expected_department", "predicted_department"),
        ("action", "expected_action", "predicted_action"),
        ("workflow", "expected_workflow", "predicted_workflow"),
    ):
        available = [row for row in rows if expected in row and predicted in row]
        if available:
            report["classification"][name] = classification_metrics(available, expected, predicted)

    for k in sorted(set(args.k)):
        report["retrieval"][f"k={k}"] = retrieval_metrics(rows, k)

    print(json.dumps(report, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
