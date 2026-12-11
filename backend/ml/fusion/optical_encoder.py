"""
SatQuery AI - Optical Feature Encoder
Extracts multi-scale deep spatial-spectral features from multispectral optical satellite imagery.
Supports configurable input channels (e.g. 3 RGB, 4 RGBN, 12 Sentinel-2).
"""

from typing import List, Optional
import torch
import torch.nn as nn
import torchvision.models as models


class OpticalEncoder(nn.Module):
    """
    Deep feature encoder for multi-band optical imagery using a modified ResNet backbone.
    Outputs a dense feature representation (B, feature_dim).
    """

    def __init__(
        self,
        in_channels: int = 3,
        feature_dim: int = 256,
        backbone: str = "resnet18",
        pretrained: bool = False,
    ):
        super().__init__()
        self.in_channels = in_channels
        self.feature_dim = feature_dim

        base = models.resnet18(weights=models.ResNet18_Weights.DEFAULT if pretrained else None)

        if in_channels != 3:
            self.conv1 = nn.Conv2d(in_channels, 64, kernel_size=7, stride=2, padding=3, bias=False)
        else:
            self.conv1 = base.conv1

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
