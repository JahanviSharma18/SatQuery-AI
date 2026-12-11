"""
SatQuery AI - Synthetic Aperture Radar (SAR) Preprocessing
Handles radar backscatter calibration, decibel (dB) log-transformations,
speckle-safe clipping, and polarization-specific normalizations for Sentinel-1 / RISAT.
"""

from typing import List, Optional, Tuple, Union
import numpy as np


class SARPreprocessor:
    """
    Specialized preprocessor for Synthetic Aperture Radar (SAR) imagery.
    CRITICAL: Never uses optical normalization rules on radar backscatter.
    """

    def __init__(
        self,
        apply_db_transform: bool = True,
        min_db: float = -35.0,
        max_db: float = 5.0,
        mean: Optional[List[float]] = None,
        std: Optional[List[float]] = None,
        eps: float = 1e-6,
    ):
        self.apply_db_transform = apply_db_transform
        self.min_db = min_db
        self.max_db = max_db
        self.mean = np.array(mean, dtype=np.float32) if mean is not None else None
        self.std = np.array(std, dtype=np.float32) if std is not None else None
        self.eps = eps

    def to_decibels(self, linear_data: np.ndarray) -> np.ndarray:
        """
        Converts linear radar amplitude or intensity backscatter to decibels (dB):
        sigma0_dB = 10.0 * log10(max(amplitude^2, eps)) or 10.0 * log10(intensity).
        """
        clipped = np.clip(linear_data, self.eps, None)
        return 10.0 * np.log10(clipped)

    def normalize(
        self,
        sar_img: np.ndarray,
        is_already_db: bool = False,
    ) -> np.ndarray:
        """
        Normalizes SAR array of shape (C, H, W).
        Input is converted to dB (if needed), clipped to [min_db, max_db],
        and normalized into [0.0, 1.0] or z-score standardized.
        """
        assert sar_img.ndim == 3, f"Expected (C, H, W) array, got {sar_img.shape}"
        c, h, w = sar_img.shape
        data = sar_img.astype(np.float32, copy=True)

        # 1. Transform to dB if linear
        if self.apply_db_transform and not is_already_db:
            data = self.to_decibels(data)

        # 2. Clip dynamic range in dB
        data = np.clip(data, self.min_db, self.max_db)

        # 3. Scale or standardize
        if self.mean is not None and self.std is not None:
            assert len(self.mean) == c and len(self.std) == c, (
                f"SAR mean/std length ({len(self.mean)}) mismatch with channels ({c})"
            )
            for ch in range(c):
                data[ch] = (data[ch] - self.mean[ch]) / (self.std[ch] + 1e-7)
        else:
            # Map [min_db, max_db] linearly to [0.0, 1.0]
            db_range = self.max_db - self.min_db
            if db_range > 0:
                data = (data - self.min_db) / db_range

        return data

    @staticmethod
    def compute_dual_pol_ratio(sar_img: np.ndarray) -> np.ndarray:
        """
        Computes the cross-polarization difference in dB (VH - VV) or ratio in linear.
        Input: (2, H, W) where channel 0 is co-pol (VV/HH) and channel 1 is cross-pol (VH/HV).
        Returns: (1, H, W) ratio map.
        """
        assert sar_img.shape[0] >= 2, "Requires at least 2 polarization channels."
        co_pol = sar_img[0:1]
        cross_pol = sar_img[1:2]
        return cross_pol - co_pol
