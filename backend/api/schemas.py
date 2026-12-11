"""
SatQuery AI - API Typed Request & Response Schemas
Pydantic contracts for FastAPI integration.
"""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class VQARequest(BaseModel):
    image_path: str = Field(..., description="Absolute or relative path to satellite image")
    question: str = Field(..., description="Natural language question about the satellite image")
    max_new_tokens: int = Field(128, description="Maximum tokens for VLM generation")


class GroundingRequest(BaseModel):
    image_path: str = Field(..., description="Path to satellite image")
    query: str = Field(..., description="Text query / referring expression to localize (e.g. 'solar panels')")
    box_threshold: float = Field(0.30, ge=0.0, le=1.0, description="Minimum box confidence threshold")
    nms_threshold: float = Field(0.50, ge=0.0, le=1.0, description="NMS IoU threshold")


class ChangeDetectionRequest(BaseModel):
    image_t1_path: str = Field(..., description="Path to time-1 (before) satellite image")
    image_t2_path: str = Field(..., description="Path to time-2 (after) satellite image")
    pixel_resolution_meters: Optional[float] = Field(None, description="Ground sampling distance in meters (e.g. 0.65 for Cartosat, 10.0 for S2)")
    threshold: float = Field(0.5, ge=0.0, le=1.0, description="Binary change probability threshold")


class FusionRequest(BaseModel):
    optical_path: Optional[str] = Field(None, description="Path to optical image (Sentinel-2 / Cartosat)")
    sar_path: Optional[str] = Field(None, description="Path to SAR image (Sentinel-1 / RISAT)")
    mode: str = Field("both", description="Inference mode: 'both', 'optical_only', or 'sar_only'")
    top_k: int = Field(5, description="Number of top land cover classes to return")


class QueryRouteRequest(BaseModel):
    query: str = Field(..., description="Natural language user prompt")
    has_paired_temporal_images: bool = Field(False)
    has_sar_image: bool = Field(False)


class QueryRouteResponse(BaseModel):
    task: str
    reason: str
    confidence: float


class ModelMetadataResponse(BaseModel):
    task: str
    model_name: str
    device: str
    supported_sensors: List[str]
    is_loaded: bool
