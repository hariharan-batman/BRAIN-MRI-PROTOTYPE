from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import nibabel as nib
import pydicom
from PIL import Image

from utils.file_handler import get_file_type


def _format_shape(shape: tuple[int, ...]) -> str:
    if len(shape) >= 2:
        return f"{shape[1]} x {shape[0]}"
    return " x ".join(str(value) for value in shape)


def extract_scan_metadata(original_path: Path) -> dict[str, Any]:
    file_type = get_file_type(original_path.name) or "unknown"
    modified_at = datetime.fromtimestamp(
        original_path.stat().st_mtime, tz=timezone.utc
    ).isoformat()

    metadata: dict[str, Any] = {
        "filename": original_path.name,
        "file_type": file_type,
        "dimensions": "Unknown",
        "upload_timestamp": modified_at,
    }

    try:
        if file_type == "image":
            with Image.open(original_path) as image:
                width, height = image.size
            metadata["dimensions"] = f"{width} x {height}"
        elif file_type == "dicom":
            dataset = pydicom.dcmread(str(original_path), force=True)
            pixels = dataset.pixel_array
            metadata["dimensions"] = _format_shape(tuple(pixels.shape))
            metadata["patient_id"] = str(getattr(dataset, "PatientID", "N/A"))
            metadata["modality"] = str(getattr(dataset, "Modality", "Unknown"))
        elif file_type == "nifti":
            nifti_img = nib.load(str(original_path))
            metadata["dimensions"] = _format_shape(tuple(nifti_img.shape))
            metadata["voxel_shape"] = tuple(int(v) for v in nifti_img.shape)
    except Exception as exc:
        metadata["metadata_error"] = str(exc)

    return metadata
