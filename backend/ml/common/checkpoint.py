"""
SatQuery AI - Checkpoint Manager
Handles atomic checkpoint saving, top-K retention, best-model tracking, and resume loading.
"""

import os
import shutil
from pathlib import Path
from typing import Any, Dict, Optional, Union
import torch
import logging

from ml.common.exceptions import ModelLoadError

logger = logging.getLogger("satquery.checkpoint")


class CheckpointManager:
    """Manages saving, loading, and retention of model checkpoints."""

    def __init__(
        self,
        checkpoint_dir: Union[str, Path],
        model_name: str,
        save_top_k: int = 3,
        mode: str = "max", # "max" for accuracy/F1/IoU, "min" for loss
    ):
        self.checkpoint_dir = Path(checkpoint_dir) / model_name
        self.checkpoint_dir.mkdir(parents=True, exist_ok=True)
        self.model_name = model_name
        self.save_top_k = save_top_k
        self.mode = mode
        self.best_metric = -float("inf") if mode == "max" else float("inf")
        self.saved_checkpoints = [] # list of (metric_val, filepath)

    def is_better(self, metric: float) -> bool:
        if self.mode == "max":
            return metric > self.best_metric
        return metric < self.best_metric

    def save_checkpoint(
        self,
        model: torch.nn.Module,
        epoch: int,
        metrics: Dict[str, float],
        optimizer: Optional[torch.optim.Optimizer] = None,
        scheduler: Optional[Any] = None,
        key_metric: Optional[str] = None,
        extra_metadata: Optional[Dict[str, Any]] = None,
    ) -> Path:
        """Saves a training checkpoint and updates best/last checkpoints."""
        metric_val = metrics.get(key_metric, 0.0) if key_metric else 0.0

        checkpoint_state = {
            "epoch": epoch,
            "model_name": self.model_name,
            "model_state_dict": model.state_dict(),
            "metrics": metrics,
            "key_metric_value": metric_val,
            "optimizer_state_dict": optimizer.state_dict() if optimizer else None,
            "scheduler_state_dict": scheduler.state_dict() if scheduler else None,
            "metadata": extra_metadata or {},
        }

        # Filename format
        filename = f"{self.model_name}_epoch{epoch:03d}_{key_metric or 'val'}_{metric_val:.4f}.pt"
        filepath = self.checkpoint_dir / filename
        tmp_filepath = filepath.with_suffix(".tmp")

        # Atomic write
        torch.save(checkpoint_state, tmp_filepath)
        if tmp_filepath.exists():
            shutil.move(str(tmp_filepath), str(filepath))

        # Always update last.pt
        last_path = self.checkpoint_dir / "last.pt"
        shutil.copyfile(str(filepath), str(last_path))

        # Update best.pt if improved
        is_best = False
        if key_metric and self.is_better(metric_val):
            self.best_metric = metric_val
            is_best = True
            best_path = self.checkpoint_dir / "best.pt"
            shutil.copyfile(str(filepath), str(best_path))
            logger.info(f"New best model achieved ({key_metric}: {metric_val:.4f}) -> {best_path}")

        # Top-K management
        self.saved_checkpoints.append((metric_val, filepath))
        reverse_sort = (self.mode == "max")
        self.saved_checkpoints.sort(key=lambda x: x[0], reverse=reverse_sort)

        if len(self.saved_checkpoints) > self.save_top_k:
            to_remove = self.saved_checkpoints.pop(-1)
            # Do not delete if it is currently marked as best or last
            if to_remove[1].exists() and to_remove[1] not in [last_path]:
                try:
                    to_remove[1].unlink()
                except OSError:
                    pass

        return filepath

    def load_checkpoint(
        self,
        checkpoint_path: Union[str, Path],
        model: torch.nn.Module,
        optimizer: Optional[torch.optim.Optimizer] = None,
        scheduler: Optional[Any] = None,
        device: torch.device = torch.device("cpu"),
        strict: bool = True,
    ) -> Dict[str, Any]:
        """Loads model weights, optimizer, and training states from a checkpoint."""
        ckpt_path = Path(checkpoint_path)
        if not ckpt_path.exists():
            raise ModelLoadError(f"Checkpoint file does not exist: {ckpt_path}")

        try:
            checkpoint = torch.load(ckpt_path, map_location=device, weights_only=False)
        except Exception as e:
            raise ModelLoadError(f"Failed to load checkpoint at {ckpt_path}: {e}")

        # Load weights
        if "model_state_dict" in checkpoint:
            state_dict = checkpoint["model_state_dict"]
        else:
            state_dict = checkpoint

        # Handle DataParallel prefix if present
        clean_state_dict = {}
        for k, v in state_dict.items():
            k_clean = k.replace("module.", "") if k.startswith("module.") else k
            clean_state_dict[k_clean] = v

        model.load_state_dict(clean_state_dict, strict=strict)
        logger.info(f"Loaded model state dict from {ckpt_path} (strict={strict})")

        if optimizer and checkpoint.get("optimizer_state_dict"):
            optimizer.load_state_dict(checkpoint["optimizer_state_dict"])
            logger.info("Restored optimizer state.")

        if scheduler and checkpoint.get("scheduler_state_dict"):
            scheduler.load_state_dict(checkpoint["scheduler_state_dict"])
            logger.info("Restored learning rate scheduler state.")

        return checkpoint
