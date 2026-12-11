"""
SatQuery AI - Text-Guided Grounding Inference Engine
Localizes objects in satellite imagery using natural language prompts.
Applies confidence filtering, Non-Maximum Suppression (NMS), coordinate conversion,
and visual evidence bounding-box overlay generation.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union
import numpy as np
import torch
from PIL import Image, ImageDraw, ImageFont

from ml.data.raster_loader import RasterLoader
from ml.grounding.box_utils import denormalize_boxes, nms_boxes
from ml.grounding.model import SatelliteGroundingModel
from ml.vqa.processor import RSImageTextProcessor


class GroundingInference:
    """
    Inference pipeline for satellite object localization and text-guided grounding.
    """

    def __init__(
        self,
        model: Optional[SatelliteGroundingModel] = None,
        checkpoint_path: Optional[Union[str, Path]] = None,
        device: Optional[torch.device] = None,
        box_threshold: float = 0.30,
        nms_threshold: float = 0.50,
    ):
        self.device = device or torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.box_threshold = box_threshold
        self.nms_threshold = nms_threshold
        self.processor = RSImageTextProcessor()
        self.loader = RasterLoader()

        if model is not None:
            self.model = model.to(self.device)
        elif checkpoint_path is not None:
            self.model = SatelliteGroundingModel.load_from_checkpoint(checkpoint_path, device=self.device)
        else:
            self.model = SatelliteGroundingModel(in_channels=3).to(self.device)

        self.model.eval()

    def predict(
        self,
        image_path: Union[str, Path],
        query: str,
        output_dir: Optional[Union[str, Path]] = None,
    ) -> Dict[str, Any]:
        """
        Executes text-guided grounding on satellite image.
        """
        # Read original image dimensions
        raw_arr, meta = self.loader.read(image_path)
        orig_h, orig_w = meta.height, meta.width

        # Prepare model inputs
        img_tensor = self.processor.process_image(image_path).to(self.device)
        tokenized = self.processor.tokenize_text(query)
        input_ids = tokenized["input_ids"].to(self.device)

        # Forward pass
        with torch.no_grad():
            outputs = self.model(images=img_tensor, text_input_ids=input_ids)
            pred_boxes = outputs["pred_boxes"][0].cpu().numpy() # (num_queries, 4) in [x1, y1, x2, y2] [0, 1]
            pred_logits = outputs["pred_logits"][0].cpu().numpy()
            scores = 1.0 / (1.0 + np.exp(-pred_logits)) # Sigmoid scores

        # 1. Filter by confidence threshold
        keep_mask = scores >= self.box_threshold
        filtered_boxes = pred_boxes[keep_mask]
        filtered_scores = scores[keep_mask]

        # 2. Apply NMS
        if len(filtered_boxes) > 0:
            nms_indices = nms_boxes(filtered_boxes, filtered_scores, iou_threshold=self.nms_threshold)
            final_norm_boxes = filtered_boxes[nms_indices]
            final_scores = filtered_scores[nms_indices]
        else:
            final_norm_boxes = np.empty((0, 4), dtype=np.float32)
            final_scores = np.empty((0,), dtype=np.float32)

        # 3. Denormalize to original image pixel coordinates
        pixel_boxes = denormalize_boxes(final_norm_boxes, orig_w, orig_h)

        # 4. Generate Visual Evidence Overlay
        evidence = {}
        if output_dir:
            out_p = Path(output_dir)
            out_p.mkdir(parents=True, exist_ok=True)
            overlay_file = out_p / "grounding_overlay.png"

            # Create RGB PIL image for drawing
            rgb_arr = (np.clip(np.transpose(raw_arr[:3], (1, 2, 0)), 0, 255)).astype(np.uint8)
            draw_img = Image.fromarray(rgb_arr).convert("RGB")
            draw = ImageDraw.Draw(draw_img)

            for box, score in zip(pixel_boxes, final_scores):
                x1, y1, x2, y2 = box.tolist()
                # Draw high-visibility lime rectangle
                draw.rectangle([x1, y1, x2, y2], outline="#00FF66", width=3)
                label_text = f"{query}: {score:.2f}"
                draw.text((x1 + 4, max(y1 - 14, 0)), label_text, fill="#00FF66")

            draw_img.save(overlay_file)
            evidence["overlay"] = str(overlay_file)

        # Structured response
        detected_objects = []
        for norm_b, pix_b, s in zip(final_norm_boxes, pixel_boxes, final_scores):
            detected_objects.append({
                "label": query,
                "confidence": float(round(s, 4)),
                "box_normalized_xyxy": [float(round(c, 4)) for c in norm_b.tolist()],
                "box_pixel_xyxy": [float(round(c, 1)) for c in pix_b.tolist()],
            })

        return {
            "task": "text_guided_grounding",
            "query": query,
            "model": "SatelliteGroundingModel",
            "detected_objects_count": len(detected_objects),
            "detected_objects": detected_objects,
            "coordinate_format": "xyxy [x1, y1, x2, y2]",
            "image_dimensions": {"width": orig_w, "height": orig_h},
            "evidence": evidence,
        }
