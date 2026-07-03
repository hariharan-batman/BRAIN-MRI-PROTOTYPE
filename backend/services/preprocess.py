from __future__ import annotations

from pathlib import Path

import cv2
import nibabel as nib
import numpy as np
import pydicom
from PIL import Image

from utils.file_handler import get_file_type, normalize_image_to_uint8, resolve_scan_paths


def _load_image_file(file_path: Path) -> np.ndarray:
    with Image.open(file_path) as image:
        return np.array(image.convert("L"), dtype=np.uint8)


def _load_dicom_file(file_path: Path) -> np.ndarray:
    dataset = pydicom.dcmread(str(file_path), force=True)
    pixels = dataset.pixel_array
    array = np.asarray(pixels)
    if array.ndim >= 3:
        array = array[array.shape[0] // 2]
    return normalize_image_to_uint8(array)


def _load_nifti_file(file_path: Path) -> np.ndarray:
    nifti = nib.load(str(file_path))
    volume = np.asarray(nifti.get_fdata())

    if volume.ndim == 2:
        slice_2d = volume
    elif volume.ndim >= 3:
        mid_index = volume.shape[2] // 2
        slice_2d = volume[:, :, mid_index]
    else:
        raise ValueError("Unsupported NIfTI shape")

    return normalize_image_to_uint8(slice_2d)


def run_preprocessing(scan_id: str, base_dir: Path) -> Path:
    scan_paths = resolve_scan_paths(base_dir, scan_id)
    if scan_paths.original_path is None:
        raise FileNotFoundError("Original scan not found")

    file_type = get_file_type(scan_paths.original_path.name)
    if file_type == "image":
        gray_image = _load_image_file(scan_paths.original_path)
    elif file_type == "dicom":
        gray_image = _load_dicom_file(scan_paths.original_path)
    elif file_type == "nifti":
        gray_image = _load_nifti_file(scan_paths.original_path)
    else:
        raise ValueError("Unsupported file type")

    blurred = cv2.GaussianBlur(gray_image, (5, 5), 0)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(blurred)

    output_path = scan_paths.outputs_dir / "preprocessed.png"
    scan_paths.outputs_dir.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(output_path), enhanced)
    return output_path
