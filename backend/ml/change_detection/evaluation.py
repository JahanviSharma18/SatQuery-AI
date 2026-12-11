"""
SatQuery AI - Change Detection Evaluation Metrics
Computes Precision, Recall, F1-Score, IoU (Jaccard Index), Dice coefficient,
and Confusion Matrix for binary change detection masks.
"""

from typing import Any, Dict, Tuple, Union
import numpy as np
import torch


def compute_confusion_matrix(
    preds: np.ndarray, # Binary (0 or 1)
    targets: np.ndarray, # Binary (0 or 1)
) -> Tuple[int, int, int, int]:
    """Returns TP, FP, FN, TN counts."""
    p = preds.astype(bool).ravel()
    t = targets.astype(bool).ravel()

    tp = int(np.logical_and(p, t).sum())
    fp = int(np.logical_and(p, ~t).sum())
    fn = int(np.logical_and(~p, t).sum())
    tn = int(np.logical_and(~p, ~t).sum())
    return tp, fp, fn, tn


def evaluate_change_metrics(
    preds: Union[torch.Tensor, np.ndarray],
    targets: Union[torch.Tensor, np.ndarray],
    threshold: float = 0.5,
) -> Dict[str, float]:
    """
    Computes full suite of binary change detection evaluation metrics.
    Accepts PyTorch tensors or NumPy arrays of probabilities/masks.
    """
    if isinstance(preds, torch.Tensor):
        preds = preds.detach().cpu().numpy()
    if isinstance(targets, torch.Tensor):
        targets = targets.detach().cpu().numpy()

    # Apply threshold if continuous probabilities
    if preds.dtype in [np.float32, np.float64]:
        binary_preds = (preds >= threshold).astype(np.uint8)
    else:
        binary_preds = preds.astype(np.uint8)

    binary_targets = (targets >= 0.5).astype(np.uint8)

    tp, fp, fn, tn = compute_confusion_matrix(binary_preds, binary_targets)

    eps = 1e-7
    precision = tp / (tp + fp + eps)
    recall = tp / (tp + fn + eps)
    f1 = 2.0 * (precision * recall) / (precision + recall + eps)
    iou = tp / (tp + fp + fn + eps)
    dice = 2.0 * tp / (2.0 * tp + fp + fn + eps)
    accuracy = (tp + tn) / (tp + tn + fp + fn + eps)

    return {
        "precision": float(round(precision, 4)),
        "recall": float(round(recall, 4)),
        "f1": float(round(f1, 4)),
        "iou": float(round(iou, 4)),
        "dice": float(round(dice, 4)),
        "accuracy": float(round(accuracy, 4)),
        "tp": tp,
        "fp": fp,
        "fn": fn,
        "tn": tn,
    }
