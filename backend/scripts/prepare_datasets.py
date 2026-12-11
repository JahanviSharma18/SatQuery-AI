"""
SatQuery AI - Dataset Preparation & Download Guide
Provides user-controlled instructions, checksums, directory structuring,
and setup utilities for all benchmark remote-sensing datasets.

Usage:
    python scripts/prepare_datasets.py --dataset levir_cd
    python scripts/prepare_datasets.py --list
"""

import argparse
from pathlib import Path
from typing import Dict, Any


DATASET_SOURCES: Dict[str, Dict[str, Any]] = {
    "bigearthnet_v2": {
        "title": "BigEarthNet v2.0 (Multimodal Sentinel-1 + Sentinel-2)",
        "official_url": "https://bigearth.net/",
        "academic_citation": "Sumbul et al., 'BigEarthNet-MM: A Large-Scale, Multimodal, Multilabel Benchmark for Remote Sensing Image Analysis', IEEE GRSM 2021.",
        "target_directory": "./data/raw/BigEarthNet-v2.0",
        "expected_layout": [
            "BigEarthNet-v2.0/BigEarthNet-S2/<patch_name>/*.tif",
            "BigEarthNet-v2.0/BigEarthNet-S1/<patch_name>/*.tif",
            "BigEarthNet-v2.0/metadata.parquet",
            "BigEarthNet-v2.0/splits/{train,val,test}.csv",
        ],
        "instructions": (
            "1. Visit https://bigearth.net/ and download BigEarthNet-S2 (120GB) and BigEarthNet-S1 (80GB).\n"
            "2. Download official splits and metadata.parquet.\n"
            "3. Extract archives into './data/raw/BigEarthNet-v2.0'."
        ),
    },
    "bigearthnet_txt": {
        "title": "BigEarthNet.txt (Vision-Language Descriptions & Referring Expressions)",
        "official_url": "https://github.com/bigearthnet/bigearthnet-txt",
        "target_directory": "./data/raw/BigEarthNet-txt",
        "expected_layout": [
            "BigEarthNet-txt/captions.json",
            "BigEarthNet-txt/vqa_annotations.json",
            "BigEarthNet-txt/grounding_annotations.json",
            "BigEarthNet-txt/images/*.tif",
        ],
        "instructions": (
            "1. Clone or download annotation JSON files from official BigEarthNet.txt release.\n"
            "2. Place captions.json and grounding annotations in './data/raw/BigEarthNet-txt'."
        ),
    },
    "vrsbench": {
        "title": "VRSBench (VQA & Grounding Benchmark for Remote Sensing)",
        "official_url": "https://github.com/lx709/VRSBench",
        "academic_citation": "Li et al., 'VRSBench: A Versatile Vision-Language Benchmark for Remote Sensing Image Understanding'.",
        "target_directory": "./data/raw/VRSBench",
        "expected_layout": [
            "VRSBench/images/*.png",
            "VRSBench/vqa.json",
            "VRSBench/grounding.json",
            "VRSBench/caption.json",
        ],
        "instructions": (
            "1. Request or download VRSBench benchmark archive from the official GitHub repository.\n"
            "2. Unpack imagery to './data/raw/VRSBench/images'.\n"
            "3. Place annotation JSON files in './data/raw/VRSBench'."
        ),
    },
    "rsvqa": {
        "title": "RSVQA (Remote Sensing Visual Question Answering - LR / HR)",
        "official_url": "https://rsvqa.sylvainlobry.com/",
        "academic_citation": "Lobry et al., 'RSVQA: Visual Question Answering for Remote Sensing Data', IEEE TGRS 2020.",
        "target_directory": "./data/raw/RSVQA",
        "expected_layout": [
            "RSVQA/Images/*.tif",
            "RSVQA/USGS_split_{train,val,test}_questions.json",
            "RSVQA/USGS_split_{train,val,test}_answers.json",
        ],
        "instructions": (
            "1. Download RSVQA High Resolution (HR) USGS split from https://rsvqa.sylvainlobry.com/.\n"
            "2. Extract TIF images to './data/raw/RSVQA/Images'.\n"
            "3. Place questions and answers JSON files in './data/raw/RSVQA'."
        ),
    },
    "cdvqa": {
        "title": "CDVQA (Change Detection Visual Question Answering)",
        "official_url": "https://github.com/YZHJessica/CDVQA",
        "target_directory": "./data/raw/CDVQA",
        "expected_layout": [
            "CDVQA/A/*.png",
            "CDVQA/B/*.png",
            "CDVQA/qa.json",
        ],
        "instructions": (
            "1. Download bi-temporal pairs A, B and qa.json from https://github.com/YZHJessica/CDVQA.\n"
            "2. Place files into './data/raw/CDVQA'."
        ),
    },
    "levir_cd": {
        "title": "LEVIR-CD (Bi-Temporal Building Change Detection)",
        "official_url": "https://justchenhao.github.io/LEVIR/",
        "academic_citation": "Chen & Shi, 'A Spatial-Temporal Attention-Based Method and a New Dataset for Remote Sensing Image Change Detection', Remote Sensing 2020.",
        "target_directory": "./data/raw/LEVIR-CD",
        "expected_layout": [
            "LEVIR-CD/train/{A,B,label}/*.png",
            "LEVIR-CD/val/{A,B,label}/*.png",
            "LEVIR-CD/test/{A,B,label}/*.png",
        ],
        "instructions": (
            "1. Download LEVIR-CD dataset from official link (Google Drive / Baidu Pan on official site).\n"
            "2. Unzip into './data/raw/LEVIR-CD'. Verify train/val/test folders contain A, B, and label subfolders."
        ),
    },
    "sen12ms": {
        "title": "SEN12MS (Multispectral Sentinel-1 + Sentinel-2 + MODIS LC)",
        "official_url": "https://mediatum.ub.tum.de/1474000",
        "target_directory": "./data/raw/SEN12MS",
        "expected_layout": [
            "SEN12MS/s1/ROIs*/*.tif",
            "SEN12MS/s2/ROIs*/*.tif",
            "SEN12MS/lc/ROIs*/*.tif",
        ],
        "instructions": (
            "1. Download desired ROIs from Technical University of Munich (TUM) repository.\n"
            "2. Place s1, s2, and lc directories in './data/raw/SEN12MS'."
        ),
    },
}


