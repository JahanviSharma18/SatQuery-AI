"""
SatQuery AI - SAR Feature Encoder
Extracts structural and dielectric microwave backscatter features from SAR imagery (Sentinel-1 / RISAT).
Configurable for dual-pol (VV/VH, HH/HV) or single-pol inputs.
"""

from typing import Optional
import torch
import torch.nn as nn
import torchvision.models as models


class SAREncoder(nn.Module):
    """
    Deep feature encoder for SAR backscatter imagery.
    Employs specialized initial receptive fields tailored for radar speckle patterns.
    Outputs dense representation (B, feature_dim).
    """

    def __init__(
        self,
        in_channels: int = 2,
        feature_dim: int = 256,
        backbone: str = "resnet18",
        pretrained: bool = False,
    ):
        super().__init__()
        self.in_channels = in_channels
        self.feature_dim = feature_dim

        base = models.resnet18(weights=models.ResNet18_Weights.DEFAULT if pretrained else None)

        # SAR imagery typically has 1 or 2 channels (VV, VH)
        self.conv1 = nn.Conv2d(in_channels, 64, kernel_size=7, stride=2, padding=3, bias=False)
        self.bn1 = base.bn1
        self.relu = base.relu
        self.maxpool = base.maxpool

        self.layer1 = base.layer1
        self.layer2 = base.layer2
        self.layer3 = base.layer3
        self.layer4 = base.layer4

        self.avgpool = nn.AdaptiveAvgPool2d((1, 1))
        self.proj = nn.Sequential(
            nn.Linear(512, feature_dim),
            nn.BatchNorm1d(feature_dim),
            nn.ReLU(inplace=True),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        """
        Input: (B, in_channels, H, W)
        Output: (B, feature_dim)
        """
        x = self.relu(self.bn1(self.conv1(x)))
        x = self.maxpool(x)
        x = self.layer1(x)
        x = self.layer2(x)
        x = self.layer3(x)
        x = self.layer4(x)
        x = self.avgpool(x)
        x = torch.flatten(x, 1)
        return self.proj(x)
