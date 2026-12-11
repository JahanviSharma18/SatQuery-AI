"""
SatQuery AI - Custom Exceptions
Provides clean, structured exceptions for remote sensing ML workflows.
"""

class SatQueryError(Exception):
    """Base exception for all SatQuery AI errors."""
    pass

class ConfigurationError(SatQueryError):
    """Raised when configuration validation fails or a required key is missing."""
    pass

class DataValidationError(SatQueryError):
    """Raised when dataset files, annotations or structures fail validation."""
    pass

class RasterIOError(SatQueryError):
    """Raised when reading or processing geospatial raster files fails."""
    pass

class CRSIncompatibilityError(RasterIOError):
    """Raised when two paired rasters have non-matching Coordinate Reference Systems."""
    pass

class SpatialResolutionMismatchError(RasterIOError):
    """Raised when paired rasters have mismatched spatial resolution or bounding boxes."""
    pass

class BandMissingError(RasterIOError):
    """Raised when expected multispectral or SAR bands are missing from a raster file."""
    pass

class ModalityMissingError(SatQueryError):
    """Raised when a multimodal model requires an input modality that was not provided."""
    pass

class ModelLoadError(SatQueryError):
    """Raised when model weights or checkpoints cannot be loaded."""
    pass

class InferenceError(SatQueryError):
    """Raised when model inference fails due to shape, dtype, or forward pass issues."""
    pass
