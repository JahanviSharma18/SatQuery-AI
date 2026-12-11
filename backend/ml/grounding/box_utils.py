"""
SatQuery AI - Bounding Box Utilities for Satellite Grounding
Handles coordinate conversions (normalized xyxy, pixel xyxy, cxcywh),
pairwise IoU matrix calculations, and Non-Maximum Suppression (NMS).
"""

from typing import List, Tuple, Union
import numpy as np
import torch


def box_cxcywh_to_xyxy(boxes: torch.Tensor) -> torch.Tensor:
    """Converts center-format (cx, cy, w, h) to corner-format (x1, y1, x2, y2)."""
    cx, cy, w, h = boxes.unbind(-1)
    x1 = cx - 0.5 * w
    y1 = cy - 0.5 * h
    x2 = cx + 0.5 * w
    y2 = cy + 0.5 * h
    return torch.stack([x1, y1, x2, y2], dim=-1)


def box_xyxy_to_cxcywh(boxes: torch.Tensor) -> torch.Tensor:
    """Converts corner-format (x1, y1, x2, y2) to center-format (cx, cy, w, h)."""
    x1, y1, x2, y2 = boxes.unbind(-1)
    cx = (x1 + x2) / 2.0
    cy = (y1 + y2) / 2.0
    w = x2 - x1
    h = y2 - y1
    return torch.stack([cx, cy, w, h], dim=-1)


def denormalize_boxes(boxes: np.ndarray, width: int, height: int) -> np.ndarray:
    """Converts normalized [0, 1] coordinates to absolute pixel coordinates [0, W], [0, H]."""
    scale = np.array([width, height, width, height], dtype=np.float32)
    return np.clip(boxes * scale, 0, np.array([width, height, width, height]))


def normalize_boxes(boxes: np.ndarray, width: int, height: int) -> np.ndarray:
    """Converts absolute pixel coordinates to normalized [0.0, 1.0] coordinates."""
    scale = np.array([width, height, width, height], dtype=np.float32)
    return np.clip(boxes / (scale + 1e-7), 0.0, 1.0)


def box_iou(boxes1: torch.Tensor, boxes2: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
    """
    Computes pairwise Intersection over Union (IoU) between two sets of boxes (x1, y1, x2, y2).
    Returns (iou, union).
    """
    area1 = (boxes1[:, 2] - boxes1[:, 0]).clamp(min=0) * (boxes1[:, 3] - boxes1[:, 1]).clamp(min=0)
    area2 = (boxes2[:, 2] - boxes2[:, 0]).clamp(min=0) * (boxes2[:, 3] - boxes2[:, 1]).clamp(min=0)

    lt = torch.max(boxes1[:, None, :2], boxes2[:, :2]) # [N, M, 2]
    rb = torch.min(boxes1[:, None, 2:], boxes2[:, 2:]) # [N, M, 2]

    wh = (rb - lt).clamp(min=0) # [N, M, 2]
    inter = wh[:, :, 0] * wh[:, :, 1] # [N, M]

    union = area1[:, None] + area2 - inter
    iou = inter / (union + 1e-7)
    return iou, union


def generalized_box_iou(boxes1: torch.Tensor, boxes2: torch.Tensor) -> torch.Tensor:
    """
    Generalized IoU (GIoU) for bounding box regression loss:
    GIoU = IoU - (Area(C) - Union) / Area(C)
    """
    iou, union = box_iou(boxes1, boxes2)

    lt = torch.min(boxes1[:, None, :2], boxes2[:, :2])
    rb = torch.max(boxes1[:, None, 2:], boxes2[:, 2:])
    wh = (rb - lt).clamp(min=0)
    enclosing_area = wh[:, :, 0] * wh[:, :, 1]

    return iou - (enclosing_area - union) / (enclosing_area + 1e-7)


def nms_boxes(
    boxes: np.ndarray,
    scores: np.ndarray,
    iou_threshold: float = 0.5,
) -> List[int]:
    """
    Standard Non-Maximum Suppression (NMS) over bounding boxes.
    Returns indices of retained boxes.
    """
    if len(boxes) == 0:
        return []

    x1 = boxes[:, 0]
    y1 = boxes[:, 1]
    x2 = boxes[:, 2]
    y2 = boxes[:, 3]
    areas = np.maximum(0.0, x2 - x1) * np.maximum(0.0, y2 - y1)
    order = scores.argsort()[::-1]

    keep = []
    while order.size > 0:
        i = order[0]
        keep.append(int(i))

        xx1 = np.maximum(x1[i], x1[order[1:]])
        yy1 = np.maximum(y1[i], y1[order[1:]])
        xx2 = np.minimum(x2[i], x2[order[1:]])
        yy2 = np.minimum(y2[i], y2[order[1:]])

        w = np.maximum(0.0, xx2 - xx1)
        h = np.maximum(0.0, yy2 - yy1)
        inter = w * h

        ovr = inter / (areas[i] + areas[order[1:]] - inter + 1e-7)
        inds = np.where(ovr <= iou_threshold)[0]
        order = order[inds + 1]

    return keep
