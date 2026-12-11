"""
SatQuery AI - Text-Guided Grounding Evaluation Metrics
Computes Intersection over Union (IoU), Grounding Success Accuracy @ IoU {0.25, 0.50, 0.75},
and Precision/Recall for localized bounding boxes.
"""

from typing import Any, Dict, List, Tuple
import numpy as np
import torch
from ml.grounding.box_utils import box_iou


def evaluate_grounding_batch(
    pred_boxes: List[torch.Tensor], # List of (N_pred, 4) tensors per sample
    target_boxes: List[torch.Tensor], # List of (N_gt, 4) tensors per sample
    iou_thresholds: Tuple[float, ...] = (0.25, 0.50, 0.75),
) -> Dict[str, float]:
    """
    Evaluates grounding predictions against ground truth bounding boxes.
    """
    assert len(pred_boxes) == len(target_boxes), "Batch count mismatch."
    total_samples = len(pred_boxes)
    if total_samples == 0:
        return {"mean_iou": 0.0, "acc_at_0.50": 0.0}

    sample_ious = []
    hits_at_thresh = {t: 0 for t in iou_thresholds}
    total_preds = 0
    total_gts = 0
    tp_at_050 = 0

    for p_box, g_box in zip(pred_boxes, target_boxes):
        if p_box.numel() == 0 or g_box.numel() == 0:
            sample_ious.append(0.0)
            continue

        iou_matrix, _ = box_iou(p_box, g_box) # (N_pred, N_gt)
        max_iou_per_gt, _ = iou_matrix.max(dim=0) # Best prediction for each ground truth
        best_sample_iou = max_iou_per_gt.mean().item()
        sample_ious.append(best_sample_iou)

        total_preds += p_box.shape[0]
        total_gts += g_box.shape[0]

        for t in iou_thresholds:
            if best_sample_iou >= t:
                hits_at_thresh[t] += 1

        tp_at_050 += int((max_iou_per_gt >= 0.50).sum().item())

    mean_iou = float(np.mean(sample_ious)) if sample_ious else 0.0
    precision_50 = tp_at_050 / max(total_preds, 1)
    recall_50 = tp_at_050 / max(total_gts, 1)

    res = {
        "mean_iou": round(mean_iou, 4),
        "precision_at_0.50": round(precision_50, 4),
        "recall_at_0.50": round(recall_50, 4),
    }
    for t in iou_thresholds:
        res[f"success_rate_at_iou_{t:.2f}"] = round(hits_at_thresh[t] / total_samples, 4)

    return res
