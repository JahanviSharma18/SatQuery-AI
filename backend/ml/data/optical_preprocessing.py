"""
SatQuery AI - Optical Preprocessing
Sensor-agnostic optical image processing: multi-band normalization,
radiometric calibration, percentile stretching, and channel ordering.
"""

from typing import List, Optional, Tuple, Union
import numpy as np


class OpticalPreprocessor:
    """
    Handles preprocessing and normalization for multi-spectral optical satellite imagery
    such as Sentinel-2, Cartosat-2S, Landsat, and standard RGB.
    """

    def __init__(
        self,
        mean: Optional[List[float]] = None,
        std: Optional[List[float]] = None,
        max_val: Optional[float] = None,
        normalize_method: str = "percentile", # "percentile", "zscore", "minmax"
        clip_percentiles: Tuple[float, float] = (2.0, 98.0),
    ):
        self.mean = np.array(mean, dtype=np.float32) if mean is not None else None
        self.std = np.array(std, dtype=np.float32) if std is not None else None
        self.max_val = max_val
        self.normalize_method = normalize_method
        self.clip_percentiles = clip_percentiles

    def normalize(self, img: np.ndarray) -> np.ndarray:
        """
        Normalizes multi-band optical image array of shape (C, H, W).
        Returns normalized array of shape (C, H, W) in float32.
        """
        assert img.ndim == 3, f"Expected (C, H, W) shape, got {img.shape}"
        c, h, w = img.shape
        out = img.astype(np.float32, copy=True)

        if self.normalize_method == "percentile":
            # 2% - 98% robust cumulative percentile stretch per channel
            for ch in range(c):
                channel_data = out[ch]
                p_low, p_high = np.percentile(channel_data, self.clip_percentiles)
                if p_high > p_low:
                    stretched = np.clip(channel_data, p_low, p_high)
                    out[ch] = (stretched - p_low) / (p_high - p_low)
                else:
                    out[ch] = np.zeros_like(channel_data)

        elif self.normalize_method == "minmax":
            if self.max_val is not None and self.max_val > 0:
                out = np.clip(out / self.max_val, 0.0, 1.0)
            else:
                for ch in range(c):
                    ch_min, ch_max = np.min(out[ch]), np.max(out[ch])
                    if ch_max > ch_min:
                        out[ch] = (out[ch] - ch_min) / (ch_max - ch_min)
                    else:
                        out[ch] = np.zeros_like(out[ch])

        elif self.normalize_method == "zscore":
            if self.mean is not None and self.std is not None:
                assert len(self.mean) == c and len(self.std) == c, (
                    f"Mean/Std length ({len(self.mean)}) does not match channel count ({c})"
                )
                for ch in range(c):
                    out[ch] = (out[ch] - self.mean[ch]) / (self.std[ch] + 1e-7)
            else:
                for ch in range(c):
                    ch_mean = np.mean(out[ch])
                    ch_std = np.std(out[ch])
                    out[ch] = (out[ch] - ch_mean) / (ch_std + 1e-7)

        return out

    @staticmethod
    def extract_rgb(
        multiband_img: np.ndarray,
        rgb_indices: Tuple[int, int, int] = (2, 1, 0), # Red, Green, Blue in 0-indexed order
    ) -> np.ndarray:
        """
        Extracts a 3-channel RGB image from multi-spectral imagery.
        Input: (C, H, W)
        Output: (3, H, W)
        """
        assert multiband_img.ndim == 3, f"Expected (C, H, W) array, got {multiband_img.shape}"
        max_idx = max(rgb_indices)
        if max_idx >= multiband_img.shape[0]:
            raise ValueError(
                f"Requested RGB band index {max_idx} exceeds available bands {multiband_img.shape[0]}"
            )
        return multiband_img[list(rgb_indices), :, :]

    @staticmethod
    def extract_false_color(
        multiband_img: np.ndarray,
        nir_r_g_indices: Tuple[int, int, int] = (3, 2, 1), # NIR, Red, Green
    ) -> np.ndarray:
        """
        Extracts standard False Color Composite (NIR, Red, Green) for vegetation & water analysis.
        """
        assert multiband_img.ndim == 3
        return multiband_img[list(nir_r_g_indices), :, :]
