"""
SatQuery AI - Change Detection Inference Engine
Generates change probability maps, binary change masks, visual overlays,
and true georeferenced area calculations (sq. meters, hectares).
"""

from pathlib import Path
from typing import Any, Dict, Optional, Tuple, Union
import numpy as np
import torch
from PIL import Image

from ml.change_detection.model import ChangeDetectionModel
from ml.data.optical_preprocessing import OpticalPreprocessor
from ml.data.raster_loader import RasterLoader, RasterMetadata


class ChangeDetectionInference:
    """
    Inference pipeline for bi-temporal satellite change analysis.
    """

    def __init__(
        self,
        model: Optional[ChangeDetectionModel] = None,
        checkpoint_path: Optional[Union[str, Path]] = None,
        device: Optional[torch.device] = None,
        threshold: float = 0.5,
    ):
        self.device = device or torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.threshold = threshold
        self.loader = RasterLoader()
        self.preprocessor = OpticalPreprocessor(normalize_method="minmax", max_val=255.0)

        if model is not None:
            self.model = model.to(self.device)
        elif checkpoint_path is not None:
            self.model = ChangeDetectionModel.load_from_checkpoint(checkpoint_path, device=self.device)
        else:
            # Initialize baseline architecture
            self.model = ChangeDetectionModel(in_channels=3).to(self.device)

        self.model.eval()

    def predict(
        self,
        image_t1_path: Union[str, Path],
        image_t2_path: Union[str, Path],
        pixel_resolution_meters: Optional[float] = None,
        output_dir: Optional[Union[str, Path]] = None,
    ) -> Dict[str, Any]:
        """
        Executes end-to-end bi-temporal change inference.
        Returns structured dictionary with predictions, pixel statistics, and visual evidence paths.
        """
        # 1. Read T1 and T2 rasters
        arr1, meta1 = self.loader.read(image_t1_path)
        arr2, meta2 = self.loader.read(image_t2_path)

        # Validate spatial compatibility
        RasterLoader.validate_spatial_compatibility(meta1, meta2)

        # 2. Normalize and prepare tensors (C, H, W)
        norm1 = self.preprocessor.normalize(arr1[:3])
        norm2 = self.preprocessor.normalize(arr2[:3])

        t1_tensor = torch.from_numpy(norm1).float().unsqueeze(0).to(self.device)
        t2_tensor = torch.from_numpy(norm2).float().unsqueeze(0).to(self.device)

        # 3. Model forward pass
        with torch.no_grad():
            prob_map = self.model.predict_probability_map(t1_tensor, t2_tensor)
            prob_np = prob_map.squeeze().cpu().numpy() # (H, W)

        binary_mask = (prob_np >= self.threshold).astype(np.uint8)

        # 4. Area & Pixel Statistics
        total_pixels = int(binary_mask.size)
        changed_pixels = int(np.sum(binary_mask))
        changed_percentage = round((changed_pixels / total_pixels) * 100.0, 3)

        # Determine ground resolution
        ground_res = pixel_resolution_meters
        if ground_res is None and meta1.pixel_size is not None:
            ground_res = float(meta1.pixel_size[0])

        changed_sq_meters = None
        changed_hectares = None
        if ground_res is not None and ground_res > 0:
            pixel_area = ground_res * ground_res
            changed_sq_meters = round(changed_pixels * pixel_area, 2)
            changed_hectares = round(changed_sq_meters / 10000.0, 4)

        # 5. Generate Visual Evidence Overlay
        evidence = {}
        if output_dir:
            out_path = Path(output_dir)
            out_path.mkdir(parents=True, exist_ok=True)

            mask_file = out_path / "change_mask.png"
            overlay_file = out_path / "change_overlay.png"

            # Save mask
            mask_img = Image.fromarray(binary_mask * 255)
            mask_img.save(mask_file)
            evidence["change_mask"] = str(mask_file)

            # Create red overlay on T2 image
            t2_rgb = (np.clip(np.transpose(norm2[:3], (1, 2, 0)), 0, 1) * 255).astype(np.uint8)
            overlay = t2_rgb.copy()
            # Highlight changed pixels with red tint (255, 30, 30)
            overlay[binary_mask == 1] = [255, 30, 30]
            blended = (0.6 * t2_rgb + 0.4 * overlay).astype(np.uint8)
            Image.fromarray(blended).save(overlay_file)
            evidence["overlay"] = str(overlay_file)

        return {
            "task": "temporal_change_detection",
            "model": "SiameseUNet",
            "probability_map": prob_np,
            "binary_mask": binary_mask,
            "changed_pixel_count": changed_pixels,
            "total_pixel_count": total_pixels,
            "changed_percentage": changed_percentage,
            "pixel_resolution_meters": ground_res,
            "changed_area_sq_meters": changed_sq_meters,
            "changed_area_hectares": changed_hectares,
            "evidence": evidence,
        }
