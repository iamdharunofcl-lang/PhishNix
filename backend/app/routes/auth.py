"""
============================================================
PhishNix Backend - Authentication Routes
============================================================
Handles user registration, login, logout, and profile
management with JWT token-based authentication.

Endpoints:
    POST /api/auth/register - Register new user
    POST /api/auth/login    - Login and get JWT
    POST /api/auth/logout   - Logout (client-side)
    GET  /api/auth/profile  - Get user profile
    PUT  /api/auth/profile  - Update user profile
    PUT  /api/auth/password - Change password
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    create_access_token, create_refresh_token,
    jwt_required, get_jwt_identity
)

from app.models.user import UserModel
from app.models.settings import SettingsModel
from app.utils.helpers import validate_email, validate_password, sanitize_string
from app.utils.decorators import require_json, handle_errors

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/register", methods=["POST"])
@require_json
@handle_errors
def register():
    """
    Register a new user account.

    Request Body:
        name (str): User's full name
        email (str): Email address
        password (str): Password (min 8 chars, mixed case + digit)

    Returns:
        201: User created with JWT token
        400: Validation error
        409: Email already exists
    """
    data = request.get_json()

    # Validate required fields
    name = sanitize_string(data.get("name", ""), max_length=100)
    email = data.get("email", "").strip()
    password = data.get("password", "")

    if not name:
        return jsonify({"success": False, "error": "Name is required"}), 400

    if not validate_email(email):
        return jsonify({"success": False, "error": "Invalid email address"}), 400

    is_valid_pw, pw_error = validate_password(password)
    if not is_valid_pw:
        return jsonify({"success": False, "error": pw_error}), 400

    # Create user
    user = UserModel.create_user(name, email, password)
    if not user:
        return jsonify({"success": False, "error": "Email already registered"}), 409

    # Create default settings for the new user
    SettingsModel.create_defaults(user["id"])

    # Generate JWT tokens
    access_token = create_access_token(identity=user["id"])
    refresh_token = create_refresh_token(identity=user["id"])

    return jsonify({
        "success": True,
        "message": "Account created successfully",
        "user": user,
        "access_token": access_token,
        "refresh_token": refresh_token
    }), 201


@auth_bp.route("/login", methods=["POST"])
@require_json
@handle_errors
def login():
    """
    Authenticate user and return JWT tokens.

    Request Body:
        email (str): Email address
        password (str): Password

    Returns:
        200: Login successful with JWT token
        401: Invalid credentials
    """
    data = request.get_json()

    email = data.get("email", "").strip()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "success": False,
            "error": "Email and password are required"
        }), 400

    # Authenticate
    user = UserModel.authenticate(email, password)
    if not user:
        return jsonify({
            "success": False,
            "error": "Invalid email or password"
        }), 401

    # Generate JWT tokens
    access_token = create_access_token(identity=user["id"])
    refresh_token = create_refresh_token(identity=user["id"])

    return jsonify({
        "success": True,
        "message": "Login successful",
        "user": user,
        "access_token": access_token,
        "refresh_token": refresh_token
    }), 200


@auth_bp.route("/logout", methods=["POST"])
@jwt_required()
@handle_errors
def logout():
    """
    Logout the current user.
    JWT tokens are stateless, so this is primarily for client-side
    cleanup. The token should be removed from client storage.

    Returns:
        200: Logout successful
    """
    return jsonify({
        "success": True,
        "message": "Logout successful"
    }), 200


@auth_bp.route("/profile", methods=["GET"])
@jwt_required()
@handle_errors
def get_profile():
    """
    Get the authenticated user's profile.

    Returns:
        200: User profile data
        404: User not found
    """
    user_id = get_jwt_identity()
    user = UserModel.get_by_id(user_id)

    if not user:
        return jsonify({"success": False, "error": "User not found"}), 404

    return jsonify({
        "success": True,
        "user": user
    }), 200


@auth_bp.route("/profile", methods=["PUT"])
@jwt_required()
@require_json
@handle_errors
def update_profile():
    """
    Update the authenticated user's profile.

    Request Body (all optional):
        name (str): Updated name
        avatar (str): Avatar URL

    Returns:
        200: Updated profile
        404: User not found
    """
    user_id = get_jwt_identity()
    data = request.get_json()

    updates = {}
    if "name" in data:
        updates["name"] = sanitize_string(data["name"], max_length=100)
    if "avatar" in data:
        updates["avatar"] = sanitize_string(data["avatar"], max_length=500)
    if "two_factor_enabled" in data:
        updates["two_factor_enabled"] = bool(data["two_factor_enabled"])

    if not updates:
        return jsonify({"success": False, "error": "No fields to update"}), 400

    user = UserModel.update_profile(user_id, updates)
    if not user:
        return jsonify({"success": False, "error": "User not found"}), 404

    return jsonify({
        "success": True,
        "message": "Profile updated successfully",
        "user": user
    }), 200


@auth_bp.route("/password", methods=["PUT"])
@jwt_required()
@require_json
@handle_errors
def change_password():
    """
    Change the authenticated user's password.

    Request Body:
        old_password (str): Current password for verification
        new_password (str): New password

    Returns:
        200: Password changed
        400: Validation error
        401: Old password incorrect
    """
    user_id = get_jwt_identity()
    data = request.get_json()

    old_password = data.get("old_password", "")
    new_password = data.get("new_password", "")

    if not old_password or not new_password:
        return jsonify({
            "success": False,
            "error": "Both old and new passwords are required"
        }), 400

    is_valid, error = validate_password(new_password)
    if not is_valid:
        return jsonify({"success": False, "error": error}), 400

    success = UserModel.change_password(user_id, old_password, new_password)
    if not success:
        return jsonify({
            "success": False,
            "error": "Current password is incorrect"
        }), 401

    return jsonify({
        "success": True,
        "message": "Password changed successfully"
    }), 200
@auth_bp.route("/refresh", methods=["POST"])
@jwt_required(refresh=True)
@handle_errors
def refresh():
    user_id = get_jwt_identity()
    access_token = create_access_token(identity=user_id)
    return jsonify({
        "success": True,
        "access_token": access_token
    }), 200