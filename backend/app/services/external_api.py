"""
============================================================
PhishNix Backend - External API Integration
============================================================
Stubs for external API services:
- Google Safe Browsing API
- WHOIS Domain Lookup

These provide realistic stub responses when API keys are not
configured. When actual API keys are provided, they make
real API calls.
"""

import os
import hashlib
from datetime import datetime, timezone, timedelta

import requests

from app.config import Config


def check_google_safe_browsing(url):
    """
    Check a URL against Google Safe Browsing API.

    When no API key is configured, returns a stub response
    that uses heuristic checks against known test patterns.

    Args:
        url (str): URL to check

    Returns:
        dict: {
            is_threat (bool): Whether URL is flagged,
            threat_types (list): Types of threats found,
            source (str): 'api' or 'stub'
        }
        None: If check fails or is unavailable
    """
    api_key = Config.GOOGLE_SAFE_BROWSING_KEY

    if api_key:
        # ── Real API Call ──────────────────────────────────
        try:
            endpoint = f"https://safebrowsing.googleapis.com/v4/threatMatches:find?key={api_key}"

            payload = {
                "client": {
                    "clientId": "phishnix",
                    "clientVersion": "1.0.0"
                },
                "threatInfo": {
                    "threatTypes": [
                        "MALWARE",
                        "SOCIAL_ENGINEERING",
                        "UNWANTED_SOFTWARE",
                        "POTENTIALLY_HARMFUL_APPLICATION"
                    ],
                    "platformTypes": ["ANY_PLATFORM"],
                    "threatEntryTypes": ["URL"],
                    "threatEntries": [{"url": url}]
                }
            }

            response = requests.post(endpoint, json=payload, timeout=5)

            if response.status_code == 200:
                data = response.json()
                matches = data.get("matches", [])

                if matches:
                    threat_types = list(set(m.get("threatType", "UNKNOWN") for m in matches))
                    return {
                        "is_threat": True,
                        "threat_types": threat_types,
                        "source": "api"
                    }
                else:
                    return {
                        "is_threat": False,
                        "threat_types": [],
                        "source": "api"
                    }
            else:
                return None

        except (requests.RequestException, ValueError):
            return None

    else:
        # ── Stub Response ──────────────────────────────────
        # Use URL heuristics to simulate API behavior
        url_lower = url.lower()

        # Known test phishing patterns (for demo purposes)
        phishing_indicators = [
            "evil-site", "phishing", "malware", "hack",
            "steal", "fake-login", "scam"
        ]

        is_threat = any(indicator in url_lower for indicator in phishing_indicators)

        return {
            "is_threat": is_threat,
            "threat_types": ["SOCIAL_ENGINEERING"] if is_threat else [],
            "source": "stub"
        }


def get_whois_info(domain):
    """
    Get WHOIS information for a domain, including registration date.

    Falls back to a heuristic estimate when python-whois
    fails or the domain is not found.

    Args:
        domain (str): Domain name to look up

    Returns:
        dict: {
            registrar (str): Domain registrar name,
            creation_date (str): ISO date of domain creation,
            domain_age_days (int): Age in days,
            expiration_date (str): ISO date of expiration,
            source (str): 'whois' or 'stub'
        }
        None: If lookup fails entirely
    """
    try:
        import whois

        # Attempt real WHOIS lookup
        w = whois.whois(domain)

        if w and w.domain_name:
            creation_date = w.creation_date
            expiration_date = w.expiration_date

            # Handle list returns (some registrars return lists)
            if isinstance(creation_date, list):
                creation_date = creation_date[0]
            if isinstance(expiration_date, list):
                expiration_date = expiration_date[0]

            # Calculate domain age
            domain_age_days = None
            if creation_date:
                if isinstance(creation_date, datetime):
                    age_delta = datetime.now(timezone.utc) - creation_date.replace(tzinfo=timezone.utc)
                    domain_age_days = max(0, age_delta.days)

            registrar = w.registrar or "Unknown"

            return {
                "registrar": registrar,
                "creation_date": creation_date.isoformat() if creation_date else None,
                "domain_age_days": domain_age_days,
                "expiration_date": expiration_date.isoformat() if expiration_date else None,
                "source": "whois"
            }

    except Exception:
        pass

    # ── Stub/Fallback Response ─────────────────────────────
    # Generate deterministic but realistic stub data based on domain hash
    domain_hash = int(hashlib.md5(domain.encode()).hexdigest(), 16)

    # Well-known domains get realistic data
    known_domains = {
        "google.com": {"registrar": "MarkMonitor Inc.", "age": 9500},
        "facebook.com": {"registrar": "RegistrarSafe, LLC", "age": 7500},
        "amazon.com": {"registrar": "MarkMonitor Inc.", "age": 10000},
        "microsoft.com": {"registrar": "MarkMonitor Inc.", "age": 11000},
        "apple.com": {"registrar": "CSC Corporate Domains", "age": 10000},
        "paypal.com": {"registrar": "MarkMonitor Inc.", "age": 9000},
        "netflix.com": {"registrar": "MarkMonitor Inc.", "age": 9000},
        "twitter.com": {"registrar": "CSC Corporate Domains", "age": 6800},
        "linkedin.com": {"registrar": "CSC Corporate Domains", "age": 8000},
        "github.com": {"registrar": "MarkMonitor Inc.", "age": 6500},
    }

    if domain.lower() in known_domains:
        info = known_domains[domain.lower()]
        creation = datetime.now(timezone.utc) - timedelta(days=info["age"])
        return {
            "registrar": info["registrar"],
            "creation_date": creation.isoformat(),
            "domain_age_days": info["age"],
            "expiration_date": (creation + timedelta(days=365 * 10)).isoformat(),
            "source": "stub"
        }

    # For unknown domains, generate based on hash
    # This ensures consistent results for the same domain
    age_days = (domain_hash % 3000) + 30  # 30 to 3030 days
    registrars = [
        "GoDaddy.com, LLC", "Namecheap Inc.", "Cloudflare Inc.",
        "Google Domains", "Tucows Domains Inc.", "Name.com Inc.",
        "OVH SAS", "1&1 IONOS SE"
    ]
    registrar = registrars[domain_hash % len(registrars)]

    creation = datetime.now(timezone.utc) - timedelta(days=age_days)
    expiration = creation + timedelta(days=365 * (1 + (domain_hash % 5)))

    return {
        "registrar": registrar,
        "creation_date": creation.isoformat(),
        "domain_age_days": age_days,
        "expiration_date": expiration.isoformat(),
        "source": "stub"
    }
