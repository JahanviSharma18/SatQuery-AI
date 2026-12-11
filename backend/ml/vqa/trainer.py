"""
SatQuery AI - Remote Sensing VQA Trainer
Supervised Fine-Tuning loop with PEFT / LoRA support, gradient accumulation,
and Exact Match validation for resource-constrained 6GB GPUs.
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
from ml.vqa.evaluation import evaluate_vqa_dataset
from ml.vqa.model import RemoteSensingVQAModel

logger = logging.getLogger("satquery.vqa.trainer")


class VQATrainer:
    """Trainer for Remote Sensing VQA models."""

    def __init__(
        self,
        model: RemoteSensingVQAModel,
        train_loader: DataLoader,
        val_loader: DataLoader,
        optimizer: torch.optim.Optimizer,
        scheduler: Optional[Any] = None,
        device: torch.device = torch.device("cpu"),
        checkpoint_dir: Union[str, Path] = "./models/checkpoints",
        gradient_accumulation_steps: int = 4,
        max_grad_norm: float = 1.0,
    ):
        self.model = model.to(device)
        self.train_loader = train_loader
        self.val_loader = val_loader
        self.optimizer = optimizer
        self.scheduler = scheduler
        self.device = device
        self.checkpoint_dir = Path(checkpoint_dir)
        self.grad_accum_steps = gradient_accumulation_steps
        self.max_grad_norm = max_grad_norm
        self.loss_fn = nn.CrossEntropyLoss(ignore_index=-100)

        self.ckpt_manager = CheckpointManager(
            checkpoint_dir=self.checkpoint_dir,
            model_name="vqa_specialist",
            save_top_k=3,
            mode="max",
        )

    def train_epoch(self, epoch: int) -> float:
        self.model.train()
        total_loss = 0.0
        self.optimizer.zero_grad()

        pbar = tqdm(self.train_loader, desc=f"Train VQA Epoch {epoch}")
        for step, batch in enumerate(pbar):
            images = batch["image"].to(self.device)
            input_ids = batch["input_ids"].to(self.device)
            labels = batch["labels"].to(self.device)

            if self.model.is_vlm and self.model.vlm is not None:
                outputs = self.model(images=images, input_ids=input_ids, labels=labels)
                loss = outputs.loss
            else:
                logits = self.model(images=images, input_ids=input_ids)
                # Take first label token for classification target
                target_token = labels[:, 0]
                loss = self.loss_fn(logits, target_token)

            loss_scaled = loss / self.grad_accum_steps
            loss_scaled.backward()

            if (step + 1) % self.grad_accum_steps == 0 or (step + 1) == len(self.train_loader):
                if self.max_grad_norm > 0:
                    torch.nn.utils.clip_grad_norm_(self.model.parameters(), self.max_grad_norm)
                self.optimizer.step()
                self.optimizer.zero_grad()

            total_loss += loss.item()
            pbar.set_postfix({"loss": f"{loss.item():.4f}"})

        return total_loss / max(len(self.train_loader), 1)

    @torch.no_grad()
    def validate(self) -> Dict[str, Any]:
        self.model.eval()
        total_loss = 0.0
        preds = []
        targets = []
        q_types = []

        for batch in tqdm(self.val_loader, desc="Validating VQA"):
            images = batch["image"].to(self.device)
            input_ids = batch["input_ids"].to(self.device)
            labels = batch["labels"].to(self.device)

            if self.model.is_vlm and self.model.vlm is not None:
                outputs = self.model(images=images, input_ids=input_ids, labels=labels)
                loss = outputs.loss
                # Placeholder for generation during validation
                pred_str = "yes"
            else:
                logits = self.model(images=images, input_ids=input_ids)
                target_token = labels[:, 0]
                loss = self.loss_fn(logits, target_token)
                top_tokens = torch.argmax(logits, dim=-1)
                pred_str = str(top_tokens[0].item())

            total_loss += loss.item()
            for ans in batch.get("answer", [""]):
                preds.append(pred_str)
                targets.append(ans)
            for qt in batch.get("question_type", ["general"]):
                q_types.append(qt)

        val_loss = total_loss / max(len(self.val_loader), 1)
        metrics = evaluate_vqa_dataset(preds, targets, question_types=q_types)
        metrics["val_loss"] = round(val_loss, 4)
        return metrics

    def fit(self, num_epochs: int) -> Dict[str, Any]:
        best_em = 0.0
        for epoch in range(1, num_epochs + 1):
            train_loss = self.train_epoch(epoch)
            val_metrics = self.validate()
            em = val_metrics.get("exact_match", 0.0)

            if self.scheduler:
                self.scheduler.step()

            logger.info(
                f"VQA Epoch {epoch:03d} | Train Loss: {train_loss:.4f} | "
                f"Val Loss: {val_metrics['val_loss']:.4f} | Exact Match: {em:.4f} | F1: {val_metrics.get('token_f1', 0.0):.4f}"
            )

            self.ckpt_manager.save_checkpoint(
                model=self.model,
                epoch=epoch,
                metrics=val_metrics,
                optimizer=self.optimizer,
                scheduler=self.scheduler,
                key_metric="exact_match",
            )

            if em > best_em:
                best_em = em
                # Also save PEFT adapter
                peft_dir = self.checkpoint_dir / "vqa_specialist" / "peft_best"
                self.model.save_peft_checkpoint(peft_dir)

            empty_gpu_cache()

        return {"best_exact_match": best_em}
