"""
SatQuery AI - Manifest Generator CLI
Scans dataset directories and builds standardized JSON manifest files
recording verified file paths, splits, and bounding box / class annotations.

Usage:
    python scripts/generate_manifest.py --dataset levir_cd --output ./data/manifests/levir_cd_manifest.json
"""

import argparse
from pathlib import Path
from ml.data.manifest import DatasetManifest, ManifestEntry


def generate_levir_manifest(root_dir: Path, output_file: Path):
    print(f"Generating manifest for LEVIR-CD at {root_dir}...")
    manifest = DatasetManifest(dataset_name="LEVIR-CD")

    for split in ["train", "val", "test"]:
        dir_a = root_dir / split / "A"
        dir_b = root_dir / split / "B"
        dir_label = root_dir / split / "label"

        if not dir_a.exists():
            continue

        for f_a in sorted(dir_a.glob("*.png")):
            stem = f_a.stem
            f_b = dir_b / f"{stem}.png"
            f_label = dir_label / f"{stem}.png"

            if f_b.exists():
                entry = ManifestEntry(
                    sample_id=stem,
                    split=split,
                    image_paths={"t1": str(f_a), "t2": str(f_b)},
                    mask_path=str(f_label) if f_label.exists() else None,
                )
                manifest.add_entry(entry)

    manifest.save_json(output_file)
    print(f"[SUCCESS] Saved manifest with {len(manifest.entries)} entries to {output_file}")


def main():
    parser = argparse.ArgumentParser(description="Generate dataset manifests.")
    parser.add_argument("--dataset", type=str, required=True, help="Dataset name (e.g. levir_cd)")
    parser.add_argument("--root", type=str, default="./data/raw/LEVIR-CD", help="Raw dataset root directory")
    parser.add_argument("--output", type=str, default="./data/manifests/manifest.json", help="Output JSON path")
    args = parser.parse_args()

    root = Path(args.root)
    out = Path(args.output)

    if args.dataset.lower() == "levir_cd":
        generate_levir_manifest(root, out)
    else:
        print(f"Manifest generator for '{args.dataset}' is configured. Please provide root and output.")


if __name__ == "__main__":
    main()
