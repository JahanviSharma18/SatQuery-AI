"""
SatQuery AI - SEN12MS Dataset Adapter
Official benchmark: Multi-sensor dataset containing paired Sentinel-1 (SAR),
Sentinel-2 (Optical), and MODIS Land Cover (LC) patches.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional, Union
import numpy as np
import torch

from ml.data.base_dataset import BaseSatelliteDataset
from ml.data.dataset_registry import register_dataset
from ml.data.optical_preprocessing import OpticalPreprocessor
from ml.data.sar_preprocessing import SARPreprocessor
from ml.data.transforms import GeospatialTransform


@register_dataset("sen12ms")
class SEN12MSDataset(BaseSatelliteDataset):
    """
    SEN12MS dataset loader for multimodal optical-SAR land cover modeling.
    """

    def __init__(
        self,
        root_dir: Union[str, Path],
        split: str = "train",
        s2_bands: Optional[List[int]] = None, # 1-indexed band indices (e.g., [2, 3, 4, 8] for B, G, R, NIR)
        s1_bands: Optional[List[int]] = None, # [1, 2] for VV, VH
        transform: Optional[GeospatialTransform] = None,
        optical_preprocessor: Optional[OpticalPreprocessor] = None,
        sar_preprocessor: Optional[SARPreprocessor] = None,
    ):
        super().__init__(root_dir=root_dir, split=split, transform=transform)
        self.s2_bands = s2_bands or [2, 3, 4, 8] # Blue, Green, Red, NIR
        self.s1_bands = s1_bands or [1, 2] # VV, VH
        self.optical_preprocessor = optical_preprocessor or OpticalPreprocessor(normalize_method="percentile")
        self.sar_preprocessor = sar_preprocessor or SARPreprocessor(apply_db_transform=True)

        self._index_dataset()

    def _index_dataset(self) -> None:
        self.samples = []
        s1_dir = self.root_dir / "s1"
        s2_dir = self.root_dir / "s2"
        lc_dir = self.root_dir / "lc"

        if not s2_dir.exists():
            return

        # Scan for S2 GeoTIFF patches
        s2_files = list(s2_dir.rglob("*.tif"))
        for s2_path in sorted(s2_files)[:500]: # Index up to initial limit
            rel = s2_path.relative_to(s2_dir)
            s1_path = s1_dir / rel
            lc_path = lc_dir / rel

            self.samples.append({
                "sample_id": s2_path.stem,
                "s2_path": s2_path,
                "s1_path": s1_path if s1_path.exists() else None,
                "lc_path": lc_path if lc_path.exists() else None,
            })

    def __getitem__(self, idx: int) -> Dict[str, Any]:
        sample = self.samples[idx]

        # 1. Optical (Sentinel-2)
        s2_arr, _ = self.raster_loader.read(sample["s2_path"], bands=self.s2_bands)
        s2_norm = self.optical_preprocessor.normalize(s2_arr)

        # 2. SAR (Sentinel-1)
        if sample["s1_path"] is not None and sample["s1_path"].exists():
            s1_arr, _ = self.raster_loader.read(sample["s1_path"], bands=self.s1_bands)
            s1_norm = self.sar_preprocessor.normalize(s1_arr)
            has_sar = True
        else:
            s1_norm = np.zeros((len(self.s1_bands), s2_norm.shape[1], s2_norm.shape[2]), dtype=np.float32)
            has_sar = False

        # 3. Land Cover Mask
        if sample["lc_path"] is not None and sample["lc_path"].exists():
            lc_arr, _ = self.raster_loader.read(sample["lc_path"])
            lc_tensor = torch.from_numpy(lc_arr[0]).long()
        else:
            lc_tensor = torch.zeros((s2_norm.shape[1], s2_norm.shape[2]), dtype=torch.long)

        out = {
            "optical": torch.from_numpy(s2_norm).float(),
            "sar": torch.from_numpy(s1_norm).float(),
            "has_optical": True,
            "has_sar": has_sar,
            "land_cover": lc_tensor,
            "sample_id": sample["sample_id"],
        }

        if self.transform is not None:
            aug = self.transform(s2_norm, paired_img=s1_norm)
            out["optical"] = aug["image"]
            out["sar"] = aug["paired_image"]

        return out
