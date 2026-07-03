from __future__ import annotations

import json
from pathlib import Path

import cv2
import numpy as np

from utils.file_handler import resolve_scan_paths


CYAN = (255, 245, 0)
DANGER_RED = (109, 77, 255)
WHITE = (255, 255, 255)


def draw_highlights(scan_id: str, base_dir: Path) -> Path:
    scan_paths = resolve_scan_paths(base_dir, scan_id)
    preprocessed_path = scan_paths.outputs_dir / "preprocessed.png"
    regions_path = scan_paths.outputs_dir / "regions.json"

    if not preprocessed_path.exists():
        raise FileNotFoundError("Preprocessed image not found")
    if not regions_path.exists():
        raise FileNotFoundError("Region JSON not found")

    gray = cv2.imread(str(preprocessed_path), cv2.IMREAD_GRAYSCALE)
    if gray is None:
        raise ValueError("Unable to load preprocessed image")

    highlighted = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)

    regions_payload = json.loads(regions_path.read_text(encoding="utf-8"))
    regions = regions_payload.get("regions", [])

    for region in regions:
        contour_points = region.get("contour_points", [])
        if contour_points:
            contour = np.array(contour_points, dtype=np.int32).reshape((-1, 1, 2))
            cv2.drawContours(highlighted, [contour], -1, CYAN, 2)

        box = region.get("bounding_box", {})
        x, y, w, h = box.get("x", 0), box.get("y", 0), box.get("w", 0), box.get("h", 0)
        cv2.rectangle(highlighted, (x, y), (x + w, y + h), DANGER_RED, 2)

        label = f"R{region.get('region_id', '?')}"
        cv2.putText(
            highlighted,
            label,
            (x, max(18, y - 8)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.6,
            WHITE,
            2,
            cv2.LINE_AA,
        )

    h, _ = highlighted.shape[:2]
    watermark = f"Scan ID: {scan_id}"
    cv2.putText(
        highlighted,
        watermark,
        (12, h - 12),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.45,
        WHITE,
        1,
        cv2.LINE_AA,
    )

    output_path = scan_paths.outputs_dir / "highlighted.png"
    cv2.imwrite(str(output_path), highlighted)
    return output_path
