"""
SatQuery AI - Dataset Validation & Geospatial Integrity Checks
Validates folder layouts, annotation integrity, image-mask alignments,
and temporal/multimodal pair compatibilities.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union
import numpy as np

from ml.common.exceptions import DataValidationError, SpatialResolutionMismatchError
from ml.data.raster_loader import RasterLoader, RasterMetadata


class DatasetValidator:
    """Provides automated integrity audits for remote sensing datasets."""

    def __init__(self, raster_loader: Optional[RasterLoader] = None):
        self.loader = raster_loader or RasterLoader()

    def validate_image_file(self, filepath: Union[str, Path]) -> Tuple[bool, Optional[str], Optional[RasterMetadata]]:
        """Checks if a file exists, is non-empty, and can be read by RasterLoader."""
        p = Path(filepath)
        if not p.exists():
            return False, f"File does not exist: {p}", None
        if p.stat().st_size == 0:
            return False, f"File is 0 bytes: {p}", None

        try:
            arr, meta = self.loader.read(p)
            if arr.size == 0:
                return False, f"Raster array is empty for {p}", None
            return True, None, meta
        except Exception as e:
            return False, f"Raster read error on {p}: {e}", None

    def validate_pair_alignment(
        self,
        path_a: Union[str, Path],
        path_b: Union[str, Path],
        check_crs: bool = True,
    ) -> Tuple[bool, Optional[str]]:
        """Validates that two rasters (e.g., T1/T2 or Optical/SAR) are spatially aligned."""
        ok_a, err_a, meta_a = self.validate_image_file(path_a)
        if not ok_a:
            return False, f"Primary image invalid: {err_a}"

        ok_b, err_b, meta_b = self.validate_image_file(path_b)
        if not ok_b:
            return False, f"Paired image invalid: {err_b}"

        try:
            RasterLoader.validate_spatial_compatibility(meta_a, meta_b)
            return True, None
        except Exception as e:
            return False, str(e)

    def validate_image_mask_consistency(
        self,
        image_path: Union[str, Path],
        mask_path: Union[str, Path],
    ) -> Tuple[bool, Optional[str]]:
        """Ensures that segmentation/change mask has matching spatial dimensions with image."""
        ok_img, err_img, meta_img = self.validate_image_file(image_path)
        if not ok_img:
            return False, f"Image invalid: {err_img}"

        ok_mask, err_mask, meta_mask = self.validate_image_file(mask_path)
        if not ok_mask:
            return False, f"Mask invalid: {err_mask}"

        if meta_img.height != meta_mask.height or meta_img.width != meta_mask.width:
            return False, (
                f"Dimension mismatch between image ({meta_img.height}x{meta_img.width}) "
                f"and mask ({meta_mask.height}x{meta_mask.width})."
            )

        return True, None

    @staticmethod
    def validate_bounding_boxes(
        boxes: List[List[float]],
        coord_format: str = "normalized_xyxy", # [x1, y1, x2, y2] in [0.0, 1.0]
    ) -> Tuple[bool, Optional[str]]:
        """Validates bounding box coordinates for grounding datasets."""
        for i, box in enumerate(boxes):
            if len(box) != 4:
                return False, f"Box {i} has {len(box)} coordinates; expected 4."
            x1, y1, x2, y2 = box

            if coord_format == "normalized_xyxy":
                if any(c < 0.0 or c > 1.05 for c in [x1, y1, x2, y2]):
                    return False, f"Box {i} coordinates {box} out of normalized [0, 1] range."
                if x2 <= x1 or y2 <= y1:
                    return False, f"Degenerate box {i}: x1={x1}, x2={x2}, y1={y1}, y2={y2}."

        return True, None
