"""
SatQuery AI - Text-Guided Grounding Dataset Adapter
Prepares paired images, text queries, and normalized bounding-box coordinates for grounding models.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional, Union
import torch
from torch.utils.data import Dataset

from ml.data.optical_preprocessing import OpticalPreprocessor
from ml.data.raster_loader import RasterLoader
from ml.vqa.processor import RSImageTextProcessor


class SatelliteGroundingDataset(Dataset):
    """
    Dataset wrapper for text-guided grounding training and evaluation.
    """

    def __init__(
        self,
        samples: List[Dict[str, Any]], # [{"image_path": "...", "query": "...", "boxes": [[x1, y1, x2, y2]]}, ...]
        processor: Optional[RSImageTextProcessor] = None,
        max_boxes: int = 20,
    ):
        self.samples = samples
        self.processor = processor or RSImageTextProcessor(max_length=64)
        self.max_boxes = max_boxes
        self.loader = RasterLoader()
        self.preprocessor = OpticalPreprocessor(normalize_method="percentile")

    def __len__(self) -> int:
        return len(self.samples)

    def __getitem__(self, idx: int) -> Dict[str, Any]:
        item = self.samples[idx]
        img_path = item.get("image_path")
        query = item.get("query", item.get("text", ""))
        raw_boxes = item.get("boxes", [])

        # Process image
        if img_path and Path(img_path).exists():
            img_tensor = self.processor.process_image(img_path).squeeze(0)
        else:
            img_tensor = torch.zeros((3, 512, 512), dtype=torch.float32)

        # Process query
        tokens = self.processor.tokenize_text(query)

        # Process boxes: ensure shape (max_boxes, 4) with padding
        boxes_tensor = torch.zeros((self.max_boxes, 4), dtype=torch.float32)
        valid_mask = torch.zeros(self.max_boxes, dtype=torch.bool)

        num_valid = min(len(raw_boxes), self.max_boxes)
        for i in range(num_valid):
            b = raw_boxes[i]
            if len(b) == 4:
                boxes_tensor[i] = torch.tensor(b, dtype=torch.float32)
                valid_mask[i] = True

        return {
            "image": img_tensor,
            "input_ids": tokens["input_ids"].squeeze(0),
            "attention_mask": tokens["attention_mask"].squeeze(0),
            "target_boxes": boxes_tensor,
            "valid_mask": valid_mask,
            "query": query,
            "sample_id": str(item.get("id", idx)),
        }
