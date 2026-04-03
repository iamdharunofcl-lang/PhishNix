"""
============================================================
PhishNix Backend - Custom Decorators
============================================================
Reusable decorators for route handlers.
"""

from functools import wraps
from flask import jsonify, request
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity


def require_json(f):
    """
    Decorator that ensures the request has a JSON content type.
    Returns 400 if Content-Type is not application/json.
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if not request.is_json:
            return jsonify({
                "success": False,
                "error": "Content-Type must be application/json"
            }), 400
        return f(*args, **kwargs)
    return decorated_function


def handle_errors(f):
    """
    Decorator that wraps route handlers in a try-except block.
    Catches unhandled exceptions and returns a clean 500 response.
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        try:
            return f(*args, **kwargs)
        except Exception as e:
            return jsonify({
                "success": False,
                "error": "Internal server error",
                "message": str(e)
            }), 500
    return decorated_function


def optional_auth(f):
    """
    Decorator that attempts JWT authentication but doesn't require it.
    Sets user_id to None if no valid token is present.
    Useful for endpoints that work with or without authentication.
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        try:
            verify_jwt_in_request(optional=True)
            user_id = get_jwt_identity()
        except Exception:
            user_id = None

        return f(user_id=user_id, *args, **kwargs)
    return decorated_function
