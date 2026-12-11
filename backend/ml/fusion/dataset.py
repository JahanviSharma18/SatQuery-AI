"""
SatQuery AI - Multimodal Fusion Dataset
PyTorch Dataset adapter for paired Optical (e.g. Sentinel-2 / Cartosat) and SAR (Sentinel-1 / RISAT).
Supports modality dropout simulation for robust single-modality training.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union
import numpy as np
import torch
from torch.utils.data import Dataset

from ml.data.optical_preprocessing import OpticalPreprocessor
from ml.data.raster_loader import RasterLoader
from ml.data.sar_preprocessing import SARPreprocessor
from ml.data.transforms import GeospatialTransform


class PairedOpticalSARDataset(Dataset):
    """
    Multimodal dataset for paired optical and SAR satellite imagery.
    """

    def __init__(
        self,
        optical_dir: Union[str, Path],
        sar_dir: Union[str, Path],
        labels_map: Optional[Dict[str, List[int]]] = None,
        num_classes: int = 19,
        transform: Optional[GeospatialTransform] = None,
        modality_dropout_prob: float = 0.0,
        optical_channels: int = 3,
        sar_channels: int = 2,
    ):
        self.optical_dir = Path(optical_dir)
        self.sar_dir = Path(sar_dir)
        self.labels_map = labels_map or {}
        self.num_classes = num_classes
        self.transform = transform
        self.modality_dropout_prob = modality_dropout_prob
        self.optical_channels = optical_channels
        self.sar_channels = sar_channels

        self.loader = RasterLoader()
        self.opt_preprocessor = OpticalPreprocessor(normalize_method="percentile")
        self.sar_preprocessor = SARPreprocessor(apply_db_transform=True)
        self.samples = []

        self._index_pairs()

    def _index_pairs(self) -> None:
        if not self.optical_dir.exists() or not self.sar_dir.exists():
            return

        extensions = [".png", ".tif", ".tiff"]
        opt_files = [f for f in self.optical_dir.iterdir() if f.suffix.lower() in extensions]

        for f_opt in sorted(opt_files):
            f_sar = self.sar_dir / f_opt.name
            if f_sar.exists():
                self.samples.append({
                    "id": f_opt.stem,
                    "opt_path": f_opt,
                    "sar_path": f_sar,
                })

    def __len__(self) -> int:
        return len(self.samples)

    def __getitem__(self, idx: int) -> Dict[str, Any]:
        item = self.samples[idx]

        # Read optical
        arr_opt, _ = self.loader.read(item["opt_path"])
        arr_opt = self.opt_preprocessor.normalize(arr_opt[:self.optical_channels])

        # Read SAR
        arr_sar, _ = self.loader.read(item["sar_path"])
        arr_sar = self.sar_preprocessor.normalize(arr_sar[:self.sar_channels])

        # Synchronous transforms
        if self.transform is not None:
            aug = self.transform(arr_opt, paired_img=arr_sar)
            t_opt = aug["image"]
            t_sar = aug["paired_image"]
        else:
            t_opt = torch.from_numpy(arr_opt).float()
            t_sar = torch.from_numpy(arr_sar).float()

        # Labels
        target = torch.zeros(self.num_classes, dtype=torch.float32)
        if item["id"] in self.labels_map:
            for c_idx in self.labels_map[item["id"]]:
                if 0 <= c_idx < self.num_classes:
                    target[c_idx] = 1.0

        return {
            "optical": t_opt,
            "sar": t_sar,
            "has_optical": True,
            "has_sar": True,
            "label": target,
            "sample_id": item["id"],
        }
