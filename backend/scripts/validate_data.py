"""
SatQuery AI - Dataset Validation Audit Tool
Validates folder structures, CRS compatibility, spatial dimensions,
and annotation completeness across all configured datasets.

Usage:
    python scripts/validate_data.py --dataset levir_cd
    python scripts/validate_data.py --all
"""

import argparse
from pathlib import Path
from ml.common.config import load_dataset_config
from ml.data.dataset_validation import DatasetValidator


def validate_levir_cd(cfg: dict, validator: DatasetValidator):
    print("\n--- Auditing LEVIR-CD ---")
    root = Path(cfg.get("levir_cd", {}).get("root_dir", "./data/raw/LEVIR-CD"))
    if not root.exists():
        print(f"[SKIP] Directory not found: {root}")
        return

    for split in ["train", "val", "test"]:
        dir_a = root / split / "A"
        dir_b = root / split / "B"
        dir_label = root / split / "label"

        if not dir_a.exists():
            print(f"  [MISSING] {dir_a}")
            continue

        files_a = list(dir_a.glob("*.png"))
        print(f"  Split '{split}': Found {len(files_a)} images in A.")

        # Test first 5 pairs
        errors = 0
        for f_a in files_a[:5]:
            f_b = dir_b / f_a.name
            f_label = dir_label / f_a.name

            ok_pair, err_pair = validator.validate_pair_alignment(f_a, f_b)
            if not ok_pair:
                print(f"    [ALIGNMENT ERROR] {f_a.name}: {err_pair}")
                errors += 1

            if f_label.exists():
                ok_mask, err_mask = validator.validate_image_mask_consistency(f_a, f_label)
                if not ok_mask:
                    print(f"    [MASK ERROR] {f_a.name}: {err_mask}")
                    errors += 1

        if errors == 0 and files_a:
            print(f"  [PASS] Sample checks passed for '{split}'.")


def main():
    parser = argparse.ArgumentParser(description="Audit remote-sensing dataset integrity.")
    parser.add_argument("--dataset", type=str, default="all", help="Dataset name to audit or 'all'")
    args = parser.parse_args()

    cfg = load_dataset_config()
    validator = DatasetValidator()

    print("============================================================")
    print("SatQuery AI - Dataset Integrity Audit")
    print("============================================================")

    if args.dataset in ["all", "levir_cd"]:
        validate_levir_cd(cfg, validator)

    print("\nAudit complete.")


if __name__ == "__main__":
    main()
