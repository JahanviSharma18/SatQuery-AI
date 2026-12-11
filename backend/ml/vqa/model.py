"""
SatQuery AI - Remote Sensing Visual Question Answering (VQA) Model
Supports pretrained Remote-Sensing Vision-Language Models (e.g., GeoChat / LLaVA)
with PEFT / LoRA / QLoRA 4-bit fine-tuning, alongside a lightweight RS-VQA fallback.
"""

from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union
import torch
import torch.nn as nn
import logging

try:
    from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
    from peft import LoraConfig, get_peft_model, TaskType, prepare_model_for_kbit_training
    HAS_VLM_DEPS = True
except ImportError:
    HAS_VLM_DEPS = False

from ml.common.exceptions import ModelLoadError

logger = logging.getLogger("satquery.vqa.model")


class LightweightRSVQAModel(nn.Module):
    """
    Lightweight, modular Vision-Language architecture for local development & fast testing.
    Combines a ResNet visual encoder, text embedding, and multimodal fusion decoder.
    """

    def __init__(
        self,
        vocab_size: int = 30522,
        embed_dim: int = 256,
        num_classes: int = 1000,
    ):
        super().__init__()
        import torchvision.models as models
        base_resnet = models.resnet18(weights=None)
        self.visual_encoder = nn.Sequential(*list(base_resnet.children())[:-1]) # Outputs (B, 512, 1, 1)
        self.visual_proj = nn.Linear(512, embed_dim)

        self.text_embedding = nn.Embedding(vocab_size, embed_dim)
        self.text_encoder = nn.GRU(embed_dim, embed_dim, batch_first=True)

        self.multimodal_fusion = nn.Sequential(
            nn.Linear(embed_dim * 2, embed_dim),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(embed_dim, vocab_size), # Generates token logits
        )

    def forward(
        self,
        images: torch.Tensor, # (B, 3, H, W)
        input_ids: torch.Tensor, # (B, SeqLen)
        attention_mask: Optional[torch.Tensor] = None,
    ) -> torch.Tensor:
        b = images.shape[0]
        vis_feat = self.visual_encoder(images).view(b, -1)
        vis_emb = self.visual_proj(vis_feat) # (B, embed_dim)

        text_emb = self.text_embedding(input_ids)
        _, h_n = self.text_encoder(text_emb)
        text_feat = h_n[-1] # (B, embed_dim)

        fused = torch.cat([vis_emb, text_feat], dim=1) # (B, 2*embed_dim)
        logits = self.multimodal_fusion(fused) # (B, vocab_size)
        return logits


class RemoteSensingVQAModel(nn.Module):
    """
    Production-grade VQA wrapper supporting GeoChat / LLaVA LoRA fine-tuning
    and lightweight fallback execution.
    """

    def __init__(
        self,
        model_name_or_path: str = "MBZUAI/geochat-7b",
        use_qlora: bool = True,
        lora_r: int = 16,
        lora_alpha: int = 32,
        lora_dropout: float = 0.05,
        target_modules: Optional[List[str]] = None,
        use_fallback: bool = False,
        vocab_size: int = 30522,
    ):
        super().__init__()
        self.model_name = model_name_or_path
        self.use_qlora = use_qlora
        self.is_vlm = False
        self.vlm = None

        if use_fallback or not HAS_VLM_DEPS:
            logger.info("Initializing Lightweight RS-VQA architecture.")
            self.model = LightweightRSVQAModel(vocab_size=vocab_size)
        else:
            try:
                self._init_pretrained_vlm(
                    model_path=model_name_or_path,
                    use_qlora=use_qlora,
                    lora_r=lora_r,
                    lora_alpha=lora_alpha,
                    lora_dropout=lora_dropout,
                    target_modules=target_modules or ["q_proj", "v_proj"],
                )
            except Exception as e:
                logger.warning(
                    f"Pretrained VLM '{model_name_or_path}' could not be loaded ({e}). "
                    "Falling back to LightweightRSVQAModel."
                )
                self.model = LightweightRSVQAModel(vocab_size=vocab_size)

    def _init_pretrained_vlm(
        self,
        model_path: str,
        use_qlora: bool,
        lora_r: int,
        lora_alpha: int,
        lora_dropout: float,
        target_modules: List[str],
    ) -> None:
        """Configures 4-bit QLoRA quantized VLM."""
        bnb_config = None
        if use_qlora and torch.cuda.is_available():
            bnb_config = BitsAndBytesConfig(
                load_in_4bit=True,
                bnb_4bit_quant_type="nf4",
                bnb_4bit_compute_dtype=torch.float16,
                bnb_4bit_use_double_quant=True,
            )

        logger.info(f"Loading VLM checkpoint from {model_path}...")
        self.vlm = AutoModelForCausalLM.from_pretrained(
            model_path,
            quantization_config=bnb_config,
            device_map="auto" if torch.cuda.is_available() else "cpu",
            trust_remote_code=True,
        )

        if use_qlora:
            self.vlm = prepare_model_for_kbit_training(self.vlm)

        peft_config = LoraConfig(
            task_type=TaskType.CAUSAL_LM,
            r=lora_r,
            lora_alpha=lora_alpha,
            lora_dropout=lora_dropout,
            target_modules=target_modules,
            bias="none",
        )
        self.vlm = get_peft_model(self.vlm, peft_config)
        self.is_vlm = True
        logger.info(f"LoRA fine-tuning configured on {model_path} with r={lora_r}.")

    def forward(
        self,
        images: torch.Tensor,
        input_ids: torch.Tensor,
        attention_mask: Optional[torch.Tensor] = None,
        labels: Optional[torch.Tensor] = None,
    ) -> Any:
        if self.is_vlm and self.vlm is not None:
            return self.vlm(input_ids=input_ids, attention_mask=attention_mask, labels=labels)
        else:
            return self.model(images=images, input_ids=input_ids, attention_mask=attention_mask)

    def save_peft_checkpoint(self, output_dir: Union[str, Path]) -> None:
        """Saves LoRA adapter weights."""
        out = Path(output_dir)
        out.mkdir(parents=True, exist_ok=True)
        if self.is_vlm and hasattr(self.vlm, "save_pretrained"):
            self.vlm.save_pretrained(str(out))
            logger.info(f"LoRA adapter weights saved to {out}")
        else:
            torch.save(self.model.state_dict(), out / "model.pt")
            logger.info(f"Model checkpoint saved to {out / 'model.pt'}")
