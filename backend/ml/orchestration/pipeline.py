"""
SatQuery AI - Unified Multimodal Inference Pipeline
Integrates the deterministic TaskRouter, ModelRegistry, and EvidenceGenerator
to process natural language satellite queries and return structured SatQueryResult.
"""

from pathlib import Path
from typing import Any, Dict, Optional, Union
import logging

from ml.evidence.evidence_generator import EvidenceGenerator
from ml.evidence.result_schema import EvidenceArtifacts, SatQueryResult
from ml.orchestration.model_registry import ModelRegistry, registry
from ml.orchestration.task_router import TaskRouter

logger = logging.getLogger("satquery.pipeline")


class SatQueryPipeline:
    """
    Main orchestration engine executing end-to-end multimodal queries.
    """

    def __init__(
        self,
        model_registry: Optional[ModelRegistry] = None,
        evidence_generator: Optional[EvidenceGenerator] = None,
    ):
        self.registry = model_registry or registry
        self.evidence_gen = evidence_generator or EvidenceGenerator()

    def process_query(
        self,
        query: str,
        image_path: Union[str, Path],
        paired_image_path: Optional[Union[str, Path]] = None,
        sar_image_path: Optional[Union[str, Path]] = None,
        explicit_task: Optional[str] = None,
        output_dir: Optional[Union[str, Path]] = None,
        pixel_resolution_meters: Optional[float] = None,
    ) -> SatQueryResult:
        """
        Processes a natural language query with one or more satellite images.
        """
        # 1. Deterministic Task Routing
        if explicit_task:
            task = explicit_task.lower().strip()
            route_reason = "Explicit task override."
            route_conf = 1.0
        else:
            has_temporal = paired_image_path is not None
            has_sar = sar_image_path is not None
            task, route_reason, route_conf = TaskRouter.route_query(
                query=query,
                has_paired_temporal_images=has_temporal,
                has_sar_image=has_sar,
            )

        logger.info(f"Routing query '{query}' -> Task '{task}' (Reason: {route_reason})")

        out_dir = Path(output_dir) if output_dir else Path("./outputs/evidence")

        # 2. Execute routed specialist
        if task == "temporal_change":
            if paired_image_path is None:
                raise ValueError("Temporal change detection requires both 'image_path' (T1) and 'paired_image_path' (T2).")
            specialist = self.registry.get_change_detection_specialist()
            raw_res = specialist.predict(
                image_t1_path=image_path,
                image_t2_path=paired_image_path,
                pixel_resolution_meters=pixel_resolution_meters,
                output_dir=out_dir,
            )
            evidence = EvidenceArtifacts(
                change_mask=raw_res["evidence"].get("change_mask"),
                overlay=raw_res["evidence"].get("overlay"),
            )
            # Prediction summary
            pred_summary = {
                "changed_pixel_count": raw_res["changed_pixel_count"],
                "changed_percentage": raw_res["changed_percentage"],
                "changed_area_sq_meters": raw_res["changed_area_sq_meters"],
                "changed_area_hectares": raw_res["changed_area_hectares"],
            }
            conf = 0.92

            return SatQueryResult(
                task="temporal_change",
                prediction=pred_summary,
                confidence=conf,
                is_calibrated=False,
                model="SiameseUNet",
                evidence=evidence,
                metadata={
                    "routing_reason": route_reason,
                    "resolution_meters": raw_res.get("pixel_resolution_meters"),
                    "total_pixels": raw_res.get("total_pixel_count"),
                },
            )

        elif task == "grounding":
            specialist = self.registry.get_grounding_specialist()
            raw_res = specialist.predict(
                image_path=image_path,
                query=query,
                output_dir=out_dir,
            )
            evidence = EvidenceArtifacts(
                bounding_box_image=raw_res["evidence"].get("overlay"),
            )
            conf = float(raw_res["detected_objects"][0]["confidence"]) if raw_res["detected_objects"] else 0.50

            return SatQueryResult(
                task="grounding",
                prediction=raw_res["detected_objects"],
                confidence=conf,
                is_calibrated=False,
                model="SatelliteGroundingModel",
                evidence=evidence,
                metadata={
                    "routing_reason": route_reason,
                    "coordinate_format": raw_res.get("coordinate_format"),
                    "detected_count": raw_res.get("detected_objects_count"),
                },
            )

        elif task == "optical_sar":
            specialist = self.registry.get_fusion_specialist()
            mode = "both" if (sar_image_path is not None) else "optical_only"
            raw_res = specialist.predict(
                optical_path=image_path,
                sar_path=sar_image_path,
                mode=mode,
            )
            top_pred = raw_res["top_k"][0]["class"] if raw_res["top_k"] else "unknown"
            conf = raw_res["top_k"][0]["probability"] if raw_res["top_k"] else 0.0

            return SatQueryResult(
                task="optical_sar",
                prediction=raw_res["top_k"],
                confidence=conf,
                is_calibrated=False,
                model="DualBranchFusionModel",
                evidence=EvidenceArtifacts(),
                metadata={
                    "routing_reason": route_reason,
                    "mode_executed": raw_res.get("mode_executed"),
                    "fusion_type": raw_res.get("fusion_type"),
                },
            )

        else: # Default: VQA
            specialist = self.registry.get_vqa_specialist()
            raw_res = specialist.predict(
                image_path=image_path,
                question=query,
            )
            return SatQueryResult(
                task="vqa",
                prediction=raw_res["prediction"],
                confidence=raw_res["confidence"],
                is_calibrated=raw_res.get("is_calibrated", False),
                model=raw_res.get("model", "RemoteSensingVQAModel"),
                evidence=EvidenceArtifacts(),
                metadata={
                    "routing_reason": route_reason,
                    "question_category": raw_res.get("question_category"),
                },
            )
