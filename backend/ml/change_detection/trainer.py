"""
SatQuery AI - Change Detection Trainer
Full training loop featuring automatic mixed precision (AMP), gradient accumulation,
cosine learning rate scheduling, early stopping, and CheckpointManager integration.
"""

from pathlib import Path
from typing import Any, Dict, Optional, Union
import torch
from torch.utils.data import DataLoader
from tqdm import tqdm
import logging

from ml.change_detection.evaluation import evaluate_change_metrics
from ml.change_detection.losses import CombinedBCEDiceLoss
from ml.change_detection.model import ChangeDetectionModel
from ml.common.checkpoint import CheckpointManager
from ml.common.device import empty_gpu_cache

logger = logging.getLogger("satquery.change_detection.trainer")


class ChangeDetectionTrainer:
    """Trainer for Siamese U-Net Change Detection model."""

    def __init__(
        self,
        model: ChangeDetectionModel,
        train_loader: DataLoader,
        val_loader: DataLoader,
        optimizer: torch.optim.Optimizer,
        scheduler: Optional[Any] = None,
        loss_fn: Optional[torch.nn.Module] = None,
        device: torch.device = torch.device("cpu"),
        checkpoint_dir: Union[str, Path] = "./models/checkpoints",
        gradient_accumulation_steps: int = 1,
        mixed_precision: bool = True,
        early_stopping_patience: int = 10,
        max_grad_norm: float = 1.0,
    ):
        self.model = model.to(device)
        self.train_loader = train_loader
        self.val_loader = val_loader
        self.optimizer = optimizer
        self.scheduler = scheduler
        self.loss_fn = loss_fn or CombinedBCEDiceLoss(bce_weight=0.5, dice_weight=0.5)
        self.device = device
        self.checkpoint_dir = Path(checkpoint_dir)
        self.grad_accum_steps = gradient_accumulation_steps
        self.mixed_precision = mixed_precision and (device.type == "cuda")
        self.scaler = torch.amp.GradScaler("cuda", enabled=self.mixed_precision)
        self.early_stopping_patience = early_stopping_patience
        self.max_grad_norm = max_grad_norm

        self.ckpt_manager = CheckpointManager(
            checkpoint_dir=self.checkpoint_dir,
            model_name="siamese_unet_cd",
            save_top_k=3,
            mode="max",
        )

    def train_epoch(self, epoch: int) -> float:
        self.model.train()
        total_loss = 0.0
        self.optimizer.zero_grad()

        pbar = tqdm(self.train_loader, desc=f"Train Epoch {epoch}")
        for step, batch in enumerate(pbar):
            t1 = batch["image_t1"].to(self.device)
            t2 = batch["image_t2"].to(self.device)
            masks = batch["mask"].to(self.device)

            with torch.amp.autocast("cuda", enabled=self.mixed_precision):
                logits = self.model(t1, t2)
                loss = self.loss_fn(logits, masks)
                loss_scaled = loss / self.grad_accum_steps

            self.scaler.scale(loss_scaled).backward()

            if (step + 1) % self.grad_accum_steps == 0 or (step + 1) == len(self.train_loader):
                if self.max_grad_norm > 0:
                    self.scaler.unscale_(self.optimizer)
                    torch.nn.utils.clip_grad_norm_(self.model.parameters(), self.max_grad_norm)

                self.scaler.step(self.optimizer)
                self.scaler.update()
                self.optimizer.zero_grad()

            total_loss += loss.item()
            pbar.set_postfix({"loss": f"{loss.item():.4f}"})

        return total_loss / max(len(self.train_loader), 1)

    @torch.no_grad()
    def validate(self) -> Dict[str, float]:
        self.model.eval()
        total_loss = 0.0
        all_preds = []
        all_targets = []

        for batch in tqdm(self.val_loader, desc="Validating"):
            t1 = batch["image_t1"].to(self.device)
            t2 = batch["image_t2"].to(self.device)
            masks = batch["mask"].to(self.device)

            with torch.amp.autocast("cuda", enabled=self.mixed_precision):
                logits = self.model(t1, t2)
                loss = self.loss_fn(logits, masks)

            total_loss += loss.item()
            probs = torch.sigmoid(logits)

            all_preds.append(probs.cpu())
            all_targets.append(masks.cpu())

        val_loss = total_loss / max(len(self.val_loader), 1)
        if all_preds:
            cat_preds = torch.cat(all_preds, dim=0)
            cat_targets = torch.cat(all_targets, dim=0)
            metrics = evaluate_change_metrics(cat_preds, cat_targets)
        else:
            metrics = {"f1": 0.0, "iou": 0.0, "precision": 0.0, "recall": 0.0}

        metrics["val_loss"] = round(val_loss, 4)
        return metrics

    def fit(self, num_epochs: int) -> Dict[str, Any]:
        """Runs complete training workflow with early stopping and checkpointing."""
        best_f1 = 0.0
        epochs_no_improve = 0

        logger.info(f"Starting Siamese U-Net training for {num_epochs} epochs on {self.device}...")

        for epoch in range(1, num_epochs + 1):
            train_loss = self.train_epoch(epoch)
            val_metrics = self.validate()
            val_f1 = val_metrics.get("f1", 0.0)

            if self.scheduler:
                self.scheduler.step()

            logger.info(
                f"Epoch {epoch:03d} | Train Loss: {train_loss:.4f} | "
                f"Val Loss: {val_metrics['val_loss']:.4f} | Val F1: {val_f1:.4f} | Val IoU: {val_metrics.get('iou', 0.0):.4f}"
            )

            # Checkpoint
            self.ckpt_manager.save_checkpoint(
                model=self.model,
                epoch=epoch,
                metrics=val_metrics,
                optimizer=self.optimizer,
                scheduler=self.scheduler,
                key_metric="f1",
            )

            # Early stopping check
            if val_f1 > best_f1:
                best_f1 = val_f1
                epochs_no_improve = 0
            else:
                epochs_no_improve += 1
                if epochs_no_improve >= self.early_stopping_patience:
                    logger.info(f"Early stopping triggered at epoch {epoch} (no improvement in {self.early_stopping_patience} epochs).")
                    break

            empty_gpu_cache()

        return {"best_f1": best_f1, "stopped_epoch": epoch}
