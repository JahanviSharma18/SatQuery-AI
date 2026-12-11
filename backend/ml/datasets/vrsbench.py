"""
SatQuery AI - VRSBench Dataset Adapter
Official benchmark: https://github.com/lx709/VRSBench
Supports Remote Sensing VQA, text-guided grounding, and captioning.
Includes robust [0, 100] coordinate normalization to canonical [0.0, 1.0].
"""

import json
from pathlib import Path
from typing import Any, Dict, List, Optional, Union
import torch

from ml.data.base_dataset import BaseSatelliteDataset
from ml.data.dataset_registry import register_dataset
from ml.data.optical_preprocessing import OpticalPreprocessor
from ml.data.transforms import GeospatialTransform


@register_dataset("vrsbench")
class VRSBenchDataset(BaseSatelliteDataset):
    """
    Adapter for VRSBench multimodal benchmark supporting VQA and Grounding.
    """

    def __init__(
        self,
        root_dir: Union[str, Path],
        split: str = "train",
        task: str = "vqa", # "vqa", "grounding", or "caption"
        image_dir: Optional[Union[str, Path]] = None,
        annotation_file: Optional[Union[str, Path]] = None,
        transform: Optional[GeospatialTransform] = None,
        optical_preprocessor: Optional[OpticalPreprocessor] = None,
        coordinate_scale: float = 100.0, # VRSBench uses [0, 100] coordinates
    ):
        super().__init__(root_dir=root_dir, split=split, transform=transform)
        self.task = task.lower()
        self.image_dir = Path(image_dir) if image_dir else self.root_dir / "images"
        self.coordinate_scale = coordinate_scale
        self.optical_preprocessor = optical_preprocessor or OpticalPreprocessor(normalize_method="percentile")

        if annotation_file:
            self.anno_file = Path(annotation_file)
        else:
            default_map = {
                "vqa": self.root_dir / f"vqa_{self.split}.json",
                "grounding": self.root_dir / f"grounding_{self.split}.json",
                "caption": self.root_dir / f"caption_{self.split}.json",
            }
            self.anno_file = default_map.get(self.task, self.root_dir / f"{self.task}.json")

        self._index_dataset()

    def _index_dataset(self) -> None:
        self.samples = []
        if not self.anno_file.exists():
            return

        with open(self.anno_file, "r", encoding="utf-8") as f:
            data = json.load(f)

        # VRSBench JSON format is typically a list of sample objects
        if isinstance(data, list):
            for item in data:
                # Filter split if annotated
                if "split" in item and item["split"].lower() != self.split:
                    continue
                self.samples.append(item)
        elif isinstance(data, dict):
            for k, item in data.items():
                if "split" in item and item["split"].lower() != self.split:
                    continue
                item["id"] = k
                self.samples.append(item)

    def __getitem__(self, idx: int) -> Dict[str, Any]:
        sample = self.samples[idx]
        img_filename = sample.get("image", sample.get("img_name", f"{sample.get('id', idx)}.png"))
        img_path = self.image_dir / img_filename

        # Load image
        if img_path.exists():
            arr, meta = self.raster_loader.read(img_path)
            norm_arr = self.optical_preprocessor.normalize(arr)
            img_tensor = torch.from_numpy(norm_arr).float()
            h, w = meta.height, meta.width
        else:
            img_tensor = torch.zeros((3, 512, 512), dtype=torch.float32)
            h, w = 512, 512

        result: Dict[str, Any] = {
            "image": img_tensor,
            "sample_id": str(sample.get("id", idx)),
        }

        # Task 1: Grounding
        if self.task == "grounding":
            raw_boxes = sample.get("bbox", sample.get("boxes", []))
            converted_boxes = []
            for b in raw_boxes:
                # Handle VRSBench 0-100 coordinate scaling
                # b format: [x1, y1, x2, y2]
                if len(b) == 4:
                    x1, y1, x2, y2 = b
                    # If coordinates are in [0, 100] range
                    if max(x1, y1, x2, y2) > 1.05 and max(x1, y1, x2, y2) <= self.coordinate_scale + 0.1:
                        x1 = x1 / self.coordinate_scale
                        y1 = y1 / self.coordinate_scale
                        x2 = x2 / self.coordinate_scale
                        y2 = y2 / self.coordinate_scale
                    elif max(x1, y1, x2, y2) > self.coordinate_scale:
                        # Absolute pixel coordinates
                        x1 = x1 / w
                        y1 = y1 / h
                        x2 = x2 / w
                        y2 = y2 / h
                    # Clip to [0, 1]
                    x1 = min(max(float(x1), 0.0), 1.0)
                    y1 = min(max(float(y1), 0.0), 1.0)
                    x2 = min(max(float(x2), 0.0), 1.0)
                    y2 = min(max(float(y2), 0.0), 1.0)
                    converted_boxes.append([x1, y1, x2, y2])

            result["boxes"] = torch.tensor(converted_boxes, dtype=torch.float32) if converted_boxes else torch.empty((0, 4), dtype=torch.float32)
            result["text"] = sample.get("caption", sample.get("query", sample.get("text", "")))

        # Task 2: VQA
        elif self.task == "vqa":
            result["question"] = sample.get("question", sample.get("query", ""))
            result["answer"] = str(sample.get("answer", sample.get("response", "")))
            result["question_type"] = sample.get("type", "general")

        # Task 3: Captioning
        else:
            result["text"] = sample.get("caption", sample.get("text", ""))

        return result
