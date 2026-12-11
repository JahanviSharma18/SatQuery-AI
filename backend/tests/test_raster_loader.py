"""
Unit tests for RasterLoader, OpticalPreprocessor, and SARPreprocessor.
"""

import numpy as np
import pytest
from PIL import Image
from pathlib import Path

from ml.common.exceptions import (
    BandMissingError,
    CRSIncompatibilityError,
    RasterIOError,
    SpatialResolutionMismatchError,
)
from ml.data.optical_preprocessing import OpticalPreprocessor
from ml.data.raster_loader import RasterLoader, RasterMetadata
from ml.data.sar_preprocessing import SARPreprocessor


@pytest.fixture
def synthetic_rgb_image(tmp_path) -> Path:
    img_path = tmp_path / "test_rgb.png"
    arr = (np.random.rand(64, 64, 3) * 255).astype(np.uint8)
    Image.fromarray(arr).save(img_path)
    return img_path


@pytest.fixture
def synthetic_multiband_tiff(tmp_path) -> Path:
    import tifffile
    tiff_path = tmp_path / "test_multiband.tif"
    arr = np.random.randn(4, 32, 32).astype(np.float32)
    # inject NaN and Inf to verify cleaning
    arr[0, 0, 0] = np.nan
    arr[1, 0, 0] = np.inf
    tifffile.imwrite(str(tiff_path), arr)
    return tiff_path


def test_read_png(synthetic_rgb_image):
    loader = RasterLoader()
    data, meta = loader.read(synthetic_rgb_image)
    assert data.shape == (3, 64, 64)
    assert meta.height == 64
    assert meta.width == 64
    assert not np.isnan(data).any()


def test_read_multiband_cleaning(synthetic_multiband_tiff):
    loader = RasterLoader()
    data, meta = loader.read(synthetic_multiband_tiff)
    assert data.shape == (4, 32, 32)
    # Verify NaNs and Infs were safely cleaned to 0.0
    assert not np.isnan(data).any()
    assert not np.isinf(data).any()
    assert data[0, 0, 0] == 0.0
    assert data[1, 0, 0] == 0.0


def test_band_selection(synthetic_multiband_tiff):
    loader = RasterLoader()
    data, meta = loader.read(synthetic_multiband_tiff, bands=[1, 3])
    assert data.shape == (2, 32, 32)


def test_band_out_of_range_raises_error(synthetic_multiband_tiff):
    loader = RasterLoader()
    with pytest.raises(BandMissingError):
        loader.read(synthetic_multiband_tiff, bands=[1, 10])


def test_optical_preprocessor():
    pre = OpticalPreprocessor(normalize_method="minmax", max_val=255.0)
    arr = np.ones((3, 10, 10), dtype=np.float32) * 127.5
    norm = pre.normalize(arr)
    assert norm.shape == (3, 10, 10)
    assert np.allclose(norm, 0.5, atol=1e-2)


def test_sar_preprocessor():
    sar_pre = SARPreprocessor(apply_db_transform=True, min_db=-30.0, max_db=0.0)
    linear_amp = np.ones((2, 10, 10), dtype=np.float32) * 0.1
    # 10 * log10(0.1) = -10 dB
    # mapped from [-30, 0] to [0, 1]: (-10 - (-30)) / 30 = 20 / 30 = 0.6667
    norm = sar_pre.normalize(linear_amp)
    assert norm.shape == (2, 10, 10)
    assert 0.0 <= norm.min() and norm.max() <= 1.0


def test_spatial_compatibility_dimension_mismatch():
    meta1 = RasterMetadata(filepath="a", height=100, width=100, num_channels=3, dtype="uint8")
    meta2 = RasterMetadata(filepath="b", height=120, width=100, num_channels=3, dtype="uint8")
    with pytest.raises(SpatialResolutionMismatchError):
        RasterLoader.validate_spatial_compatibility(meta1, meta2)


def test_spatial_compatibility_crs_mismatch():
    meta1 = RasterMetadata(filepath="a", height=100, width=100, num_channels=3, dtype="uint8", crs="EPSG:32643")
    meta2 = RasterMetadata(filepath="b", height=100, width=100, num_channels=3, dtype="uint8", crs="EPSG:4326")
    with pytest.raises(CRSIncompatibilityError):
        RasterLoader.validate_spatial_compatibility(meta1, meta2)
