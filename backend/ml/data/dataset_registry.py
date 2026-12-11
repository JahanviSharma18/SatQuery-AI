"""
SatQuery AI - Dataset Registry
Factory registry for dynamically registering and instantiating satellite dataset adapters.
"""

from typing import Any, Callable, Dict, List, Type
from ml.data.base_dataset import BaseSatelliteDataset

_DATASET_REGISTRY: Dict[str, Type[BaseSatelliteDataset]] = {}


def register_dataset(name: str) -> Callable[[Type[BaseSatelliteDataset]], Type[BaseSatelliteDataset]]:
    """Decorator to register a dataset adapter."""
    def decorator(cls: Type[BaseSatelliteDataset]) -> Type[BaseSatelliteDataset]:
        key = name.lower().strip()
        if key in _DATASET_REGISTRY:
            raise ValueError(f"Dataset '{name}' is already registered.")
        _DATASET_REGISTRY[key] = cls
        return cls
    return decorator


def get_dataset(name: str, **kwargs: Any) -> BaseSatelliteDataset:
    """Instantiates a registered dataset by name."""
    key = name.lower().strip()
    if key not in _DATASET_REGISTRY:
        available = ", ".join(sorted(_DATASET_REGISTRY.keys()))
        raise KeyError(f"Dataset '{name}' not found. Available datasets: {available}")
    return _DATASET_REGISTRY[key](**kwargs)


def list_registered_datasets() -> List[str]:
    """Returns a list of all registered dataset names."""
    return sorted(list(_DATASET_REGISTRY.keys()))
