"""
============================================================
PhishNix Backend - Scan Routes
============================================================
Handles URL scanning endpoints for both single and bulk scans.
URLs are analyzed using feature extraction + ML prediction.

Endpoints:
    POST /api/scan      - Scan a single URL
    POST /api/scan/bulk - Scan multiple URLs
"""

from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.services.url_analyzer import URLAnalyzer
from app.models.scan import ScanModel
from app.models.settings import SettingsModel
from app.utils.helpers import validate_url
from app.utils.decorators import require_json, handle_errors, optional_auth

scan_bp = Blueprint("scan", __name__)


@scan_bp.route("", methods=["POST"])
@require_json
@handle_errors
def scan_url():
    """
    Scan a single URL for phishing indicators.

    Supports both authenticated and unauthenticated requests.
    Authenticated requests check user's blacklist/whitelist and
    save the scan to history.

    Request Body:
        url (str): URL to scan
        source (str, optional): 'dashboard' or 'extension' (default: 'dashboard')

    Returns:
        200: Scan result with score, status, features, reasons
        400: Invalid URL
    """
    data = request.get_json()
    url = data.get("url", "").strip()
    source = data.get("source", "dashboard")

    if not url:
        return jsonify({"success": False, "error": "URL is required"}), 400

    if not validate_url(url):
        return jsonify({"success": False, "error": "Invalid URL format"}), 400

    # Check for authenticated user
    user_id = None
    try:
        from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity as get_id
        verify_jwt_in_request(optional=True)
        user_id = get_id()
    except Exception:
        user_id = None

    # Analyze the URL
    result = URLAnalyzer.analyze_url(url, user_id)

    # Save scan to history if user is authenticated
    if user_id:
        settings = SettingsModel.get_settings(user_id)
        if settings.get("log_scans", True):
            ScanModel.create_scan(
                user_id=user_id,
                url=url,
                features=result["features"],
                score=result["score"],
                status=result["status"],
                confidence=result["confidence"],
                reasons=result["reasons"],
                source=source
            )

    return jsonify({
        "success": True,
        "url": result["url"],
        "score": result["score"],
        "status": result["status"],
        "confidence": result["confidence"],
        "features": result["features"],
        "reasons": result["reasons"],
        "timestamp": datetime.now(timezone.utc).isoformat()
    }), 200


@scan_bp.route("/bulk", methods=["POST"])
@jwt_required()
@require_json
@handle_errors
def scan_bulk():
    """
    Scan multiple URLs in one request.

    Request Body:
        urls (list): List of URLs to scan (max 50)
        source (str, optional): 'dashboard' or 'extension'

    Returns:
        200: Array of scan results
        400: Validation error
    """
    data = request.get_json()
    urls = data.get("urls", [])
    source = data.get("source", "extension")
    user_id = get_jwt_identity()

    if not urls or not isinstance(urls, list):
        return jsonify({
            "success": False,
            "error": "A list of URLs is required"
        }), 400

    # Enforce bulk scan limit
    from app.config import Config
    max_urls = Config.BULK_SCAN_MAX
    if len(urls) > max_urls:
        return jsonify({
            "success": False,
            "error": f"Maximum {max_urls} URLs per bulk scan"
        }), 400

    # Validate all URLs first
    valid_urls = []
    invalid_urls = []
    for url in urls:
        url = url.strip() if isinstance(url, str) else ""
        if validate_url(url):
            valid_urls.append(url)
        else:
            invalid_urls.append(url)

    # Analyze valid URLs
    results = URLAnalyzer.analyze_bulk(valid_urls, user_id)

    # Save scans to history
    settings = SettingsModel.get_settings(user_id)
    if settings.get("log_scans", True):
        for result in results:
            ScanModel.create_scan(
                user_id=user_id,
                url=result["url"],
                features=result.get("features", {}),
                score=result["score"],
                status=result["status"],
                confidence=result.get("confidence", 0),
                reasons=result.get("reasons", []),
                source=source
            )

    # Format results
    formatted_results = []
    for result in results:
        formatted_results.append({
            "url": result["url"],
            "score": result["score"],
            "status": result["status"],
            "confidence": result.get("confidence", 0),
            "reasons": result.get("reasons", [])
        })

    return jsonify({
        "success": True,
        "results": formatted_results,
        "total_scanned": len(valid_urls),
        "total_invalid": len(invalid_urls),
        "invalid_urls": invalid_urls,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }), 200
