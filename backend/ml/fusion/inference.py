"""
SatQuery AI - Multimodal Fusion Inference Engine
Performs single- and joint-modality inference with strict input validation.
Produces top-K predicted land-cover categories, confidence scores, and modality provenance.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional, Union
import numpy as np
import torch

from ml.common.exceptions import ModalityMissingError
from ml.data.optical_preprocessing import OpticalPreprocessor
from ml.data.raster_loader import RasterLoader
from ml.data.sar_preprocessing import SARPreprocessor
from ml.datasets.bigearthnet import BIGEARTHNET_19_CLASSES
from ml.fusion.model import DualBranchFusionModel


class MultimodalFusionInference:
    """
    Inference service for Optical-SAR dual-branch classification.
    """

    def __init__(
        self,
        model: Optional[DualBranchFusionModel] = None,
        checkpoint_path: Optional[Union[str, Path]] = None,
        class_names: Optional[List[str]] = None,
        device: Optional[torch.device] = None,
        optical_channels: int = 3,
        sar_channels: int = 2,
    ):
        self.device = device or torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.class_names = class_names or BIGEARTHNET_19_CLASSES
        self.optical_channels = optical_channels
        self.sar_channels = sar_channels

        self.loader = RasterLoader()
        self.opt_preprocessor = OpticalPreprocessor(normalize_method="percentile")
        self.sar_preprocessor = SARPreprocessor(apply_db_transform=True)

        if model is not None:
            self.model = model.to(self.device)
        elif checkpoint_path is not None:
            self.model = DualBranchFusionModel.load_from_checkpoint(
                checkpoint_path,
                device=self.device,
                optical_channels=optical_channels,
                sar_channels=sar_channels,
                num_classes=len(self.class_names),
            )
        else:
            self.model = DualBranchFusionModel(
                optical_channels=optical_channels,
                sar_channels=sar_channels,
                num_classes=len(self.class_names),
            ).to(self.device)

        self.model.eval()

    def predict(
        self,
        optical_path: Optional[Union[str, Path]] = None,
        sar_path: Optional[Union[str, Path]] = None,
        mode: str = "both",
        threshold: float = 0.5,
        top_k: int = 5,
    ) -> Dict[str, Any]:
        """
        Executes prediction under specified modality mode.
        Strictly validates modality availability.
        """
        mode = mode.lower().strip()

        t_opt = None
        if optical_path is not None:
            arr_opt, _ = self.loader.read(optical_path)
            norm_opt = self.opt_preprocessor.normalize(arr_opt[:self.optical_channels])
            t_opt = torch.from_numpy(norm_opt).float().unsqueeze(0).to(self.device)

        t_sar = None
        if sar_path is not None:
            arr_sar, _ = self.loader.read(sar_path)
            norm_sar = self.sar_preprocessor.normalize(arr_sar[:self.sar_channels])
            t_sar = torch.from_numpy(norm_sar).float().unsqueeze(0).to(self.device)

        # Mode validation
        if mode == "both":
            if t_opt is None or t_sar is None:
                raise ModalityMissingError(
                    f"Joint optical+sar mode requested, but received optical={t_opt is not None}, sar={t_sar is not None}."
                )
        elif mode == "optical_only" and t_opt is None:
            raise ModalityMissingError("optical_only mode requested but optical_path is None.")
        elif mode == "sar_only" and t_sar is None:
            raise ModalityMissingError("sar_only mode requested but sar_path is None.")

        # Forward pass
        with torch.no_grad():
            probs = self.model.predict_multilabel_probabilities(optical=t_opt, sar=t_sar, mode=mode)
            probs_np = probs.squeeze(0).cpu().numpy()

        # Extract predictions
        predicted_classes = []
        for idx, prob in enumerate(probs_np):
            if prob >= threshold:
                c_name = self.class_names[idx] if idx < len(self.class_names) else f"class_{idx}"
                predicted_classes.append({"class": c_name, "probability": float(round(prob, 4))})

        # Top-K ranking
        top_indices = np.argsort(probs_np)[::-1][:top_k]
        top_k_list = [
            {"class": self.class_names[i] if i < len(self.class_names) else f"class_{i}", "probability": float(round(probs_np[i], 4))}
            for i in top_indices
        ]

        return {
            "task": "optical_sar_multimodal_fusion",
            "model": "DualBranchFusionModel",
            "mode_executed": mode,
            "fusion_type": self.model.fusion_type,
            "threshold": threshold,
            "predictions": predicted_classes,
            "top_k": top_k_list,
            "raw_probabilities": probs_np.tolist(),
        }
