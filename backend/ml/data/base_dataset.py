"""
SatQuery AI - Base Satellite Dataset
Abstract PyTorch Dataset foundation for all remote-sensing adapters.
"""

from abc import ABC, abstractmethod
from pathlib import Path
from typing import Any, Dict, List, Optional, Union
import torch
from torch.utils.data import Dataset

from ml.data.manifest import DatasetManifest
from ml.data.raster_loader import RasterLoader
from ml.data.transforms import GeospatialTransform


class BaseSatelliteDataset(Dataset, ABC):
    """
    Abstract base class providing common raster loading, transforms,
    manifest integration, and error resilience for all satellite datasets.
    """

    def __init__(
        self,
        root_dir: Union[str, Path],
        split: str = "train",
        transform: Optional[GeospatialTransform] = None,
        manifest: Optional[DatasetManifest] = None,
    ):
        self.root_dir = Path(root_dir)
        self.split = split.lower()
        self.transform = transform
        self.manifest = manifest
        self.raster_loader = RasterLoader()
        self.samples: List[Any] = []

    def __len__(self) -> int:
        return len(self.samples)

    @abstractmethod
    def __getitem__(self, idx: int) -> Dict[str, Any]:
        """Subclasses must implement standard sample retrieval."""
        pass

    def get_summary(self) -> Dict[str, Any]:
        """Returns metadata summary of the dataset instance."""
        return {
            "name": self.__class__.__name__,
            "split": self.split,
            "root_dir": str(self.root_dir),
            "total_samples": len(self.samples),
        }
