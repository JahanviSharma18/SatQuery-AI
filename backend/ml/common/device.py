"""
SatQuery AI - Device & Hardware Manager
Handles GPU selection, memory profiling, and optimizations for RTX 4050 6GB / Colab GPU / CPU.
"""

import os
import gc
import logging
from typing import Dict, Any, Optional
import torch

logger = logging.getLogger("satquery.device")


def get_device(requested_device: Optional[str] = None) -> torch.device:
    """
    Resolves the execution device.
    Falls back gracefully to CPU if CUDA is requested but not available.
    """
    if requested_device is None:
        requested_device = "cuda" if torch.cuda.is_available() else "cpu"

    req_str = str(requested_device).lower().strip()

    if req_str.startswith("cuda"):
        if not torch.cuda.is_available():
            logger.warning("CUDA requested but not available. Falling back to CPU.")
            return torch.device("cpu")
        return torch.device(req_str)
    elif req_str.startswith("mps"):
        if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
            return torch.device("mps")
        logger.warning("Apple MPS requested but not available. Falling back to CPU.")
        return torch.device("cpu")
    else:
        return torch.device("cpu")


def get_device_info() -> Dict[str, Any]:
    """Returns detailed hardware profile and GPU memory statistics."""
    info: Dict[str, Any] = {
        "cuda_available": torch.cuda.is_available(),
        "device_count": torch.cuda.device_count() if torch.cuda.is_available() else 0,
        "current_device": None,
        "gpu_name": None,
        "total_vram_gb": 0.0,
        "allocated_vram_gb": 0.0,
        "reserved_vram_gb": 0.0,
        "free_vram_gb": 0.0,
    }

    if torch.cuda.is_available():
        dev_idx = torch.cuda.current_device()
        props = torch.cuda.get_device_properties(dev_idx)
        total_mem = props.total_memory / (1024 ** 3)
        allocated = torch.cuda.memory_allocated(dev_idx) / (1024 ** 3)
        reserved = torch.cuda.memory_reserved(dev_idx) / (1024 ** 3)

        info.update({
            "current_device": f"cuda:{dev_idx}",
            "gpu_name": props.name,
            "total_vram_gb": round(total_mem, 2),
            "allocated_vram_gb": round(allocated, 2),
            "reserved_vram_gb": round(reserved, 2),
            "free_vram_gb": round(total_mem - reserved, 2),
        })
    else:
        info["current_device"] = "cpu"

    return info


def empty_gpu_cache() -> None:
    """Forces garbage collection and empties PyTorch CUDA memory cache."""
    gc.collect()
    if torch.cuda.is_available():
        torch.cuda.empty_cache()


def setup_rtx4050_optimizations(memory_fraction: float = 0.90) -> None:
    """
    Applies memory management optimizations specifically for 6GB VRAM GPUs:
    - Sets per-process memory fraction
    - Enables cuDNN benchmark if beneficial
    """
    if torch.cuda.is_available():
        try:
            torch.cuda.set_per_process_memory_fraction(memory_fraction)
            logger.info(f"GPU memory fraction set to {memory_fraction * 100:.1f}%.")
        except Exception as e:
            logger.debug(f"Could not set GPU memory fraction: {e}")

        # Enable TF32 where supported (Ampere / Ada Lovelace architecture)
        if torch.cuda.get_device_capability()[0] >= 8:
            torch.backends.cuda.matmul.allow_tf32 = True
            torch.backends.cudnn.allow_tf32 = True
            logger.info("TensorFloat-32 (TF32) execution enabled for Ada Lovelace / RTX 4050.")
