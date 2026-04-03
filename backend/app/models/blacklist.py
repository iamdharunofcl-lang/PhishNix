"""
============================================================
PhishNix Backend - Blacklist Model
============================================================
Manages the domain blacklist collection in MongoDB.
Blacklisted domains are automatically flagged as phishing.
"""

from datetime import datetime, timezone
from bson import ObjectId

from app import get_db


class BlacklistModel:
    """MongoDB operations for the blacklist collection."""

    @staticmethod
    def add_domain(user_id, domain, reason="Manually added"):
        """
        Add a domain to the blacklist.

        Args:
            user_id (str): User who added the domain
            domain (str): Domain name to blacklist
            reason (str): Reason for blacklisting

        Returns:
            dict: Created blacklist entry or None if duplicate
        """
        db = get_db()

        # Normalize domain (strip protocol, www, trailing slash)
        clean_domain = BlacklistModel._normalize_domain(domain)

        # Check for duplicates
        existing = db.blacklist.find_one({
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

        result = db.blacklist.insert_one(entry)
        entry["_id"] = result.inserted_id

        return BlacklistModel._format_entry(entry)

    @staticmethod
    def get_all(user_id, page=1, per_page=50, search=None):
        """
        Get all blacklisted domains for a user with pagination.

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

        total = db.blacklist.count_documents(query)
        skip = (page - 1) * per_page
        pages = max(1, (total + per_page - 1) // per_page)

        entries = list(
            db.blacklist.find(query)
            .sort("added_date", -1)
            .skip(skip)
            .limit(per_page)
        )

        return {
            "items": [BlacklistModel._format_entry(e) for e in entries],
            "total": total,
            "page": page,
            "per_page": per_page,
            "pages": pages
        }

    @staticmethod
    def get_all_domains(user_id):
        """
        Get a flat list of all blacklisted domain strings for a user.
        Used for quick lookup during URL scanning.

        Returns:
            list: List of domain strings
        """
        db = get_db()
        entries = db.blacklist.find(
            {"user_id": user_id},
            {"domain": 1}
        )
        return [e["domain"] for e in entries]

    @staticmethod
    def is_blacklisted(user_id, domain):
        """
        Check if a domain is in the user's blacklist.

        Args:
            user_id (str): User's ID
            domain (str): Domain to check

        Returns:
            bool: True if blacklisted
        """
        db = get_db()
        clean_domain = BlacklistModel._normalize_domain(domain)
        entry = db.blacklist.find_one({
            "user_id": user_id,
            "domain": clean_domain
        })

        if entry:
            # Increment hit count
            db.blacklist.update_one(
                {"_id": entry["_id"]},
                {"$inc": {"hit_count": 1}}
            )
            return True
        return False

    @staticmethod
    def remove_domain(entry_id, user_id):
        """
        Remove a domain from the blacklist.

        Args:
            entry_id (str): Blacklist entry ObjectId
            user_id (str): Owner's user ID

        Returns:
            bool: True if deleted
        """
        db = get_db()
        try:
            result = db.blacklist.delete_one({
                "_id": ObjectId(entry_id),
                "user_id": user_id
            })
            return result.deleted_count > 0
        except Exception:
            return False

    @staticmethod
    def update_domain(entry_id, user_id, updates):
        """
        Update a blacklist entry.

        Args:
            entry_id (str): Blacklist entry ObjectId
            user_id (str): Owner's user ID
            updates (dict): Fields to update

        Returns:
            dict: Updated entry or None
        """
        db = get_db()
        allowed_fields = {"domain", "reason"}
        safe_updates = {k: v for k, v in updates.items() if k in allowed_fields}

        if "domain" in safe_updates:
            safe_updates["domain"] = BlacklistModel._normalize_domain(safe_updates["domain"])

        try:
            db.blacklist.update_one(
                {"_id": ObjectId(entry_id), "user_id": user_id},
                {"$set": safe_updates}
            )
            entry = db.blacklist.find_one({"_id": ObjectId(entry_id)})
            return BlacklistModel._format_entry(entry) if entry else None
        except Exception:
            return None

    @staticmethod
    def bulk_add(user_id, domains):
        """
        Add multiple domains to the blacklist at once.

        Args:
            user_id (str): User's ID
            domains (list): List of domain strings

        Returns:
            dict: { added, skipped, errors }
        """
        added = 0
        skipped = 0

        for domain in domains:
            result = BlacklistModel.add_domain(user_id, domain.strip())
            if result:
                added += 1
            else:
                skipped += 1

        return {"added": added, "skipped": skipped, "total": len(domains)}

    @staticmethod
    def export_list(user_id):
        """
        Export all blacklisted domains as a list of dicts.

        Returns:
            list: All blacklist entries
        """
        db = get_db()
        entries = list(
            db.blacklist.find({"user_id": user_id})
            .sort("added_date", -1)
        )
        return [BlacklistModel._format_entry(e) for e in entries]

    @staticmethod
    def _normalize_domain(domain):
        """
        Normalize a domain name by removing protocol, www prefix, and trailing slashes.

        Args:
            domain (str): Raw domain input

        Returns:
            str: Cleaned domain string
        """
        d = domain.strip().lower()
        # Remove protocol
        for prefix in ["https://", "http://", "ftp://"]:
            if d.startswith(prefix):
                d = d[len(prefix):]
        # Remove www. prefix
        if d.startswith("www."):
            d = d[4:]
        # Remove trailing slash and path
        d = d.split("/")[0]
        # Remove port number
        d = d.split(":")[0]
        return d

    @staticmethod
    def _format_entry(entry):
        """Format a blacklist entry for API response."""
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
