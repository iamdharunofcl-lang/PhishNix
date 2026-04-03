"""
============================================================
PhishNix Backend - URL Feature Extractor
============================================================
Extracts 15 numerical features from a URL for ML prediction.
Features are designed to capture common phishing indicators
like suspicious domains, URL obfuscation, and brand mimicry.
"""

import re
import math
from urllib.parse import urlparse, parse_qs
import tldextract

# ── Feature column names (canonical order for ML model) ─────
FEATURE_COLUMNS = [
    "url_length", "has_ip", "num_dots", "has_at_symbol",
    "has_hyphen", "has_https", "url_depth", "num_subdomains",
    "is_shortened", "special_char_count", "suspicious_keywords",
    "is_free_domain", "double_slash_redirect", "domain_age_days",
    "has_number_replacement"
]

# ── Known suspicious / free-hosting TLDs ────────────────────
FREE_TLDS = {
    "tk", "ml", "ga", "cf", "gq", "buzz", "work", "party",
    "click", "link", "top", "xyz", "club", "online", "site",
    "icu", "fun", "space", "monster"
}

# ── URL Shortener domains ──────────────────────────────────
SHORTENER_DOMAINS = {
    "bit.ly", "tinyurl.com", "goo.gl", "t.co", "ow.ly",
    "is.gd", "buff.ly", "adf.ly", "tiny.cc", "lnkd.in",
    "rebrand.ly", "cutt.ly", "shorturl.at", "rb.gy"
}

# ── Suspicious keywords commonly used in phishing URLs ──────
SUSPICIOUS_KEYWORDS = [
    "login", "signin", "sign-in", "verify", "account", "update",
    "secure", "banking", "confirm", "password", "suspend",
    "unusual", "alert", "urgent", "expire", "locked",
    "authenticate", "wallet", "recover", "restore", "validate",
    "webscr", "cmd", "ebayisapi", "submit", "payment"
]

# ── Well-known brand names targeted by phishing ────────────
TARGET_BRANDS = [
    "paypal", "apple", "google", "microsoft", "amazon",
    "facebook", "netflix", "instagram", "twitter", "linkedin",
    "dropbox", "chase", "wellsfargo", "bankofamerica",
    "citibank", "ebay", "yahoo", "outlook", "office365"
]


def extract_features(url):
    """
    Extract 15 numerical features from a URL.

    Args:
        url (str): The URL to analyze

    Returns:
        dict: Dictionary of 15 features with their values
    """
    # Parse the URL
    parsed = urlparse(url if "://" in url else f"http://{url}")
    extracted = tldextract.extract(url)

    domain = extracted.domain
    suffix = extracted.suffix
    subdomain = extracted.subdomain
    full_domain = f"{subdomain}.{domain}.{suffix}".strip(".")

    features = {
        "url_length": _get_url_length(url),
        "has_ip": _has_ip_address(url),
        "num_dots": _count_dots(url),
        "has_at_symbol": _has_at_symbol(url),
        "has_hyphen": _has_hyphen(full_domain),
        "has_https": _has_https(parsed),
        "url_depth": _get_url_depth(parsed),
        "num_subdomains": _count_subdomains(subdomain),
        "is_shortened": _is_shortened(full_domain),
        "special_char_count": _count_special_chars(url),
        "suspicious_keywords": _count_suspicious_keywords(url),
        "is_free_domain": _is_free_domain(suffix),
        "double_slash_redirect": _has_double_slash_redirect(url),
        "domain_age_days": _estimate_domain_age(domain, suffix),
        "has_number_replacement": _has_number_replacement(url)
    }

    return features


def _get_url_length(url):
    """
    Feature 1: Total character count of the URL.
    Phishing URLs tend to be longer due to obfuscation.

    Returns:
        int: Length of URL string
    """
    return len(url)


def _has_ip_address(url):
    """
    Feature 2: Check if URL contains an IP address instead of domain name.
    Phishing sites often use IP addresses to avoid domain-based detection.

    Returns:
        int: 1 if IP address found, 0 otherwise
    """
    # IPv4 pattern: digits separated by dots (e.g., 192.168.1.1)
    ipv4_pattern = r"(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)"
    # IPv6 pattern (simplified)
    ipv6_pattern = r"\[?[0-9a-fA-F]{1,4}(?::[0-9a-fA-F]{1,4}){7}\]?"
    # Hex-encoded IP
    hex_pattern = r"0x[0-9a-fA-F]+"

    if re.search(ipv4_pattern, url):
        return 1
    if re.search(ipv6_pattern, url):
        return 1
    if re.search(hex_pattern, url):
        return 1
    return 0


def _count_dots(url):
    """
    Feature 3: Count dots in the URL.
    More dots usually indicate subdomain abuse in phishing.

    Returns:
        int: Number of dot characters
    """
    return url.count(".")


def _has_at_symbol(url):
    """
    Feature 4: Check for @ symbol in URL.
    @ in a URL can redirect the browser to a different address,
    e.g., http://legitimate@phishing.com goes to phishing.com.

    Returns:
        int: 1 if @ found, 0 otherwise
    """
    return 1 if "@" in url else 0


