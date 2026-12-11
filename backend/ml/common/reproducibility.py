"""
SatQuery AI - Reproducibility & Seeding
Ensures fully reproducible experiments across NumPy, Python, PyTorch and CUDA.
"""

import os
import random
import numpy as np
import torch
import logging

logger = logging.getLogger("satquery.reproducibility")


def seed_everything(seed: int = 42, deterministic: bool = True) -> int:
    """
    Sets seed for Python random, NumPy, and PyTorch CPU/CUDA.
    If deterministic=True, configures cuDNN to use deterministic algorithms.
    """
    random.seed(seed)
    os.environ["PYTHONHASHSEED"] = str(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)

    if deterministic:
        torch.backends.cudnn.deterministic = True
        torch.backends.cudnn.benchmark = False
        # In newer PyTorch versions, enforce deterministic algorithms if possible
        try:
            torch.use_deterministic_algorithms(True, warn_only=True)
        except Exception:
            pass
        logger.info(f"Reproducibility seed set to {seed} with deterministic cuDNN mode.")
    else:
        torch.backends.cudnn.deterministic = False
        torch.backends.cudnn.benchmark = True
        logger.info(f"Reproducibility seed set to {seed} with benchmark mode.")

    return seed
