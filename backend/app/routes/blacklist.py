"""
============================================================
PhishNix Backend - Blacklist Routes
============================================================
Manages domain blacklist CRUD operations.

Endpoints:
    GET    /api/blacklist         - Get all blacklisted domains
    POST   /api/blacklist         - Add domain to blacklist
    PUT    /api/blacklist/:id     - Update blacklist entry
    DELETE /api/blacklist/:id     - Remove from blacklist
    POST   /api/blacklist/import  - Bulk import domains
    GET    /api/blacklist/export  - Export blacklist
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.models.blacklist import BlacklistModel
from app.utils.helpers import parse_pagination_args, sanitize_string
from app.utils.decorators import require_json, handle_errors

blacklist_bp = Blueprint("blacklist", __name__)


@blacklist_bp.route("", methods=["GET"])
@jwt_required()
@handle_errors
def get_blacklist():
    """
    Get all blacklisted domains with pagination and search.

    Query Parameters:
        page (int): Page number
        per_page (int): Items per page
        search (str): Search filter

    Returns:
        200: Paginated blacklist entries
    """
    user_id = get_jwt_identity()
    pagination = parse_pagination_args(request.args)
    search = request.args.get("search", "").strip() or None

    result = BlacklistModel.get_all(
        user_id=user_id,
        page=pagination["page"],
        per_page=pagination["per_page"],
        search=search
    )

    return jsonify({
        "success": True,
        **result
    }), 200


@blacklist_bp.route("", methods=["POST"])
@jwt_required()
@require_json
@handle_errors
def add_to_blacklist():
    """
    Add a domain to the blacklist.

    Request Body:
        domain (str): Domain name to blacklist
        reason (str, optional): Reason for blacklisting

    Returns:
        201: Domain added
        400: Invalid domain
        409: Domain already blacklisted
    """
    user_id = get_jwt_identity()
    data = request.get_json()

    domain = data.get("domain", "").strip()
    reason = sanitize_string(data.get("reason", "Manually added"), max_length=200)

    if not domain:
        return jsonify({"success": False, "error": "Domain is required"}), 400

    entry = BlacklistModel.add_domain(user_id, domain, reason)

    if not entry:
        return jsonify({
            "success": False,
            "error": "Domain is already in your blacklist"
        }), 409

    return jsonify({
        "success": True,
        "message": "Domain added to blacklist",
        "entry": entry
    }), 201


@blacklist_bp.route("/<entry_id>", methods=["PUT"])
@jwt_required()
@require_json
@handle_errors
def update_blacklist_entry(entry_id):
    """
    Update a blacklist entry.

    Path Parameters:
        entry_id (str): Blacklist entry ID

    Request Body:
        domain (str, optional): Updated domain
        reason (str, optional): Updated reason

    Returns:
        200: Entry updated
        404: Entry not found
    """
    user_id = get_jwt_identity()
    data = request.get_json()

    updates = {}
    if "domain" in data:
        updates["domain"] = data["domain"].strip()
    if "reason" in data:
        updates["reason"] = sanitize_string(data["reason"], max_length=200)

    if not updates:
        return jsonify({"success": False, "error": "No fields to update"}), 400

    entry = BlacklistModel.update_domain(entry_id, user_id, updates)
    if not entry:
        return jsonify({"success": False, "error": "Entry not found"}), 404

    return jsonify({
        "success": True,
        "message": "Blacklist entry updated",
        "entry": entry
    }), 200


@blacklist_bp.route("/<entry_id>", methods=["DELETE"])
@jwt_required()
@handle_errors
def remove_from_blacklist(entry_id):
    """
    Remove a domain from the blacklist.

    Path Parameters:
        entry_id (str): Blacklist entry ID

    Returns:
        200: Domain removed
        404: Entry not found
    """
    user_id = get_jwt_identity()
    deleted = BlacklistModel.remove_domain(entry_id, user_id)

    if not deleted:
        return jsonify({"success": False, "error": "Entry not found"}), 404

    return jsonify({
        "success": True,
        "message": "Domain removed from blacklist"
    }), 200


@blacklist_bp.route("/import", methods=["POST"])
@jwt_required()
@require_json
@handle_errors
def import_blacklist():
    """
    Bulk import domains to the blacklist.

    Request Body:
        domains (list): List of domain strings

    Returns:
        200: Import results with counts
    """
    user_id = get_jwt_identity()
    data = request.get_json()

    domains = data.get("domains", [])
    if not domains or not isinstance(domains, list):
        return jsonify({
            "success": False,
            "error": "A list of domains is required"
        }), 400

    # Limit bulk import size
    if len(domains) > 500:
        return jsonify({
            "success": False,
            "error": "Maximum 500 domains per import"
        }), 400

    result = BlacklistModel.bulk_add(user_id, domains)

    return jsonify({
        "success": True,
        "message": f"Imported {result['added']} domains, skipped {result['skipped']} duplicates",
        **result
    }), 200


@blacklist_bp.route("/export", methods=["GET"])
@jwt_required()
@handle_errors
def export_blacklist():
    """
    Export all blacklisted domains.

    Returns:
        200: Complete blacklist as array
    """
    user_id = get_jwt_identity()
    entries = BlacklistModel.export_list(user_id)

    return jsonify({
        "success": True,
        "entries": entries,
        "total": len(entries)
    }), 200
