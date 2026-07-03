from __future__ import annotations

import json
from pathlib import Path

from fastapi import APIRouter, HTTPException, status

from utils.file_handler import get_file_type, resolve_scan_paths
from utils.scan_metadata import extract_scan_metadata

router = APIRouter(tags=["results"])
BASE_DIR = Path(__file__).resolve().parent.parent


def _file_exists(path: Path) -> bool:
    return path.exists() and path.is_file()


@router.get("/results/{scan_id}")
def get_results(scan_id: str) -> dict:
    scan_paths = resolve_scan_paths(BASE_DIR, scan_id)
    if scan_paths.original_path is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan ID not found",
        )

    preprocessed_file = scan_paths.outputs_dir / "preprocessed.png"
    highlighted_file = scan_paths.outputs_dir / "highlighted.png"
    regions_file = scan_paths.outputs_dir / "regions.json"
    model_file = scan_paths.outputs_dir / "model.json"

    slice_files = {
        "axial": scan_paths.outputs_dir / "slice_axial.png",
        "coronal": scan_paths.outputs_dir / "slice_coronal.png",
        "sagittal": scan_paths.outputs_dir / "slice_sagittal.png",
    }

    if not _file_exists(preprocessed_file):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan has not been processed yet",
        )

    metadata = extract_scan_metadata(scan_paths.original_path)
    file_type = get_file_type(scan_paths.original_path.name)

    if file_type == "image":
        original_image_url = f"/uploads/{scan_id}/{scan_paths.original_path.name}"
    else:
        original_image_url = f"/outputs/{scan_id}/preprocessed.png"

    regions_payload = {"regions": [], "region_count": 0, "suspicious_found": False}
    if _file_exists(regions_file):
        regions_payload = json.loads(regions_file.read_text(encoding="utf-8"))

    model_payload = {
        "enabled": True,
        "mesh_type": "slice-volume-proxy",
        "note": "Slice-based 3D proxy from generated outputs. Not anatomically precise.",
    }
    if _file_exists(model_file):
        model_payload = json.loads(model_file.read_text(encoding="utf-8"))

    # Backward-compatible uplift for scans processed before 3D was enabled by default.
    model_payload["enabled"] = True
    model_payload["mesh_type"] = "slice-volume-proxy"
    model_payload.setdefault("note", "Slice-based 3D proxy from generated outputs. Not anatomically precise.")

    response = {
        "scan_id": scan_id,
        "original_image_url": original_image_url,
        "preprocessed_image_url": f"/outputs/{scan_id}/preprocessed.png",
        "highlighted_image_url": (
            f"/outputs/{scan_id}/highlighted.png" if _file_exists(highlighted_file) else None
        ),
        "slices": {
            key: f"/outputs/{scan_id}/{path.name}" if _file_exists(path) else None
            for key, path in slice_files.items()
        },
        "regions": regions_payload.get("regions", []),
        "suspicious_found": regions_payload.get("suspicious_found", False),
        "region_count": regions_payload.get("region_count", 0),
        "report_url": f"/outputs/{scan_id}/report.pdf",
        "file_type": file_type,
        "metadata": metadata,
        "three_d": model_payload,
    }

    return response
