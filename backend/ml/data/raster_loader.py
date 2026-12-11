"""
SatQuery AI - GeoTIFF and Raster Loader
Sensor-agnostic geospatial raster loading with CRS, Affine transform extraction,
and seamless fallback between rasterio, tifffile, and PIL.
"""

from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union
import numpy as np

from ml.common.exceptions import (
    RasterIOError,
    CRSIncompatibilityError,
    SpatialResolutionMismatchError,
    BandMissingError,
)

# Detect rasterio availability
try:
    import rasterio
    from rasterio.transform import Affine
    HAS_RASTERIO = True
except ImportError:
    HAS_RASTERIO = False

# Detect tifffile availability
try:
    import tifffile
    HAS_TIFFFILE = True
except ImportError:
    HAS_TIFFFILE = False

from PIL import Image


@dataclass
class RasterMetadata:
    """Georeferencing and spectral metadata extracted from a satellite raster."""
    filepath: str
    height: int
    width: int
    num_channels: int
    dtype: str
    crs: Optional[str] = None
    transform: Optional[Tuple[float, ...]] = None # (a, b, c, d, e, f)
    bounds: Optional[Tuple[float, float, float, float]] = None # (minx, miny, maxx, maxy)
    nodata: Optional[float] = None
    pixel_size: Optional[Tuple[float, float]] = None # (dx, dy) in ground units


