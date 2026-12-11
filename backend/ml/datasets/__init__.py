"""
SatQuery AI - Dataset Adapters Package
Imports all dataset adapters to ensure automatic registration in DatasetRegistry.
"""

from ml.datasets.bigearthnet import BigEarthNetDataset
from ml.datasets.bigearthnet_txt import BigEarthNetTxtDataset
from ml.datasets.cdvqa import CDVQADataset
from ml.datasets.levir_cd import LEVIRCDDataset
from ml.datasets.rsvqa import RSVQADataset
from ml.datasets.sen12ms import SEN12MSDataset
from ml.datasets.vrsbench import VRSBenchDataset

__all__ = [
    "BigEarthNetDataset",
    "BigEarthNetTxtDataset",
    "CDVQADataset",
    "LEVIRCDDataset",
    "RSVQADataset",
    "SEN12MSDataset",
    "VRSBenchDataset",
]
