"""
SatQuery AI - Dataset Manifest System
Standardized indexing, splitting, verification, and serialization of remote sensing dataset samples.
"""

import json
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional, Union
import pandas as pd

from ml.common.exceptions import DataValidationError


@dataclass
class ManifestEntry:
    """Represents a single verified data sample across any satellite dataset."""
    sample_id: str
    split: str # "train", "val", "test"
    image_paths: Dict[str, str] # e.g. {"image": "...", "sar": "...", "t1": "...", "t2": "..."}
    mask_path: Optional[str] = None
    labels: Optional[List[Union[int, str]]] = None
    boxes: Optional[List[List[float]]] = None # Normalized [x1, y1, x2, y2]
    text_annotations: Optional[Dict[str, Any]] = None # Questions, answers, captions
    metadata: Dict[str, Any] = field(default_factory=dict)


class DatasetManifest:
    """Manages an in-memory collection of dataset entries and persistence to JSON/CSV."""

    def __init__(self, dataset_name: str):
        self.dataset_name = dataset_name
        self.entries: List[ManifestEntry] = []

    def add_entry(self, entry: ManifestEntry) -> None:
        self.entries.append(entry)

    def filter_split(self, split: str) -> "DatasetManifest":
        """Returns a new DatasetManifest containing only the requested split."""
        filtered = DatasetManifest(f"{self.dataset_name}_{split}")
        filtered.entries = [e for e in self.entries if e.split.lower() == split.lower()]
        return filtered

    def validate_paths(self, base_dir: Optional[Union[str, Path]] = None) -> List[str]:
        """
        Verifies that all image, mask, and annotation files exist on disk.
        Returns a list of missing file paths.
        """
        missing = []
        base = Path(base_dir) if base_dir else Path.cwd()

        for entry in self.entries:
            for role, path_str in entry.image_paths.items():
                p = Path(path_str)
                full_p = p if p.is_absolute() else (base / p)
                if not full_p.exists():
                    missing.append(f"Sample {entry.sample_id} missing {role}: {full_p}")

            if entry.mask_path:
                mp = Path(entry.mask_path)
                full_mp = mp if mp.is_absolute() else (base / mp)
                if not full_mp.exists():
                    missing.append(f"Sample {entry.sample_id} missing mask: {full_mp}")

        return missing

    def save_json(self, filepath: Union[str, Path]) -> None:
        """Saves manifest to a JSON file."""
        out_path = Path(filepath)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        data = {
            "dataset_name": self.dataset_name,
            "total_samples": len(self.entries),
            "entries": [asdict(e) for e in self.entries],
        }
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)

    @classmethod
    def load_json(cls, filepath: Union[str, Path]) -> "DatasetManifest":
        """Loads manifest from a JSON file."""
        in_path = Path(filepath)
        if not in_path.exists():
            raise DataValidationError(f"Manifest file not found: {in_path}")

        with open(in_path, "r", encoding="utf-8") as f:
            data = json.load(f)

        manifest = cls(dataset_name=data.get("dataset_name", "unnamed_dataset"))
        for item in data.get("entries", []):
            manifest.add_entry(ManifestEntry(**item))

        return manifest

    def get_summary(self) -> Dict[str, Any]:
        """Returns statistical overview of the manifest."""
        splits = {}
        for e in self.entries:
            splits[e.split] = splits.get(e.split, 0) + 1
        return {
            "dataset_name": self.dataset_name,
            "total_samples": len(self.entries),
            "splits": splits,
        }
