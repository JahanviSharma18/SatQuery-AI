"""
SatQuery AI - Dataset Inspection CLI Utility
Inspects satellite raster directories, detects bands, CRS, pixel size, and sample integrity.

Usage:
    python scripts/inspect_dataset.py --path ./data/raw/LEVIR-CD --max-samples 5
"""

import argparse
from pathlib import Path
from ml.data.raster_loader import RasterLoader


def main():
    parser = argparse.ArgumentParser(description="Inspect satellite dataset folder and raster metadata.")
    parser.add_argument("--path", type=str, required=True, help="Path to directory or raster file to inspect.")
    parser.add_argument("--max-samples", type=int, default=5, help="Number of sample files to inspect.")
    args = parser.parse_args()

    target = Path(args.path)
    if not target.exists():
        print(f"[ERROR] Target path does not exist: {target}")
        return

    loader = RasterLoader()

    if target.is_file():
        files = [target]
    else:
        exts = ["*.tif", "*.tiff", "*.png", "*.jpg"]
        files = []
        for ext in exts:
            files.extend(list(target.rglob(ext)))

    print(f"============================================================")
    print(f"SatQuery AI - Dataset Inspection: {target}")
    print(f"Total matching raster files found: {len(files)}")
    print(f"============================================================")

    for i, f in enumerate(files[:args.max_samples]):
        print(f"\n--- Sample {i + 1}: {f.name} ---")
        try:
            arr, meta = loader.read(f)
            print(f"  Shape (C, H, W): {arr.shape}")
            print(f"  Data Type      : {arr.dtype} (Original: {meta.dtype})")
            print(f"  CRS            : {meta.crs}")
            print(f"  Pixel Size     : {meta.pixel_size}")
            print(f"  NoData Value   : {meta.nodata}")
            print(f"  Value Range    : [{arr.min():.2f}, {arr.max():.2f}]")
        except Exception as e:
            print(f"  [ERROR] Failed to read {f}: {e}")

    print("\nInspection complete.")


if __name__ == "__main__":
    main()
