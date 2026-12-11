"""
SatQuery AI - Unified Evaluation Metrics
Central metrics engine combining segmentation, grounding, classification, and text metrics.
"""

from typing import Any, Dict, List, Optional, Union
import numpy as np
import torch

from ml.change_detection.evaluation import evaluate_change_metrics
from ml.fusion.evaluation import evaluate_multilabel_metrics
from ml.grounding.evaluation import evaluate_grounding_batch
from ml.vqa.evaluation import evaluate_vqa_dataset


class MetricsEngine:
    """Consolidated metrics calculator for all SatQuery AI evaluation tasks."""

    @staticmethod
    def change_detection_metrics(
        preds: Union[torch.Tensor, np.ndarray],
        targets: Union[torch.Tensor, np.ndarray],
        threshold: float = 0.5,
    ) -> Dict[str, float]:
        return evaluate_change_metrics(preds, targets, threshold=threshold)

    @staticmethod
    def multilabel_fusion_metrics(
        y_true: Union[torch.Tensor, np.ndarray],
        y_pred_probs: Union[torch.Tensor, np.ndarray],
        threshold: float = 0.5,
    ) -> Dict[str, float]:
        return evaluate_multilabel_metrics(y_true, y_pred_probs, threshold=threshold)

    @staticmethod
    def grounding_metrics(
        pred_boxes: List[torch.Tensor],
        target_boxes: List[torch.Tensor],
    ) -> Dict[str, float]:
        return evaluate_grounding_batch(pred_boxes, target_boxes)

    @staticmethod
    def vqa_metrics(
        predictions: List[str],
        ground_truths: List[str],
        question_types: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        return evaluate_vqa_dataset(predictions, ground_truths, question_types)
