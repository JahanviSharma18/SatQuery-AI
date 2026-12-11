"""
SatQuery AI - CDVQA Dataset Adapter
Official benchmark: https://github.com/YZHJessica/CDVQA
Supports bi-temporal change reasoning, paired before/after images,
and change-related visual question answering.
"""

import json
from pathlib import Path
from typing import Any, Dict, List, Optional, Union
import torch

from ml.data.base_dataset import BaseSatelliteDataset
from ml.data.dataset_registry import register_dataset
from ml.data.optical_preprocessing import OpticalPreprocessor
from ml.data.transforms import GeospatialTransform


@register_dataset("cdvqa")
class CDVQADataset(BaseSatelliteDataset):
    """
    Adapter for Change Detection VQA (CDVQA) bi-temporal reasoning benchmark.
    """

    def __init__(
        self,
        root_dir: Union[str, Path],
        split: str = "train",
        image_a_dir: Optional[Union[str, Path]] = None,
        image_b_dir: Optional[Union[str, Path]] = None,
        qa_file: Optional[Union[str, Path]] = None,
        transform: Optional[GeospatialTransform] = None,
        optical_preprocessor: Optional[OpticalPreprocessor] = None,
    ):
        super().__init__(root_dir=root_dir, split=split, transform=transform)
        self.image_a_dir = Path(image_a_dir) if image_a_dir else self.root_dir / "A"
        self.image_b_dir = Path(image_b_dir) if image_b_dir else self.root_dir / "B"
        self.qa_file = Path(qa_file) if qa_file else self.root_dir / f"qa_{self.split}.json"
        self.optical_preprocessor = optical_preprocessor or OpticalPreprocessor(normalize_method="percentile")

        self._index_dataset()

    def _index_dataset(self) -> None:
        self.samples = []
        if not self.qa_file.exists():
            # Check for general qa.json
            alt_qa = self.root_dir / "qa.json"
            if alt_qa.exists():
                self.qa_file = alt_qa
            else:
                return

        with open(self.qa_file, "r", encoding="utf-8") as f:
            data = json.load(f)

        items = data if isinstance(data, list) else data.get("questions", [])
        for item in items:
            if "split" in item and item["split"].lower() != self.split:
                continue
            self.samples.append(item)

    def __getitem__(self, idx: int) -> Dict[str, Any]:
        sample = self.samples[idx]
        img_name = sample.get("image", sample.get("img_name", f"{idx}.png"))

        path_a = self.image_a_dir / img_name
        path_b = self.image_b_dir / img_name

        # Load T1 (A)
        if path_a.exists():
            arr_a, _ = self.raster_loader.read(path_a)
            arr_a = self.optical_preprocessor.normalize(arr_a)
            t1 = torch.from_numpy(arr_a).float()
        else:
            t1 = torch.zeros((3, 256, 256), dtype=torch.float32)

        # Load T2 (B)
        if path_b.exists():
            arr_b, _ = self.raster_loader.read(path_b)
            arr_b = self.optical_preprocessor.normalize(arr_b)
            t2 = torch.from_numpy(arr_b).float()
        else:
            t2 = torch.zeros((3, 256, 256), dtype=torch.float32)

        return {
            "image_t1": t1,
            "image_t2": t2,
            "question": sample.get("question", ""),
            "answer": str(sample.get("answer", "")),
            "sample_id": str(sample.get("id", idx)),
        }
