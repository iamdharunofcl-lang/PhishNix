"""
============================================================
PhishNix Backend - User Model
============================================================
Handles user CRUD operations with MongoDB.
Passwords are hashed using bcrypt for security.
"""

from datetime import datetime, timezone
from bson import ObjectId
import bcrypt

from app import get_db


class UserModel:
    """MongoDB operations for the users collection."""

    @staticmethod
    def create_user(name, email, password):
        """
        Create a new user with hashed password.

        Args:
            name (str): User's full name
            email (str): User's email address
            password (str): Plain text password (will be hashed)

        Returns:
            dict: Created user document (without password hash)
            None: If email already exists
        """
        db = get_db()

        # Check if email already exists
        if db.users.find_one({"email": email.lower()}):
            return None

        # Hash the password with bcrypt
        password_hash = bcrypt.hashpw(
            password.encode("utf-8"),
            bcrypt.gensalt(rounds=12)
        ).decode("utf-8")

        user_doc = {
            "name": name.strip(),
            "email": email.lower().strip(),
            "password_hash": password_hash,
            "avatar": "",
            "role": "user",
            "two_factor_enabled": False,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc),
            "last_login": None
        }

        result = db.users.insert_one(user_doc)
        user_doc["_id"] = result.inserted_id

        # Return user without password hash
        return UserModel._sanitize_user(user_doc)

    @staticmethod
    def authenticate(email, password):
        """
        Authenticate a user by email and password.

        Args:
            email (str): User's email
            password (str): Plain text password to verify

        Returns:
            dict: User document if authentication succeeds
            None: If credentials are invalid
        """
        db = get_db()
        user = db.users.find_one({"email": email.lower().strip()})

        if not user:
            return None

        # Verify password against stored hash
        if bcrypt.checkpw(password.encode("utf-8"), user["password_hash"].encode("utf-8")):
            # Update last login timestamp
            db.users.update_one(
                {"_id": user["_id"]},
                {"$set": {"last_login": datetime.now(timezone.utc)}}
            )
            return UserModel._sanitize_user(user)

        return None

    @staticmethod
    def get_by_id(user_id):
        """
        Get a user by their ObjectId.

        Args:
            user_id (str): String representation of user's ObjectId

        Returns:
            dict: User document or None
        """
        db = get_db()
        try:
            user = db.users.find_one({"_id": ObjectId(user_id)})
            if user:
                return UserModel._sanitize_user(user)
            return None
        except Exception:
            return None

    @staticmethod
    def get_by_email(email):
        """
        Get a user by their email address.

        Args:
            email (str): User's email

        Returns:
            dict: User document or None
        """
        db = get_db()
        user = db.users.find_one({"email": email.lower().strip()})
        if user:
            return UserModel._sanitize_user(user)
        return None

    @staticmethod
    def update_profile(user_id, updates):
        """
        Update user profile fields.

        Args:
            user_id (str): User's ObjectId string
            updates (dict): Fields to update (name, avatar, etc.)

        Returns:
            dict: Updated user document or None
        """
        db = get_db()

        # Only allow specific fields to be updated
        allowed_fields = {"name", "avatar", "two_factor_enabled"}
        safe_updates = {k: v for k, v in updates.items() if k in allowed_fields}
        safe_updates["updated_at"] = datetime.now(timezone.utc)

        try:
            db.users.update_one(
                {"_id": ObjectId(user_id)},
                {"$set": safe_updates}
            )
            return UserModel.get_by_id(user_id)
        except Exception:
            return None

    @staticmethod
    def change_password(user_id, old_password, new_password):
        """
        Change user's password after verifying old password.

        Args:
            user_id (str): User's ObjectId string
            old_password (str): Current password for verification
            new_password (str): New password to set

        Returns:
            bool: True if password was changed, False otherwise
        """
        db = get_db()
        try:
            user = db.users.find_one({"_id": ObjectId(user_id)})
            if not user:
                return False

            # Verify old password
            if not bcrypt.checkpw(old_password.encode("utf-8"), user["password_hash"].encode("utf-8")):
                return False

            # Hash and set new password
            new_hash = bcrypt.hashpw(
                new_password.encode("utf-8"),
                bcrypt.gensalt(rounds=12)
            ).decode("utf-8")

            db.users.update_one(
                {"_id": ObjectId(user_id)},
                {"$set": {
                    "password_hash": new_hash,
                    "updated_at": datetime.now(timezone.utc)
                }}
            )
            return True
        except Exception:
            return False

    @staticmethod
    def _sanitize_user(user_doc):
        """
        Remove sensitive fields and convert ObjectId to string.

        Args:
            user_doc (dict): Raw MongoDB user document

        Returns:
            dict: Sanitized user document safe for API responses
        """
        if not user_doc:
            return None

        return {
            "id": str(user_doc["_id"]),
            "name": user_doc.get("name", ""),
            "email": user_doc.get("email", ""),
            "avatar": user_doc.get("avatar", ""),
            "role": user_doc.get("role", "user"),
            "two_factor_enabled": user_doc.get("two_factor_enabled", False),
            "created_at": user_doc.get("created_at", "").isoformat() if user_doc.get("created_at") else None,
            "last_login": user_doc.get("last_login", "").isoformat() if user_doc.get("last_login") else None
        }
