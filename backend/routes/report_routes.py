from __future__ import annotations

from pathlib import Path

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import FileResponse

router = APIRouter(tags=["report"])
BASE_DIR = Path(__file__).resolve().parent.parent


@router.get("/report/{scan_id}")
def download_report(scan_id: str):
    report_path = BASE_DIR / "outputs" / scan_id / "report.pdf"
    if not report_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found. Process scan first.",
        )

    return FileResponse(
        path=str(report_path),
        media_type="application/pdf",
        filename=f"brainscan_report_{scan_id}.pdf",
    )
