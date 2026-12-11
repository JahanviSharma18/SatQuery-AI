"""
Unit tests for Dataset adapters, registry, transforms, and collate functions.
"""

import numpy as np
import pytest
import torch

import ml.datasets
from ml.data.collate import (
    change_detection_collate_fn,
    grounding_collate_fn,
    multimodal_fusion_collate_fn,
    vqa_collate_fn,
)
from ml.data.dataset_registry import list_registered_datasets
from ml.data.dataset_validation import DatasetValidator
from ml.data.manifest import DatasetManifest, ManifestEntry
from ml.data.transforms import GeospatialTransform


def test_dataset_registry_contains_adapters():
    datasets = list_registered_datasets()
    assert "bigearthnet" in datasets
    assert "bigearthnet_txt" in datasets
    assert "vrsbench" in datasets
    assert "rsvqa" in datasets
    assert "cdvqa" in datasets
    assert "levir_cd" in datasets
    assert "sen12ms" in datasets


def test_manifest_lifecycle(tmp_path):
    manifest = DatasetManifest(dataset_name="TestDataset")
    manifest.add_entry(ManifestEntry(
        sample_id="sample_01",
        split="train",
        image_paths={"rgb": "fake_rgb.png"},
    ))
    manifest.add_entry(ManifestEntry(
        sample_id="sample_02",
        split="val",
        image_paths={"rgb": "fake_rgb_val.png"},
    ))

    # Test filtering
    train_manifest = manifest.filter_split("train")
    assert len(train_manifest.entries) == 1
    assert train_manifest.entries[0].sample_id == "sample_01"

    # Save & reload
    out_file = tmp_path / "test_manifest.json"
    manifest.save_json(out_file)
    loaded = DatasetManifest.load_json(out_file)
    assert len(loaded.entries) == 2


def test_bounding_box_validation():
    # Valid normalized boxes [x1, y1, x2, y2]
    valid_boxes = [[0.1, 0.2, 0.5, 0.6]]
    ok, err = DatasetValidator.validate_bounding_boxes(valid_boxes)
    assert ok is True

    # Degenerate box (x2 <= x1)
    invalid_boxes = [[0.5, 0.2, 0.1, 0.6]]
    ok, err = DatasetValidator.validate_bounding_boxes(invalid_boxes)
    assert ok is False

    # Out of range coordinate (e.g. unscaled [0, 100])
    unscaled_boxes = [[10.0, 20.0, 50.0, 60.0]]
    ok, err = DatasetValidator.validate_bounding_boxes(unscaled_boxes)
    assert ok is False


def test_geospatial_transform_synchronicity():
    transform = GeospatialTransform(target_size=(32, 32), is_train=True, hflip_prob=1.0)
    img_t1 = np.random.rand(3, 40, 40).astype(np.float32)
    img_t2 = np.random.rand(3, 40, 40).astype(np.float32)
    mask = np.ones((1, 40, 40), dtype=np.float32)

    res = transform(img_t1, mask=mask, paired_img=img_t2)
    assert res["image"].shape == (3, 32, 32)
    assert res["paired_image"].shape == (3, 32, 32)
    assert res["mask"].shape == (1, 32, 32)


def test_collate_functions():
    # 1. Change detection collate
    cd_batch = [
        {"image_t1": torch.randn(3, 32, 32), "image_t2": torch.randn(3, 32, 32), "mask": torch.ones(1, 32, 32), "sample_id": "1"},
        {"image_t1": torch.randn(3, 32, 32), "image_t2": torch.randn(3, 32, 32), "mask": torch.zeros(1, 32, 32), "sample_id": "2"},
    ]
    collated_cd = change_detection_collate_fn(cd_batch)
    assert collated_cd["image_t1"].shape == (2, 3, 32, 32)
    assert collated_cd["mask"].shape == (2, 1, 32, 32)

    # 2. Multimodal fusion collate
    fus_batch = [
        {"optical": torch.randn(3, 16, 16), "sar": torch.randn(2, 16, 16), "label": torch.zeros(19), "sample_id": "1"},
        {"optical": torch.randn(3, 16, 16), "sar": torch.randn(2, 16, 16), "label": torch.ones(19), "sample_id": "2"},
    ]
    collated_fus = multimodal_fusion_collate_fn(fus_batch)
    assert collated_fus["optical"].shape == (2, 3, 16, 16)
    assert collated_fus["sar"].shape == (2, 2, 16, 16)
    assert collated_fus["label"].shape == (2, 19)
