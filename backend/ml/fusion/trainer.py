"""
SatQuery AI - Dual-Branch Multimodal Fusion Trainer
Trains Optical-SAR dual-branch architecture with optional modality dropout,
mixed precision, and multilabel classification metrics.
"""

from pathlib import Path
from typing import Any, Dict, Optional, Union
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from tqdm import tqdm
import logging

from ml.common.checkpoint import CheckpointManager
from ml.common.device import empty_gpu_cache
from ml.fusion.evaluation import evaluate_multilabel_metrics
from ml.fusion.model import DualBranchFusionModel

logger = logging.getLogger("satquery.fusion.trainer")


class MultimodalFusionTrainer:
    """Trainer for DualBranchFusionModel."""

    def __init__(
        self,
        model: DualBranchFusionModel,
        train_loader: DataLoader,
        val_loader: DataLoader,
        optimizer: torch.optim.Optimizer,
        scheduler: Optional[Any] = None,
        loss_fn: Optional[nn.Module] = None,
        device: torch.device = torch.device("cpu"),
        checkpoint_dir: Union[str, Path] = "./models/checkpoints",
        modality_dropout_prob: float = 0.2,
        mixed_precision: bool = True,
        max_grad_norm: float = 1.0,
    ):
        self.model = model.to(device)
        self.train_loader = train_loader
        self.val_loader = val_loader
        self.optimizer = optimizer
        self.scheduler = scheduler
        self.loss_fn = loss_fn or nn.BCEWithLogitsLoss()
        self.device = device
        self.checkpoint_dir = Path(checkpoint_dir)
        self.modality_dropout_prob = modality_dropout_prob
        self.mixed_precision = mixed_precision and (device.type == "cuda")
        self.scaler = torch.amp.GradScaler("cuda", enabled=self.mixed_precision)
        self.max_grad_norm = max_grad_norm

        self.ckpt_manager = CheckpointManager(
            checkpoint_dir=self.checkpoint_dir,
            model_name="optical_sar_dual_branch",
            save_top_k=3,
            mode="max",
        )

    def train_epoch(self, epoch: int) -> float:
        self.model.train()
        total_loss = 0.0

        pbar = tqdm(self.train_loader, desc=f"Train Fusion Epoch {epoch}")
        for step, batch in enumerate(pbar):
            opt = batch["optical"].to(self.device)
            sar = batch["sar"].to(self.device)
            targets = batch["label"].to(self.device)

            self.optimizer.zero_grad()

            with torch.amp.autocast("cuda", enabled=self.mixed_precision):
                # Modality dropout during training for unimodal robustness
                rand_val = torch.rand(1).item()
                if rand_val < self.modality_dropout_prob:
                    # Optical only
                    logits = self.model(optical=opt, mode="optical_only")
                elif rand_val < (2.0 * self.modality_dropout_prob):
                    # SAR only
                    logits = self.model(sar=sar, mode="sar_only")
                else:
                    # Joint optical + SAR
                    logits = self.model(optical=opt, sar=sar, mode="both")

                loss = self.loss_fn(logits, targets)

            self.scaler.scale(loss).backward()
            if self.max_grad_norm > 0:
                self.scaler.unscale_(self.optimizer)
                torch.nn.utils.clip_grad_norm_(self.model.parameters(), self.max_grad_norm)

            self.scaler.step(self.optimizer)
            self.scaler.update()

            total_loss += loss.item()
            pbar.set_postfix({"loss": f"{loss.item():.4f}"})

        return total_loss / max(len(self.train_loader), 1)

    @torch.no_grad()
    def validate(self) -> Dict[str, float]:
        self.model.eval()
        total_loss = 0.0
        all_probs = []
        all_targets = []

        for batch in tqdm(self.val_loader, desc="Validating Fusion"):
            opt = batch["optical"].to(self.device)
            sar = batch["sar"].to(self.device)
            targets = batch["label"].to(self.device)

            with torch.amp.autocast("cuda", enabled=self.mixed_precision):
                logits = self.model(optical=opt, sar=sar, mode="both")
                loss = self.loss_fn(logits, targets)

            total_loss += loss.item()
            probs = torch.sigmoid(logits)
            all_probs.append(probs.cpu())
            all_targets.append(targets.cpu())

        val_loss = total_loss / max(len(self.val_loader), 1)
        if all_probs:
            cat_probs = torch.cat(all_probs, dim=0)
            cat_targets = torch.cat(all_targets, dim=0)
            metrics = evaluate_multilabel_metrics(cat_targets, cat_probs)
        else:
            metrics = {"macro_f1": 0.0, "micro_f1": 0.0, "mAP": 0.0}

        metrics["val_loss"] = round(val_loss, 4)
        return metrics

    def fit(self, num_epochs: int) -> Dict[str, Any]:
        best_f1 = 0.0
        for epoch in range(1, num_epochs + 1):
            train_loss = self.train_epoch(epoch)
            val_metrics = self.validate()
            val_f1 = val_metrics.get("macro_f1", 0.0)

            if self.scheduler:
                self.scheduler.step()

            logger.info(
                f"Fusion Epoch {epoch:03d} | Train Loss: {train_loss:.4f} | "
                f"Val Loss: {val_metrics['val_loss']:.4f} | Macro F1: {val_f1:.4f} | mAP: {val_metrics.get('mAP', 0.0):.4f}"
            )

            self.ckpt_manager.save_checkpoint(
                model=self.model,
                epoch=epoch,
                metrics=val_metrics,
                optimizer=self.optimizer,
                scheduler=self.scheduler,
                key_metric="macro_f1",
            )

            if val_f1 > best_f1:
                best_f1 = val_f1

            empty_gpu_cache()

        return {"best_macro_f1": best_f1}
