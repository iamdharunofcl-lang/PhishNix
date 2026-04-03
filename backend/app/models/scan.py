"""
============================================================
PhishNix Backend - Scan Model
============================================================
Handles CRUD operations for URL scan records in MongoDB.
Each scan stores the URL, extracted features, ML prediction
score, status, confidence, and human-readable reasons.
"""

from datetime import datetime, timezone, timedelta
from bson import ObjectId

from app import get_db


class ScanModel:
    """MongoDB operations for the scans collection."""

    @staticmethod
    def create_scan(user_id, url, features, score, status, confidence, reasons, source="dashboard"):
        """
        Create a new scan record.

        Args:
            user_id (str): ID of the user who initiated the scan
            url (str): The URL that was scanned
            features (dict): 15 extracted URL features
            score (int): Risk score 0-100
            status (str): 'safe', 'suspicious', or 'phishing'
            confidence (float): ML model confidence 0.0-1.0
            reasons (list): Human-readable risk reasons
            source (str): 'dashboard' or 'extension'

        Returns:
            dict: Created scan document
        """
        db = get_db()

        scan_doc = {
            "user_id": user_id,
            "url": url,
            "features": features,
            "score": score,
            "status": status,
            "confidence": round(confidence, 4),
            "reasons": reasons,
            "source": source,
            "timestamp": datetime.now(timezone.utc)
        }

        result = db.scans.insert_one(scan_doc)
        scan_doc["_id"] = result.inserted_id

        return ScanModel._format_scan(scan_doc)

    @staticmethod
    def get_by_id(scan_id, user_id=None):
        """
        Get a specific scan by ID, optionally filtered by user.

        Args:
            scan_id (str): Scan document ObjectId
            user_id (str, optional): Filter by user ownership

        Returns:
            dict: Scan document or None
        """
        db = get_db()
        try:
            query = {"_id": ObjectId(scan_id)}
            if user_id:
                query["user_id"] = user_id
            scan = db.scans.find_one(query)
            return ScanModel._format_scan(scan) if scan else None
        except Exception:
            return None

    @staticmethod
    def get_history(user_id, page=1, per_page=20, status=None, search=None,
                    start_date=None, end_date=None, sort_by="timestamp", sort_order=-1):
        """
        Get paginated scan history for a user with filtering and sorting.

        Args:
            user_id (str): User's ID
            page (int): Page number (1-indexed)
            per_page (int): Items per page
            status (str, optional): Filter by status ('safe', 'suspicious', 'phishing')
            search (str, optional): Search in URL
            start_date (str, optional): ISO date string for range start
            end_date (str, optional): ISO date string for range end
            sort_by (str): Field to sort by
            sort_order (int): 1 for ascending, -1 for descending

        Returns:
            dict: { items, total, page, per_page, pages }
        """
        db = get_db()
        query = {"user_id": user_id}

        # Apply status filter
        if status and status in ["safe", "suspicious", "phishing"]:
            query["status"] = status

        # Apply search filter (URL contains search term)
        if search:
            query["url"] = {"$regex": search, "$options": "i"}

        # Apply date range filter
        if start_date or end_date:
            date_filter = {}
            if start_date:
                try:
                    date_filter["$gte"] = datetime.fromisoformat(start_date.replace("Z", "+00:00"))
                except (ValueError, AttributeError):
                    pass
            if end_date:
                try:
                    date_filter["$lte"] = datetime.fromisoformat(end_date.replace("Z", "+00:00"))
                except (ValueError, AttributeError):
                    pass
            if date_filter:
                query["timestamp"] = date_filter

        # Count total matching documents
        total = db.scans.count_documents(query)

        # Calculate pagination
        skip = (page - 1) * per_page
        pages = max(1, (total + per_page - 1) // per_page)

        # Fetch with sorting and pagination
        scans = list(
            db.scans.find(query)
            .sort(sort_by, sort_order)
            .skip(skip)
            .limit(per_page)
        )

        return {
            "items": [ScanModel._format_scan(s) for s in scans],
            "total": total,
            "page": page,
            "per_page": per_page,
            "pages": pages
        }

    @staticmethod
    def delete_scan(scan_id, user_id):
        """
        Delete a specific scan record.

        Args:
            scan_id (str): Scan ObjectId
            user_id (str): Owner's user ID

        Returns:
            bool: True if deleted, False if not found
        """
        db = get_db()
        try:
            result = db.scans.delete_one({
                "_id": ObjectId(scan_id),
                "user_id": user_id
            })
            return result.deleted_count > 0
        except Exception:
            return False

    @staticmethod
    def delete_all(user_id):
        """
        Delete all scan records for a user.

        Args:
            user_id (str): User's ID

        Returns:
            int: Number of deleted records
        """
        db = get_db()
        result = db.scans.delete_many({"user_id": user_id})
        return result.deleted_count

    @staticmethod
    def get_stats(user_id):
        """
        Get overall scan statistics for a user.

        Returns:
            dict: Aggregated statistics
        """
        db = get_db()

        pipeline = [
            {"$match": {"user_id": user_id}},
            {"$group": {
                "_id": None,
                "total_scans": {"$sum": 1},
                "total_safe": {"$sum": {"$cond": [{"$eq": ["$status", "safe"]}, 1, 0]}},
                "total_suspicious": {"$sum": {"$cond": [{"$eq": ["$status", "suspicious"]}, 1, 0]}},
                "total_phishing": {"$sum": {"$cond": [{"$eq": ["$status", "phishing"]}, 1, 0]}},
                "avg_score": {"$avg": "$score"}
            }}
        ]

        result = list(db.scans.aggregate(pipeline))

        if result:
            stats = result[0]
            total = stats["total_scans"]
            return {
                "total_scans": total,
                "total_safe": stats["total_safe"],
                "total_suspicious": stats["total_suspicious"],
                "total_phishing": stats["total_phishing"],
                "total_blocked": stats["total_phishing"],  # Alias
                "avg_score": round(stats["avg_score"], 1) if stats["avg_score"] else 0,
                "safe_percentage": f"{round((stats['total_safe'] / total) * 100)}%" if total > 0 else "0%"
            }

        return {
            "total_scans": 0,
            "total_safe": 0,
            "total_suspicious": 0,
            "total_phishing": 0,
            "total_blocked": 0,
            "avg_score": 0,
            "safe_percentage": "0%"
        }

    @staticmethod
    def get_today_stats(user_id):
        """
        Get today's scan statistics.

        Returns:
            dict: Today's aggregated stats with growth compared to yesterday
        """
        db = get_db()
        now = datetime.now(timezone.utc)
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        yesterday_start = today_start - timedelta(days=1)

        # Today's stats
        today_pipeline = [
            {"$match": {
                "user_id": user_id,
                "timestamp": {"$gte": today_start}
            }},
            {"$group": {
                "_id": None,
                "scans": {"$sum": 1},
                "blocked": {"$sum": {"$cond": [{"$eq": ["$status", "phishing"]}, 1, 0]}},
                "warnings": {"$sum": {"$cond": [{"$eq": ["$status", "suspicious"]}, 1, 0]}},
                "safe": {"$sum": {"$cond": [{"$eq": ["$status", "safe"]}, 1, 0]}}
            }}
        ]

        # Yesterday's stats for growth calculation
        yesterday_pipeline = [
            {"$match": {
                "user_id": user_id,
                "timestamp": {"$gte": yesterday_start, "$lt": today_start}
            }},
            {"$group": {
                "_id": None,
                "scans": {"$sum": 1},
                "blocked": {"$sum": {"$cond": [{"$eq": ["$status", "phishing"]}, 1, 0]}}
            }}
        ]

        today_result = list(db.scans.aggregate(today_pipeline))
        yesterday_result = list(db.scans.aggregate(yesterday_pipeline))

        today_data = today_result[0] if today_result else {"scans": 0, "blocked": 0, "warnings": 0, "safe": 0}
        yesterday_data = yesterday_result[0] if yesterday_result else {"scans": 0, "blocked": 0}

        # Calculate growth percentages
        def calc_growth(today_val, yesterday_val):
            if yesterday_val == 0:
                return "+0%" if today_val == 0 else "+100%"
            change = ((today_val - yesterday_val) / yesterday_val) * 100
            return f"+{round(change)}%" if change >= 0 else f"{round(change)}%"

        return {
            "scans_today": today_data["scans"],
            "blocked_today": today_data["blocked"],
            "warnings_today": today_data["warnings"],
            "safe_today": today_data["safe"],
            "scan_growth": calc_growth(today_data["scans"], yesterday_data["scans"]),
            "block_growth": calc_growth(today_data["blocked"], yesterday_data["blocked"]),
            "threats_today": today_data["blocked"] + today_data["warnings"]
        }

    @staticmethod
    def get_weekly_stats(user_id):
        """
        Get daily scan counts for the last 7 days.

        Returns:
            list: Array of { date, scans, blocked, safe } for each day
        """
        db = get_db()
        now = datetime.now(timezone.utc)
        week_ago = now - timedelta(days=7)

        pipeline = [
            {"$match": {
                "user_id": user_id,
                "timestamp": {"$gte": week_ago}
            }},
            {"$group": {
                "_id": {
                    "$dateToString": {"format": "%Y-%m-%d", "date": "$timestamp"}
                },
                "scans": {"$sum": 1},
                "blocked": {"$sum": {"$cond": [{"$eq": ["$status", "phishing"]}, 1, 0]}},
                "warnings": {"$sum": {"$cond": [{"$eq": ["$status", "suspicious"]}, 1, 0]}},
                "safe": {"$sum": {"$cond": [{"$eq": ["$status", "safe"]}, 1, 0]}}
            }},
            {"$sort": {"_id": 1}}
        ]

        result = list(db.scans.aggregate(pipeline))

        # Fill in missing days with zeros
        daily_stats = []
        for i in range(7):
            day = (now - timedelta(days=6 - i)).strftime("%Y-%m-%d")
            day_data = next((r for r in result if r["_id"] == day), None)
            daily_stats.append({
                "date": day,
                "scans": day_data["scans"] if day_data else 0,
                "blocked": day_data["blocked"] if day_data else 0,
                "warnings": day_data["warnings"] if day_data else 0,
                "safe": day_data["safe"] if day_data else 0
            })

        return daily_stats

    @staticmethod
    def get_chart_data(user_id, days=30):
        """
        Get chart data for threat trends over a specified number of days.

        Args:
            user_id (str): User's ID
            days (int): Number of days to look back

        Returns:
            dict: { trend_data, threat_types, hourly_distribution }
        """
        db = get_db()
        now = datetime.now(timezone.utc)
        start_date = now - timedelta(days=days)

        # Daily trend data
        trend_pipeline = [
            {"$match": {
                "user_id": user_id,
                "timestamp": {"$gte": start_date}
            }},
            {"$group": {
                "_id": {
                    "$dateToString": {"format": "%Y-%m-%d", "date": "$timestamp"}
                },
                "total": {"$sum": 1},
                "phishing": {"$sum": {"$cond": [{"$eq": ["$status", "phishing"]}, 1, 0]}},
                "suspicious": {"$sum": {"$cond": [{"$eq": ["$status", "suspicious"]}, 1, 0]}},
                "safe": {"$sum": {"$cond": [{"$eq": ["$status", "safe"]}, 1, 0]}}
            }},
            {"$sort": {"_id": 1}}
        ]

        # Threat type distribution
        type_pipeline = [
            {"$match": {
                "user_id": user_id,
                "timestamp": {"$gte": start_date}
            }},
            {"$group": {
                "_id": "$status",
                "count": {"$sum": 1}
            }}
        ]

        # Hourly distribution (for heatmap)
        hourly_pipeline = [
            {"$match": {
                "user_id": user_id,
                "timestamp": {"$gte": start_date}
            }},
            {"$group": {
                "_id": {
                    "day": {"$dayOfWeek": "$timestamp"},
                    "hour": {"$hour": "$timestamp"}
                },
                "count": {"$sum": 1}
            }}
        ]

        trend_data = list(db.scans.aggregate(trend_pipeline))
        type_data = list(db.scans.aggregate(type_pipeline))
        hourly_data = list(db.scans.aggregate(hourly_pipeline))

        # Format trend data - fill missing days
        formatted_trend = []
        for i in range(days):
            day = (now - timedelta(days=days - 1 - i)).strftime("%Y-%m-%d")
            day_data = next((r for r in trend_data if r["_id"] == day), None)
            formatted_trend.append({
                "date": day,
                "total": day_data["total"] if day_data else 0,
                "phishing": day_data["phishing"] if day_data else 0,
                "suspicious": day_data["suspicious"] if day_data else 0,
                "safe": day_data["safe"] if day_data else 0
            })

        # Format threat types
        threat_types = {
            "safe": 0,
            "suspicious": 0,
            "phishing": 0
        }
        for t in type_data:
            if t["_id"] in threat_types:
                threat_types[t["_id"]] = t["count"]

        # Format hourly data for heatmap
        # Days: 1=Sunday through 7=Saturday, Hours: 0-23
        heatmap = []
        day_names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
        for day_idx in range(1, 8):
            for hour in range(24):
                entry = next(
                    (h for h in hourly_data if h["_id"]["day"] == day_idx and h["_id"]["hour"] == hour),
                    None
                )
                heatmap.append({
                    "day": day_names[day_idx - 1],
                    "hour": hour,
                    "count": entry["count"] if entry else 0
                })

        return {
            "trend_data": formatted_trend,
            "threat_types": threat_types,
            "hourly_distribution": heatmap
        }

    @staticmethod
    def get_recent(user_id, limit=10):
        """
        Get the most recent scans for a user.

        Args:
            user_id (str): User's ID
            limit (int): Max number of scans to return

        Returns:
            list: Recent scan documents
        """
        db = get_db()
        scans = list(
            db.scans.find({"user_id": user_id})
            .sort("timestamp", -1)
            .limit(limit)
        )
        return [ScanModel._format_scan(s) for s in scans]

    @staticmethod
    def _format_scan(scan_doc):
        """
        Format a scan document for API response.

        Args:
            scan_doc (dict): Raw MongoDB scan document

        Returns:
            dict: Formatted scan document
        """
        if not scan_doc:
            return None

        return {
            "id": str(scan_doc["_id"]),
            "user_id": scan_doc.get("user_id", ""),
            "url": scan_doc.get("url", ""),
            "features": scan_doc.get("features", {}),
            "score": scan_doc.get("score", 0),
            "status": scan_doc.get("status", "unknown"),
            "confidence": scan_doc.get("confidence", 0),
            "reasons": scan_doc.get("reasons", []),
            "source": scan_doc.get("source", "dashboard"),
            "timestamp": scan_doc.get("timestamp", "").isoformat() if scan_doc.get("timestamp") else None
        }
