"""
SatQuery AI - Configuration Manager
Handles YAML configuration loading, environment overrides, and nested dot-dict access.
"""

import os
import re
from pathlib import Path
from typing import Any, Dict, Optional, Union
import yaml

from ml.common.exceptions import ConfigurationError


class ConfigDict(dict):
    """Dictionary subclass that enables attribute-style dot access to nested keys."""

    def __init__(self, *args, **kwargs):
        super(ConfigDict, self).__init__(*args, **kwargs)
        for k, v in self.items():
            if isinstance(v, dict):
                self[k] = ConfigDict(v)
            elif isinstance(v, list):
                self[k] = [ConfigDict(item) if isinstance(item, dict) else item for item in v]

    def __getattr__(self, key: str) -> Any:
        try:
            return self[key]
        except KeyError:
            raise AttributeError(f"Configuration key '{key}' not found.")

    def __setattr__(self, key: str, value: Any) -> None:
        self[key] = ConfigDict(value) if isinstance(value, dict) else value

    def to_dict(self) -> Dict[str, Any]:
        """Convert back to standard Python dict."""
        res = {}
        for k, v in self.items():
            if isinstance(v, ConfigDict):
                res[k] = v.to_dict()
            elif isinstance(v, list):
                res[k] = [item.to_dict() if isinstance(item, ConfigDict) else item for item in v]
            else:
                res[k] = v
        return res


def _resolve_env_vars(data: Any) -> Any:
    """Recursively resolves ${VAR:default} or $VAR environment variables in strings."""
    if isinstance(data, dict):
        return {k: _resolve_env_vars(v) for k, v in data.items()}
    elif isinstance(data, list):
        return [_resolve_env_vars(item) for item in data]
    elif isinstance(data, str):
        pattern = re.compile(r"\$\{([^}^{]+)\}")
        matches = pattern.findall(data)
        for match in matches:
            if ":" in match:
                var_name, default_val = match.split(":", 1)
            else:
                var_name, default_val = match, ""
            env_val = os.environ.get(var_name, default_val)
            data = data.replace(f"${{{match}}}", env_val)
        return data
    return data


def load_yaml(path: Union[str, Path]) -> ConfigDict:
    """Loads a YAML file and returns a ConfigDict with resolved env variables."""
    file_path = Path(path)
    if not file_path.exists():
        raise ConfigurationError(f"Configuration file not found: {file_path}")

    try:
        with open(file_path, "r", encoding="utf-8") as f:
            raw_data = yaml.safe_load(f) or {}
    except Exception as e:
        raise ConfigurationError(f"Error parsing YAML file {file_path}: {e}")

    resolved_data = _resolve_env_vars(raw_data)
    return ConfigDict(resolved_data)


def load_config(config_path: Optional[Union[str, Path]] = None) -> ConfigDict:
    """Loads central system config (default: config/config.yaml)."""
    default_path = Path(__file__).resolve().parents[2] / "config" / "config.yaml"
    target_path = Path(config_path) if config_path else default_path
    cfg = load_yaml(target_path)
    # Allow environment override for device
    if "DEVICE" in os.environ and "hardware" in cfg:
        cfg.hardware.device = os.environ["DEVICE"]
    if "DATA_ROOT" in os.environ and "paths" in cfg:
        cfg.paths.data_root = os.environ["DATA_ROOT"]
    return cfg


def load_model_config(config_path: Optional[Union[str, Path]] = None) -> ConfigDict:
    """Loads model configurations (default: config/model_config.yaml)."""
    default_path = Path(__file__).resolve().parents[2] / "config" / "model_config.yaml"
    target_path = Path(config_path) if config_path else default_path
    return load_yaml(target_path)


def load_dataset_config(config_path: Optional[Union[str, Path]] = None) -> ConfigDict:
    """Loads dataset configurations (default: config/dataset_config.yaml)."""
    default_path = Path(__file__).resolve().parents[2] / "config" / "dataset_config.yaml"
    target_path = Path(config_path) if config_path else default_path
    return load_yaml(target_path)


def get_combined_config(
    system_cfg_path: Optional[Union[str, Path]] = None,
    model_cfg_path: Optional[Union[str, Path]] = None,
    dataset_cfg_path: Optional[Union[str, Path]] = None,
) -> ConfigDict:
    """Returns a unified ConfigDict containing system, models, and datasets."""
    sys_cfg = load_config(system_cfg_path)
    model_cfg = load_model_config(model_cfg_path)
    dataset_cfg = load_dataset_config(dataset_cfg_path)

    combined = ConfigDict({
        "system": sys_cfg.get("system", {}),
        "paths": sys_cfg.get("paths", {}),
        "hardware": sys_cfg.get("hardware", {}),
        "training": sys_cfg.get("training", {}),
        "logging": sys_cfg.get("logging", {}),
        "models": model_cfg,
        "datasets": dataset_cfg,
    })
    return combined
