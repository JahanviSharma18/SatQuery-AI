"""
SatQuery AI - Remote Sensing VQA Processor
Handles multimodal image preprocessing, question prompt formatting,
and tokenizer encoding for remote-sensing vision-language models.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union
import numpy as np
import torch
from PIL import Image

try:
    from transformers import AutoProcessor, AutoTokenizer
    HAS_TRANSFORMERS = True
except ImportError:
    HAS_TRANSFORMERS = False

from ml.data.optical_preprocessing import OpticalPreprocessor
from ml.data.raster_loader import RasterLoader


RS_VQA_PROMPT_TEMPLATE = (
    "A chat between a curious human and an artificial intelligence remote sensing assistant. "
    "The assistant gives helpful, accurate, and concise answers based on the satellite imagery.\n"
    "USER: <image>\n{question}\nASSISTANT:"
)


class RSImageTextProcessor:
    """
    Multimodal processor for satellite imagery and question texts.
    Prepares inputs for GeoChat, LLaVA-1.5, or lightweight RS-VQA backbones.
    """

    def __init__(
        self,
        tokenizer_name: str = "bert-base-uncased",
        image_size: Tuple[int, int] = (336, 336),
        max_length: int = 128,
    ):
        self.image_size = image_size
        self.max_length = max_length
        self.loader = RasterLoader()
        self.optical_preprocessor = OpticalPreprocessor(normalize_method="percentile")

        self.tokenizer = None
        if HAS_TRANSFORMERS:
            try:
                self.tokenizer = AutoTokenizer.from_pretrained(tokenizer_name, trust_remote_code=True)
                if self.tokenizer.pad_token is None:
                    self.tokenizer.pad_token = self.tokenizer.eos_token or "[PAD]"
            except Exception:
                pass

    def format_prompt(self, question: str) -> str:
        """Formats query using remote-sensing instruction template."""
        return RS_VQA_PROMPT_TEMPLATE.format(question=question.strip())

    def process_image(self, image_input: Union[str, Path, np.ndarray, Image.Image]) -> torch.Tensor:
        """
        Converts raster, file path, or PIL image to normalized tensor (1, 3, H, W).
        """
        if isinstance(image_input, (str, Path)):
            arr, _ = self.loader.read(image_input)
            norm = self.optical_preprocessor.normalize(arr[:3])
            # If 1-channel, repeat to 3
            if norm.shape[0] == 1:
                norm = np.repeat(norm, 3, axis=0)
            img_tensor = torch.from_numpy(norm).float()
        elif isinstance(image_input, np.ndarray):
            if image_input.ndim == 2:
                norm = image_input[np.newaxis, :, :]
                norm = np.repeat(norm, 3, axis=0)
            elif image_input.shape[2] in [1, 3, 4] and image_input.ndim == 3:
                norm = np.transpose(image_input, (2, 0, 1))[:3]
            else:
                norm = image_input[:3]
            norm = self.optical_preprocessor.normalize(norm)
            img_tensor = torch.from_numpy(norm).float()
        elif isinstance(image_input, Image.Image):
            arr = np.array(image_input.convert("RGB"))
            arr = np.transpose(arr, (2, 0, 1)) / 255.0
            img_tensor = torch.from_numpy(arr).float()
        else:
            raise TypeError(f"Unsupported image type: {type(image_input)}")

        # Resize to target size (1, 3, H, W)
        img_4d = img_tensor.unsqueeze(0)
        resized = torch.nn.functional.interpolate(
            img_4d, size=self.image_size, mode="bilinear", align_corners=False
        )
        return resized

    def tokenize_text(
        self,
        text: str,
        add_special_tokens: bool = True,
    ) -> Dict[str, torch.Tensor]:
        """Tokenizes text string with padding and truncation."""
        if self.tokenizer is not None:
            enc = self.tokenizer(
                text,
                padding="max_length",
                max_length=self.max_length,
                truncation=True,
                return_tensors="pt",
                add_special_tokens=add_special_tokens,
            )
            return {
                "input_ids": enc["input_ids"],
                "attention_mask": enc["attention_mask"],
            }
        else:
            # Fallback simple token tensor if tokenizer unavailable
            return {
                "input_ids": torch.zeros((1, self.max_length), dtype=torch.long),
                "attention_mask": torch.ones((1, self.max_length), dtype=torch.long),
            }
