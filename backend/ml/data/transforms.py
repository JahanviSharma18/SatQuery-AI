"""
SatQuery AI - Geospatial Transforms & Augmentations
Provides synchronous transformations for paired temporal and multimodal satellite imagery.
Supports arbitrary band counts and dual-image change masks.
"""

import random
from typing import Dict, List, Optional, Tuple, Union
import numpy as np
import torch
import torch.nn.functional as F


class GeospatialTransform:
    """
    Geospatial-safe transformations (flips, 90-degree rotations, resizes)
    that can be applied deterministically across paired images (A, B) and segmentation masks.
    """

    def __init__(
        self,
        target_size: Optional[Tuple[int, int]] = (256, 256),
        is_train: bool = True,
        hflip_prob: float = 0.5,
        vflip_prob: float = 0.5,
        rot90_prob: float = 0.5,
    ):
        self.target_size = target_size
        self.is_train = is_train
        self.hflip_prob = hflip_prob
        self.vflip_prob = vflip_prob
        self.rot90_prob = rot90_prob

    def __call__(
        self,
        img: np.ndarray, # (C, H, W)
        mask: Optional[np.ndarray] = None, # (1, H, W) or (H, W)
        paired_img: Optional[np.ndarray] = None, # (C, H, W) e.g. Image B
    ) -> Dict[str, Union[torch.Tensor, np.ndarray]]:
        """
        Applies synchronous geometric transformations.
        """
        assert img.ndim == 3, f"Expected (C, H, W) image, got {img.shape}"

        # Resize first if target_size is specified
        if self.target_size is not None:
            img = self._resize_channel_first(img, self.target_size, is_mask=False)
            if paired_img is not None:
                paired_img = self._resize_channel_first(paired_img, self.target_size, is_mask=False)
            if mask is not None:
                if mask.ndim == 2:
                    mask = mask[np.newaxis, :, :]
                mask = self._resize_channel_first(mask, self.target_size, is_mask=True)

        if self.is_train:
            # Horizontal flip
            if random.random() < self.hflip_prob:
                img = np.ascontiguousarray(np.flip(img, axis=2))
                if paired_img is not None:
                    paired_img = np.ascontiguousarray(np.flip(paired_img, axis=2))
                if mask is not None:
                    mask = np.ascontiguousarray(np.flip(mask, axis=-1))

            # Vertical flip
            if random.random() < self.vflip_prob:
                img = np.ascontiguousarray(np.flip(img, axis=1))
                if paired_img is not None:
                    paired_img = np.ascontiguousarray(np.flip(paired_img, axis=1))
                if mask is not None:
                    mask = np.ascontiguousarray(np.flip(mask, axis=-2))

            # Random 90/180/270 rotation
            if random.random() < self.rot90_prob:
                k = random.choice([1, 2, 3])
                img = np.ascontiguousarray(np.rot90(img, k=k, axes=(1, 2)))
                if paired_img is not None:
                    paired_img = np.ascontiguousarray(np.rot90(paired_img, k=k, axes=(1, 2)))
                if mask is not None:
                    mask_axes = (1, 2) if mask.ndim == 3 else (0, 1)
                    mask = np.ascontiguousarray(np.rot90(mask, k=k, axes=mask_axes))

        # Convert to PyTorch tensors
        res = {"image": torch.from_numpy(img).float()}
        if paired_img is not None:
            res["paired_image"] = torch.from_numpy(paired_img).float()
        if mask is not None:
            res["mask"] = torch.from_numpy(mask).float()

        return res

    def _resize_channel_first(
        self,
        arr: np.ndarray,
        target_size: Tuple[int, int],
        is_mask: bool = False,
    ) -> np.ndarray:
        """Resizes array of shape (C, H, W) to (C, target_H, target_W)."""
        tensor = torch.from_numpy(arr).float().unsqueeze(0) # (1, C, H, W)
        mode = "nearest" if is_mask else "bilinear"
        align_corners = None if is_mask else False
        resized = F.interpolate(tensor, size=target_size, mode=mode, align_corners=align_corners)
        return resized.squeeze(0).numpy()
