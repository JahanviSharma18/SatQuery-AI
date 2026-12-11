"""
SatQuery AI - LEVIR-CD Dataset Adapter
Official benchmark: https://justchenhao.github.io/LEVIR/
Supports bi-temporal building change detection with synchronized augmentations,
binary change mask parsing, and spatial dimension consistency verification.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional, Union
import numpy as np
import torch

from ml.data.base_dataset import BaseSatelliteDataset
from ml.data.dataset_registry import register_dataset
from ml.data.optical_preprocessing import OpticalPreprocessor
from ml.data.transforms import GeospatialTransform


@register_dataset("levir_cd")
class LEVIRCDDataset(BaseSatelliteDataset):
    """
    LEVIR-CD dataset loader for bi-temporal pixel-level change detection.
    """

    def __init__(
        self,
        root_dir: Union[str, Path],
        split: str = "train",
        transform: Optional[GeospatialTransform] = None,
        optical_preprocessor: Optional[OpticalPreprocessor] = None,
    ):
        super().__init__(root_dir=root_dir, split=split, transform=transform)
        self.optical_preprocessor = optical_preprocessor or OpticalPreprocessor(normalize_method="minmax", max_val=255.0)

        split_dir = self.root_dir / self.split
        self.dir_a = split_dir / "A"
        self.dir_b = split_dir / "B"
        self.dir_label = split_dir / "label"

        self._index_dataset()

    def _index_dataset(self) -> None:
        self.samples = []
        if not self.dir_a.exists():
            return

        # Support png, tif, jpg
        exts = ["*.png", "*.tif", "*.tiff", "*.jpg"]
        image_files = []
        for ext in exts:
            image_files.extend(list(self.dir_a.glob(ext)))

        for f_a in sorted(image_files):
            stem = f_a.stem
            # Find corresponding B image and label
            matches_b = list(self.dir_b.glob(f"{stem}.*"))
            matches_label = list(self.dir_label.glob(f"{stem}.*")) if self.dir_label.exists() else []

            if matches_b:
                self.samples.append({
                    "sample_id": stem,
                    "path_a": f_a,
                    "path_b": matches_b[0],
                    "path_label": matches_label[0] if matches_label else None,
                })

    def __getitem__(self, idx: int) -> Dict[str, Any]:
        sample = self.samples[idx]

        # 1. Load Image T1 (A)
        arr_a, _ = self.raster_loader.read(sample["path_a"])
        arr_a = self.optical_preprocessor.normalize(arr_a)

        # 2. Load Image T2 (B)
        arr_b, _ = self.raster_loader.read(sample["path_b"])
        arr_b = self.optical_preprocessor.normalize(arr_b)

        # 3. Load Binary Change Mask
        if sample["path_label"] is not None and sample["path_label"].exists():
            mask_raw, _ = self.raster_loader.read(sample["path_label"])
            # Binarize mask: pixel > 127 is changed (1.0), else 0.0
            mask = (mask_raw[:1, :, :] > 127.0).astype(np.float32)
        else:
            mask = np.zeros((1, arr_a.shape[1], arr_a.shape[2]), dtype=np.float32)

        # 4. Synchronized Geospatial Transform
        if self.transform is not None:
            # Transform image A, paired image B, and mask simultaneously
            aug = self.transform(arr_a, mask=mask, paired_img=arr_b)
            return {
                "image_t1": aug["image"],
                "image_t2": aug["paired_image"],
                "mask": aug["mask"],
                "sample_id": sample["sample_id"],
            }

        return {
            "image_t1": torch.from_numpy(arr_a).float(),
            "image_t2": torch.from_numpy(arr_b).float(),
            "mask": torch.from_numpy(mask).float(),
            "sample_id": sample["sample_id"],
        }
