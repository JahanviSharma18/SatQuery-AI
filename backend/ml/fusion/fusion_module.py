"""
SatQuery AI - Multimodal Feature Fusion Modules
Provides multiple fusion strategies:
1. Feature Concatenation (Baseline)
2. Learnable Bi-directional Cross-Attention
3. Gated Adaptive Modality Fusion
"""

from typing import Tuple
import torch
import torch.nn as nn
import torch.nn.functional as F


class ConcatenationFusion(nn.Module):
    """Baseline concatenation followed by MLP dimensionality reduction."""

    def __init__(self, opt_dim: int = 256, sar_dim: int = 256, out_dim: int = 256):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(opt_dim + sar_dim, out_dim),
            nn.BatchNorm1d(out_dim),
            nn.ReLU(inplace=True),
            nn.Dropout(0.2),
        )

    def forward(self, opt_feat: torch.Tensor, sar_feat: torch.Tensor) -> torch.Tensor:
        combined = torch.cat([opt_feat, sar_feat], dim=1)
        return self.net(combined)


class CrossAttentionFusion(nn.Module):
    """
    Bi-directional cross-attention fusion block:
    Allows optical features to query structural SAR features and vice-versa.
    """

    def __init__(self, feature_dim: int = 256, num_heads: int = 4):
        super().__init__()
        self.feature_dim = feature_dim
        # Multihead attention: Query, Key, Value
        self.opt_to_sar_attn = nn.MultiheadAttention(embed_dim=feature_dim, num_heads=num_heads, batch_first=True)
        self.sar_to_opt_attn = nn.MultiheadAttention(embed_dim=feature_dim, num_heads=num_heads, batch_first=True)

        self.norm1 = nn.LayerNorm(feature_dim)
        self.norm2 = nn.LayerNorm(feature_dim)

        self.mlp = nn.Sequential(
            nn.Linear(feature_dim * 2, feature_dim),
            nn.GELU(),
            nn.Dropout(0.1),
            nn.Linear(feature_dim, feature_dim),
        )

    def forward(self, opt_feat: torch.Tensor, sar_feat: torch.Tensor) -> torch.Tensor:
        # Shapes: (B, D) -> (B, 1, D) for sequence attention
        opt_seq = opt_feat.unsqueeze(1)
        sar_seq = sar_feat.unsqueeze(1)

        # Optical queries SAR (What radar structure corresponds to this optical spectral response?)
        opt_attended, _ = self.opt_to_sar_attn(query=opt_seq, key=sar_seq, value=sar_seq)
        opt_out = self.norm1((opt_seq + opt_attended).squeeze(1))

        # SAR queries Optical (What spectral land cover corresponds to this radar backscatter?)
        sar_attended, _ = self.sar_to_opt_attn(query=sar_seq, key=opt_seq, value=opt_seq)
        sar_out = self.norm2((sar_seq + sar_attended).squeeze(1))

        # Joint fused representation
        fused = torch.cat([opt_out, sar_out], dim=1)
        return self.mlp(fused)


class GatedFusion(nn.Module):
    """
    Gated multimodal unit that dynamically learns scalar gates per feature channel
    to balance optical vs SAR representations.
    """

    def __init__(self, feature_dim: int = 256):
        super().__init__()
        self.gate_fc = nn.Sequential(
            nn.Linear(feature_dim * 2, feature_dim),
            nn.Sigmoid(),
        )
        self.proj = nn.Sequential(
            nn.Linear(feature_dim, feature_dim),
            nn.BatchNorm1d(feature_dim),
            nn.ReLU(inplace=True),
        )

    def forward(self, opt_feat: torch.Tensor, sar_feat: torch.Tensor) -> torch.Tensor:
        concat = torch.cat([opt_feat, sar_feat], dim=1)
        alpha = self.gate_fc(concat) # Gate in [0, 1]
        gated = alpha * opt_feat + (1.0 - alpha) * sar_feat
        return self.proj(gated)
