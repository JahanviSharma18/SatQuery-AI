"""
Unit tests for SatQuery AI evaluation metrics and benchmark calculation.
"""

import numpy as np
import pytest
import torch

from ml.change_detection.evaluation import evaluate_change_metrics
from ml.evaluation.metrics import MetricsEngine
from ml.fusion.evaluation import evaluate_multilabel_metrics
from ml.grounding.box_utils import box_cxcywh_to_xyxy, box_iou, nms_boxes
from ml.grounding.evaluation import evaluate_grounding_batch
from ml.vqa.evaluation import compute_exact_match, compute_token_f1, evaluate_vqa_dataset


def test_change_detection_metrics():
    # Perfect match
    targets = np.array([[1, 0], [0, 1]], dtype=np.uint8)
    preds = np.array([[1.0, 0.0], [0.0, 1.0]], dtype=np.float32)
    metrics = evaluate_change_metrics(preds, targets)
    assert metrics["f1"] == 1.0
    assert metrics["iou"] == 1.0
    assert metrics["precision"] == 1.0
    assert metrics["recall"] == 1.0


def test_box_conversions_and_iou():
    # Box in [cx, cy, w, h]: center (0.5, 0.5), width 0.2, height 0.4
    cxcywh = torch.tensor([[0.5, 0.5, 0.2, 0.4]])
    xyxy = box_cxcywh_to_xyxy(cxcywh)
    assert torch.allclose(xyxy, torch.tensor([[0.4, 0.3, 0.6, 0.7]]), atol=1e-5)

    # IoU between identical boxes is 1.0
    iou_mat, _ = box_iou(xyxy, xyxy)
    assert torch.allclose(iou_mat, torch.tensor([[1.0]]), atol=1e-4)


def test_nms_boxes():
    boxes = np.array([
        [0.1, 0.1, 0.5, 0.5],
        [0.12, 0.12, 0.48, 0.48], # Highly overlapping box
        [0.6, 0.6, 0.9, 0.9],     # Separate box
    ])
    scores = np.array([0.9, 0.7, 0.85])
    keep = nms_boxes(boxes, scores, iou_threshold=0.5)
    assert 0 in keep
    assert 1 not in keep # suppressed
    assert 2 in keep


def test_vqa_exact_match_and_f1():
    assert compute_exact_match("dense forest", "Dense Forest!") == 1.0
    assert compute_exact_match("water body", "urban area") == 0.0

    f1 = compute_token_f1("large commercial airport", "commercial airport")
    assert f1 > 0.75

    eval_res = evaluate_vqa_dataset(
        predictions=["5", "water body"],
        ground_truths=["5", "water body"],
        question_types=["count", "presence"],
    )
    assert eval_res["exact_match"] == 1.0
    assert eval_res["question_type_accuracy"]["count"] == 1.0
