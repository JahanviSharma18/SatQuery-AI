"""
Unit tests for SatQuery AI central configuration system.
"""

import os
import pytest
from pathlib import Path

from ml.common.config import (
    ConfigDict,
    get_combined_config,
    load_config,
    load_dataset_config,
    load_model_config,
)
from ml.common.exceptions import ConfigurationError


def test_load_central_config():
    cfg = load_config()
    assert "system" in cfg
    assert "hardware" in cfg
    assert "paths" in cfg
    assert cfg.system.random_seed == 42
    assert isinstance(cfg.hardware.num_workers, int)


def test_config_dot_notation():
    data = {"model": {"backbone": "resnet18", "layers": [1, 2, 3]}}
    cd = ConfigDict(data)
    assert cd.model.backbone == "resnet18"
    assert cd.model.layers == [1, 2, 3]


def test_env_override(monkeypatch):
    monkeypatch.setenv("DEVICE", "cpu")
    cfg = load_config()
    assert cfg.hardware.device == "cpu"


def test_model_config_structure():
    m_cfg = load_model_config()
    assert "vqa" in m_cfg
    assert "grounding" in m_cfg
    assert "change_detection" in m_cfg
    assert "fusion" in m_cfg


def test_dataset_config_structure():
    d_cfg = load_dataset_config()
    assert "sensors" in d_cfg
    assert "levir_cd" in d_cfg
    assert "bigearthnet_v2" in d_cfg
    assert "vrsbench" in d_cfg


def test_combined_config():
    comb = get_combined_config()
    assert "models" in comb
    assert "datasets" in comb
    assert "hardware" in comb


def test_missing_config_raises_error():
    with pytest.raises(ConfigurationError):
        load_config(config_path="non_existent_config.yaml")
