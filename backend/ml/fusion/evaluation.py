"""
SatQuery AI - Multimodal Fusion Evaluation Metrics & Ablation Runner
Computes Multilabel Micro/Macro Precision, Recall, F1, Average Precision (mAP),
and automated ablation comparison across Optical-Only, SAR-Only, and Optical+SAR.
"""

from typing import Any, Dict, List, Optional, Union
import numpy as np
import torch
from sklearn.metrics import average_precision_score, f1_score, precision_score, recall_score


def evaluate_multilabel_metrics(
    y_true: Union[torch.Tensor, np.ndarray],
    y_pred_probs: Union[torch.Tensor, np.ndarray],
    threshold: float = 0.5,
) -> Dict[str, float]:
    """Computes micro and macro classification metrics for multilabel land-cover predictions."""
    if isinstance(y_true, torch.Tensor):
        y_true = y_true.detach().cpu().numpy()
    if isinstance(y_pred_probs, torch.Tensor):
        y_pred_probs = y_pred_probs.detach().cpu().numpy()

    y_pred_bin = (y_pred_probs >= threshold).astype(int)
    y_true_bin = (y_true >= 0.5).astype(int)

    # Calculate metrics with zero_division=0 to prevent warnings on rare classes
    macro_p = precision_score(y_true_bin, y_pred_bin, average="macro", zero_division=0)
    macro_r = recall_score(y_true_bin, y_pred_bin, average="macro", zero_division=0)
    macro_f1 = f1_score(y_true_bin, y_pred_bin, average="macro", zero_division=0)

    micro_f1 = f1_score(y_true_bin, y_pred_bin, average="micro", zero_division=0)

    # Mean Average Precision (mAP)
    try:
        m_ap = average_precision_score(y_true_bin, y_pred_probs, average="macro")
    except Exception:
        m_ap = 0.0

    return {
        "macro_precision": float(round(macro_p, 4)),
        "macro_recall": float(round(macro_r, 4)),
        "macro_f1": float(round(macro_f1, 4)),
        "micro_f1": float(round(micro_f1, 4)),
        "mAP": float(round(m_ap, 4)),
    }


def compare_ablation_results(
    optical_only_metrics: Dict[str, float],
    sar_only_metrics: Dict[str, float],
    fused_metrics: Dict[str, float],
) -> Dict[str, Any]:
    """Builds a structured ablation comparison table."""
    return {
        "optical_only": optical_only_metrics,
        "sar_only": sar_only_metrics,
        "optical_plus_sar": fused_metrics,
        "fusion_gain_over_optical_f1": round(fused_metrics.get("macro_f1", 0.0) - optical_only_metrics.get("macro_f1", 0.0), 4),
        "fusion_gain_over_sar_f1": round(fused_metrics.get("macro_f1", 0.0) - sar_only_metrics.get("macro_f1", 0.0), 4),
    }