def _has_hyphen(domain):
    """
    Feature 5: Check for hyphens in the domain name.
    Phishing domains often use hyphens to mimic legitimate domains
    (e.g., paypal-secure.com, apple-id-verify.com).

    Returns:
        int: 1 if hyphen found in domain, 0 otherwise
    """
    return 1 if "-" in domain else 0


def _has_https(parsed_url):
    """
    Feature 6: Check if URL uses HTTPS.
    While many phishing sites now use HTTPS (via Let's Encrypt),
    absence of HTTPS is still a red flag.

    Returns:
        int: 1 if HTTPS, 0 otherwise
    """
    return 1 if parsed_url.scheme == "https" else 0


def _get_url_depth(parsed_url):
    """
    Feature 7: Count the depth of the URL path.
    Deep paths can indicate attempts to hide phishing pages
    in legitimate-looking directory structures.

    Returns:
        int: Number of path segments (slashes in path)
    """
    path = parsed_url.path.strip("/")
    if not path:
        return 0
    return len(path.split("/"))


def _count_subdomains(subdomain):
    """
    Feature 8: Count the number of subdomains.
    Phishing URLs often use multiple subdomains to create
    a convincing-looking URL (e.g., login.secure.paypal.evil.com).

    Returns:
        int: Number of subdomains
    """
    if not subdomain or subdomain == "www":
        return 0
    # Remove www and count remaining parts
    parts = subdomain.replace("www.", "").replace("www", "")
    if not parts:
        return 0
    return len([p for p in parts.split(".") if p])


def _is_shortened(domain):
    """
    Feature 9: Check if URL uses a URL shortening service.
    Shortened URLs hide the actual destination and are commonly
    used to distribute phishing links.

    Returns:
        int: 1 if shortened URL, 0 otherwise
    """
    full_domain = domain.lower().strip(".")
    for shortener in SHORTENER_DOMAINS:
        if full_domain == shortener or full_domain.endswith(f".{shortener}"):
            return 1
    return 0


def _count_special_chars(url):
    """
    Feature 10: Count special characters in URL.
    High counts of special chars indicate URL obfuscation
    or encoding tricks used in phishing.

    Returns:
        int: Count of special characters (excluding :, /, ., -)
    """
    # Characters that are normal in URLs
    normal_chars = set("abcdefghijklmnopqrstuvwxyz"
                       "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
                       "0123456789"
                       "-._~:/?#[]@!$&'()*+,;=%")
    special_count = sum(1 for c in url if c not in normal_chars)

    # Also count suspicious encoding patterns
    special_count += len(re.findall(r"%[0-9a-fA-F]{2}", url))

    return special_count


def _count_suspicious_keywords(url):
    """
    Feature 11: Count suspicious/phishing-related keywords in URL.
    Words like 'login', 'verify', 'secure', 'update' are common
    in phishing URLs trying to appear legitimate.

    Returns:
        int: Count of suspicious keywords found
    """
    url_lower = url.lower()
    count = 0
    for keyword in SUSPICIOUS_KEYWORDS:
        if keyword in url_lower:
            count += 1
    return count


def _is_free_domain(suffix):
    """
    Feature 12: Check if domain uses a free/suspicious TLD.
    Free TLDs like .tk, .ml, .ga are heavily abused for phishing
    because they cost nothing to register.

    Returns:
        int: 1 if free/suspicious TLD, 0 otherwise
    """
    return 1 if suffix.lower() in FREE_TLDS else 0


def _has_double_slash_redirect(url):
    """
    Feature 13: Check for double-slash redirect in URL path.
    A // in the path (not the protocol) can indicate a redirect
    trick: http://example.com//evil.com/phishing

    Returns:
        int: 1 if double-slash redirect found, 0 otherwise
    """
    # Remove the protocol's // and check for remaining //
    url_without_protocol = re.sub(r"^https?://", "", url)
    return 1 if "//" in url_without_protocol else 0


def _estimate_domain_age(domain, suffix):
    """
    Feature 14: Estimate domain age in days.
    Phishing domains are typically very new (registered recently).
    This is a heuristic estimate; real WHOIS lookup is done separately.

    Well-known domains get high age scores. Unknown domains get
    a low default score. The actual WHOIS data overrides this
    when available.

    Returns:
        int: Estimated domain age in days
    """
    # Well-known domains with long histories
    known_domains = {
        "google": 9500, "facebook": 7500, "youtube": 7200,
        "twitter": 6800, "instagram": 5000, "linkedin": 8000,
        "microsoft": 11000, "apple": 10000, "amazon": 10000,
        "netflix": 9000, "paypal": 9000, "ebay": 9500,
        "yahoo": 10500, "wikipedia": 8500, "reddit": 7000,
        "github": 6500, "stackoverflow": 6000, "twitch": 5500,
        "spotify": 5000, "whatsapp": 4500, "zoom": 3500,
        "dropbox": 5500, "salesforce": 8000, "adobe": 9500,
        "walmart": 7000, "target": 6500, "bestbuy": 6000,
        "chase": 8000, "wellsfargo": 8500, "bankofamerica": 8000,
        "citibank": 9000
    }

    domain_lower = domain.lower()

    # Check known domains
    if domain_lower in known_domains:
        return known_domains[domain_lower]

    # Free TLDs typically have newer domains
    if suffix.lower() in FREE_TLDS:
        return 15  # Assume very new

    # Common TLDs (.com, .org, .net) get moderate default
    if suffix.lower() in {"com", "org", "net", "edu", "gov"}:
        return 365  # 1 year default for established TLDs

    # Country-code TLDs
    if len(suffix) == 2:
        return 180  # 6 months default

    # Everything else
    return 90  # 3 months default for newer TLDs


