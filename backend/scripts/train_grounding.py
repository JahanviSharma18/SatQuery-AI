"""
SatQuery AI - Training Script: Text-Guided Satellite Grounding
Trains cross-attention grounding network on VRSBench or BigEarthNet.txt.

Usage:
    python scripts/train_grounding.py --epochs 15 --batch-size 2 --grad-accum 4
"""

import argparse
from pathlib import Path
import torch
from torch.utils.data import DataLoader

from ml.common.config import load_config, load_model_config
from ml.common.device import get_device, setup_rtx4050_optimizations
from ml.common.logging_utils import setup_logger
from ml.common.reproducibility import seed_everything
from ml.datasets.vrsbench import VRSBenchDataset
from ml.grounding.dataset import SatelliteGroundingDataset
from ml.grounding.model import SatelliteGroundingModel
from ml.grounding.trainer import GroundingTrainer


def main():
    parser = argparse.ArgumentParser(description="Train Text-Guided Grounding Specialist.")
    parser.add_argument("--data-root", type=str, default="./data/raw/VRSBench", help="Root directory")
    parser.add_argument("--epochs", type=int, default=15, help="Number of training epochs")
    parser.add_argument("--batch-size", type=int, default=2, help="Batch size")
    parser.add_argument("--grad-accum", type=int, default=4, help="Gradient accumulation steps")
    parser.add_argument("--lr", type=float, default=0.0001, help="Learning rate")
    parser.add_argument("--checkpoint-dir", type=str, default="./models/checkpoints", help="Checkpoints path")
    args = parser.parse_args()

    logger = setup_logger(name="satquery.train_grounding")
    sys_cfg = load_config()
    model_cfg = load_model_config()

    seed_everything(sys_cfg.system.random_seed, deterministic=sys_cfg.system.deterministic)
    device = get_device(sys_cfg.hardware.device)
    setup_rtx4050_optimizations()

    logger.info(f"Starting Text-Guided Grounding training on {device}...")

    # VRSBench Grounding Adapter
    vrs_train = VRSBenchDataset(root_dir=args.data_root, split="train", task="grounding")
    vrs_val = VRSBenchDataset(root_dir=args.data_root, split="val", task="grounding")

    train_samples = [
        {"image_path": str(args.data_root) + f"/images/{s.get('image', '0.png')}", "query": s.get("caption", s.get("text", "")), "boxes": s.get("bbox", []), "id": s.get("id", i)}
        for i, s in enumerate(vrs_train.samples[:500])
    ]
    val_samples = [
        {"image_path": str(args.data_root) + f"/images/{s.get('image', '0.png')}", "query": s.get("caption", s.get("text", "")), "boxes": s.get("bbox", []), "id": s.get("id", i)}
        for i, s in enumerate(vrs_val.samples[:100])
    ]

    train_ds = SatelliteGroundingDataset(train_samples)
    val_ds = SatelliteGroundingDataset(val_samples)

    train_loader = DataLoader(train_ds, batch_size=args.batch_size, shuffle=True)
    val_loader = DataLoader(val_ds, batch_size=args.batch_size, shuffle=False)

    model = SatelliteGroundingModel(
        in_channels=3,
        num_queries=model_cfg.grounding.num_queries,
    )

    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=0.0001)

    trainer = GroundingTrainer(
        model=model,
        train_loader=train_loader,
        val_loader=val_loader,
        optimizer=optimizer,
        device=device,
        checkpoint_dir=args.checkpoint_dir,
        gradient_accumulation_steps=args.grad_accum,
    )

    res = trainer.fit(args.epochs)
    logger.info(f"Grounding training complete. Best Mean IoU: {res.get('best_mean_iou', 0.0):.4f}")


if __name__ == "__main__":
    main()
