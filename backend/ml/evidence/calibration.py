"""
SatQuery AI - Confidence Calibration Engine
Implements post-hoc Temperature Scaling (Guo et al.) and Expected Calibration Error (ECE)
to ensure remote-sensing predictions reflect true posterior probabilities.
"""

from typing import Dict, List, Tuple
import numpy as np
import torch
import torch.nn as nn
import torch.optim as optim


class TemperatureScaling(nn.Module):
    """
    Applies temperature scaling to model logits:
    p_calibrated = softmax(logits / T) or sigmoid(logits / T)
    T is optimized via negative log likelihood on validation data.
    """

    def __init__(self, initial_temp: float = 1.5):
        super().__init__()
        self.temperature = nn.Parameter(torch.ones(1) * initial_temp)

    def forward(self, logits: torch.Tensor) -> torch.Tensor:
        """Scales logits by learnable temperature parameter T."""
        return logits / self.temperature

    def fit(
        self,
        valid_logits: torch.Tensor,
        valid_targets: torch.Tensor,
        is_binary: bool = False,
        lr: float = 0.01,
        max_iter: int = 50,
    ) -> float:
        """Optimizes temperature T using validation predictions and targets."""
        optimizer = optim.LBFGS([self.temperature], lr=lr, max_iter=max_iter)

        if is_binary:
            criterion = nn.BCEWithLogitsLoss()
        else:
            criterion = nn.CrossEntropyLoss()

        def eval_step():
            optimizer.zero_grad()
            scaled = self.forward(valid_logits)
            loss = criterion(scaled, valid_targets)
            loss.backward()
            return loss

        optimizer.step(eval_step)
        return float(self.temperature.item())


def compute_expected_calibration_error(
    confidences: np.ndarray,
    accuracies: np.ndarray,
    num_bins: int = 10,
) -> Tuple[float, Dict[str, List[float]]]:
    """
    Computes Expected Calibration Error (ECE):
    ECE = sum_{m=1}^M (|B_m| / N) * |acc(B_m) - conf(B_m)|
    """
    bin_boundaries = np.linspace(0, 1, num_bins + 1)
    ece = 0.0
    bin_confs = []
    bin_accs = []
    bin_counts = []

    total_samples = len(confidences)
    if total_samples == 0:
        return 0.0, {"bin_confs": [], "bin_accs": [], "bin_counts": []}

    for i in range(num_bins):
        bin_lower = bin_boundaries[i]
        bin_upper = bin_boundaries[i + 1]

        in_bin = (confidences > bin_lower) & (confidences <= bin_upper)
        bin_size = np.sum(in_bin)

        if bin_size > 0:
            avg_conf = float(np.mean(confidences[in_bin]))
            avg_acc = float(np.mean(accuracies[in_bin]))
            ece += (bin_size / total_samples) * abs(avg_acc - avg_conf)

            bin_confs.append(round(avg_conf, 4))
            bin_accs.append(round(avg_acc, 4))
            bin_counts.append(int(bin_size))
        else:
            bin_confs.append(round((bin_lower + bin_upper) / 2.0, 4))
            bin_accs.append(0.0)
            bin_counts.append(0)

    diagram_data = {
        "bin_confs": bin_confs,
        "bin_accs": bin_accs,
        "bin_counts": bin_counts,
    }
    return float(round(ece, 4)), diagram_data
