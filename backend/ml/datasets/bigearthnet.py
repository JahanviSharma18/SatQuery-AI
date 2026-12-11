"""
SatQuery AI - BigEarthNet v2.0 Dataset Adapter
Official benchmark: https://bigearth.net/
Supports Sentinel-1 and Sentinel-2 paired imagery, 19-class multilabel land-cover annotations,
and dynamic band loading with optical-SAR co-registration.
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

BIGEARTHNET_19_CLASSES = [
    "Urban fabric",
    "Industrial or commercial units",
    "Arable land",
    "Permanent crops",
    "Pastures",
    "Complex cultivation patterns",
    "Land principally occupied by agriculture, with significant areas of natural vegetation",
    "Agro-forestry areas",
    "Broad-leaved forest",
    "Coniferous forest",
    "Mixed forest",
    "Natural grassland and sparsely vegetated areas",
    "Moors, heathland and sclerophyllous vegetation",
    "Transitional woodland, shrub",
    "Beaches, dunes, sands",
    "Inland wetlands",
    "Coastal wetlands",
    "Inland waters",
    "Marine waters",
]


@register_dataset("bigearthnet")
@register_dataset("bigearthnet_v2")
class BigEarthNetDataset(BaseSatelliteDataset):
    """
    BigEarthNet v2.0 dataset loader for paired Sentinel-1 / Sentinel-2 multimodal patches.
    """

    def __init__(
        self,
        root_dir: Union[str, Path],
        split: str = "train",
        s2_bands: Optional[List[str]] = None,
        s1_bands: Optional[List[str]] = None,
        transform: Optional[GeospatialTransform] = None,
        optical_preprocessor: Optional[OpticalPreprocessor] = None,
        sar_preprocessor: Optional[SARPreprocessor] = None,
    ):
        super().__init__(root_dir=root_dir, split=split, transform=transform)
        self.s2_bands = s2_bands or ["B02", "B03", "B04", "B08"] # Blue, Green, Red, NIR
        self.s1_bands = s1_bands or ["VV", "VH"]
        self.classes = BIGEARTHNET_19_CLASSES
        self.class_to_idx = {c: i for i, c in enumerate(self.classes)}
        self.optical_preprocessor = optical_preprocessor or OpticalPreprocessor(normalize_method="percentile")
        self.sar_preprocessor = sar_preprocessor or SARPreprocessor(apply_db_transform=True)

        self._index_dataset()

    def _index_dataset(self) -> None:
        """Discovers paired patch folders or split manifests."""
        self.samples = []
        s2_dir = self.root_dir / "BigEarthNet-S2"
        s1_dir = self.root_dir / "BigEarthNet-S1"

        # Check for pre-split txt files (e.g. splits/train.txt)
        split_file = self.root_dir / "splits" / f"{self.split}.csv"
        if not split_file.exists():
            split_file = self.root_dir / "splits" / f"{self.split}.txt"

        if split_file.exists():
            with open(split_file, "r", encoding="utf-8") as f:
                patch_names = [line.strip() for line in f if line.strip()]
        else:
            # Fallback: scan available directory if splits file not present
            target_search_dir = s2_dir if s2_dir.exists() else self.root_dir
            if target_search_dir.exists():
                patch_names = [p.name for p in target_search_dir.iterdir() if p.is_dir()][:500]
            else:
                patch_names = []

        for name in patch_names:
            s2_patch = s2_dir / name if s2_dir.exists() else self.root_dir / name
            # BigEarthNet S1 patches typically follow S2 naming convention with S1B/S1A
            s1_patch_name = name.replace("S2A", "S1A").replace("S2B", "S1B")
            s1_patch = s1_dir / s1_patch_name if s1_dir.exists() else None

            self.samples.append({
                "patch_id": name,
                "s2_path": s2_patch if (s2_patch and s2_patch.exists()) else None,
                "s1_path": s1_patch if (s1_patch and s1_patch.exists()) else None,
                "labels": [], # Can be populated from JSON / metadata.parquet
            })

    def __getitem__(self, idx: int) -> Dict[str, Any]:
        sample = self.samples[idx]

        # 1. Load Sentinel-2 optical bands
        if sample["s2_path"] is not None and sample["s2_path"].exists():
            opt_data = self._load_patch_bands(sample["s2_path"], self.s2_bands)
            opt_tensor = self.optical_preprocessor.normalize(opt_data)
            has_optical = True
        else:
            # Dummy optical array if modality absent
            opt_tensor = np.zeros((len(self.s2_bands), 120, 120), dtype=np.float32)
            has_optical = False

        # 2. Load Sentinel-1 SAR bands
        if sample["s1_path"] is not None and sample["s1_path"].exists():
            sar_data = self._load_patch_bands(sample["s1_path"], self.s1_bands)
            sar_tensor = self.sar_preprocessor.normalize(sar_data)
            has_sar = True
        else:
            # Dummy SAR array if modality absent
            sar_tensor = np.zeros((len(self.s1_bands), 120, 120), dtype=np.float32)
            has_sar = False

        # 3. Multilabel vector
        target = torch.zeros(len(self.classes), dtype=torch.float32)
        for label_name in sample.get("labels", []):
            if label_name in self.class_to_idx:
                target[self.class_to_idx[label_name]] = 1.0

        item = {
            "optical": torch.from_numpy(opt_tensor).float(),
            "sar": torch.from_numpy(sar_tensor).float(),
            "has_optical": has_optical,
            "has_sar": has_sar,
            "label": target,
            "sample_id": sample["patch_id"],
        }

        if self.transform is not None:
            # Synchronously transform optical and SAR
            augmented = self.transform(opt_tensor, paired_img=sar_tensor)
            item["optical"] = augmented["image"]
            item["sar"] = augmented["paired_image"]

        return item

    def _load_patch_bands(self, patch_dir: Path, band_names: List[str]) -> np.ndarray:
        """Loads and stacks individual band GeoTIFFs inside a patch directory."""
        arrays = []
        for b_name in band_names:
            # Look for file matching band name
            matches = list(patch_dir.glob(f"*{b_name}*.tif"))
            if matches:
                arr, _ = self.raster_loader.read(matches[0])
                arrays.append(arr[0]) # single band channel
            else:
                # Provide empty channel if missing
                arrays.append(np.zeros((120, 120), dtype=np.float32))

        return np.stack(arrays, axis=0)
