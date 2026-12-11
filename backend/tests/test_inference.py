"""
Unit tests for End-to-End Inference, Task Router, and FastAPI Service Layer.
"""

import numpy as np
import pytest
from PIL import Image
from pathlib import Path

from api.ml_service import MLService
from api.schemas import ChangeDetectionRequest, GroundingRequest, VQARequest
from ml.evidence.evidence_generator import EvidenceGenerator
from ml.evidence.result_schema import SatQueryResult
from ml.orchestration.pipeline import SatQueryPipeline
from ml.orchestration.task_router import TaskRouter


@pytest.fixture
def sample_test_images(tmp_path):
    p1 = tmp_path / "img1.png"
    p2 = tmp_path / "img2.png"
    arr1 = (np.random.rand(32, 32, 3) * 255).astype(np.uint8)
    arr2 = (np.random.rand(32, 32, 3) * 255).astype(np.uint8)
    Image.fromarray(arr1).save(p1)
    Image.fromarray(arr2).save(p2)
    return p1, p2


def test_task_router_rules():
    # 1. Change detection
    t1, _, _ = TaskRouter.route_query("What changed between these images?")
    assert t1 == "temporal_change"

    # 2. Grounding
    t2, _, _ = TaskRouter.route_query("Highlight the solar panels.")
    assert t2 == "grounding"

    # 3. Optical-SAR
    t3, _, _ = TaskRouter.route_query("Compare optical and SAR imagery.")
    assert t3 == "optical_sar"

    # 4. VQA
    t4, _, _ = TaskRouter.route_query("What is present in this satellite image?")
    assert t4 == "vqa"


def test_pipeline_temporal_change(sample_test_images, tmp_path):
    p1, p2 = sample_test_images
    pipeline = SatQueryPipeline()
    res = pipeline.process_query(
        query="Detect changes",
        image_path=p1,
        paired_image_path=p2,
        output_dir=tmp_path / "evidence",
        pixel_resolution_meters=0.65, # Cartosat resolution
    )
    assert isinstance(res, SatQueryResult)
    assert res.task == "temporal_change"
    assert res.model == "SiameseUNet"
    assert "changed_percentage" in res.prediction
    assert res.prediction["changed_area_sq_meters"] is not None
    assert res.evidence.change_mask is not None
    assert Path(res.evidence.change_mask).exists()


def test_pipeline_grounding(sample_test_images, tmp_path):
    p1, _ = sample_test_images
    pipeline = SatQueryPipeline()
    res = pipeline.process_query(
        query="Highlight the water reservoir",
        image_path=p1,
        output_dir=tmp_path / "evidence",
    )
    assert isinstance(res, SatQueryResult)
    assert res.task == "grounding"
    assert res.model == "SatelliteGroundingModel"
    assert isinstance(res.prediction, list)


def test_ml_service_layer(sample_test_images):
    p1, p2 = sample_test_images
    service = MLService()

    # VQA
    vqa_req = VQARequest(image_path=str(p1), question="Is there vegetation?")
    vqa_res = service.predict_vqa(vqa_req)
    assert vqa_res.task == "vqa"

    # Metadata
    meta = service.get_model_metadata("temporal_change")
    assert meta.task == "temporal_change"
    assert "Cartosat-2S" in meta.supported_sensors
