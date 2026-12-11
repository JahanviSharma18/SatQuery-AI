"""
SatQuery AI - Training Script: Remote-Sensing VQA
Fine-tunes Remote Sensing Vision-Language Models with PEFT / LoRA / QLoRA on RSVQA & VRSBench.

Usage:
    python scripts/train_vqa.py --epochs 5 --batch-size 1 --grad-accum 8
"""

import argparse
from pathlib import Path
import torch
from torch.utils.data import DataLoader

from ml.common.config import load_config, load_model_config
from ml.common.device import get_device, setup_rtx4050_optimizations
from ml.common.logging_utils import setup_logger
from ml.common.reproducibility import seed_everything
from ml.datasets.rsvqa import RSVQADataset
from ml.vqa.dataset import RemoteSensingVQADataset
from ml.vqa.model import RemoteSensingVQAModel
from ml.vqa.trainer import VQATrainer


def main():
    parser = argparse.ArgumentParser(description="Fine-tune Remote Sensing VQA Specialist.")
    parser.add_argument("--data-root", type=str, default="./data/raw/RSVQA", help="Root directory")
    parser.add_argument("--epochs", type=int, default=5, help="Number of training epochs")
    parser.add_argument("--batch-size", type=int, default=1, help="Micro-batch size (1 for 6GB VRAM)")
    parser.add_argument("--grad-accum", type=int, default=8, help="Gradient accumulation steps")
    parser.add_argument("--lr", type=float, default=0.0002, help="Learning rate")
    parser.add_argument("--checkpoint-dir", type=str, default="./models/checkpoints", help="Checkpoints path")
    parser.add_argument("--fallback", action="store_true", help="Force lightweight fallback model")
    args = parser.parse_args()

    logger = setup_logger(name="satquery.train_vqa")
    sys_cfg = load_config()
    model_cfg = load_model_config()

    seed_everything(sys_cfg.system.random_seed, deterministic=sys_cfg.system.deterministic)
    device = get_device(sys_cfg.hardware.device)
    setup_rtx4050_optimizations()

    logger.info(f"Starting Remote-Sensing VQA training on {device}...")

    # Load RSVQA split
    rsvqa_train = RSVQADataset(root_dir=args.data_root, split="train")
    rsvqa_val = RSVQADataset(root_dir=args.data_root, split="val")

    # Adapt samples
    train_samples = [
        {"image_path": str(args.data_root) + f"/Images/{s['image_id']}.tif", "question": s["question"], "answer": s["answer"], "question_type": s["question_type"], "id": s["question_id"]}
        for s in rsvqa_train.samples[:500] # initial limit for safety
    ]
    val_samples = [
        {"image_path": str(args.data_root) + f"/Images/{s['image_id']}.tif", "question": s["question"], "answer": s["answer"], "question_type": s["question_type"], "id": s["question_id"]}
        for s in rsvqa_val.samples[:100]
    ]

    train_ds = RemoteSensingVQADataset(train_samples)
    val_ds = RemoteSensingVQADataset(val_samples)

    train_loader = DataLoader(train_ds, batch_size=args.batch_size, shuffle=True)
    val_loader = DataLoader(val_ds, batch_size=args.batch_size, shuffle=False)

    model = RemoteSensingVQAModel(
        model_name_or_path=model_cfg.vqa.base_model_path,
        use_qlora=model_cfg.vqa.peft.quantization_4bit,
        lora_r=model_cfg.vqa.peft.lora_r,
        lora_alpha=model_cfg.vqa.peft.lora_alpha,
        use_fallback=args.fallback,
    )

    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=0.01)

    trainer = VQATrainer(
        model=model,
        train_loader=train_loader,
        val_loader=val_loader,
        optimizer=optimizer,
        device=device,
        checkpoint_dir=args.checkpoint_dir,
        gradient_accumulation_steps=args.grad_accum,
    )

    res = trainer.fit(args.epochs)
    logger.info(f"VQA fine-tuning complete. Best Exact Match: {res.get('best_exact_match', 0.0):.4f}")


if __name__ == "__main__":
    main()
