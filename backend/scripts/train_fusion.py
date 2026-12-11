"""
SatQuery AI - Training Script: Optical-SAR Multimodal Fusion
Trains Dual-Branch Cross-Attention Architecture on BigEarthNet v2.0 or SEN12MS.

Usage:
    python scripts/train_fusion.py --epochs 25 --batch-size 8 --lr 0.0005
"""

import argparse
from pathlib import Path
import torch
from torch.utils.data import DataLoader

from ml.common.config import load_config, load_model_config
from ml.common.device import get_device, setup_rtx4050_optimizations
from ml.common.logging_utils import setup_logger
from ml.common.reproducibility import seed_everything
from ml.data.transforms import GeospatialTransform
from ml.datasets.bigearthnet import BigEarthNetDataset
from ml.fusion.model import DualBranchFusionModel
from ml.fusion.trainer import MultimodalFusionTrainer


def main():
    parser = argparse.ArgumentParser(description="Train Optical-SAR Dual-Branch Fusion Model.")
    parser.add_argument("--data-root", type=str, default="./data/raw/BigEarthNet-v2.0", help="Root directory")
    parser.add_argument("--epochs", type=int, default=25, help="Number of epochs")
    parser.add_argument("--batch-size", type=int, default=8, help="Batch size")
    parser.add_argument("--lr", type=float, default=0.0005, help="Learning rate")
    parser.add_argument("--checkpoint-dir", type=str, default="./models/checkpoints", help="Checkpoints path")
    args = parser.parse_args()

    logger = setup_logger(name="satquery.train_fusion")
    sys_cfg = load_config()
    model_cfg = load_model_config()

    seed_everything(sys_cfg.system.random_seed, deterministic=sys_cfg.system.deterministic)
    device = get_device(sys_cfg.hardware.device)
    setup_rtx4050_optimizations()

    logger.info(f"Starting Optical-SAR Fusion training on {device}...")

    train_transform = GeospatialTransform(target_size=(120, 120), is_train=True)
    val_transform = GeospatialTransform(target_size=(120, 120), is_train=False)

    train_dataset = BigEarthNetDataset(
        root_dir=args.data_root,
        split="train",
        transform=train_transform,
    )

    val_dataset = BigEarthNetDataset(
        root_dir=args.data_root,
        split="val",
        transform=val_transform,
    )

    logger.info(f"BigEarthNet dataset ready: Train={len(train_dataset)}, Val={len(val_dataset)}")

    train_loader = DataLoader(
        train_dataset,
        batch_size=args.batch_size,
        shuffle=True,
        num_workers=sys_cfg.hardware.num_workers,
        pin_memory=(device.type == "cuda"),
    )

    val_loader = DataLoader(
        val_dataset,
        batch_size=args.batch_size,
        shuffle=False,
        num_workers=sys_cfg.hardware.num_workers,
        pin_memory=(device.type == "cuda"),
    )

    model = DualBranchFusionModel(
        optical_channels=model_cfg.fusion.optical_channels,
        sar_channels=model_cfg.fusion.sar_channels,
        num_classes=model_cfg.fusion.num_classes,
        fusion_type=model_cfg.fusion.fusion_type,
    )

    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=0.0001)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=args.epochs, eta_min=1e-6)

    trainer = MultimodalFusionTrainer(
        model=model,
        train_loader=train_loader,
        val_loader=val_loader,
        optimizer=optimizer,
        scheduler=scheduler,
        device=device,
        checkpoint_dir=args.checkpoint_dir,
        modality_dropout_prob=model_cfg.fusion.modality_dropout_prob,
    )

    res = trainer.fit(args.epochs)
    logger.info(f"Fusion training completed. Best Macro F1: {res.get('best_macro_f1', 0.0):.4f}")


if __name__ == "__main__":
    main()
