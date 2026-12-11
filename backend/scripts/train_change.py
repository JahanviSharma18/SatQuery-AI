"""
SatQuery AI - Training Script: Bi-Temporal Change Detection
Trains Siamese U-Net with shared ResNet18 encoder on LEVIR-CD or custom pairs.

Usage:
    python scripts/train_change.py --epochs 20 --batch-size 4 --lr 0.0003
"""

import argparse
from pathlib import Path
import torch
from torch.utils.data import DataLoader

from ml.change_detection.dataset import ChangeDetectionDataset
from ml.change_detection.model import ChangeDetectionModel
from ml.change_detection.trainer import ChangeDetectionTrainer
from ml.common.config import load_config, load_model_config
from ml.common.device import get_device, setup_rtx4050_optimizations
from ml.common.logging_utils import setup_logger
from ml.common.reproducibility import seed_everything
from ml.data.transforms import GeospatialTransform


def main():
    parser = argparse.ArgumentParser(description="Train Siamese U-Net Change Detection.")
    parser.add_argument("--data-root", type=str, default="./data/raw/LEVIR-CD", help="Path to LEVIR-CD root")
    parser.add_argument("--epochs", type=int, default=30, help="Number of training epochs")
    parser.add_argument("--batch-size", type=int, default=4, help="Batch size (tuned for 6GB VRAM)")
    parser.add_argument("--lr", type=float, default=0.0003, help="Initial learning rate")
    parser.add_argument("--checkpoint-dir", type=str, default="./models/checkpoints", help="Checkpoints root")
    parser.add_argument("--resume", type=str, default=None, help="Path to checkpoint to resume from")
    args = parser.parse_args()

    # Setup logger, config, seeds
    logger = setup_logger(name="satquery.train_change")
    sys_cfg = load_config()
    model_cfg = load_model_config()

    seed_everything(sys_cfg.system.random_seed, deterministic=sys_cfg.system.deterministic)
    device = get_device(sys_cfg.hardware.device)
    setup_rtx4050_optimizations()

    logger.info(f"Starting Change Detection training on {device}...")

    # Data transforms
    img_size = tuple(model_cfg.change_detection.image_size)
    train_transform = GeospatialTransform(target_size=img_size, is_train=True)
    val_transform = GeospatialTransform(target_size=img_size, is_train=False)

    data_root = Path(args.data_root)
    train_dataset = ChangeDetectionDataset(
        t1_dir=data_root / "train" / "A",
        t2_dir=data_root / "train" / "B",
        mask_dir=data_root / "train" / "label",
        transform=train_transform,
    )

    val_dataset = ChangeDetectionDataset(
        t1_dir=data_root / "val" / "A",
        t2_dir=data_root / "val" / "B",
        mask_dir=data_root / "val" / "label",
        transform=val_transform,
    )

    logger.info(f"Indexed datasets: Train={len(train_dataset)} pairs, Val={len(val_dataset)} pairs.")

    # DataLoaders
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

    # Model
    model = ChangeDetectionModel(
        in_channels=model_cfg.change_detection.in_channels,
        num_classes=model_cfg.change_detection.num_classes,
        pretrained_encoder=model_cfg.change_detection.pretrained_encoder,
    )

    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=0.0001)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=args.epochs, eta_min=1e-6)

    # Trainer
    trainer = ChangeDetectionTrainer(
        model=model,
        train_loader=train_loader,
        val_loader=val_loader,
        optimizer=optimizer,
        scheduler=scheduler,
        device=device,
        checkpoint_dir=args.checkpoint_dir,
        gradient_accumulation_steps=model_cfg.change_detection.training.gradient_accumulation_steps,
        early_stopping_patience=model_cfg.change_detection.training.early_stopping_patience,
    )

    results = trainer.fit(args.epochs)
    logger.info(f"Training completed successfully. Best F1: {results.get('best_f1', 0.0):.4f}")


if __name__ == "__main__":
    main()
