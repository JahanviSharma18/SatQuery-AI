"""
SatQuery AI - Evidence Visualization & Export Engine
Generates publication-quality visual evidence: change masks, red overlays,
bounding-box annotations, and multimodal side-by-side comparisons.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from ml.evidence.result_schema import EvidenceArtifacts


class EvidenceGenerator:
    """
    Standard visual evidence generation engine for all SatQuery AI specialists.
    """

    def __init__(self, output_dir: Union[str, Path] = "./outputs/evidence"):
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(parents=True, exist_ok=True)

    def generate_change_evidence(
        self,
        binary_mask: np.ndarray, # (H, W) in {0, 1}
        background_rgb: np.ndarray, # (H, W, 3) in [0, 255]
        sample_id: str = "sample",
    ) -> EvidenceArtifacts:
        """Saves change mask and semi-transparent red overlay."""
        mask_file = self.output_dir / f"{sample_id}_change_mask.png"
        overlay_file = self.output_dir / f"{sample_id}_change_overlay.png"

        # 1. Mask
        mask_u8 = (binary_mask * 255).astype(np.uint8)
        Image.fromarray(mask_u8).save(mask_file)

        # 2. Overlay
        overlay = background_rgb.copy()
        # Tint changed pixels
        mask_bool = binary_mask.astype(bool)
        overlay[mask_bool] = [255, 30, 30]
        blended = (0.65 * background_rgb + 0.35 * overlay).astype(np.uint8)
        Image.fromarray(blended).save(overlay_file)

        return EvidenceArtifacts(
            change_mask=str(mask_file),
            overlay=str(overlay_file),
        )

    def generate_grounding_evidence(
        self,
        base_rgb: np.ndarray, # (H, W, 3) in [0, 255]
        pixel_boxes: List[List[float]], # [[x1, y1, x2, y2], ...]
        labels: List[str],
        scores: List[float],
        sample_id: str = "sample",
    ) -> EvidenceArtifacts:
        """Draws bounding boxes and labels on satellite image."""
        bbox_file = self.output_dir / f"{sample_id}_grounding_boxes.png"

        img = Image.fromarray(base_rgb).convert("RGB")
        draw = ImageDraw.Draw(img)

        colors = ["#00FF66", "#00FFFF", "#FF3366", "#FFCC00"]
        for i, (b, lbl, s) in enumerate(zip(pixel_boxes, labels, scores)):
            x1, y1, x2, y2 = b
            color = colors[i % len(colors)]
            draw.rectangle([x1, y1, x2, y2], outline=color, width=3)
            caption = f"{lbl} {s:.2f}"
            draw.text((x1 + 4, max(y1 - 14, 0)), caption, fill=color)

        img.save(bbox_file)
        return EvidenceArtifacts(bounding_box_image=str(bbox_file))
