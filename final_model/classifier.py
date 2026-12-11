import io
import os
from typing import Any, Dict, List, Optional, Union

# Keep Ultralytics config inside a writable local directory
os.environ.setdefault(
    "YOLO_CONFIG_DIR",
    os.path.abspath(os.path.join(os.path.dirname(__file__), ".yolo")),
)

from PIL import Image
from ultralytics import YOLO


WEIGHTS_DIR = os.path.join(os.path.dirname(__file__), "weights")

MODEL_SPECS = {
    "v2": {
        "file": "best_v2.pt",
        "name": "NWPU-RESISC45 (YOLO11s-cls)",
        "dataset_size": 31500,
        "accuracy": "96.80%",
    },
    "v4": {
        "file": "best_v4.pt",
        "name": "PatternNet (YOLO11m-cls)",
        "dataset_size": 30400,
        "accuracy": "99.62%",
    },
    "v3": {
        "file": "best_v3.pt",
        "name": "EuroSAT (YOLO11m-cls)",
        "dataset_size": 27000,
        "accuracy": "98.78%",
    },
    "v1": {
        "file": "best_v1.pt",
        "name": "CLRS + UC Merced (YOLO11m-cls)",
        "dataset_size": 17099,
        "accuracy": "92.80%",
    },
}


class SatelliteSceneClassifier:
    """
    Production inference wrapper for the 106k-image Remote Sensing YOLO ensemble.
    Supports single-model inference ('v1'..'v4') or 'auto' (highest-confidence ensemble).
    """

    def __init__(self, weights_dir: str = WEIGHTS_DIR, load_models: Optional[List[str]] = None):
        self.weights_dir = weights_dir
        self.models: Dict[str, YOLO] = {}

        targets = load_models or ["v2", "v4", "v3", "v1"]
        for key in targets:
            spec = MODEL_SPECS.get(key)
            if not spec:
                continue
            path = os.path.join(self.weights_dir, spec["file"])
            if os.path.exists(path):
                self.models[key] = YOLO(path)

        if not self.models:
            raise FileNotFoundError(
                f"No model weights found in '{self.weights_dir}'. "
                "Expected best_v1.pt, best_v2.pt, best_v3.pt, or best_v4.pt."
            )

    @staticmethod
    def _load_image(source: Union[str, bytes, Image.Image]) -> Image.Image:
        if isinstance(source, Image.Image):
            return source.convert("RGB")
        if isinstance(source, (bytes, bytearray)):
            return Image.open(io.BytesIO(source)).convert("RGB")
        if isinstance(source, str):
            return Image.open(source).convert("RGB")
        raise TypeError("source must be a file path, bytes, or PIL.Image.Image")

    def get_all_classes(self) -> Dict[str, List[str]]:
        return {
            key: [model.names[i] for i in range(len(model.names))]
            for key, model in self.models.items()
        }

    def predict_single(
        self,
        img: Image.Image,
        model_key: str,
        top_k: int = 5,
    ) -> Dict[str, Any]:
        if model_key not in self.models:
            raise ValueError(f"Model '{model_key}' is not loaded. Available: {list(self.models.keys())}")

        model = self.models[model_key]
        res = model.predict(img, verbose=False)[0]
        probs = res.probs

        top_indices = probs.top5 if hasattr(probs, "top5") else [probs.top1]
        top_predictions = [
            {
                "label": res.names[idx],
                "confidence": round(float(probs.data[idx]), 4),
            }
            for idx in top_indices[:top_k]
        ]

        return {
            "model_used": model_key,
            "model_name": MODEL_SPECS[model_key]["name"],
            "label": res.names[probs.top1],
            "confidence": round(float(probs.top1conf), 4),
            "top_predictions": top_predictions,
        }

    def predict(
        self,
        source: Union[str, bytes, Image.Image],
        mode: str = "auto",
        top_k: int = 5,
    ) -> Dict[str, Any]:
        """
        Run scene classification on an image.

        Args:
            source: File path, raw image bytes, or PIL Image.
            mode: 'auto' (runs v2 + v4 + v3 and picks best) or specific key ('v1', 'v2', 'v3', 'v4').
            top_k: Number of top classes to return.
        """
        img = self._load_image(source)

        if mode != "auto":
            return self.predict_single(img, mode, top_k=top_k)

        # Ensemble across all loaded high-accuracy models (v2, v4, v3, v1)
        candidates = [k for k in ("v2", "v4", "v3", "v1") if k in self.models]
        if not candidates:
            candidates = list(self.models.keys())

        per_model = [self.predict_single(img, k, top_k=top_k) for k in candidates]
        best = max(per_model, key=lambda x: x["confidence"])

        return {
            "label": best["label"],
            "confidence": best["confidence"],
            "best_model": best["model_used"],
            "model_name": best["model_name"],
            "top_predictions": best["top_predictions"],
            "all_models": {
                item["model_used"]: {
                    "label": item["label"],
                    "confidence": item["confidence"],
                }
                for item in per_model
            },
        }


if __name__ == "__main__":
    import sys

    if len(sys.argv) < 2:
        print("Usage: python classifier.py <image_path> [mode: auto|v1|v2|v3|v4]")
        sys.exit(1)

    img_path = sys.argv[1]
    run_mode = sys.argv[2] if len(sys.argv) > 2 else "auto"

    clf = SatelliteSceneClassifier()
    output = clf.predict(img_path, mode=run_mode)
    print(f"Prediction : {output['label']} ({output['confidence'] * 100:.2f}%)")
    if "best_model" in output:
        print(f"Selected   : {output['best_model']} - {output['model_name']}")
        print(f"Breakdown  : {output['all_models']}")
