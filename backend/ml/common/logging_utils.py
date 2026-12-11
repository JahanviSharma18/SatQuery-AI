"""
SatQuery AI - Logging Utilities
Provides structured logging to console and file with optional Rich formatting.
"""

import os
import sys
import logging
from pathlib import Path
from typing import Optional


def setup_logger(
    name: str = "satquery",
    level: str = "INFO",
    log_file: Optional[str] = None,
    rich_logging: bool = True,
) -> logging.Logger:
    """Configures and returns a logger instance for SatQuery AI."""
    logger = logging.getLogger(name)
    numeric_level = getattr(logging, level.upper(), logging.INFO)
    logger.setLevel(numeric_level)

    # Avoid duplicate handlers if already initialized
    if logger.handlers:
        return logger

    # Console Handler
    use_rich = False
    if rich_logging:
        try:
            from rich.logging import RichHandler
            console_handler = RichHandler(
                rich_tracebacks=True,
                show_time=True,
                show_path=False,
                markup=True,
            )
            use_rich = True
        except ImportError:
            use_rich = False

    if not use_rich:
        console_handler = logging.StreamHandler(sys.stdout)
        fmt = logging.Formatter(
            fmt="%(asctime)s [%(levelname)s] [%(name)s]: %(message)s",
            datefmt="%Y-%m-%d %H:%M:%S",
        )
        console_handler.setFormatter(fmt)

    console_handler.setLevel(numeric_level)
    logger.addHandler(console_handler)

    # File Handler
    if log_file:
        log_path = Path(log_file)
        log_path.parent.mkdir(parents=True, exist_ok=True)
        file_handler = logging.FileHandler(str(log_path), encoding="utf-8")
        file_fmt = logging.Formatter(
            fmt="%(asctime)s [%(levelname)s] [%(name)s:%(filename)s:%(lineno)d]: %(message)s",
            datefmt="%Y-%m-%d %H:%M:%S",
        )
        file_handler.setFormatter(file_fmt)
        file_handler.setLevel(numeric_level)
        logger.addHandler(file_handler)

    return logger
