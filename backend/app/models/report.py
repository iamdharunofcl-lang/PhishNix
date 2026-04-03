"""
============================================================
PhishNix Backend - Report Model
============================================================
Manages report generation records in MongoDB.
Supports PDF, CSV, and JSON report formats.
"""

from datetime import datetime, timezone
from bson import ObjectId

from app import get_db


class ReportModel:
    """MongoDB operations for the reports collection."""

    @staticmethod
    def create_report(user_id, report_type, date_range, format_type, file_path, summary):
        """
        Create a new report record.

        Args:
            user_id (str): User who generated the report
            report_type (str): 'weekly', 'monthly', 'custom'
            date_range (dict): { start, end } ISO date strings
            format_type (str): 'pdf', 'csv', 'json'
            file_path (str): Path to generated report file
            summary (dict): Report summary data

        Returns:
            dict: Created report document
        """
        db = get_db()

        report_doc = {
            "user_id": user_id,
            "type": report_type,
            "date_range": date_range,
            "format": format_type,
            "file_path": file_path,
            "file_name": f"phishnix_report_{report_type}_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}.{format_type}",
            "summary": summary,
            "status": "completed",
            "created_at": datetime.now(timezone.utc)
        }

        result = db.reports.insert_one(report_doc)
        report_doc["_id"] = result.inserted_id

        return ReportModel._format_report(report_doc)

    @staticmethod
    def get_reports(user_id, page=1, per_page=20):
        """
        Get paginated report list for a user.

        Args:
            user_id (str): User's ID
            page (int): Page number
            per_page (int): Items per page

        Returns:
            dict: { items, total, page, per_page, pages }
        """
        db = get_db()
        query = {"user_id": user_id}

        total = db.reports.count_documents(query)
        skip = (page - 1) * per_page
        pages = max(1, (total + per_page - 1) // per_page)

        reports = list(
            db.reports.find(query)
            .sort("created_at", -1)
            .skip(skip)
            .limit(per_page)
        )

        return {
            "items": [ReportModel._format_report(r) for r in reports],
            "total": total,
            "page": page,
            "per_page": per_page,
            "pages": pages
        }

    @staticmethod
    def get_by_id(report_id, user_id=None):
        """
        Get a specific report by ID.

        Args:
            report_id (str): Report ObjectId
            user_id (str, optional): Filter by user

        Returns:
            dict: Report document or None
        """
        db = get_db()
        try:
            query = {"_id": ObjectId(report_id)}
            if user_id:
                query["user_id"] = user_id
            report = db.reports.find_one(query)
            return ReportModel._format_report(report) if report else None
        except Exception:
            return None

    @staticmethod
    def delete_report(report_id, user_id):
        """
        Delete a report record.

        Args:
            report_id (str): Report ObjectId
            user_id (str): Owner's user ID

        Returns:
            bool: True if deleted
        """
        db = get_db()
        try:
            result = db.reports.delete_one({
                "_id": ObjectId(report_id),
                "user_id": user_id
            })
            return result.deleted_count > 0
        except Exception:
            return False

    @staticmethod
    def _format_report(report_doc):
        """Format a report document for API response."""
        if not report_doc:
            return None
        return {
            "id": str(report_doc["_id"]),
            "user_id": report_doc.get("user_id", ""),
            "type": report_doc.get("type", ""),
            "date_range": report_doc.get("date_range", {}),
            "format": report_doc.get("format", ""),
            "file_name": report_doc.get("file_name", ""),
            "file_path": report_doc.get("file_path", ""),
            "summary": report_doc.get("summary", {}),
            "status": report_doc.get("status", ""),
            "created_at": report_doc.get("created_at", "").isoformat() if report_doc.get("created_at") else None
        }
