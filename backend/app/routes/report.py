"""
============================================================
PhishNix Backend - Report Routes
============================================================
Handles report generation and download.
Supports PDF, CSV, and JSON report formats.

Endpoints:
    POST   /api/report      - Generate a new report
    GET    /api/report       - List all reports
    GET    /api/report/:id   - Download a report
    DELETE /api/report/:id   - Delete a report
"""

import os
import json
import csv
import io
from datetime import datetime, timezone, timedelta

from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.models.report import ReportModel
from app.models.scan import ScanModel
from app.utils.helpers import parse_pagination_args
from app.utils.decorators import require_json, handle_errors
from app.config import Config

report_bp = Blueprint("report", __name__)


@report_bp.route("", methods=["POST"])
@jwt_required()
@require_json
@handle_errors
def generate_report():
    """
    Generate a new report based on scan data.

    Request Body:
        type (str): 'weekly', 'monthly', or 'custom'
        format (str): 'pdf', 'csv', or 'json'
        start_date (str, optional): ISO date for custom range
        end_date (str, optional): ISO date for custom range

    Returns:
        201: Report generated with summary
        400: Invalid parameters
    """
    user_id = get_jwt_identity()
    data = request.get_json()

    report_type = data.get("type", "weekly")
    format_type = data.get("format", "pdf")

    if report_type not in ["weekly", "monthly", "custom"]:
        return jsonify({"success": False, "error": "Invalid report type"}), 400

    if format_type not in ["pdf", "csv", "json"]:
        return jsonify({"success": False, "error": "Invalid format"}), 400

    # Calculate date range
    now = datetime.now(timezone.utc)
    if report_type == "weekly":
        start_date = (now - timedelta(days=7)).isoformat()
        end_date = now.isoformat()
    elif report_type == "monthly":
        start_date = (now - timedelta(days=30)).isoformat()
        end_date = now.isoformat()
    else:
        start_date = data.get("start_date", (now - timedelta(days=7)).isoformat())
        end_date = data.get("end_date", now.isoformat())

    date_range = {"start": start_date, "end": end_date}

    # Fetch scan data for the report
    scans = ScanModel.get_history(
        user_id=user_id,
        page=1,
        per_page=10000,
        start_date=start_date,
        end_date=end_date
    )

    scan_items = scans.get("items", [])
    stats = ScanModel.get_stats(user_id)

    # Generate summary
    summary = {
        "total_scans": len(scan_items),
        "total_safe": sum(1 for s in scan_items if s["status"] == "safe"),
        "total_suspicious": sum(1 for s in scan_items if s["status"] == "suspicious"),
        "total_phishing": sum(1 for s in scan_items if s["status"] == "phishing"),
        "avg_score": round(sum(s["score"] for s in scan_items) / max(len(scan_items), 1), 1),
        "date_range": date_range,
        "generated_at": now.isoformat()
    }

    # Generate the report file
    reports_dir = Config.REPORTS_DIR
    os.makedirs(reports_dir, exist_ok=True)

    timestamp = now.strftime("%Y%m%d_%H%M%S")
    file_name = f"phishnix_report_{report_type}_{timestamp}.{format_type}"
    file_path = os.path.join(reports_dir, file_name)

    if format_type == "json":
        _generate_json_report(file_path, scan_items, summary)
    elif format_type == "csv":
        _generate_csv_report(file_path, scan_items, summary)
    elif format_type == "pdf":
        _generate_pdf_report(file_path, scan_items, summary)

    # Save report record to database
    report = ReportModel.create_report(
        user_id=user_id,
        report_type=report_type,
        date_range=date_range,
        format_type=format_type,
        file_path=file_path,
        summary=summary
    )

    return jsonify({
        "success": True,
        "message": "Report generated successfully",
        "report": report
    }), 201


@report_bp.route("", methods=["GET"])
@jwt_required()
@handle_errors
def list_reports():
    """
    List all generated reports for the user.

    Query Parameters:
        page (int): Page number
        per_page (int): Items per page

    Returns:
        200: Paginated list of reports
    """
    user_id = get_jwt_identity()
    pagination = parse_pagination_args(request.args)

    result = ReportModel.get_reports(
        user_id=user_id,
        page=pagination["page"],
        per_page=pagination["per_page"]
    )

    return jsonify({
        "success": True,
        **result
    }), 200


@report_bp.route("/<report_id>", methods=["GET"])
@jwt_required()
@handle_errors
def download_report(report_id):
    """
    Download a generated report file.

    Path Parameters:
        report_id (str): Report ID

    Returns:
        200: Report file download
        404: Report not found
    """
    user_id = get_jwt_identity()
    report = ReportModel.get_by_id(report_id, user_id)

    if not report:
        return jsonify({"success": False, "error": "Report not found"}), 404

    file_path = report.get("file_path", "")

    if not os.path.exists(file_path):
        return jsonify({"success": False, "error": "Report file not found on server"}), 404

    # Determine MIME type
    mime_types = {
        "pdf": "application/pdf",
        "csv": "text/csv",
        "json": "application/json"
    }
    mime_type = mime_types.get(report.get("format", ""), "application/octet-stream")

    return send_file(
        file_path,
        mimetype=mime_type,
        as_attachment=True,
        download_name=report.get("file_name", "report")
    )


