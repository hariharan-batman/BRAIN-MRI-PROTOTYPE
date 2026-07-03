from __future__ import annotations

from pathlib import Path
from uuid import uuid4

import aiofiles
from fastapi import APIRouter, File, HTTPException, UploadFile, status

from utils.file_handler import (
    MAX_FILE_SIZE_BYTES,
    create_scan_dirs,
    detect_extension,
    get_file_type,
    is_supported_file,
)

router = APIRouter(tags=["upload"])
BASE_DIR = Path(__file__).resolve().parent.parent


@router.post("/upload")
async def upload_scan(file: UploadFile = File(...)) -> dict:
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No file name provided",
        )

    if not is_supported_file(file.filename):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported format. Use PNG, JPG, DICOM, or NIfTI.",
        )

    extension = detect_extension(file.filename)
    scan_id = str(uuid4())
    uploads_dir, _ = create_scan_dirs(BASE_DIR, scan_id)
    destination = uploads_dir / f"original{extension}"

    size_bytes = 0
    chunk_size = 1024 * 1024

    try:
        async with aiofiles.open(destination, "wb") as out_file:
            while True:
                chunk = await file.read(chunk_size)
                if not chunk:
                    break
                size_bytes += len(chunk)
                if size_bytes > MAX_FILE_SIZE_BYTES:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="File too large. Maximum size is 100MB.",
                    )
                await out_file.write(chunk)
    except HTTPException:
        destination.unlink(missing_ok=True)
        raise
    except Exception as exc:
        destination.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to save file: {exc}",
        ) from exc
    finally:
        await file.close()

    return {
        "scan_id": scan_id,
        "filename": file.filename,
        "file_type": get_file_type(file.filename),
        "message": "Upload successful",
    }
