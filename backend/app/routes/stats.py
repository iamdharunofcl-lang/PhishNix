"""
============================================================
PhishNix Backend - Statistics Routes
============================================================
Provides aggregated scan statistics for the dashboard.

Endpoints:
    GET /api/stats         - Overall statistics
    GET /api/stats/today   - Today's statistics
    GET /api/stats/weekly  - Weekly breakdown
    GET /api/stats/chart   - Chart data for visualizations
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.models.scan import ScanModel
from app.utils.decorators import handle_errors

stats_bp = Blueprint("stats", __name__)


@stats_bp.route("", methods=["GET"])
@jwt_required()
@handle_errors
def get_overall_stats():
    """
    Get overall scan statistics for the authenticated user.

    Returns:
        200: {
            total_scans, total_safe, total_suspicious,
            total_phishing, total_blocked, avg_score,
            safe_percentage, threats_today, scan_growth, block_growth
        }
    """
    user_id = get_jwt_identity()

    # Get overall stats
    overall = ScanModel.get_stats(user_id)

    # Get today's stats for growth indicators
    today = ScanModel.get_today_stats(user_id)

    return jsonify({
        "success": True,
        "total_scans": overall["total_scans"],
        "total_safe": overall["total_safe"],
        "total_suspicious": overall["total_suspicious"],
        "total_phishing": overall["total_phishing"],
        "total_blocked": overall["total_blocked"],
        "avg_score": overall["avg_score"],
        "safe_percentage": overall["safe_percentage"],
        "threats_today": today["threats_today"],
        "scan_growth": today["scan_growth"],
        "block_growth": today["block_growth"]
    }), 200


@stats_bp.route("/today", methods=["GET"])
@jwt_required()
@handle_errors
def get_today_stats():
    """
    Get today's scan statistics.

    Returns:
        200: {
            scans_today, blocked_today, warnings_today,
            safe_today, scan_growth, block_growth, threats_today
        }
    """
    user_id = get_jwt_identity()
    today = ScanModel.get_today_stats(user_id)

    return jsonify({
        "success": True,
        **today
    }), 200


@stats_bp.route("/weekly", methods=["GET"])
@jwt_required()
@handle_errors
def get_weekly_stats():
    """
    Get daily scan breakdown for the last 7 days.

    Returns:
        200: Array of { date, scans, blocked, warnings, safe }
    """
    user_id = get_jwt_identity()
    weekly = ScanModel.get_weekly_stats(user_id)

    return jsonify({
        "success": True,
        "data": weekly
    }), 200


@stats_bp.route("/chart", methods=["GET"])
@jwt_required()
@handle_errors
def get_chart_data():
    """
    Get chart data for dashboard visualizations.

    Query Parameters:
        days (int): Number of days to look back (default: 30, max: 90)

    Returns:
        200: {
            trend_data: Array of daily counts,
            threat_types: { safe, suspicious, phishing } counts,
            hourly_distribution: Heatmap data
        }
    """
    user_id = get_jwt_identity()

    try:
        days = min(90, max(7, int(request.args.get("days", 30))))
    except (ValueError, TypeError):
        days = 30

    chart_data = ScanModel.get_chart_data(user_id, days)

    return jsonify({
        "success": True,
        **chart_data
    }), 200
