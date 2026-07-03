from __future__ import annotations

import json
from pathlib import Path

from utils.file_handler import get_file_type, resolve_scan_paths


def generate_3d_metadata(scan_id: str, base_dir: Path) -> dict:
    scan_paths = resolve_scan_paths(base_dir, scan_id)
    if scan_paths.original_path is None:
        raise FileNotFoundError("Original scan not found")

    file_type = get_file_type(scan_paths.original_path.name)

    metadata = {
        "scan_id": scan_id,
        "source_type": file_type or "unknown",
        "enabled": True,
        "mesh_type": "slice-volume-proxy",
        "note": "Slice-based 3D proxy from generated outputs. Not anatomically precise.",
    }

    output_path = scan_paths.outputs_dir / "model.json"
    output_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    return metadata
