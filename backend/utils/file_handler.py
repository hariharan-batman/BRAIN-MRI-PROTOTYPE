from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Optional

import numpy as np

MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024

ALLOWED_EXTENSIONS = {
    ".png": "image",
    ".jpg": "image",
    ".jpeg": "image",
    ".dcm": "dicom",
    ".nii": "nifti",
    ".nii.gz": "nifti",
}


@dataclass
class ScanPaths:
    scan_id: str
    uploads_dir: Path
    outputs_dir: Path
    original_path: Optional[Path]


def detect_extension(filename: str) -> str:
    lower_name = filename.lower()
    if lower_name.endswith(".nii.gz"):
        return ".nii.gz"
    return Path(lower_name).suffix


def get_file_type(filename: str) -> Optional[str]:
    extension = detect_extension(filename)
    return ALLOWED_EXTENSIONS.get(extension)


def is_supported_file(filename: str) -> bool:
    return get_file_type(filename) is not None


def create_scan_dirs(base_dir: Path, scan_id: str) -> tuple[Path, Path]:
    uploads_dir = base_dir / "uploads" / scan_id
    outputs_dir = base_dir / "outputs" / scan_id
    uploads_dir.mkdir(parents=True, exist_ok=True)
    outputs_dir.mkdir(parents=True, exist_ok=True)
    return uploads_dir, outputs_dir


def get_original_file_path(uploads_dir: Path) -> Optional[Path]:
    if not uploads_dir.exists():
        return None

    candidates = sorted(
        [
            path
            for path in uploads_dir.iterdir()
            if path.is_file() and path.name.startswith("original") and path.name != "original_preview.png"
        ]
    )
    return candidates[0] if candidates else None


def resolve_scan_paths(base_dir: Path, scan_id: str) -> ScanPaths:
    uploads_dir = base_dir / "uploads" / scan_id
    outputs_dir = base_dir / "outputs" / scan_id
    original_path = get_original_file_path(uploads_dir)
    return ScanPaths(
        scan_id=scan_id,
        uploads_dir=uploads_dir,
        outputs_dir=outputs_dir,
        original_path=original_path,
    )


def normalize_image_to_uint8(image_array: np.ndarray) -> np.ndarray:
    array = np.asarray(image_array, dtype=np.float32)
    if array.size == 0:
        raise ValueError("Input image array is empty")

    array = np.nan_to_num(array, nan=0.0, posinf=0.0, neginf=0.0)
    min_val = float(array.min())
    max_val = float(array.max())

    if max_val <= min_val:
        return np.zeros_like(array, dtype=np.uint8)

    normalized = ((array - min_val) / (max_val - min_val)) * 255.0
    return normalized.astype(np.uint8)
