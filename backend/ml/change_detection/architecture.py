"""
SatQuery AI - Siamese U-Net Architecture for Bi-Temporal Change Detection
Uses a shared-weight ResNet18 encoder for T1 and T2, absolute feature difference
combined with feature concatenation, and multi-scale skip-connection decoder.
"""

from typing import List, Optional, Tuple
import torch
import torch.nn as nn
import torch.nn.functional as F
import torchvision.models as models


class ConvBlock(nn.Module):
    """Double 3x3 Conv + BatchNorm + ReLU block."""

    def __init__(self, in_ch: int, out_ch: int):
        super().__init__()
        self.conv = nn.Sequential(
            nn.Conv2d(in_ch, out_ch, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(out_ch),
            nn.ReLU(inplace=True),
            nn.Conv2d(out_ch, out_ch, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(out_ch),
            nn.ReLU(inplace=True),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.conv(x)


class DecoderBlock(nn.Module):
    """Upsample + Concatenation + ConvBlock for U-Net decoding."""

    def __init__(self, in_ch: int, skip_ch: int, out_ch: int):
        super().__init__()
        self.upsample = nn.Upsample(scale_factor=2, mode="bilinear", align_corners=False)
        self.conv = ConvBlock(in_ch + skip_ch, out_ch)

    def forward(self, x: torch.Tensor, skip: Optional[torch.Tensor] = None) -> torch.Tensor:
        x = self.upsample(x)
        if skip is not None:
            # Handle slight padding/dimension differences if any
            if x.shape[2:] != skip.shape[2:]:
                x = F.interpolate(x, size=skip.shape[2:], mode="bilinear", align_corners=False)
            x = torch.cat([x, skip], dim=1)
        return self.conv(x)


class SiameseResNet18Encoder(nn.Module):
    """
    Shared-weight ResNet18 encoder that extracts multi-scale feature hierarchies:
    Level 0: initial conv (64 ch)
    Level 1: layer1 (64 ch)
    Level 2: layer2 (128 ch)
    Level 3: layer3 (256 ch)
    Level 4: layer4 (512 ch)
    """

    def __init__(self, in_channels: int = 3, pretrained: bool = False):
        super().__init__()
        base = models.resnet18(weights=models.ResNet18_Weights.DEFAULT if pretrained else None)

        if in_channels != 3:
            # Recreate initial conv for non-RGB (e.g. 4 bands or SAR)
            self.conv1 = nn.Conv2d(in_channels, 64, kernel_size=7, stride=2, padding=3, bias=False)
        else:
            self.conv1 = base.conv1

        self.bn1 = base.bn1
        self.relu = base.relu
        self.maxpool = base.maxpool

        self.layer1 = base.layer1 # 64
        self.layer2 = base.layer2 # 128
        self.layer3 = base.layer3 # 256
        self.layer4 = base.layer4 # 512

    def forward(self, x: torch.Tensor) -> List[torch.Tensor]:
        features = []
        x0 = self.relu(self.bn1(self.conv1(x))) # /2
        features.append(x0)
        x1 = self.layer1(self.maxpool(x0))     # /4
        features.append(x1)
        x2 = self.layer2(x1)                   # /8
        features.append(x2)
        x3 = self.layer3(x2)                   # /16
        features.append(x3)
        x4 = self.layer4(x3)                   # /32
        features.append(x4)
        return features


class SiameseUNet(nn.Module):
    """
    Complete Siamese U-Net Change Detection model.
    Fuses T1 and T2 multi-scale features via absolute difference + concatenation.
    """

    def __init__(
        self,
        in_channels: int = 3,
        num_classes: int = 1,
        pretrained_encoder: bool = False,
    ):
        super().__init__()
        self.encoder = SiameseResNet18Encoder(in_channels=in_channels, pretrained=pretrained_encoder)

        # Fused channels at each level: |f1 - f2| concatenated with (f1 + f2)/2
        # Level 4: 512 + 512 = 1024
        # Level 3: 256 + 256 = 512
        # Level 2: 128 + 128 = 256
        # Level 1: 64 + 64 = 128
        # Level 0: 64 + 64 = 128

        self.center = ConvBlock(1024, 512)

        self.dec4 = DecoderBlock(in_ch=512, skip_ch=512, out_ch=256) # /16
        self.dec3 = DecoderBlock(in_ch=256, skip_ch=256, out_ch=128) # /8
        self.dec2 = DecoderBlock(in_ch=128, skip_ch=128, out_ch=64)  # /4
        self.dec1 = DecoderBlock(in_ch=64, skip_ch=128, out_ch=64)   # /2

        # Final upsample to full input resolution
        self.final_upsample = nn.Upsample(scale_factor=2, mode="bilinear", align_corners=False)
        self.final_conv = nn.Sequential(
            nn.Conv2d(64, 32, kernel_size=3, padding=1),
            nn.BatchNorm2d(32),
            nn.ReLU(inplace=True),
            nn.Conv2d(32, num_classes, kernel_size=1),
        )

    def _fuse_features(self, feat_t1: torch.Tensor, feat_t2: torch.Tensor) -> torch.Tensor:
        """Computes feature difference and concatenation."""
        diff = torch.abs(feat_t1 - feat_t2)
        avg = (feat_t1 + feat_t2) * 0.5
        return torch.cat([diff, avg], dim=1)

    def forward(self, t1: torch.Tensor, t2: torch.Tensor) -> torch.Tensor:
        """
        Forward pass.
        Args:
            t1: (B, C, H, W)
            t2: (B, C, H, W)
        Returns:
            logits: (B, num_classes, H, W)
        """
        feats_t1 = self.encoder(t1)
        feats_t2 = self.encoder(t2)

        # Fuse at each scale
        fused4 = self._fuse_features(feats_t1[4], feats_t2[4]) # /32
        fused3 = self._fuse_features(feats_t1[3], feats_t2[3]) # /16
        fused2 = self._fuse_features(feats_t1[2], feats_t2[2]) # /8
        fused1 = self._fuse_features(feats_t1[1], feats_t2[1]) # /4
        fused0 = self._fuse_features(feats_t1[0], feats_t2[0]) # /2

        x = self.center(fused4)
        x = self.dec4(x, fused3)
        x = self.dec3(x, fused2)
        x = self.dec2(x, fused1)
        x = self.dec1(x, fused0)

        x = self.final_upsample(x)
        logits = self.final_conv(x)
        return logits
