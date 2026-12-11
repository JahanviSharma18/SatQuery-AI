"""
SatQuery AI - Remote Sensing VQA Dataset Adapter
Prepares tokenized image-question-answer batches for supervised fine-tuning.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional, Union
import torch
from torch.utils.data import Dataset

from ml.data.raster_loader import RasterLoader
from ml.vqa.processor import RSImageTextProcessor


class RemoteSensingVQADataset(Dataset):
    """
    Dataset wrapper for Remote Sensing VQA training.
    Tokenizes questions and target answers and processes satellite images.
    """

    def __init__(
        self,
        samples: List[Dict[str, Any]], # [{"image_path": "...", "question": "...", "answer": "..."}, ...]
        processor: Optional[RSImageTextProcessor] = None,
        max_length: int = 128,
    ):
        self.samples = samples
        self.processor = processor or RSImageTextProcessor(max_length=max_length)
        self.max_length = max_length
        self.loader = RasterLoader()

    def __len__(self) -> int:
        return len(self.samples)

    def __getitem__(self, idx: int) -> Dict[str, Any]:
        item = self.samples[idx]
        img_path = item.get("image_path")
        question = item.get("question", "")
        answer = str(item.get("answer", ""))

        # Process image
        if img_path and Path(img_path).exists():
            img_tensor = self.processor.process_image(img_path).squeeze(0) # (3, H, W)
        else:
            img_tensor = torch.zeros((3, 336, 336), dtype=torch.float32)

        # Process text
        formatted_prompt = self.processor.format_prompt(question)
        tokenized_q = self.processor.tokenize_text(formatted_prompt)

        # Tokenize answer as labels if training
        tokenized_a = self.processor.tokenize_text(answer)

        return {
            "image": img_tensor,
            "input_ids": tokenized_q["input_ids"].squeeze(0),
            "attention_mask": tokenized_q["attention_mask"].squeeze(0),
            "labels": tokenized_a["input_ids"].squeeze(0),
            "question": question,
            "answer": answer,
            "question_type": item.get("question_type", "general"),
            "sample_id": str(item.get("id", idx)),
        }
