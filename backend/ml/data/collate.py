"""
SatQuery AI - PyTorch Custom Collate Utilities
Handles collation for paired temporal inputs, multimodal optical-SAR batches,
and variable-length grounding bounding boxes.
"""

from typing import Any, Dict, List
import torch


def change_detection_collate_fn(batch: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Collates bi-temporal change detection samples into stacked batch tensors."""
    img_t1_list = [item["image_t1"] for item in batch]
    img_t2_list = [item["image_t2"] for item in batch]
    mask_list = [item["mask"] for item in batch if "mask" in item and item["mask"] is not None]
    sample_ids = [item.get("sample_id", "") for item in batch]

    res = {
        "image_t1": torch.stack(img_t1_list, dim=0),
        "image_t2": torch.stack(img_t2_list, dim=0),
        "sample_ids": sample_ids,
    }
    if mask_list:
        res["mask"] = torch.stack(mask_list, dim=0)

    return res


def multimodal_fusion_collate_fn(batch: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Collates paired Optical-SAR samples with modality presence flags."""
    optical_list = [item["optical"] for item in batch]
    sar_list = [item["sar"] for item in batch]
    has_optical = torch.tensor([item.get("has_optical", True) for item in batch], dtype=torch.bool)
    has_sar = torch.tensor([item.get("has_sar", True) for item in batch], dtype=torch.bool)

    res = {
        "optical": torch.stack(optical_list, dim=0),
        "sar": torch.stack(sar_list, dim=0),
        "has_optical": has_optical,
        "has_sar": has_sar,
        "sample_ids": [item.get("sample_id", "") for item in batch],
    }

    if "label" in batch[0] and batch[0]["label"] is not None:
        labels = [item["label"] for item in batch]
        if isinstance(labels[0], torch.Tensor):
            res["label"] = torch.stack(labels, dim=0)
        else:
            res["label"] = torch.tensor(labels, dtype=torch.float32)

    return res


def grounding_collate_fn(batch: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Collates grounding samples supporting variable number of bounding boxes per sample."""
    images = torch.stack([item["image"] for item in batch], dim=0)
    texts = [item.get("text", "") for item in batch]
    sample_ids = [item.get("sample_id", "") for item in batch]
    boxes = [item.get("boxes", torch.empty((0, 4), dtype=torch.float32)) for item in batch]

    return {
        "image": images,
        "text": texts,
        "boxes": boxes, # list of tensors with varying lengths
        "sample_ids": sample_ids,
    }


def vqa_collate_fn(batch: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Collates VQA samples with images, questions, and answers."""
    images = torch.stack([item["image"] for item in batch], dim=0)
    questions = [item.get("question", "") for item in batch]
    answers = [item.get("answer", "") for item in batch]
    sample_ids = [item.get("sample_id", "") for item in batch]

    out = {
        "image": images,
        "question": questions,
        "answer": answers,
        "sample_ids": sample_ids,
    }

    if "input_ids" in batch[0]:
        out["input_ids"] = torch.stack([item["input_ids"] for item in batch], dim=0)
    if "attention_mask" in batch[0]:
        out["attention_mask"] = torch.stack([item["attention_mask"] for item in batch], dim=0)
    if "labels" in batch[0]:
        out["labels"] = torch.stack([item["labels"] for item in batch], dim=0)

    return out
