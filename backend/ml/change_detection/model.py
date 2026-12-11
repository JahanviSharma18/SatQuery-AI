"""
SatQuery AI - Change Detection Model Interface
High-level wrapper for Siamese U-Net change detection.
"""

from pathlib import Path
from typing import Any, Dict, Optional, Tuple, Union
import torch
import torch.nn as nn

from ml.change_detection.architecture import SiameseUNet
from ml.common.exceptions import ModelLoadError


class ChangeDetectionModel(nn.Module):
    """
    Standard interface for bi-temporal change detection inference and fine-tuning.
    """

    def __init__(
        self,
        in_channels: int = 3,
        num_classes: int = 1,
        pretrained_encoder: bool = False,
    ):
        super().__init__()
        self.net = SiameseUNet(
            in_channels=in_channels,
            num_classes=num_classes,
            pretrained_encoder=pretrained_encoder,
        )

    def forward(self, t1: torch.Tensor, t2: torch.Tensor) -> torch.Tensor:
        """Returns raw logits (B, 1, H, W)."""
        return self.net(t1, t2)

    @torch.no_grad()
    def predict_probability_map(self, t1: torch.Tensor, t2: torch.Tensor) -> torch.Tensor:
        """Returns sigmoid change probabilities in range [0.0, 1.0]."""
        self.eval()
        logits = self.forward(t1, t2)
        return torch.sigmoid(logits)

    @torch.no_grad()
    def predict_binary_mask(
        self,
        t1: torch.Tensor,
        t2: torch.Tensor,
        threshold: float = 0.5,
    ) -> torch.Tensor:
        """Returns binary change mask (1 = change, 0 = no change)."""
        probs = self.predict_probability_map(t1, t2)
        return (probs >= threshold).float()

    @classmethod
    def load_from_checkpoint(
        cls,
        checkpoint_path: Union[str, Path],
        device: torch.device = torch.device("cpu"),
        in_channels: int = 3,
    ) -> "ChangeDetectionModel":
        """Loads weights from a saved checkpoint."""
        model = cls(in_channels=in_channels)
        ckpt_path = Path(checkpoint_path)
        if not ckpt_path.exists():
            raise ModelLoadError(f"Checkpoint not found: {ckpt_path}")

        state = torch.load(ckpt_path, map_location=device, weights_only=False)
        state_dict = state.get("model_state_dict", state)
        # Strip potential prefixes
        clean_state = {k.replace("module.", "").replace("net.", ""): v for k, v in state_dict.items()}
        # Load into inner net or outer model
        try:
            model.net.load_state_dict(clean_state, strict=True)
        except Exception:
            model.load_state_dict(clean_state, strict=False)

        model.to(device)
        model.eval()
        return model
