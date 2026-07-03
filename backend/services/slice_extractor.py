from __future__ import annotations

from pathlib import Path

import cv2
import nibabel as nib
import numpy as np
import pydicom

from utils.file_handler import get_file_type, normalize_image_to_uint8, resolve_scan_paths


def _prepare_volume(array: np.ndarray) -> np.ndarray:
    volume = np.asarray(array)
    volume = np.squeeze(volume)

    while volume.ndim > 3:
        volume = volume[..., volume.shape[-1] // 2]
        volume = np.squeeze(volume)

    return volume


def _draw_label(image_2d: np.ndarray, label: str) -> np.ndarray:
    gray = normalize_image_to_uint8(image_2d)
    color = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)
    cv2.putText(
        color,
        label,
        (12, 28),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.7,
        (0, 245, 255),
        2,
        cv2.LINE_AA,
    )
    return color


def extract_slices(scan_id: str, base_dir: Path) -> dict[str, Path]:
    scan_paths = resolve_scan_paths(base_dir, scan_id)
    if scan_paths.original_path is None:
        raise FileNotFoundError("Original scan not found")

    file_type = get_file_type(scan_paths.original_path.name)
    preprocessed_path = scan_paths.outputs_dir / "preprocessed.png"
    preprocessed = cv2.imread(str(preprocessed_path), cv2.IMREAD_GRAYSCALE)
    if preprocessed is None:
        raise FileNotFoundError("Preprocessed image not found")

    axial_path = scan_paths.outputs_dir / "slice_axial.png"
    coronal_path = scan_paths.outputs_dir / "slice_coronal.png"
    sagittal_path = scan_paths.outputs_dir / "slice_sagittal.png"

    if file_type == "image":
        cv2.imwrite(str(axial_path), _draw_label(preprocessed, "Axial View"))
        cv2.imwrite(str(coronal_path), _draw_label(preprocessed, "Coronal View"))
        cv2.imwrite(str(sagittal_path), _draw_label(preprocessed, "Sagittal View"))
        return {"axial": axial_path, "coronal": coronal_path, "sagittal": sagittal_path}

    if file_type == "dicom":
        dataset = pydicom.dcmread(str(scan_paths.original_path), force=True)
        volume = _prepare_volume(dataset.pixel_array)
    elif file_type == "nifti":
        nifti_img = nib.load(str(scan_paths.original_path))
        volume = _prepare_volume(nifti_img.get_fdata())
    else:
        raise ValueError("Unsupported file type for slice extraction")

    if volume.ndim == 2:
        axial = coronal = sagittal = volume
    elif volume.ndim == 3:
        mid_x = volume.shape[0] // 2
        mid_y = volume.shape[1] // 2
        mid_z = volume.shape[2] // 2

        axial = volume[:, :, mid_z]
        coronal = volume[:, mid_y, :]
        sagittal = volume[mid_x, :, :]
    else:
        raise ValueError("Unable to derive slices from scan volume")

    cv2.imwrite(str(axial_path), _draw_label(axial, "Axial View"))
    cv2.imwrite(str(coronal_path), _draw_label(coronal, "Coronal View"))
    cv2.imwrite(str(sagittal_path), _draw_label(sagittal, "Sagittal View"))

    return {"axial": axial_path, "coronal": coronal_path, "sagittal": sagittal_path}
