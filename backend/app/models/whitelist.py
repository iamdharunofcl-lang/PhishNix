"""
============================================================
PhishNix Backend - Whitelist Model
============================================================
Manages the domain whitelist collection in MongoDB.
Whitelisted domains bypass ML scanning and are marked safe.
"""

from datetime import datetime, timezone
from bson import ObjectId

from app import get_db


class WhitelistModel:
    """MongoDB operations for the whitelist collection."""

    @staticmethod
    def add_domain(user_id, domain, reason="Manually added"):
        """
        Add a domain to the whitelist.

        Args:
            user_id (str): User who added the domain
            domain (str): Domain name to whitelist
            reason (str): Reason for whitelisting

        Returns:
            dict: Created whitelist entry or None if duplicate
        """
        db = get_db()
        clean_domain = WhitelistModel._normalize_domain(domain)

        existing = db.whitelist.find_one({
            "user_id": user_id,
            "domain": clean_domain
        })
        if existing:
            return None

        entry = {
            "user_id": user_id,
            "domain": clean_domain,
            "reason": reason,
            "added_date": datetime.now(timezone.utc),
            "hit_count": 0
        }

        result = db.whitelist.insert_one(entry)
        entry["_id"] = result.inserted_id

        return WhitelistModel._format_entry(entry)

    @staticmethod
    def get_all(user_id, page=1, per_page=50, search=None):
        """
        Get all whitelisted domains for a user with pagination.

        Args:
            user_id (str): User's ID
            page (int): Page number
            per_page (int): Items per page
            search (str, optional): Search filter

        Returns:
            dict: { items, total, page, per_page, pages }
        """
        db = get_db()
        query = {"user_id": user_id}

        if search:
            query["domain"] = {"$regex": search, "$options": "i"}

        total = db.whitelist.count_documents(query)
        skip = (page - 1) * per_page
        pages = max(1, (total + per_page - 1) // per_page)

        entries = list(
            db.whitelist.find(query)
            .sort("added_date", -1)
            .skip(skip)
            .limit(per_page)
        )

        return {
            "items": [WhitelistModel._format_entry(e) for e in entries],
            "total": total,
            "page": page,
            "per_page": per_page,
            "pages": pages
        }

    @staticmethod
    def get_all_domains(user_id):
        """
        Get a flat list of all whitelisted domain strings.
        Used for quick lookup during URL scanning.

        Returns:
            list: List of domain strings
        """
        db = get_db()
        entries = db.whitelist.find(
            {"user_id": user_id},
            {"domain": 1}
        )
        return [e["domain"] for e in entries]

    @staticmethod
    def is_whitelisted(user_id, domain):
        """
        Check if a domain is in the user's whitelist.

        Args:
            user_id (str): User's ID
            domain (str): Domain to check

        Returns:
            bool: True if whitelisted
        """
        db = get_db()
        clean_domain = WhitelistModel._normalize_domain(domain)
        entry = db.whitelist.find_one({
            "user_id": user_id,
            "domain": clean_domain
        })

        if entry:
            db.whitelist.update_one(
                {"_id": entry["_id"]},
                {"$inc": {"hit_count": 1}}
            )
            return True
        return False

    @staticmethod
    def remove_domain(entry_id, user_id):
        """
        Remove a domain from the whitelist.

        Args:
            entry_id (str): Whitelist entry ObjectId
            user_id (str): Owner's user ID

        Returns:
            bool: True if deleted
        """
        db = get_db()
        try:
            result = db.whitelist.delete_one({
                "_id": ObjectId(entry_id),
                "user_id": user_id
            })
            return result.deleted_count > 0
        except Exception:
            return False

    @staticmethod
    def update_domain(entry_id, user_id, updates):
        """
        Update a whitelist entry.

        Args:
            entry_id (str): Whitelist entry ObjectId
            user_id (str): Owner's user ID
            updates (dict): Fields to update

        Returns:
            dict: Updated entry or None
        """
        db = get_db()
        allowed_fields = {"domain", "reason"}
        safe_updates = {k: v for k, v in updates.items() if k in allowed_fields}

        if "domain" in safe_updates:
            safe_updates["domain"] = WhitelistModel._normalize_domain(safe_updates["domain"])

        try:
            db.whitelist.update_one(
                {"_id": ObjectId(entry_id), "user_id": user_id},
                {"$set": safe_updates}
            )
            entry = db.whitelist.find_one({"_id": ObjectId(entry_id)})
            return WhitelistModel._format_entry(entry) if entry else None
        except Exception:
            return None

    @staticmethod
    def bulk_add(user_id, domains):
        """
        Add multiple domains to the whitelist at once.

        Args:
            user_id (str): User's ID
            domains (list): List of domain strings

        Returns:
            dict: { added, skipped, total }
        """
        added = 0
        skipped = 0

        for domain in domains:
            result = WhitelistModel.add_domain(user_id, domain.strip())
            if result:
                added += 1
            else:
                skipped += 1

        return {"added": added, "skipped": skipped, "total": len(domains)}

    @staticmethod
    def export_list(user_id):
        """
        Export all whitelisted domains as a list of dicts.

        Returns:
            list: All whitelist entries
        """
        db = get_db()
        entries = list(
            db.whitelist.find({"user_id": user_id})
            .sort("added_date", -1)
        )
        return [WhitelistModel._format_entry(e) for e in entries]

    @staticmethod
    def _normalize_domain(domain):
        """Normalize a domain name by removing protocol, www, trailing slashes."""
        d = domain.strip().lower()
        for prefix in ["https://", "http://", "ftp://"]:
            if d.startswith(prefix):
                d = d[len(prefix):]
        if d.startswith("www."):
            d = d[4:]
        d = d.split("/")[0]
        d = d.split(":")[0]
        return d

    @staticmethod
    def _format_entry(entry):
        """Format a whitelist entry for API response."""
        if not entry:
            return None
        return {
            "id": str(entry["_id"]),
            "user_id": entry.get("user_id", ""),
            "domain": entry.get("domain", ""),
            "reason": entry.get("reason", ""),
            "added_date": entry.get("added_date", "").isoformat() if entry.get("added_date") else None,
            "hit_count": entry.get("hit_count", 0)
        }
