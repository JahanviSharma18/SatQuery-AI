"""
SatQuery AI - Remote Sensing VQA Evaluation Metrics
Computes Exact Match (EM), Token F1, and stratified Question-Type Accuracy
(e.g., Object Counting, Object Presence, Land-Cover, Spatial Relations).
"""

import re
import string
from collections import Counter
from typing import Any, Dict, List, Optional, Tuple


def normalize_text(s: str) -> str:
    """Lowercases, removes punctuation and extra whitespace."""
    s = s.lower().strip()
    s = "".join(ch for ch in s if ch not in set(string.punctuation))
    s = re.sub(r"\s+", " ", s).strip()
    return s


def compute_exact_match(prediction: str, ground_truth: str) -> float:
    """Exact Match after standard normalization."""
    return 1.0 if normalize_text(prediction) == normalize_text(ground_truth) else 0.0


def compute_token_f1(prediction: str, ground_truth: str) -> float:
    """Computes token-level precision, recall, and harmonic F1 score."""
    pred_tokens = normalize_text(prediction).split()
    gt_tokens = normalize_text(ground_truth).split()

    if not pred_tokens or not gt_tokens:
        return 1.0 if pred_tokens == gt_tokens else 0.0

    common = Counter(pred_tokens) & Counter(gt_tokens)
    num_same = sum(common.values())

    if num_same == 0:
        return 0.0

    precision = num_same / len(pred_tokens)
    recall = num_same / len(gt_tokens)
    f1 = (2 * precision * recall) / (precision + recall)
    return f1


def evaluate_vqa_dataset(
    predictions: List[str],
    ground_truths: List[str],
    question_types: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """
    Computes global Exact Match and Token F1, alongside stratified accuracy per question type.
    """
    assert len(predictions) == len(ground_truths), "Predictions and targets must have identical length."
    n = len(predictions)
    if n == 0:
        return {"exact_match": 0.0, "token_f1": 0.0, "type_accuracy": {}}

    em_scores = [compute_exact_match(p, g) for p, g in zip(predictions, ground_truths)]
    f1_scores = [compute_token_f1(p, g) for p, g in zip(predictions, ground_truths)]

    type_stats: Dict[str, List[float]] = {}
    if question_types is not None:
        for q_type, em in zip(question_types, em_scores):
            t_key = q_type.lower().strip()
            if t_key not in type_stats:
                type_stats[t_key] = []
            type_stats[t_key].append(em)

    type_accuracy = {
        t_key: round(sum(scores) / len(scores), 4)
        for t_key, scores in type_stats.items()
    }

    return {
        "exact_match": float(round(sum(em_scores) / n, 4)),
        "token_f1": float(round(sum(f1_scores) / n, 4)),
        "total_evaluated": n,
        "question_type_accuracy": type_accuracy,
    }
