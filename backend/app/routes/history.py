"""
============================================================
PhishNix Backend - History Routes
============================================================
Manages scan history with filtering, pagination, and deletion.

Endpoints:
    GET    /api/history      - Get paginated scan history
    GET    /api/history/:id  - Get specific scan details
    DELETE /api/history/:id  - Delete a scan record
    DELETE /api/history/all  - Clear all scan history
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.models.scan import ScanModel
from app.utils.helpers import parse_pagination_args
from app.utils.decorators import handle_errors

history_bp = Blueprint("history", __name__)


@history_bp.route("", methods=["GET"])
@jwt_required()
@handle_errors
def get_history():
    """
    Get paginated scan history with filtering and sorting.

    Query Parameters:
        page (int): Page number (default: 1)
        per_page (int): Items per page (default: 20, max: 100)
        status (str): Filter by status (safe/suspicious/phishing)
        search (str): Search in URL
        start_date (str): ISO date range start
        end_date (str): ISO date range end
        sort_by (str): Sort field (default: timestamp)
        sort_order (str): 'asc' or 'desc' (default: desc)

    Returns:
        200: Paginated scan history
    """
    user_id = get_jwt_identity()
    pagination = parse_pagination_args(request.args)

    result = ScanModel.get_history(
        user_id=user_id,
        page=pagination["page"],
        per_page=pagination["per_page"],
        status=request.args.get("status"),
        search=request.args.get("search"),
        start_date=request.args.get("start_date"),
        end_date=request.args.get("end_date"),
        sort_by=pagination["sort_by"],
        sort_order=pagination["sort_order"]
    )

    return jsonify({
        "success": True,
        **result
    }), 200


@history_bp.route("/<scan_id>", methods=["GET"])
@jwt_required()
@handle_errors
def get_scan_detail(scan_id):
    """
    Get detailed information about a specific scan.

    Path Parameters:
        scan_id (str): Scan record ID

    Returns:
        200: Scan details
        404: Scan not found
    """
    user_id = get_jwt_identity()
    scan = ScanModel.get_by_id(scan_id, user_id)

    if not scan:
        return jsonify({"success": False, "error": "Scan not found"}), 404

    return jsonify({
        "success": True,
        "scan": scan
    }), 200


@history_bp.route("/<scan_id>", methods=["DELETE"])
@jwt_required()
@handle_errors
def delete_scan(scan_id):
    """
    Delete a specific scan record.

    Path Parameters:
        scan_id (str): Scan record ID

    Returns:
        200: Scan deleted
        404: Scan not found
    """
    user_id = get_jwt_identity()
    deleted = ScanModel.delete_scan(scan_id, user_id)

    if not deleted:
        return jsonify({"success": False, "error": "Scan not found"}), 404

    return jsonify({
        "success": True,
        "message": "Scan record deleted"
    }), 200


@history_bp.route("/all", methods=["DELETE"])
@jwt_required()
@handle_errors
def clear_history():
    """
    Delete all scan history for the authenticated user.

    Returns:
        200: All history cleared with count
    """
    user_id = get_jwt_identity()
    count = ScanModel.delete_all(user_id)

    return jsonify({
        "success": True,
        "message": f"Deleted {count} scan records",
        "deleted_count": count
    }), 200