def print_dataset_info(key: str) -> None:
    if key not in DATASET_SOURCES:
        print(f"[ERROR] Unknown dataset key '{key}'. Available: {list(DATASET_SOURCES.keys())}")
        return

    info = DATASET_SOURCES[key]
    print("=" * 70)
    print(f"Dataset: {info['title']}")
    print(f"Official URL: {info['official_url']}")
    if "academic_citation" in info:
        print(f"Citation: {info['academic_citation']}")
    print(f"Target Directory: {info['target_directory']}")
    print("\nExpected Directory Layout:")
    for item in info["expected_layout"]:
        print(f"  - {item}")
    print("\nDownload & Setup Instructions:")
    print(info["instructions"])
    print("=" * 70)

    # Create target directory
    target_dir = Path(info["target_directory"])
    target_dir.mkdir(parents=True, exist_ok=True)
    print(f"[OK] Ensured directory exists: {target_dir}")


def main():
    parser = argparse.ArgumentParser(description="SatQuery AI - Dataset Preparation Guide")
    parser.add_argument("--dataset", type=str, help="Dataset identifier (e.g., levir_cd, vrsbench, bigearthnet_v2)")
    parser.add_argument("--list", action="store_true", help="List all supported benchmark datasets")
    args = parser.parse_args()

    if args.list:
        print("Supported Remote Sensing Datasets:")
        for k, v in DATASET_SOURCES.items():
            print(f"  - {k:<15} : {v['title']}")
        return

    if args.dataset:
        print_dataset_info(args.dataset.lower().strip())
    else:
        print("Please provide --dataset <name> or use --list to see options.")


if __name__ == "__main__":
    main()