def _has_number_replacement(url):
    """
    Feature 15: Detect leet-speak / number substitution in URL.
    Phishing URLs often replace letters with numbers to mimic
    brands: g00gle, faceb00k, paypa1, amaz0n, microso1t.

    Returns:
        int: 1 if number replacement detected, 0 otherwise
    """
    # Common leet-speak patterns in brand names
    leet_patterns = [
        r"g00g[l1]e",       # google -> g00gle, g00g1e
        r"faceb00k",         # facebook -> faceb00k
        r"paypa[l1]",        # paypal -> paypa1
        r"amaz0n",           # amazon -> amaz0n
        r"app[l1]e",         # apple -> app1e
        r"micr0s[o0]ft",     # microsoft -> micr0soft
        r"netf[l1]ix",       # netflix -> netf1ix
        r"tw[i1]tter",       # twitter -> tw1tter
        r"[l1]inkedin",      # linkedin -> 1inkedin
        r"y[a4]h[o0][o0]",   # yahoo -> y4h00
        r"[e3]b[a4]y",       # ebay -> 3b4y
        r"ch[a4]se",         # chase -> ch4se
    ]

    url_lower = url.lower()

    for pattern in leet_patterns:
        if re.search(pattern, url_lower):
            return 1

    # General pattern: check for digits mixed into what looks
    # like it should be an alphabetic domain name
    extracted = tldextract.extract(url)
    domain = extracted.domain.lower()

    # If domain has both letters and numbers mixed together
    # (not just trailing numbers like "web2" which is normal)
    if domain and re.search(r"[a-z]+\d+[a-z]+", domain):
        return 1
    if domain and re.search(r"\d+[a-z]+\d+", domain):
        return 1

    return 0


def generate_reasons(features, url):
    """
    Generate human-readable reasons based on extracted features.
    Only returns reasons for suspicious/red-flag features.

    Args:
        features (dict): Extracted URL features
        url (str): Original URL

    Returns:
        list: List of human-readable reason strings
    """
    reasons = []

    if features["has_https"] == 0:
        reasons.append("No HTTPS encryption detected")

    if features["has_ip"] == 1:
        reasons.append("URL contains an IP address instead of domain name")

    if features["is_free_domain"] == 1:
        extracted = tldextract.extract(url)
        reasons.append(f"Free/suspicious domain TLD (.{extracted.suffix})")

    if features["domain_age_days"] < 30:
        reasons.append(f"Domain appears to be very new ({features['domain_age_days']} days old)")
    elif features["domain_age_days"] < 90:
        reasons.append(f"Domain is relatively new ({features['domain_age_days']} days old)")

    if features["num_subdomains"] >= 3:
        reasons.append(f"{features['num_subdomains']} subdomains detected (potential domain spoofing)")
    elif features["num_subdomains"] >= 2:
        reasons.append(f"{features['num_subdomains']} subdomains detected")

    if features["has_number_replacement"] == 1:
        reasons.append("Number substitution detected in domain (possible brand impersonation)")

    if features["suspicious_keywords"] >= 3:
        reasons.append(f"Multiple suspicious keywords found ({features['suspicious_keywords']} keywords)")
    elif features["suspicious_keywords"] >= 1:
        keywords_found = [kw for kw in SUSPICIOUS_KEYWORDS if kw in url.lower()]
        reasons.append(f"Suspicious keywords found: {', '.join(keywords_found[:3])}")

    if features["has_at_symbol"] == 1:
        reasons.append("URL contains @ symbol (potential redirect trick)")

    if features["is_shortened"] == 1:
        reasons.append("URL uses a shortening service (destination hidden)")

    if features["url_length"] > 100:
        reasons.append(f"Unusually long URL ({features['url_length']} characters)")

    if features["double_slash_redirect"] == 1:
        reasons.append("Double-slash redirect detected in URL path")

    if features["has_hyphen"] == 1 and features["num_subdomains"] >= 1:
        reasons.append("Hyphenated domain with subdomains (common phishing pattern)")

    if features["special_char_count"] > 3:
        reasons.append(f"High number of special characters ({features['special_char_count']})")

    if features["url_depth"] > 4:
        reasons.append(f"Deep URL path ({features['url_depth']} levels)")

    if features["num_dots"] > 5:
        reasons.append(f"Excessive dots in URL ({features['num_dots']} dots)")

    return reasons
