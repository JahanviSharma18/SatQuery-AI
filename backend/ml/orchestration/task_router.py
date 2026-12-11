"""
SatQuery AI - Deterministic Task Query Router
Maps natural language user queries deterministically to specialist ML models.
Avoids unrestricted agentic hallucinations by relying on verified semantic patterns.
"""

import re
from typing import Dict, Optional, Tuple


class TaskRouter:
    """
    Deterministic rule-based task classifier mapping satellite queries to ML specialists.
    """

    # Regex patterns for deterministic routing
    CHANGE_PATTERNS = [
        r"\b(change|changed|difference|differences|diff|temporal|before.*after|between.*images|new buildings?|deforestation)\b",
        r"\b(increase.*built|decrease.*vegetation|urban expansion|loss of|growth)\b",
    ]

    GROUNDING_PATTERNS = [
        r"\b(highlight|localize|locate|ground|find|box|outline|detect|where is|where are|show me the)\b",
        r"\b(bounding box|coordinates of|draw a box)\b",
    ]

    FUSION_PATTERNS = [
        r"\b(optical.*sar|sar.*optical|radar.*optical|multimodal|sentinel-1.*sentinel-2|risat.*cartosat|fusion|fuse)\b",
        r"\b(compare optical and sar|backscatter.*reflectance)\b",
    ]

    VQA_PATTERNS = [
        r"\b(what is|how many|is there|are there|can you see|what type of|describe|count|presence|identify)\b",
        r"\b(is this|what land cover|does this image have)\b",
    ]

    @classmethod
    def route_query(
        cls,
        query: str,
        has_paired_temporal_images: bool = False,
        has_sar_image: bool = False,
    ) -> Tuple[str, str, float]:
        """
        Determines the appropriate specialist task for a given user query.
        Returns:
            task: "temporal_change" | "grounding" | "optical_sar" | "vqa"
            matched_reason: Explanation of routing rule triggered
            confidence: Deterministic confidence score
        """
        q = query.lower().strip()

        # 1. Temporal Change Detection
        if has_paired_temporal_images or any(re.search(pat, q) for pat in cls.CHANGE_PATTERNS):
            return "temporal_change", "Temporal change keywords or paired before/after images detected.", 0.98

        # 2. Text-Guided Grounding & Localization
        if any(re.search(pat, q) for pat in cls.GROUNDING_PATTERNS):
            return "grounding", "Grounding / localization command keywords detected.", 0.95

        # 3. Optical-SAR Multimodal Fusion
        if has_sar_image or any(re.search(pat, q) for pat in cls.FUSION_PATTERNS):
            return "optical_sar", "Optical-SAR multimodal keywords or SAR input provided.", 0.96

        # 4. Remote-Sensing Visual Question Answering (Default)
        if any(re.search(pat, q) for pat in cls.VQA_PATTERNS) or q.endswith("?"):
            return "vqa", "Visual Question Answering pattern matched.", 0.92

        # Fallback to VQA for general queries
        return "vqa", "General scene understanding query defaulted to VQA.", 0.80
