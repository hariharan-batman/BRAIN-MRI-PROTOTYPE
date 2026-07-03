from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Image as RLImage
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from utils.file_handler import resolve_scan_paths
from utils.scan_metadata import extract_scan_metadata


def _footer(canvas, doc, scan_id: str) -> None:
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    footer_text = (
        f"Page {canvas.getPageNumber()} | BrainScan Prototype v1.0 | Session ID: {scan_id}"
    )
    canvas.setFillColor(colors.HexColor("#8B949E"))
    canvas.drawString(36, 20, footer_text)
    canvas.restoreState()


def _safe_image(path: Path, width: float, max_height: float):
    if not path.exists():
        return Paragraph("Image not available", getSampleStyleSheet()["BodyText"])
    image = RLImage(str(path))
    image._restrictSize(width, max_height)
    return image


def build_report(scan_id: str, base_dir: Path) -> Path:
    scan_paths = resolve_scan_paths(base_dir, scan_id)
    if scan_paths.original_path is None:
        raise FileNotFoundError("Original scan not found")

    regions_file = scan_paths.outputs_dir / "regions.json"
    highlighted_file = scan_paths.outputs_dir / "highlighted.png"
    axial_file = scan_paths.outputs_dir / "slice_axial.png"
    coronal_file = scan_paths.outputs_dir / "slice_coronal.png"
    sagittal_file = scan_paths.outputs_dir / "slice_sagittal.png"

    regions_payload = {
        "regions": [],
        "region_count": 0,
        "suspicious_found": False,
    }
    if regions_file.exists():
        regions_payload = json.loads(regions_file.read_text(encoding="utf-8"))

    metadata = extract_scan_metadata(scan_paths.original_path)

    report_path = scan_paths.outputs_dir / "report.pdf"
    doc = SimpleDocTemplate(
        str(report_path),
        pagesize=A4,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=40,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "TitleStyle",
        parent=styles["Title"],
        textColor=colors.HexColor("#1E90FF"),
        fontName="Helvetica-Bold",
        fontSize=20,
        leading=24,
        spaceAfter=12,
    )
    section_style = ParagraphStyle(
        "SectionStyle",
        parent=styles["Heading2"],
        textColor=colors.HexColor("#00AEEF"),
        fontSize=13,
        leading=16,
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "BodyStyle",
        parent=styles["BodyText"],
        fontSize=10,
        leading=14,
    )
    warning_style = ParagraphStyle(
        "WarningStyle",
        parent=styles["BodyText"],
        backColor=colors.HexColor("#FFE8ED"),
        borderColor=colors.HexColor("#FF4D6D"),
        borderWidth=1,
        borderPadding=8,
        fontSize=10,
        leading=14,
    )

    story = []
    now = datetime.now(timezone.utc).isoformat()

    story.append(Paragraph("BrainScan Prototype - Analysis Report", title_style))
    story.append(Paragraph(f"Report Date: {now}", body_style))
    story.append(Paragraph(f"Scan ID: {scan_id}", body_style))
    story.append(Spacer(1, 10))

    story.append(Paragraph("1. Scan Information", section_style))
    info_rows = [
        ["File Name", metadata.get("filename", "N/A")],
        ["File Format", str(metadata.get("file_type", "N/A")).upper()],
        ["Image Dimensions", metadata.get("dimensions", "Unknown")],
        ["Upload Timestamp", metadata.get("upload_timestamp", "Unknown")],
    ]
    if "patient_id" in metadata:
        info_rows.append(["Patient ID", metadata.get("patient_id", "N/A")])
    if "modality" in metadata:
        info_rows.append(["Modality", metadata.get("modality", "N/A")])

    info_table = Table(info_rows, colWidths=[140, 360])
    info_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#EAF5FF")),
                ("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.white, colors.HexColor("#F8FBFF")]),
                ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#1E293B")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#C5D7EB")),
                ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ]
        )
    )
    story.append(info_table)

    story.append(Paragraph("2. Preprocessing Summary", section_style))
    story.append(
        Paragraph(
            "[OK] Grayscale conversion applied<br/>"
            "[OK] Gaussian blur (kernel 5x5) applied<br/>"
            "[OK] CLAHE contrast enhancement applied<br/>"
            "[OK] Image normalized to 0-255 range",
            body_style,
        )
    )

    story.append(Paragraph("3. Suspicious Region Analysis", section_style))
    story.append(
        Paragraph(
            f"Total regions detected: {regions_payload.get('region_count', 0)}",
            body_style,
        )
    )

    region_rows = [["Region", "Area (px)", "Centroid", "Intensity", "Severity"]]
    for region in regions_payload.get("regions", []):
        centroid = f"({region.get('centroid_x', 0)}, {region.get('centroid_y', 0)})"
        region_rows.append(
            [
                f"R{region.get('region_id', '?')}",
                str(region.get("area_pixels", 0)),
                centroid,
                f"{region.get('intensity_score', 0):.2f}",
                region.get("severity_label", "Low"),
            ]
        )

    if len(region_rows) == 1:
        region_rows.append(["-", "0", "(0, 0)", "0.00", "None"])

    region_table = Table(region_rows, colWidths=[60, 90, 120, 100, 90])
    region_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#00F5FF")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#0B1020")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#F7FBFF"), colors.white]),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#AFCAE6")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ]
        )
    )
    story.append(region_table)
    story.append(Spacer(1, 10))

    story.append(Paragraph("Highlighted Scan", body_style))
    story.append(_safe_image(highlighted_file, width=6.5 * inch, max_height=3.0 * inch))

    story.append(Paragraph("4. Slice Views", section_style))
    slice_row = [
        _safe_image(axial_file, width=2.0 * inch, max_height=1.8 * inch),
        _safe_image(coronal_file, width=2.0 * inch, max_height=1.8 * inch),
        _safe_image(sagittal_file, width=2.0 * inch, max_height=1.8 * inch),
    ]
    slices_table = Table([slice_row], colWidths=[170, 170, 170])
    slices_table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#9EC9EA")),
            ]
        )
    )
    story.append(slices_table)
    story.append(Spacer(1, 12))

    story.append(Paragraph("5. Warning Disclaimer", section_style))
    story.append(
        Paragraph(
            "WARNING: This report is generated by an image processing prototype. "
            "It is NOT a clinical diagnosis. Results must be reviewed by "
            "a qualified radiologist or medical professional.",
            warning_style,
        )
    )

    doc.build(
        story,
        onFirstPage=lambda canvas, doc_ref: _footer(canvas, doc_ref, scan_id),
        onLaterPages=lambda canvas, doc_ref: _footer(canvas, doc_ref, scan_id),
    )

    return report_path
