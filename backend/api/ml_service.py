"""
SatQuery AI - ML Service Layer for FastAPI Integration
Encapsulates specialist model caching, input validation, execution, and error handling.
Does not reload model weights on every API request.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional
import torch
import logging

from api.schemas import (
    ChangeDetectionRequest,
    FusionRequest,
    GroundingRequest,
    ModelMetadataResponse,
    QueryRouteRequest,
    QueryRouteResponse,
    VQARequest,
)
from ml.common.device import get_device, get_device_info
from ml.common.exceptions import ModalityMissingError, RasterIOError
from ml.data.dataset_validation import DatasetValidator
from ml.evidence.result_schema import SatQueryResult
from ml.orchestration.model_registry import ModelRegistry, registry
from ml.orchestration.pipeline import SatQueryPipeline
from ml.orchestration.task_router import TaskRouter

logger = logging.getLogger("satquery.api.service")


class MLService:
    """
    Production service layer connecting FastAPI endpoints to SatQuery AI ML backends.
    """

    def __init__(self, model_registry: Optional[ModelRegistry] = None):
        self.device = get_device()
        self.registry = model_registry or registry
        self.validator = DatasetValidator()
        self.pipeline = SatQueryPipeline(model_registry=self.registry)
        logger.info(f"MLService initialized on device: {self.device}")

    def validate_file_exists(self, filepath: str) -> None:
        """Validates file existence before invoking models."""
        p = Path(filepath)
        if not p.exists():
            raise FileNotFoundError(f"Input image file not found: {p}")
        if p.stat().st_size == 0:
            raise ValueError(f"Input file is 0 bytes: {p}")

    def predict_vqa(self, req: VQARequest) -> SatQueryResult:
        self.validate_file_exists(req.image_path)
        return self.pipeline.process_query(
            query=req.question,
            image_path=req.image_path,
            explicit_task="vqa",
        )

    def predict_grounding(self, req: GroundingRequest) -> SatQueryResult:
        self.validate_file_exists(req.image_path)
        specialist = self.registry.get_grounding_specialist()
        specialist.box_threshold = req.box_threshold
        specialist.nms_threshold = req.nms_threshold

        return self.pipeline.process_query(
            query=req.query,
            image_path=req.image_path,
            explicit_task="grounding",
        )

    def predict_change(self, req: ChangeDetectionRequest) -> SatQueryResult:
        self.validate_file_exists(req.image_t1_path)
        self.validate_file_exists(req.image_t2_path)

        return self.pipeline.process_query(
            query="Analyze bi-temporal change between T1 and T2.",
            image_path=req.image_t1_path,
            paired_image_path=req.image_t2_path,
            explicit_task="temporal_change",
            pixel_resolution_meters=req.pixel_resolution_meters,
        )

    def predict_fusion(self, req: FusionRequest) -> SatQueryResult:
        if req.optical_path:
            self.validate_file_exists(req.optical_path)
        if req.sar_path:
            self.validate_file_exists(req.sar_path)

        if req.mode == "both" and (not req.optical_path or not req.sar_path):
            raise ModalityMissingError("Joint 'both' mode requires both optical_path and sar_path.")

        return self.pipeline.process_query(
            query="Multimodal Optical-SAR classification.",
            image_path=req.optical_path or req.sar_path,
            sar_image_path=req.sar_path,
            explicit_task="optical_sar",
        )

    def route_query(self, req: QueryRouteRequest) -> QueryRouteResponse:
        task, reason, conf = TaskRouter.route_query(
            query=req.query,
            has_paired_temporal_images=req.has_paired_temporal_images,
            has_sar_image=req.has_sar_image,
        )
        return QueryRouteResponse(task=task, reason=reason, confidence=conf)

    def get_model_metadata(self, task: str) -> ModelMetadataResponse:
        t = task.lower().strip()
        names = {
            "vqa": "RemoteSensingVQAModel (GeoChat/LLaVA PEFT)",
            "grounding": "SatelliteGroundingModel (Cross-Attention Grounding)",
            "temporal_change": "SiameseUNet (Shared ResNet18 Encoder)",
            "optical_sar": "DualBranchFusionModel (ResNet Dual-Branch Cross-Attention)",
        }
        sensors = {
            "vqa": ["Cartosat-2S", "Sentinel-2", "Aerial RGB", "UAV"],
            "grounding": ["Cartosat-2S", "WorldView", "Sentinel-2", "Aerial"],
            "temporal_change": ["Cartosat-2S", "Sentinel-2", "PlanetScope", "LEVIR"],
            "optical_sar": ["Cartosat-2S + RISAT SAR", "Sentinel-2 + Sentinel-1"],
        }
        is_loaded = t in self.registry._instances

        return ModelMetadataResponse(
            task=t,
            model_name=names.get(t, "Unknown Specialist"),
            device=str(self.device),
            supported_sensors=sensors.get(t, ["Sensor-agnostic"]),
            is_loaded=is_loaded,
        )

    def get_hardware_status(self) -> Dict[str, Any]:
        return get_device_info()


# Global service singleton instance
ml_service = MLService()
