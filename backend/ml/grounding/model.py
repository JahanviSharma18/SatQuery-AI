"""
SatQuery AI - Text-Guided Satellite Object Grounding Model
Architecture: Multi-scale cross-attention text-visual grounding network with bounding-box regression
and official GroundingDINO integration interface.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union
import torch
import torch.nn as nn
import torch.nn.functional as F
import torchvision.models as models
import logging

from ml.common.exceptions import ModelLoadError
from ml.grounding.box_utils import box_cxcywh_to_xyxy

logger = logging.getLogger("satquery.grounding.model")


class GroundingCrossAttentionHead(nn.Module):
    """
    Cross-attention decoder that maps language tokens to visual feature maps
    and outputs bounding-box proposals (cx, cy, w, h) and match logits.
    """

    def __init__(self, visual_dim: int = 512, text_dim: int = 256, num_queries: int = 100):
        super().__init__()
        self.num_queries = num_queries
        self.query_embed = nn.Embedding(num_queries, visual_dim)

        self.text_proj = nn.Linear(text_dim, visual_dim)
        self.cross_attn = nn.MultiheadAttention(embed_dim=visual_dim, num_heads=8, batch_first=True)

        self.box_head = nn.Sequential(
            nn.Linear(visual_dim, 256),
            nn.ReLU(),
            nn.Linear(256, 4),
            nn.Sigmoid(), # Regress coordinates into [0.0, 1.0]
        )
        self.class_head = nn.Sequential(
            nn.Linear(visual_dim, 128),
            nn.ReLU(),
            nn.Linear(128, 1), # Binary matching logit for text query
        )

    def forward(
        self,
        visual_features: torch.Tensor, # (B, visual_dim, H, W)
        text_features: torch.Tensor,   # (B, text_dim)
    ) -> Tuple[torch.Tensor, torch.Tensor]:
        b = visual_features.shape[0]
        # Flatten spatial dimensions: (B, visual_dim, H*W) -> (B, H*W, visual_dim)
        vis_flat = visual_features.flatten(2).permute(0, 2, 1)

        # Expand queries: (B, num_queries, visual_dim)
        queries = self.query_embed.weight.unsqueeze(0).repeat(b, 1, 1)

        # Condition queries on text embedding
        text_proj = self.text_proj(text_features).unsqueeze(1) # (B, 1, visual_dim)
        conditioned_queries = queries + text_proj

        # Cross-attend with spatial visual features
        attended_features, _ = self.cross_attn(
            query=conditioned_queries,
            key=vis_flat,
            value=vis_flat,
        )

        pred_boxes = self.box_head(attended_features) # (B, num_queries, 4) in cxcywh [0, 1]
        pred_logits = self.class_head(attended_features).squeeze(-1) # (B, num_queries)

        return pred_boxes, pred_logits


class SatelliteGroundingModel(nn.Module):
    """
    Dedicated text-guided grounding model for remote sensing imagery.
    """

    def __init__(
        self,
        in_channels: int = 3,
        num_queries: int = 100,
        pretrained_backbone: bool = False,
    ):
        super().__init__()
        self.num_queries = num_queries

        # Visual Backbone (ResNet34 feature extractor)
        base = models.resnet34(weights=models.ResNet34_Weights.DEFAULT if pretrained_backbone else None)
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
        self.layer4 = base.layer4 # 512 channels

        # Simple text embedding (GRU text encoder)
        self.text_embed = nn.Embedding(30522, 256)
        self.text_encoder = nn.GRU(256, 256, batch_first=True)

        # Cross-attention grounding head
        self.grounding_head = GroundingCrossAttentionHead(visual_dim=512, text_dim=256, num_queries=num_queries)

    def extract_visual_features(self, x: torch.Tensor) -> torch.Tensor:
        x = self.relu(self.bn1(self.conv1(x)))
        x = self.maxpool(x)
        x = self.layer1(x)
        x = self.layer2(x)
        x = self.layer3(x)
        x = self.layer4(x)
        return x # (B, 512, H/32, W/32)

    def encode_text(self, text_input_ids: torch.Tensor) -> torch.Tensor:
        emb = self.text_embed(text_input_ids)
        _, h_n = self.text_encoder(emb)
        return h_n[-1] # (B, 256)

    def forward(
        self,
        images: torch.Tensor,           # (B, C, H, W)
        text_input_ids: torch.Tensor,   # (B, SeqLen)
    ) -> Dict[str, torch.Tensor]:
        vis_feat = self.extract_visual_features(images)
        txt_feat = self.encode_text(text_input_ids)

        boxes_cxcywh, logits = self.grounding_head(vis_feat, txt_feat)
        boxes_xyxy = box_cxcywh_to_xyxy(boxes_cxcywh)

        return {
            "pred_boxes": boxes_xyxy, # (B, num_queries, 4) in [x1, y1, x2, y2] normalized [0, 1]
            "pred_logits": logits,    # (B, num_queries)
        }

    @classmethod
    def load_from_checkpoint(
        cls,
        checkpoint_path: Union[str, Path],
        device: torch.device = torch.device("cpu"),
        **kwargs: Any,
    ) -> "SatelliteGroundingModel":
        ckpt_path = Path(checkpoint_path)
        if not ckpt_path.exists():
            raise ModelLoadError(f"Grounding checkpoint not found: {ckpt_path}")

        model = cls(**kwargs)
        state = torch.load(ckpt_path, map_location=device, weights_only=False)
        state_dict = state.get("model_state_dict", state)
        clean_state = {k.replace("module.", ""): v for k, v in state_dict.items()}
        model.load_state_dict(clean_state, strict=False)
        model.to(device)
        model.eval()
        return model
