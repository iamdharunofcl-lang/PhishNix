"""
============================================================
PhishNix Backend - Utility Helpers
============================================================
Common utility functions used across the application.
"""

import re
from datetime import datetime, timezone
from urllib.parse import urlparse


def validate_url(url):
    """
    Validate that a string is a properly formatted URL.

    Args:
        url (str): URL string to validate

    Returns:
        bool: True if valid URL format
    """
    if not url or not isinstance(url, str):
        return False

    # Add scheme if missing for validation
    test_url = url if "://" in url else f"http://{url}"

    try:
        parsed = urlparse(test_url)
        # Must have a scheme and network location (domain)
        if not parsed.scheme or not parsed.netloc:
            return False
        # Domain must have at least one dot (or be localhost/IP)
        if "." not in parsed.netloc and "localhost" not in parsed.netloc:
            return False
        return True
    except Exception:
        return False


def validate_email(email):
    """
    Validate email address format.

    Args:
        email (str): Email to validate

    Returns:
        bool: True if valid email format
    """
    if not email or not isinstance(email, str):
        return False

    pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
    return bool(re.match(pattern, email.strip()))


def validate_password(password):
    """
    Validate password strength.
    Requirements: min 8 chars, at least one uppercase, one lowercase, one digit.

    Args:
        password (str): Password to validate

    Returns:
        tuple: (bool, str) - (is_valid, error_message)
    """
    if not password or not isinstance(password, str):
        return False, "Password is required"

    if len(password) < 8:
        return False, "Password must be at least 8 characters"

    if not re.search(r"[A-Z]", password):
        return False, "Password must contain at least one uppercase letter"

    if not re.search(r"[a-z]", password):
        return False, "Password must contain at least one lowercase letter"

    if not re.search(r"\d", password):
        return False, "Password must contain at least one digit"

    return True, ""


def sanitize_string(text, max_length=500):
    """
    Sanitize a user-input string by removing dangerous characters.

    Args:
        text (str): Input text
        max_length (int): Maximum allowed length

    Returns:
        str: Sanitized string
    """
    if not text or not isinstance(text, str):
        return ""

    # Remove null bytes and control characters
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", text)

    # Remove HTML tags
    cleaned = re.sub(r"<[^>]+>", "", cleaned)

    # Truncate to max length
    return cleaned[:max_length].strip()


def parse_pagination_args(args):
    """
    Parse and validate pagination query parameters.

    Args:
        args (dict-like): Request query parameters

    Returns:
        dict: { page, per_page, sort_by, sort_order }
    """
    try:
        page = max(1, int(args.get("page", 1)))
    except (ValueError, TypeError):
        page = 1

    try:
        per_page = min(100, max(1, int(args.get("per_page", 20))))
    except (ValueError, TypeError):
        per_page = 20

    sort_by = args.get("sort_by", "timestamp")
    allowed_sort_fields = {"timestamp", "score", "status", "url", "created_at", "added_date"}
    if sort_by not in allowed_sort_fields:
        sort_by = "timestamp"

    sort_order_str = args.get("sort_order", "desc")
    sort_order = -1 if sort_order_str == "desc" else 1

    return {
        "page": page,
        "per_page": per_page,
        "sort_by": sort_by,
        "sort_order": sort_order
    }


def format_datetime(dt):
    """
    Format a datetime object to ISO 8601 string.

    Args:
        dt: datetime object or ISO string

    Returns:
        str: ISO 8601 formatted date string or None
    """
    if dt is None:
        return None
    if isinstance(dt, str):
        return dt
    if isinstance(dt, datetime):
        return dt.isoformat()
    return str(dt)


def get_status_color(status):
    """
    Get the UI color associated with a scan status.

    Args:
        status (str): 'safe', 'suspicious', or 'phishing'

    Returns:
        str: Hex color code
    """
    colors = {
        "safe": "#00D68F",
        "suspicious": "#FFAA00",
        "phishing": "#FF3D71",
        "unknown": "#8F9BB3"
    }
    return colors.get(status, colors["unknown"])


def calculate_risk_level(score):
    """
    Determine the risk level label from a numeric score.

    Args:
        score (int): Risk score 0-100

    Returns:
        str: Risk level ('safe', 'suspicious', 'phishing')
    """
    if score <= 30:
        return "safe"
    elif score <= 60:
        return "suspicious"
    else:
        return "phishing"
