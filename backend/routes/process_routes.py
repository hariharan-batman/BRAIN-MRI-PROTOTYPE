from __future__ import annotations

from pathlib import Path

from fastapi import APIRouter, HTTPException, status

from services import detect_regions, generate_report, highlight, preprocess, reconstruct_3d, slice_extractor
from utils.file_handler import resolve_scan_paths

router = APIRouter(tags=["process"])
BASE_DIR = Path(__file__).resolve().parent.parent


@router.post("/process/{scan_id}")
def process_scan(scan_id: str) -> dict:
    scan_paths = resolve_scan_paths(BASE_DIR, scan_id)
    if scan_paths.original_path is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan ID not found",
        )

    processing_steps = []

    try:
        preprocess.run_preprocessing(scan_id, BASE_DIR)
        processing_steps.append("preprocessed")

        detection = detect_regions.detect(scan_id, BASE_DIR)
        processing_steps.append("detected")

        highlight.draw_highlights(scan_id, BASE_DIR)
        processing_steps.append("highlighted")

        slice_extractor.extract_slices(scan_id, BASE_DIR)
        processing_steps.append("slices_extracted")

        reconstruct_3d.generate_3d_metadata(scan_id, BASE_DIR)
        processing_steps.append("3d_preview_ready")

        generate_report.build_report(scan_id, BASE_DIR)
        processing_steps.append("report_generated")

        return {
            "scan_id": scan_id,
            "status": "completed",
            "suspicious_found": detection.get("suspicious_found", False),
            "region_count": detection.get("region_count", 0),
            "processing_steps": processing_steps,
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Processing failed: {exc}",
        ) from exc
