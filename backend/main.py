"""
SatQuery AI - Main Entry Point & Interactive CLI
Interactive and command-line execution for the SIH26167 Machine Learning System.

Usage:
    python main.py --help
    python main.py --status
    python main.py --query "What changed between these images?" --t1 path/to/t1.png --t2 path/to/t2.png
    python main.py --query "Highlight the water body" --image path/to/img.png
    python main.py --serve --port 8000
"""

import argparse
import sys
from pathlib import Path

from ml.common.config import load_config
from ml.common.device import get_device_info
from ml.common.logging_utils import setup_logger
from ml.orchestration.pipeline import SatQueryPipeline
from ml.orchestration.task_router import TaskRouter


def main():
    parser = argparse.ArgumentParser(
        description="SatQuery AI - Interactive Vision-Language Satellite Intelligence Assistant (SIH26167)"
    )
    parser.add_argument("--status", action="store_true", help="Display hardware profile and GPU allocation status.")
    parser.add_argument("--query", type=str, help="Natural language query for the satellite analysis.")
    parser.add_argument("--image", type=str, help="Path to primary satellite image (T1 or Optical).")
    parser.add_argument("--t1", type=str, help="Path to Time-1 (before) satellite image.")
    parser.add_argument("--t2", type=str, help="Path to Time-2 (after) satellite image.")
    parser.add_argument("--sar", type=str, help="Path to SAR backscatter image.")
    parser.add_argument("--resolution", type=float, default=None, help="Ground sampling resolution in meters.")
    parser.add_argument("--serve", action="store_true", help="Start FastAPI service layer.")
    parser.add_argument("--port", type=int, default=8000, help="Port for API service.")
    args = parser.parse_args()

    logger = setup_logger(name="satquery.main")

    if args.status:
        info = get_device_info()
        print("\n================ SatQuery AI System Status ================")
        print(f"CUDA Available : {info['cuda_available']}")
        print(f"Device Name    : {info.get('gpu_name', 'CPU')}")
        print(f"Current Device : {info['current_device']}")
        print(f"Total VRAM     : {info['total_vram_gb']} GB")
        print(f"Allocated VRAM : {info['allocated_vram_gb']} GB")
        print(f"Free VRAM      : {info['free_vram_gb']} GB")
        print("===========================================================\n")
        return

    if args.serve:
        import uvicorn
        from fastapi import FastAPI
        from api.ml_service import ml_service
        from api.schemas import (
            ChangeDetectionRequest,
            FusionRequest,
            GroundingRequest,
            QueryRouteRequest,
            VQARequest,
        )

        app = FastAPI(
            title="SatQuery AI - Multimodal Satellite ML API",
            version="1.0.0",
            description="REST API for Smart India Hackathon 2026 Problem Statement SIH26167",
        )

        @app.get("/health")
        def health_check():
            return {"status": "online", "hardware": ml_service.get_hardware_status()}

        @app.post("/api/v1/route")
        def route_endpoint(req: QueryRouteRequest):
            return ml_service.route_query(req)

        @app.post("/api/v1/vqa")
        def vqa_endpoint(req: VQARequest):
            return ml_service.predict_vqa(req).to_dict()

        @app.post("/api/v1/grounding")
        def grounding_endpoint(req: GroundingRequest):
            return ml_service.predict_grounding(req).to_dict()

        @app.post("/api/v1/change")
        def change_endpoint(req: ChangeDetectionRequest):
            return ml_service.predict_change(req).to_dict()

        @app.post("/api/v1/fusion")
        def fusion_endpoint(req: FusionRequest):
            return ml_service.predict_fusion(req).to_dict()

        logger.info(f"Launching SatQuery AI API server on port {args.port}...")
        uvicorn.run(app, host="0.0.0.0", port=args.port)
        return

    if args.query:
        primary_img = args.image or args.t1
        if not primary_img:
            print("[ERROR] Please provide an image using --image or --t1.")
            sys.exit(1)

        pipeline = SatQueryPipeline()
        result = pipeline.process_query(
            query=args.query,
            image_path=primary_img,
            paired_image_path=args.t2,
            sar_image_path=args.sar,
            pixel_resolution_meters=args.resolution,
        )

        print("\n=================== Prediction Result ===================")
        print(f"Task Executed : {result.task}")
        print(f"Model Used    : {result.model}")
        print(f"Confidence    : {result.confidence} (Calibrated: {result.is_calibrated})")
        print(f"Prediction    : {result.prediction}")
        if result.evidence.change_mask:
            print(f"Change Mask   : {result.evidence.change_mask}")
        if result.evidence.overlay:
            print(f"Overlay       : {result.evidence.overlay}")
        if result.evidence.bounding_box_image:
            print(f"Boxes Image   : {result.evidence.bounding_box_image}")
        print("=========================================================\n")
        return

    parser.print_help()


if __name__ == "__main__":
    main()
