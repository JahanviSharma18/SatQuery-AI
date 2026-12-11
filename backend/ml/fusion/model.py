"""
SatQuery AI - Dual-Branch Optical-SAR Fusion Model
Full multimodal deep neural network with 3 distinct, strictly validated inference modes:
1. Optical only
2. SAR only
3. Optical + SAR (Joint Fusion)
Never silently pretends to perform joint analysis when a modality is absent.
"""

from pathlib import Path
from typing import Any, Dict, Optional, Tuple, Union
import torch
import torch.nn as nn

from ml.common.exceptions import ModalityMissingError, ModelLoadError
from ml.fusion.fusion_module import ConcatenationFusion, CrossAttentionFusion, GatedFusion
from ml.fusion.optical_encoder import OpticalEncoder
from ml.fusion.sar_encoder import SAREncoder


class DualBranchFusionModel(nn.Module):
    """
    Multimodal Dual-Branch Optical-SAR architecture.
    """

    def __init__(
        self,
        optical_channels: int = 3,
        sar_channels: int = 2,
        num_classes: int = 19,
        feature_dim: int = 256,
        fusion_type: str = "cross_attention", # "cross_attention", "concat", "gated"
        pretrained_backbones: bool = False,
    ):
        super().__init__()
        self.optical_channels = optical_channels
        self.sar_channels = sar_channels
        self.num_classes = num_classes
        self.feature_dim = feature_dim
        self.fusion_type = fusion_type.lower()

        # Modality Encoders
        self.optical_encoder = OpticalEncoder(
            in_channels=optical_channels,
            feature_dim=feature_dim,
            pretrained=pretrained_backbones,
        )
        self.sar_encoder = SAREncoder(
            in_channels=sar_channels,
            feature_dim=feature_dim,
            pretrained=pretrained_backbones,
        )

        # Fusion Module
        if self.fusion_type == "cross_attention":
            self.fusion_module = CrossAttentionFusion(feature_dim=feature_dim)
        elif self.fusion_type == "gated":
            self.fusion_module = GatedFusion(feature_dim=feature_dim)
        else:
            self.fusion_module = ConcatenationFusion(opt_dim=feature_dim, sar_dim=feature_dim, out_dim=feature_dim)

        # Unimodal adapters for optical-only or SAR-only inference
        self.optical_adapter = nn.Linear(feature_dim, feature_dim)
        self.sar_adapter = nn.Linear(feature_dim, feature_dim)

        # Classification Head
        self.classifier = nn.Sequential(
            nn.Linear(feature_dim, 128),
            nn.ReLU(inplace=True),
            nn.Dropout(0.2),
            nn.Linear(128, num_classes),
        )

    def forward(
        self,
        optical: Optional[torch.Tensor] = None,
        sar: Optional[torch.Tensor] = None,
        mode: str = "both", # "both", "optical_only", "sar_only"
    ) -> torch.Tensor:
        """
        Forward pass with explicit modality validation.
        """
        mode = mode.lower().strip()

        if mode == "both":
            if optical is None or sar is None:
                raise ModalityMissingError(
                    f"Joint multimodal mode ('both') requested, but received optical={optical is not None}, sar={sar is not None}. "
                    "Cannot silently perform joint inference with missing modality."
                )
            opt_feat = self.optical_encoder(optical)
            sar_feat = self.sar_encoder(sar)
            fused_feat = self.fusion_module(opt_feat, sar_feat)
            logits = self.classifier(fused_feat)
            return logits

        elif mode == "optical_only":
            if optical is None:
                raise ModalityMissingError("Optical-only mode requested but optical input is None.")
            opt_feat = self.optical_encoder(optical)
            adapted = self.optical_adapter(opt_feat)
            return self.classifier(adapted)

        elif mode == "sar_only":
            if sar is None:
                raise ModalityMissingError("SAR-only mode requested but SAR input is None.")
            sar_feat = self.sar_encoder(sar)
            adapted = self.sar_adapter(sar_feat)
            return self.classifier(adapted)

        else:
            raise ValueError(f"Unknown inference mode: '{mode}'. Must be 'both', 'optical_only', or 'sar_only'.")

    @torch.no_grad()
    def predict_multilabel_probabilities(
        self,
        optical: Optional[torch.Tensor] = None,
        sar: Optional[torch.Tensor] = None,
        mode: str = "both",
    ) -> torch.Tensor:
        """Computes sigmoid multilabel probabilities in [0.0, 1.0]."""
        self.eval()
        logits = self.forward(optical=optical, sar=sar, mode=mode)
        return torch.sigmoid(logits)

    @classmethod
    def load_from_checkpoint(
        cls,
        checkpoint_path: Union[str, Path],
        device: torch.device = torch.device("cpu"),
        **kwargs: Any,
    ) -> "DualBranchFusionModel":
        ckpt_path = Path(checkpoint_path)
        if not ckpt_path.exists():
            raise ModelLoadError(f"Fusion checkpoint not found at: {ckpt_path}")

        model = cls(**kwargs)
        state = torch.load(ckpt_path, map_location=device, weights_only=False)
        state_dict = state.get("model_state_dict", state)
        clean_state = {k.replace("module.", ""): v for k, v in state_dict.items()}
        model.load_state_dict(clean_state, strict=False)
        model.to(device)
        model.eval()
        return model
