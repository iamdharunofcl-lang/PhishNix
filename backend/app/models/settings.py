"""
============================================================
PhishNix Backend - Settings Model
============================================================
Manages per-user settings for the extension and dashboard.
Each user gets default settings on registration.
"""

from datetime import datetime, timezone
from bson import ObjectId

from app import get_db

# Default settings applied when a new user registers
DEFAULT_SETTINGS = {
    "protection_level": "medium",  # low, medium, high
    "real_time_scanning": True,
    "notifications_enabled": True,
    "auto_block": True,
    "log_scans": True,
    "sound_alerts": False,
    "dark_mode": True,
    "sync_enabled": True,
    "scan_links_on_page": True,
    "show_badges": True,
    "block_page_style": "full",  # full, popup, banner
    "trusted_domains_bypass": True
}


class SettingsModel:
    """MongoDB operations for the settings collection."""

    @staticmethod
    def get_settings(user_id):
        """
        Get settings for a user. Creates defaults if none exist.

        Args:
            user_id (str): User's ID

        Returns:
            dict: User's settings
        """
        db = get_db()
        settings = db.settings.find_one({"user_id": user_id})

        if not settings:
            # Create default settings for new user
            settings = SettingsModel.create_defaults(user_id)

        return SettingsModel._format_settings(settings)

    @staticmethod
    def create_defaults(user_id):
        """
        Create default settings for a new user.

        Args:
            user_id (str): User's ID

        Returns:
            dict: Created settings document
        """
        db = get_db()

        settings_doc = {
            "user_id": user_id,
            **DEFAULT_SETTINGS,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }

        # Upsert to handle race conditions
        db.settings.update_one(
            {"user_id": user_id},
            {"$setOnInsert": settings_doc},
            upsert=True
        )

        return db.settings.find_one({"user_id": user_id})

    @staticmethod
    def update_settings(user_id, updates):
        """
        Update user settings.

        Args:
            user_id (str): User's ID
            updates (dict): Settings fields to update

        Returns:
            dict: Updated settings or None
        """
        db = get_db()

        # Only allow valid settings fields to be updated
        allowed_fields = set(DEFAULT_SETTINGS.keys())
        safe_updates = {k: v for k, v in updates.items() if k in allowed_fields}

        # Validate protection_level
        if "protection_level" in safe_updates:
            if safe_updates["protection_level"] not in ["low", "medium", "high"]:
                safe_updates["protection_level"] = "medium"

        # Validate block_page_style
        if "block_page_style" in safe_updates:
            if safe_updates["block_page_style"] not in ["full", "popup", "banner"]:
                safe_updates["block_page_style"] = "full"

        # Ensure boolean fields are booleans
        bool_fields = [
            "real_time_scanning", "notifications_enabled", "auto_block",
            "log_scans", "sound_alerts", "dark_mode", "sync_enabled",
            "scan_links_on_page", "show_badges", "trusted_domains_bypass"
        ]
        for field in bool_fields:
            if field in safe_updates:
                safe_updates[field] = bool(safe_updates[field])

        safe_updates["updated_at"] = datetime.now(timezone.utc)

        db.settings.update_one(
            {"user_id": user_id},
            {"$set": safe_updates},
            upsert=True
        )

        settings = db.settings.find_one({"user_id": user_id})
        return SettingsModel._format_settings(settings)

    @staticmethod
    def get_protection_thresholds(user_id):
        """
        Get the scanning thresholds based on protection level.
        These thresholds determine when to warn/block.

        Returns:
            dict: { warn_threshold, block_threshold }
        """
        settings = SettingsModel.get_settings(user_id)
        level = settings.get("protection_level", "medium")

        thresholds = {
            "low": {"warn_threshold": 50, "block_threshold": 80},
            "medium": {"warn_threshold": 31, "block_threshold": 61},
            "high": {"warn_threshold": 20, "block_threshold": 45}
        }

        return thresholds.get(level, thresholds["medium"])

    @staticmethod
    def _format_settings(settings_doc):
        """Format settings for API response."""
        if not settings_doc:
            return DEFAULT_SETTINGS.copy()

        result = {
            "id": str(settings_doc["_id"]) if "_id" in settings_doc else None,
            "user_id": settings_doc.get("user_id", ""),
        }

        # Include all settings fields with defaults as fallback
        for key, default_val in DEFAULT_SETTINGS.items():
            result[key] = settings_doc.get(key, default_val)

        result["created_at"] = (
            settings_doc["created_at"].isoformat()
            if settings_doc.get("created_at") else None
        )
        result["updated_at"] = (
            settings_doc["updated_at"].isoformat()
            if settings_doc.get("updated_at") else None
        )

        return result
