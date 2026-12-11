"""
SatQuery AI - Confidence Extractor
Extracts and validates prediction confidence scores from logits and probability distributions.
Explicitly flags whether scores have undergone post-hoc calibration.
"""

from typing import Optional, Tuple, Union
import numpy as np
import torch
import torch.nn.functional as F

from ml.evidence.calibration import TemperatureScaling


class ConfidenceExtractor:
    """
    Extracts confidence scores for classifications and generations.
    Guarantees no arbitrary fabrication of confidence values.
    """

    def __init__(self, calibrator: Optional[TemperatureScaling] = None):
        self.calibrator = calibrator

    def from_logits(
        self,
        logits: Union[torch.Tensor, np.ndarray],
        is_multilabel: bool = False,
    ) -> Tuple[float, bool]:
        """
        Extracts top confidence score from raw logits.
        Returns:
            confidence: float in [0.0, 1.0]
            is_calibrated: bool
        """
        if isinstance(logits, np.ndarray):
            logits = torch.from_numpy(logits)

        is_calibrated = False
        if self.calibrator is not None:
            with torch.no_grad():
                logits = self.calibrator(logits)
                is_calibrated = True

        if is_multilabel:
            probs = torch.sigmoid(logits)
            max_prob = torch.max(probs).item()
        else:
            probs = F.softmax(logits, dim=-1)
            max_prob = torch.max(probs).item()

        return float(round(max_prob, 4)), is_calibrated

    def from_binary_mask(self, prob_map: np.ndarray) -> Tuple[float, bool]:
        """
        Extracts mean confidence across changed pixels in a binary change probability map.
        """
        if prob_map.size == 0:
            return 0.0, False

        changed_pixels = prob_map[prob_map >= 0.5]
        if len(changed_pixels) > 0:
            conf = float(np.mean(changed_pixels))
        else:
            conf = float(1.0 - np.mean(prob_map)) # Confidence in 'no change'

        return float(round(conf, 4)), False
