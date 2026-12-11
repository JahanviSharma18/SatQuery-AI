"""
Unit tests for all 4 Specialist ML Architectures and Loss Functions.
"""

import pytest
import torch

from ml.change_detection.architecture import SiameseUNet
from ml.change_detection.losses import CombinedBCEDiceLoss, DiceLoss
from ml.change_detection.model import ChangeDetectionModel
from ml.common.exceptions import ModalityMissingError
from ml.fusion.model import DualBranchFusionModel
from ml.grounding.model import SatelliteGroundingModel
from ml.vqa.model import LightweightRSVQAModel


def test_siamese_unet_forward():
    model = SiameseUNet(in_channels=3, num_classes=1, pretrained_encoder=False)
    t1 = torch.randn(2, 3, 64, 64)
    t2 = torch.randn(2, 3, 64, 64)
    logits = model(t1, t2)
    assert logits.shape == (2, 1, 64, 64)


def test_change_detection_losses():
    bce_dice = CombinedBCEDiceLoss(bce_weight=0.5, dice_weight=0.5)
    logits = torch.randn(2, 1, 32, 32)
    targets = torch.randint(0, 2, (2, 1, 32, 32)).float()
    loss = bce_dice(logits, targets)
    assert not torch.isnan(loss)
    assert loss.item() > 0.0


def test_dual_branch_fusion_modes():
    model = DualBranchFusionModel(
        optical_channels=3,
        sar_channels=2,
        num_classes=19,
        feature_dim=64,
        fusion_type="cross_attention",
        pretrained_backbones=False,
    )
    opt = torch.randn(2, 3, 32, 32)
    sar = torch.randn(2, 2, 32, 32)

    # 1. Joint mode
    out_both = model(optical=opt, sar=sar, mode="both")
    assert out_both.shape == (2, 19)

    # 2. Optical only
    out_opt = model(optical=opt, mode="optical_only")
    assert out_opt.shape == (2, 19)

    # 3. SAR only
    out_sar = model(sar=sar, mode="sar_only")
    assert out_sar.shape == (2, 19)

    # 4. Strict exception if modality missing in joint mode
    with pytest.raises(ModalityMissingError):
        model(optical=opt, sar=None, mode="both")


def test_satellite_grounding_model_forward():
    model = SatelliteGroundingModel(in_channels=3, num_queries=20, pretrained_backbone=False)
    images = torch.randn(2, 3, 64, 64)
    tokens = torch.randint(0, 1000, (2, 16))

    outputs = model(images=images, text_input_ids=tokens)
    assert "pred_boxes" in outputs
    assert "pred_logits" in outputs
    assert outputs["pred_boxes"].shape == (2, 20, 4)
    assert outputs["pred_logits"].shape == (2, 20)
    # Check boxes are in [0, 1] range
    assert (outputs["pred_boxes"] >= 0.0).all() and (outputs["pred_boxes"] <= 1.0).all()


def test_lightweight_vqa_forward():
    model = LightweightRSVQAModel(vocab_size=1000, embed_dim=64)
    images = torch.randn(2, 3, 64, 64)
    input_ids = torch.randint(0, 1000, (2, 10))
    logits = model(images=images, input_ids=input_ids)
    assert logits.shape == (2, 1000)