@report_bp.route("/<report_id>", methods=["DELETE"])
@jwt_required()
@handle_errors
def delete_report(report_id):
    """
    Delete a report and its file.

    Path Parameters:
        report_id (str): Report ID

    Returns:
        200: Report deleted
        404: Report not found
    """
    user_id = get_jwt_identity()
    report = ReportModel.get_by_id(report_id, user_id)

    if not report:
        return jsonify({"success": False, "error": "Report not found"}), 404

    # Delete the file if it exists
    file_path = report.get("file_path", "")
    if file_path and os.path.exists(file_path):
        try:
            os.remove(file_path)
        except OSError:
            pass

    # Delete the database record
    ReportModel.delete_report(report_id, user_id)

    return jsonify({
        "success": True,
        "message": "Report deleted successfully"
    }), 200


def _generate_json_report(file_path, scans, summary):
    """Generate a JSON format report file."""
    report_data = {
        "report_title": "PhishNix Security Report",
        "summary": summary,
        "scans": scans
    }

    with open(file_path, "w", encoding="utf-8") as f:
        json.dump(report_data, f, indent=2, default=str)


def _generate_csv_report(file_path, scans, summary):
    """Generate a CSV format report file."""
    with open(file_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)

        # Header row
        writer.writerow([
            "Timestamp", "URL", "Score", "Status",
            "Confidence", "Source", "Reasons"
        ])

        # Data rows
        for scan in scans:
            writer.writerow([
                scan.get("timestamp", ""),
                scan.get("url", ""),
                scan.get("score", 0),
                scan.get("status", ""),
                scan.get("confidence", 0),
                scan.get("source", ""),
                "; ".join(scan.get("reasons", []))
            ])

        # Summary section
        writer.writerow([])
        writer.writerow(["--- SUMMARY ---"])
        writer.writerow(["Total Scans", summary.get("total_scans", 0)])
        writer.writerow(["Safe", summary.get("total_safe", 0)])
        writer.writerow(["Suspicious", summary.get("total_suspicious", 0)])
        writer.writerow(["Phishing", summary.get("total_phishing", 0)])
        writer.writerow(["Average Score", summary.get("avg_score", 0)])


def _generate_pdf_report(file_path, scans, summary):
    """
    Generate a PDF format report file.
    Uses ReportLab for PDF generation with a professional layout.
    """
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib import colors
        from reportlab.lib.units import inch
        from reportlab.platypus import (
            SimpleDocTemplate, Table, TableStyle,
            Paragraph, Spacer
        )
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

        doc = SimpleDocTemplate(file_path, pagesize=A4)
        styles = getSampleStyleSheet()
        elements = []

        # Custom styles
        title_style = ParagraphStyle(
            "CustomTitle",
            parent=styles["Heading1"],
            fontSize=24,
            textColor=colors.HexColor("#6C63FF"),
            spaceAfter=20
        )

        subtitle_style = ParagraphStyle(
            "CustomSubtitle",
            parent=styles["Heading2"],
            fontSize=14,
            textColor=colors.HexColor("#333333"),
            spaceAfter=10
        )

        # Title
        elements.append(Paragraph("PhishNix Security Report", title_style))
        elements.append(Paragraph(
            f"Generated: {summary.get('generated_at', 'N/A')[:10]}",
            subtitle_style
        ))
        elements.append(Spacer(1, 20))

        # Summary Table
        elements.append(Paragraph("Summary", subtitle_style))
        summary_data = [
            ["Metric", "Value"],
            ["Total Scans", str(summary.get("total_scans", 0))],
            ["Safe URLs", str(summary.get("total_safe", 0))],
            ["Suspicious URLs", str(summary.get("total_suspicious", 0))],
            ["Phishing URLs", str(summary.get("total_phishing", 0))],
            ["Average Risk Score", str(summary.get("avg_score", 0))]
        ]

        summary_table = Table(summary_data, colWidths=[3 * inch, 3 * inch])
        summary_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#6C63FF")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 12),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 12),
            ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#F5F5F5")),
            ("GRID", (0, 0), (-1, -1), 1, colors.HexColor("#DDDDDD")),
            ("ROWBACKGROUND", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F5F5F5")])
        ]))

        elements.append(summary_table)
        elements.append(Spacer(1, 20))

        # Recent Scans Table (limited to 50)
        if scans:
            elements.append(Paragraph("Scan Details", subtitle_style))

            scan_data = [["URL", "Score", "Status", "Date"]]
            for scan in scans[:50]:
                url = scan.get("url", "")
                if len(url) > 40:
                    url = url[:37] + "..."
                scan_data.append([
                    url,
                    str(scan.get("score", 0)),
                    scan.get("status", "").upper(),
                    str(scan.get("timestamp", ""))[:10]
                ])

            scan_table = Table(scan_data, colWidths=[3 * inch, 0.8 * inch, 1 * inch, 1.2 * inch])
            scan_table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#6C63FF")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
                ("ALIGN", (0, 0), (-1, -1), "LEFT"),
                ("ALIGN", (1, 0), (2, -1), "CENTER"),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("BOTTOMPADDING", (0, 0), (-1, 0), 8),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#DDDDDD")),
                ("ROWBACKGROUND", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F5F5F5")])
            ]))

            elements.append(scan_table)

        # Build PDF
        doc.build(elements)

    except ImportError:
        # Fallback: Create a simple text file if reportlab is not available
        with open(file_path, "w", encoding="utf-8") as f:
            f.write("PhishNix Security Report\n")
            f.write("=" * 40 + "\n\n")
            f.write(f"Generated: {summary.get('generated_at', 'N/A')}\n\n")
            f.write("SUMMARY\n")
            f.write(f"Total Scans: {summary.get('total_scans', 0)}\n")
            f.write(f"Safe: {summary.get('total_safe', 0)}\n")
            f.write(f"Suspicious: {summary.get('total_suspicious', 0)}\n")
            f.write(f"Phishing: {summary.get('total_phishing', 0)}\n")
            f.write(f"Avg Score: {summary.get('avg_score', 0)}\n")
