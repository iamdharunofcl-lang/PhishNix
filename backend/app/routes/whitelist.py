"""
============================================================
PhishNix Backend - Whitelist Routes
============================================================
Manages domain whitelist CRUD operations.

Endpoints:
    GET    /api/whitelist         - Get all whitelisted domains
    POST   /api/whitelist         - Add domain to whitelist
    PUT    /api/whitelist/:id     - Update whitelist entry
    DELETE /api/whitelist/:id     - Remove from whitelist
    POST   /api/whitelist/import  - Bulk import domains
    GET    /api/whitelist/export  - Export whitelist
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.models.whitelist import WhitelistModel
from app.utils.helpers import parse_pagination_args, sanitize_string
from app.utils.decorators import require_json, handle_errors

whitelist_bp = Blueprint("whitelist", __name__)


@whitelist_bp.route("", methods=["GET"])
@jwt_required()
@handle_errors
def get_whitelist():
    """
    Get all whitelisted domains with pagination and search.

    Query Parameters:
        page (int): Page number
        per_page (int): Items per page
        search (str): Search filter

    Returns:
        200: Paginated whitelist entries
    """
    user_id = get_jwt_identity()
    pagination = parse_pagination_args(request.args)
    search = request.args.get("search", "").strip() or None

    result = WhitelistModel.get_all(
        user_id=user_id,
        page=pagination["page"],
        per_page=pagination["per_page"],
        search=search
    )

    return jsonify({
        "success": True,
        **result
    }), 200


@whitelist_bp.route("", methods=["POST"])
@jwt_required()
@require_json
@handle_errors
def add_to_whitelist():
    """
    Add a domain to the whitelist.

    Request Body:
        domain (str): Domain name to whitelist
        reason (str, optional): Reason for whitelisting

    Returns:
        201: Domain added
        409: Already whitelisted
    """
    user_id = get_jwt_identity()
    data = request.get_json()

    domain = data.get("domain", "").strip()
    reason = sanitize_string(data.get("reason", "Manually added"), max_length=200)

    if not domain:
        return jsonify({"success": False, "error": "Domain is required"}), 400

    entry = WhitelistModel.add_domain(user_id, domain, reason)

    if not entry:
        return jsonify({
            "success": False,
            "error": "Domain is already in your whitelist"
        }), 409

    return jsonify({
        "success": True,
        "message": "Domain added to whitelist",
        "entry": entry
    }), 201


@whitelist_bp.route("/<entry_id>", methods=["PUT"])
@jwt_required()
@require_json
@handle_errors
def update_whitelist_entry(entry_id):
    """
    Update a whitelist entry.

    Path Parameters:
        entry_id (str): Whitelist entry ID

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

    entry = WhitelistModel.update_domain(entry_id, user_id, updates)
    if not entry:
        return jsonify({"success": False, "error": "Entry not found"}), 404

    return jsonify({
        "success": True,
        "message": "Whitelist entry updated",
        "entry": entry
    }), 200


@whitelist_bp.route("/<entry_id>", methods=["DELETE"])
@jwt_required()
@handle_errors
def remove_from_whitelist(entry_id):
    """
    Remove a domain from the whitelist.

    Path Parameters:
        entry_id (str): Whitelist entry ID

    Returns:
        200: Domain removed
        404: Entry not found
    """
    user_id = get_jwt_identity()
    deleted = WhitelistModel.remove_domain(entry_id, user_id)

    if not deleted:
        return jsonify({"success": False, "error": "Entry not found"}), 404

    return jsonify({
        "success": True,
        "message": "Domain removed from whitelist"
    }), 200


@whitelist_bp.route("/import", methods=["POST"])
@jwt_required()
@require_json
@handle_errors
def import_whitelist():
    """
    Bulk import domains to the whitelist.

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

    if len(domains) > 500:
        return jsonify({
            "success": False,
            "error": "Maximum 500 domains per import"
        }), 400

    result = WhitelistModel.bulk_add(user_id, domains)

    return jsonify({
        "success": True,
        "message": f"Imported {result['added']} domains, skipped {result['skipped']} duplicates",
        **result
    }), 200


@whitelist_bp.route("/export", methods=["GET"])
@jwt_required()
@handle_errors
def export_whitelist():
    """
    Export all whitelisted domains.

    Returns:
        200: Complete whitelist as array
    """
    user_id = get_jwt_identity()
    entries = WhitelistModel.export_list(user_id)

    return jsonify({
        "success": True,
        "entries": entries,
        "total": len(entries)
    }), 200
