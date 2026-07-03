from __future__ import annotations

import json
from pathlib import Path

import cv2
import numpy as np

from utils.file_handler import resolve_scan_paths


MIN_REGION_AREA = 100
MAX_REGION_AREA = 50000


def _severity_from_intensity(score: float) -> str:
    if score > 0.85:
        return "High"
    if score >= 0.60:
        return "Moderate"
    return "Low"


def detect(scan_id: str, base_dir: Path) -> dict:
    scan_paths = resolve_scan_paths(base_dir, scan_id)
    preprocessed_path = scan_paths.outputs_dir / "preprocessed.png"
    if not preprocessed_path.exists():
        raise FileNotFoundError("Preprocessed image not found")

    gray = cv2.imread(str(preprocessed_path), cv2.IMREAD_GRAYSCALE)
    if gray is None:
        raise ValueError("Unable to load preprocessed image")

    _, binary = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

    kernel = np.ones((5, 5), np.uint8)
    opened = cv2.morphologyEx(binary, cv2.MORPH_OPEN, kernel)
    cleaned = cv2.morphologyEx(opened, cv2.MORPH_CLOSE, kernel)

    contours, _ = cv2.findContours(cleaned, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    regions = []
    image_height, image_width = gray.shape[:2]

    for contour in contours:
        area = float(cv2.contourArea(contour))
        if area < MIN_REGION_AREA or area > MAX_REGION_AREA:
            continue

        moments = cv2.moments(contour)
        if moments["m00"] == 0:
            continue

        centroid_x = int(moments["m10"] / moments["m00"])
        centroid_y = int(moments["m01"] / moments["m00"])

        region_mask = np.zeros_like(gray, dtype=np.uint8)
        cv2.drawContours(region_mask, [contour], -1, 255, thickness=-1)
        intensity_score = float(cv2.mean(gray, mask=region_mask)[0] / 255.0)

        x, y, w, h = cv2.boundingRect(contour)
        points = contour.reshape(-1, 2)
        contour_points = [[int(px), int(py)] for px, py in points.tolist()]

        regions.append(
            {
                "region_id": len(regions) + 1,
                "area_pixels": int(area),
                "centroid_x": centroid_x,
                "centroid_y": centroid_y,
                "intensity_score": round(intensity_score, 3),
                "severity_label": _severity_from_intensity(intensity_score),
                "bounding_box": {"x": x, "y": y, "w": w, "h": h},
                "contour_points": contour_points,
                "image_width": image_width,
                "image_height": image_height,
            }
        )

    result = {
        "scan_id": scan_id,
        "suspicious_found": len(regions) > 0,
        "region_count": len(regions),
        "regions": regions,
    }

    output_json = scan_paths.outputs_dir / "regions.json"
    output_json.parent.mkdir(parents=True, exist_ok=True)
    output_json.write_text(json.dumps(result, indent=2), encoding="utf-8")

    return result
