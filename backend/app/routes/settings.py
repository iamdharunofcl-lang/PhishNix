"""
============================================================
PhishNix Backend - Settings Routes
============================================================
Manages user settings for extension and dashboard configuration.

Endpoints:
    GET /api/settings - Get user settings
    PUT /api/settings - Update user settings
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.models.settings import SettingsModel
from app.utils.decorators import require_json, handle_errors

settings_bp = Blueprint("settings", __name__)


@settings_bp.route("", methods=["GET"])
@jwt_required()
@handle_errors
def get_settings():
    """
    Get the authenticated user's settings.

    Returns:
        200: User settings object
    """
    user_id = get_jwt_identity()
    settings = SettingsModel.get_settings(user_id)

    return jsonify({
        "success": True,
        "settings": settings
    }), 200


@settings_bp.route("", methods=["PUT"])
@jwt_required()
@require_json
@handle_errors
def update_settings():
    """
    Update user settings.

    Request Body (all optional):
        protection_level (str): 'low', 'medium', or 'high'
        real_time_scanning (bool): Enable real-time URL scanning
        notifications_enabled (bool): Show notification alerts
        auto_block (bool): Auto-block phishing pages
        log_scans (bool): Save scan history
        sound_alerts (bool): Play sound on threat detection
        dark_mode (bool): Dark theme preference
        sync_enabled (bool): Sync between extension and dashboard
        scan_links_on_page (bool): Scan links on web pages
        show_badges (bool): Show link safety badges
        block_page_style (str): 'full', 'popup', or 'banner'
        trusted_domains_bypass (bool): Whitelist bypasses scanning

    Returns:
        200: Updated settings
    """
    user_id = get_jwt_identity()
    data = request.get_json()

    if not data:
        return jsonify({"success": False, "error": "No settings provided"}), 400

    settings = SettingsModel.update_settings(user_id, data)

    return jsonify({
        "success": True,
        "message": "Settings updated successfully",
        "settings": settings
    }), 200
