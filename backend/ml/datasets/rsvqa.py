"""
SatQuery AI - RSVQA Dataset Adapter
Official benchmark: https://rsvqa.sylvainlobry.com/
Supports RSVQA-HR and RSVQA-LR with question-answer normalization and question-type tracking.
"""

import json
from pathlib import Path
from typing import Any, Dict, List, Optional, Union
import torch

from ml.data.base_dataset import BaseSatelliteDataset
from ml.data.dataset_registry import register_dataset
from ml.data.optical_preprocessing import OpticalPreprocessor
from ml.data.transforms import GeospatialTransform


def normalize_rsvqa_answer(ans: Union[str, int, float]) -> str:
    """Normalizes RSVQA answers for consistent exact-match evaluation."""
    s = str(ans).strip().lower()
    # Normalize common numeric words
    number_map = {
        "zero": "0", "one": "1", "two": "2", "three": "3", "four": "4",
        "five": "5", "six": "6", "seven": "7", "eight": "8", "nine": "9", "ten": "10",
        "none": "0", "true": "yes", "false": "no"
    }
    return number_map.get(s, s)


@register_dataset("rsvqa")
class RSVQADataset(BaseSatelliteDataset):
    """
    Adapter for RSVQA benchmark (Sylvain Lobry et al.).
    """

    def __init__(
        self,
        root_dir: Union[str, Path],
        split: str = "train",
        image_dir: Optional[Union[str, Path]] = None,
        questions_file: Optional[Union[str, Path]] = None,
        answers_file: Optional[Union[str, Path]] = None,
        transform: Optional[GeospatialTransform] = None,
        optical_preprocessor: Optional[OpticalPreprocessor] = None,
    ):
        super().__init__(root_dir=root_dir, split=split, transform=transform)
        self.image_dir = Path(image_dir) if image_dir else self.root_dir / "Images"
        self.questions_file = Path(questions_file) if questions_file else self.root_dir / f"USGS_split_{self.split}_questions.json"
        self.answers_file = Path(answers_file) if answers_file else self.root_dir / f"USGS_split_{self.split}_answers.json"
        self.optical_preprocessor = optical_preprocessor or OpticalPreprocessor(normalize_method="percentile")

        self._index_dataset()

    def _index_dataset(self) -> None:
        self.samples = []
        if not self.questions_file.exists():
            return

        with open(self.questions_file, "r", encoding="utf-8") as f:
            q_data = json.load(f)

        questions = q_data.get("questions", q_data if isinstance(q_data, list) else [])

        # Load answers if available (answers exist in train/val splits)
        ans_map = {}
        if self.answers_file.exists():
            with open(self.answers_file, "r", encoding="utf-8") as f:
                a_data = json.load(f)
            answers = a_data.get("answers", a_data if isinstance(a_data, list) else [])
            for a in answers:
                q_id = a.get("question_id", a.get("id"))
                ans_map[q_id] = a.get("answer", "")

        for q in questions:
            q_id = q.get("id", q.get("question_id"))
            img_id = q.get("img_id", q.get("image_id"))
            q_text = q.get("question", "")
            q_type = q.get("type", "general")
            ans_text = normalize_rsvqa_answer(ans_map.get(q_id, q.get("answer", "")))

            self.samples.append({
                "question_id": q_id,
                "image_id": img_id,
                "question": q_text,
                "answer": ans_text,
                "question_type": q_type,
            })

    def __getitem__(self, idx: int) -> Dict[str, Any]:
        sample = self.samples[idx]
        img_id = sample["image_id"]

        # RSVQA images are named <id>.tif or <id>.png
        img_path = self.image_dir / f"{img_id}.tif"
        if not img_path.exists():
            img_path = self.image_dir / f"{img_id}.png"

        if img_path.exists():
            arr, _ = self.raster_loader.read(img_path)
            norm_arr = self.optical_preprocessor.normalize(arr)
            img_tensor = torch.from_numpy(norm_arr).float()
        else:
            img_tensor = torch.zeros((3, 256, 256), dtype=torch.float32)

        return {
            "image": img_tensor,
            "question": sample["question"],
            "answer": sample["answer"],
            "question_type": sample["question_type"],
            "sample_id": str(sample["question_id"]),
        }
