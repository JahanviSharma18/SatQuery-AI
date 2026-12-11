"""
SatQuery AI - BigEarthNet.txt Dataset Adapter
Purpose: Remote-sensing vision-language adaptation, natural language captioning,
and referring expression grounding mapped to BigEarthNet imagery.
"""

import json
from pathlib import Path
from typing import Any, Dict, List, Optional, Union
import torch

from ml.data.base_dataset import BaseSatelliteDataset
from ml.data.dataset_registry import register_dataset
from ml.data.optical_preprocessing import OpticalPreprocessor
from ml.data.transforms import GeospatialTransform


@register_dataset("bigearthnet_txt")
class BigEarthNetTxtDataset(BaseSatelliteDataset):
    """
    Adapter for BigEarthNet.txt text-image multimodal paired data.
    """

    def __init__(
        self,
        root_dir: Union[str, Path],
        split: str = "train",
        caption_file: Optional[Union[str, Path]] = None,
        transform: Optional[GeospatialTransform] = None,
        optical_preprocessor: Optional[OpticalPreprocessor] = None,
    ):
        super().__init__(root_dir=root_dir, split=split, transform=transform)
        self.caption_file = Path(caption_file) if caption_file else self.root_dir / "captions.json"
        self.optical_preprocessor = optical_preprocessor or OpticalPreprocessor(normalize_method="percentile")
        self._index_dataset()

    def _index_dataset(self) -> None:
        self.samples = []
        if self.caption_file.exists():
            with open(self.caption_file, "r", encoding="utf-8") as f:
                data = json.load(f)
            # data can be list of dicts: [{"image_id": "...", "caption": "...", "split": "..."}, ...]
            if isinstance(data, list):
                for item in data:
                    item_split = item.get("split", "train").lower()
                    if item_split == self.split:
                        self.samples.append(item)
            elif isinstance(data, dict):
                # mapped by image_id
                for img_id, info in data.items():
                    item_split = info.get("split", "train").lower()
                    if item_split == self.split:
                        info["image_id"] = img_id
                        self.samples.append(info)

    def __getitem__(self, idx: int) -> Dict[str, Any]:
        sample = self.samples[idx]
        img_id = sample.get("image_id", f"sample_{idx}")
        caption = sample.get("caption", sample.get("text", ""))

        # Locate image file
        img_path = self.root_dir / "images" / f"{img_id}.tif"
        if not img_path.exists():
            img_path = self.root_dir / "images" / f"{img_id}.png"

        if img_path.exists():
            arr, _ = self.raster_loader.read(img_path)
            norm_arr = self.optical_preprocessor.normalize(arr)
            img_tensor = torch.from_numpy(norm_arr).float()
        else:
            img_tensor = torch.zeros((3, 224, 224), dtype=torch.float32)

        return {
            "image": img_tensor,
            "text": caption,
            "sample_id": img_id,
        }
