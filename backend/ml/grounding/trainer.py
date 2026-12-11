"""
SatQuery AI - Text-Guided Grounding Trainer
Training engine optimizing L1 bounding-box regression, GIoU loss,
and classification match loss for satellite object grounding.
"""

from pathlib import Path
from typing import Any, Dict, Optional, Union
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import DataLoader
from tqdm import tqdm
import logging

from ml.common.checkpoint import CheckpointManager
from ml.common.device import empty_gpu_cache
from ml.grounding.box_utils import generalized_box_iou
from ml.grounding.evaluation import evaluate_grounding_batch
from ml.grounding.model import SatelliteGroundingModel

logger = logging.getLogger("satquery.grounding.trainer")


class GroundingLoss(nn.Module):
    """
    Combined loss for grounding:
    Loss = l1_coef * L1_Box + giou_coef * (1 - GIoU) + focal_coef * BCE
    """

    def __init__(self, l1_coef: float = 5.0, giou_coef: float = 2.0, bce_coef: float = 1.0):
        super().__init__()
        self.l1_coef = l1_coef
        self.giou_coef = giou_coef
        self.bce_coef = bce_coef
        self.bce = nn.BCEWithLogitsLoss()

    def forward(
        self,
        pred_boxes: torch.Tensor, # (B, Q, 4) in xyxy [0, 1]
        pred_logits: torch.Tensor, # (B, Q)
        target_boxes: torch.Tensor, # (B, max_targets, 4)
        valid_mask: torch.Tensor, # (B, max_targets)
    ) -> torch.Tensor:
        b, q, _ = pred_boxes.shape
        total_loss = torch.tensor(0.0, device=pred_boxes.device)

        for i in range(b):
            v_mask = valid_mask[i]
            if not v_mask.any():
                # No valid target in this sample: suppress all queries
                total_loss += self.bce(pred_logits[i], torch.zeros_like(pred_logits[i]))
                continue

            gt_b = target_boxes[i][v_mask] # (N_valid, 4)
            p_b = pred_boxes[i]            # (Q, 4)

            # Match queries to closest ground truth
            giou_mat = generalized_box_iou(p_b, gt_b) # (Q, N_valid)
            best_giou, match_gt_idx = giou_mat.max(dim=-1)

            matched_gt_boxes = gt_b[match_gt_idx] # (Q, 4)

            # Positive queries have GIoU > 0.3
            pos_mask = best_giou > 0.3
            targets_bce = pos_mask.float()
            bce_loss = self.bce(pred_logits[i], targets_bce)

            if pos_mask.any():
                l1_loss = F.l1_loss(p_b[pos_mask], matched_gt_boxes[pos_mask])
                giou_loss = (1.0 - best_giou[pos_mask]).mean()
            else:
                l1_loss = torch.tensor(0.0, device=pred_boxes.device)
                giou_loss = torch.tensor(0.0, device=pred_boxes.device)

            total_loss += self.bce_coef * bce_loss + self.l1_coef * l1_loss + self.giou_coef * giou_loss

        return total_loss / max(b, 1)


class GroundingTrainer:
    """Trainer for SatelliteGroundingModel."""

    def __init__(
        self,
        model: SatelliteGroundingModel,
        train_loader: DataLoader,
        val_loader: DataLoader,
        optimizer: torch.optim.Optimizer,
        scheduler: Optional[Any] = None,
        device: torch.device = torch.device("cpu"),
        checkpoint_dir: Union[str, Path] = "./models/checkpoints",
        gradient_accumulation_steps: int = 2,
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
        self.loss_fn = GroundingLoss()

        self.ckpt_manager = CheckpointManager(
            checkpoint_dir=self.checkpoint_dir,
            model_name="grounding_specialist",
            save_top_k=3,
            mode="max",
        )

    def train_epoch(self, epoch: int) -> float:
        self.model.train()
        total_loss = 0.0
        self.optimizer.zero_grad()

        pbar = tqdm(self.train_loader, desc=f"Train Grounding Epoch {epoch}")
        for step, batch in enumerate(pbar):
            images = batch["image"].to(self.device)
            input_ids = batch["input_ids"].to(self.device)
            target_boxes = batch["target_boxes"].to(self.device)
            valid_mask = batch["valid_mask"].to(self.device)

            outputs = self.model(images=images, text_input_ids=input_ids)
            loss = self.loss_fn(
                pred_boxes=outputs["pred_boxes"],
                pred_logits=outputs["pred_logits"],
                target_boxes=target_boxes,
                valid_mask=valid_mask,
            )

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
    def validate(self) -> Dict[str, float]:
        self.model.eval()
        all_pred_boxes = []
        all_gt_boxes = []

        for batch in tqdm(self.val_loader, desc="Validating Grounding"):
            images = batch["image"].to(self.device)
            input_ids = batch["input_ids"].to(self.device)
            target_boxes = batch["target_boxes"]
            valid_mask = batch["valid_mask"]

            outputs = self.model(images=images, text_input_ids=input_ids)
            pred_boxes = outputs["pred_boxes"].cpu()
            pred_logits = outputs["pred_logits"].cpu()

            for i in range(images.shape[0]):
                # Select top-5 queries
                scores = torch.sigmoid(pred_logits[i])
                topk_indices = scores.topk(min(5, scores.shape[0])).indices
                topk_boxes = pred_boxes[i][topk_indices]

                v_mask = valid_mask[i]
                gt_b = target_boxes[i][v_mask]

                all_pred_boxes.append(topk_boxes)
                all_gt_boxes.append(gt_b)

        metrics = evaluate_grounding_batch(all_pred_boxes, all_gt_boxes)
        return metrics

    def fit(self, num_epochs: int) -> Dict[str, Any]:
        best_iou = 0.0
        for epoch in range(1, num_epochs + 1):
            train_loss = self.train_epoch(epoch)
            val_metrics = self.validate()
            m_iou = val_metrics.get("mean_iou", 0.0)

            if self.scheduler:
                self.scheduler.step()

            logger.info(
                f"Grounding Epoch {epoch:03d} | Train Loss: {train_loss:.4f} | "
                f"Mean IoU: {m_iou:.4f} | Acc@0.50: {val_metrics.get('success_rate_at_iou_0.50', 0.0):.4f}"
            )

            self.ckpt_manager.save_checkpoint(
                model=self.model,
                epoch=epoch,
                metrics=val_metrics,
                optimizer=self.optimizer,
                scheduler=self.scheduler,
                key_metric="mean_iou",
            )

            if m_iou > best_iou:
                best_iou = m_iou

            empty_gpu_cache()

        return {"best_mean_iou": best_iou}