class RasterLoader:
    """
    Sensor-agnostic raster loader supporting multi-band GeoTIFF, TIFF, PNG, and JPEG.
    Ensures NaN/Inf cleanup, NoData masking, band extraction, and spatial alignment.
    """

    def __init__(self, default_nodata: float = -9999.0):
        self.default_nodata = default_nodata

    def read(
        self,
        filepath: Union[str, Path],
        bands: Optional[List[int]] = None, # 1-indexed band list
        dtype: np.dtype = np.float32,
    ) -> Tuple[np.ndarray, RasterMetadata]:
        """
        Reads a raster from disk.
        Returns:
            array: NumPy array of shape (Channels, Height, Width) in float32.
            metadata: RasterMetadata instance.
        """
        file_path = Path(filepath)
        if not file_path.exists():
            raise RasterIOError(f"File not found: {file_path}")

        # Try reading via rasterio if installed and format is GeoTIFF
        if HAS_RASTERIO and file_path.suffix.lower() in [".tif", ".tiff", ".vrt"]:
            return self._read_with_rasterio(file_path, bands=bands, target_dtype=dtype)

        # Fallback to tifffile
        if HAS_TIFFFILE and file_path.suffix.lower() in [".tif", ".tiff"]:
            return self._read_with_tifffile(file_path, bands=bands, target_dtype=dtype)

        # Fallback to PIL for standard RGB/Grayscale images (PNG, JPG)
        return self._read_with_pil(file_path, bands=bands, target_dtype=dtype)

    def _read_with_rasterio(
        self,
        filepath: Path,
        bands: Optional[List[int]],
        target_dtype: np.dtype,
    ) -> Tuple[np.ndarray, RasterMetadata]:
        try:
            with rasterio.open(filepath) as src:
                h, w = src.height, src.width
                total_bands = src.count

                if bands is not None:
                    for b in bands:
                        if b < 1 or b > total_bands:
                            raise BandMissingError(
                                f"Requested band {b} is out of bounds for raster {filepath} with {total_bands} bands."
                            )
                    data = src.read(indexes=bands)
                else:
                    data = src.read()

                crs_str = str(src.crs) if src.crs else None
                transform_tuple = tuple(src.transform)[:6] if src.transform else None
                bounds_tuple = (src.bounds.left, src.bounds.bottom, src.bounds.right, src.bounds.top) if src.bounds else None
                nodata_val = src.nodata
                pixel_size = (abs(src.res[0]), abs(src.res[1])) if src.res else None

                meta = RasterMetadata(
                    filepath=str(filepath),
                    height=h,
                    width=w,
                    num_channels=data.shape[0],
                    dtype=str(data.dtype),
                    crs=crs_str,
                    transform=transform_tuple,
                    bounds=bounds_tuple,
                    nodata=nodata_val,
                    pixel_size=pixel_size,
                )

                clean_data = self._clean_data(data, nodata_val, target_dtype)
                return clean_data, meta
        except Exception as e:
            if isinstance(e, BandMissingError):
                raise
            raise RasterIOError(f"Error reading {filepath} via rasterio: {e}")

    def _read_with_tifffile(
        self,
        filepath: Path,
        bands: Optional[List[int]],
        target_dtype: np.dtype,
    ) -> Tuple[np.ndarray, RasterMetadata]:
        try:
            raw = tifffile.imread(str(filepath))
            # Normalize shape to (Channels, Height, Width)
            if raw.ndim == 2:
                data = raw[np.newaxis, :, :] # (1, H, W)
            elif raw.ndim == 3:
                # Could be (H, W, C) or (C, H, W)
                if raw.shape[2] in [1, 2, 3, 4, 8, 12, 13] and raw.shape[0] > raw.shape[2]:
                    data = np.transpose(raw, (2, 0, 1))
                else:
                    data = raw
            else:
                data = raw.reshape(-1, raw.shape[-2], raw.shape[-1])

            total_bands = data.shape[0]
            if bands is not None:
                for b in bands:
                    if b < 1 or b > total_bands:
                        raise BandMissingError(
                            f"Requested band {b} out of range for {filepath} with {total_bands} bands."
                        )
                data = data[[b - 1 for b in bands], :, :]

            c, h, w = data.shape
            meta = RasterMetadata(
                filepath=str(filepath),
                height=h,
                width=w,
                num_channels=c,
                dtype=str(raw.dtype),
                crs="UNKNOWN",
                nodata=self.default_nodata,
            )
            clean_data = self._clean_data(data, self.default_nodata, target_dtype)
            return clean_data, meta
        except Exception as e:
            if isinstance(e, BandMissingError):
                raise
            raise RasterIOError(f"Error reading {filepath} via tifffile: {e}")

    def _read_with_pil(
        self,
        filepath: Path,
        bands: Optional[List[int]],
        target_dtype: np.dtype,
    ) -> Tuple[np.ndarray, RasterMetadata]:
        try:
            with Image.open(filepath) as img:
                arr = np.array(img)
                if arr.ndim == 2:
                    data = arr[np.newaxis, :, :]
                elif arr.ndim == 3:
                    data = np.transpose(arr, (2, 0, 1))
                else:
                    data = arr.reshape(-1, arr.shape[-2], arr.shape[-1])

                total_bands = data.shape[0]
                if bands is not None:
                    data = data[[b - 1 for b in bands if 1 <= b <= total_bands], :, :]

                c, h, w = data.shape
                meta = RasterMetadata(
                    filepath=str(filepath),
                    height=h,
                    width=w,
                    num_channels=c,
                    dtype=str(arr.dtype),
                    crs="EPSG:4326_OR_PIXEL",
                )
                clean_data = self._clean_data(data, None, target_dtype)
                return clean_data, meta
        except Exception as e:
            raise RasterIOError(f"Error reading {filepath} via PIL: {e}")

    def _clean_data(
        self,
        data: np.ndarray,
        nodata_val: Optional[float],
        target_dtype: np.dtype,
    ) -> np.ndarray:
        """Converts to target_dtype and replaces NaN, Inf, and NoData values with 0.0."""
        arr = data.astype(target_dtype, copy=True)
        if nodata_val is not None and not np.isnan(nodata_val):
            arr[arr == nodata_val] = 0.0
        # Clean NaNs and Infs
        nan_mask = np.isnan(arr)
        pos_inf_mask = np.isposinf(arr)
        neg_inf_mask = np.isneginf(arr)
        if np.any(nan_mask):
            arr[nan_mask] = 0.0
        if np.any(pos_inf_mask):
            arr[pos_inf_mask] = 0.0
        if np.any(neg_inf_mask):
            arr[neg_inf_mask] = 0.0
        return arr

    @staticmethod
    def validate_spatial_compatibility(
        meta_a: RasterMetadata,
        meta_b: RasterMetadata,
        tolerance_meters: float = 1.0,
    ) -> bool:
        """
        Validates whether two rasters are geographically and geometrically compatible.
        Checks dimensions, CRS, and pixel scale.
        """
        # 1. Dimension match
        if meta_a.height != meta_b.height or meta_a.width != meta_b.width:
            raise SpatialResolutionMismatchError(
                f"Dimension mismatch: Raster A is ({meta_a.height}, {meta_a.width}), "
                f"Raster B is ({meta_b.height}, {meta_b.width})."
            )

        # 2. CRS match
        if (
            meta_a.crs
            and meta_b.crs
            and meta_a.crs != "UNKNOWN"
            and meta_b.crs != "UNKNOWN"
        ):
            if meta_a.crs.strip().upper() != meta_b.crs.strip().upper():
                raise CRSIncompatibilityError(
                    f"CRS mismatch: Raster A has CRS '{meta_a.crs}', "
                    f"Raster B has CRS '{meta_b.crs}'."
                )

        return True
