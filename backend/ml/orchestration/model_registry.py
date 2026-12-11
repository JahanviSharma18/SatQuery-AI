"""
SatQuery AI - Deterministic Model Registry
Maintains singleton instances of the four specialist inference engines.
Supports lazy loading and unified memory management for 6GB VRAM GPUs.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional, Union
import torch
import logging

from ml.change_detection.inference import ChangeDetectionInference
from ml.common.device import get_device
from ml.common.exceptions import ModelLoadError
from ml.fusion.inference import MultimodalFusionInference
from ml.grounding.inference import GroundingInference
from ml.vqa.inference import VQAInference

logger = logging.getLogger("satquery.orchestration.registry")


class ModelRegistry:
    """
    Deterministic registry and lifecycle manager for all SatQuery AI models.
    """

    def __init__(self, device: Optional[torch.device] = None):
        self.device = device or get_device()
        self._instances: Dict[str, Any] = {}

    def get_vqa_specialist(self, checkpoint_path: Optional[Union[str, Path]] = None) -> VQAInference:
        if "vqa" not in self._instances:
            logger.info("Initializing VQA Specialist...")
            self._instances["vqa"] = VQAInference(
                checkpoint_path=checkpoint_path,
                device=self.device,
            )
        return self._instances["vqa"]

    def get_grounding_specialist(self, checkpoint_path: Optional[Union[str, Path]] = None) -> GroundingInference:
        if "grounding" not in self._instances:
            logger.info("Initializing Grounding Specialist...")
            self._instances["grounding"] = GroundingInference(
                checkpoint_path=checkpoint_path,
                device=self.device,
            )
        return self._instances["grounding"]

    def get_change_detection_specialist(self, checkpoint_path: Optional[Union[str, Path]] = None) -> ChangeDetectionInference:
        if "temporal_change" not in self._instances:
            logger.info("Initializing Temporal Change Detection Specialist...")
            self._instances["temporal_change"] = ChangeDetectionInference(
                checkpoint_path=checkpoint_path,
                device=self.device,
            )
        return self._instances["temporal_change"]

    def get_fusion_specialist(self, checkpoint_path: Optional[Union[str, Path]] = None) -> MultimodalFusionInference:
        if "optical_sar" not in self._instances:
            logger.info("Initializing Optical-SAR Fusion Specialist...")
            self._instances["optical_sar"] = MultimodalFusionInference(
                checkpoint_path=checkpoint_path,
                device=self.device,
            )
        return self._instances["optical_sar"]

    def get_specialist(self, task: str, checkpoint_path: Optional[Union[str, Path]] = None) -> Any:
        """Retrieves specialist instance for a registered task key."""
        t = task.lower().strip()
        if t in ["vqa", "visual_question_answering"]:
            return self.get_vqa_specialist(checkpoint_path)
        elif t in ["grounding", "localization", "detect"]:
            return self.get_grounding_specialist(checkpoint_path)
        elif t in ["temporal_change", "change_detection", "change"]:
            return self.get_change_detection_specialist(checkpoint_path)
        elif t in ["optical_sar", "fusion", "multimodal"]:
            return self.get_fusion_specialist(checkpoint_path)
        else:
            raise KeyError(
                f"Unknown task '{task}'. Registered tasks: 'vqa', 'grounding', 'temporal_change', 'optical_sar'."
            )

    def list_registered_tasks(self) -> List[str]:
        return ["vqa", "grounding", "temporal_change", "optical_sar"]


# Global default registry singleton
registry = ModelRegistry()

MODEL_REGISTRY = {
    "vqa": registry.get_vqa_specialist,
    "grounding": registry.get_grounding_specialist,
    "temporal_change": registry.get_change_detection_specialist,
    "optical_sar": registry.get_fusion_specialist,
}
