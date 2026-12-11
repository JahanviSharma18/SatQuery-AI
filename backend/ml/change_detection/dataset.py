"""
SatQuery AI - Change Detection Dataset Adapter
Standardized PyTorch Dataset for paired temporal satellite imagery and change masks.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union
import numpy as np
import torch
from torch.utils.data import Dataset

from ml.data.optical_preprocessing import OpticalPreprocessor
from ml.data.raster_loader import RasterLoader
from ml.data.transforms import GeospatialTransform


class ChangeDetectionDataset(Dataset):
    """
    Loads paired satellite images (T1, T2) and binary change masks.
    Supports LEVIR-CD and custom paired directories.
    """

    def __init__(
        self,
        t1_dir: Union[str, Path],
        t2_dir: Union[str, Path],
        mask_dir: Optional[Union[str, Path]] = None,
        transform: Optional[GeospatialTransform] = None,
        in_channels: int = 3,
        optical_preprocessor: Optional[OpticalPreprocessor] = None,
    ):
        self.t1_dir = Path(t1_dir)
        self.t2_dir = Path(t2_dir)
        self.mask_dir = Path(mask_dir) if mask_dir else None
        self.transform = transform
        self.in_channels = in_channels
        self.preprocessor = optical_preprocessor or OpticalPreprocessor(normalize_method="minmax", max_val=255.0)
        self.loader = RasterLoader()
        self.samples = []

        self._index_pairs()

    def _index_pairs(self) -> None:
        if not self.t1_dir.exists() or not self.t2_dir.exists():
            return

        extensions = [".png", ".tif", ".tiff", ".jpg"]
        files_t1 = [f for f in self.t1_dir.iterdir() if f.suffix.lower() in extensions]

        for f1 in sorted(files_t1):
            f2 = self.t2_dir / f1.name
            if f2.exists():
                mask_f = (self.mask_dir / f1.name) if self.mask_dir else None
                self.samples.append({
                    "id": f1.stem,
                    "t1_path": f1,
                    "t2_path": f2,
                    "mask_path": mask_f if (mask_f and mask_f.exists()) else None,
                })

    def __len__(self) -> int:
        return len(self.samples)

    def __getitem__(self, idx: int) -> Dict[str, Any]:
        item = self.samples[idx]

        # Read T1
        arr1, _ = self.loader.read(item["t1_path"])
        arr1 = self.preprocessor.normalize(arr1[:self.in_channels])

        # Read T2
        arr2, _ = self.loader.read(item["t2_path"])
        arr2 = self.preprocessor.normalize(arr2[:self.in_channels])

        # Read Mask
        if item["mask_path"]:
            mask_raw, _ = self.loader.read(item["mask_path"])
            mask = (mask_raw[:1, :, :] > 127.0).astype(np.float32)
        else:
            mask = np.zeros((1, arr1.shape[1], arr1.shape[2]), dtype=np.float32)

        # Synchronous transforms
        if self.transform is not None:
            aug = self.transform(arr1, mask=mask, paired_img=arr2)
            return {
                "image_t1": aug["image"],
                "image_t2": aug["paired_image"],
                "mask": aug["mask"],
                "sample_id": item["id"],
            }

        return {
            "image_t1": torch.from_numpy(arr1).float(),
            "image_t2": torch.from_numpy(arr2).float(),
            "mask": torch.from_numpy(mask).float(),
            "sample_id": item["id"],
        }
