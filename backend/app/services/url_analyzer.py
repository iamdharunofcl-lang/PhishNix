"""
============================================================
PhishNix Backend - URL Analyzer Service
============================================================
Orchestrates the complete URL analysis pipeline:
1. Check blacklist/whitelist
2. Extract 15 URL features
3. Run ML model prediction
4. Generate human-readable reasons
5. Return comprehensive analysis result
"""

from app.ml.feature_extractor import extract_features, generate_reasons
from app.ml.model import PhishingModel
from app.models.blacklist import BlacklistModel
from app.models.whitelist import WhitelistModel
from app.models.settings import SettingsModel
from app.services.external_api import check_google_safe_browsing, get_whois_info

import tldextract


class URLAnalyzer:
    """
    Central service for URL threat analysis.
    Coordinates feature extraction, ML prediction,
    blacklist/whitelist checks, and external API lookups.
    """

    @staticmethod
    def analyze_url(url, user_id=None):
        """
        Perform comprehensive analysis of a URL.

        Args:
            url (str): URL to analyze
            user_id (str, optional): User ID for blacklist/whitelist checks

        Returns:
            dict: Complete analysis result with score, status,
                  features, reasons, and confidence
        """
        # Ensure URL has a scheme for proper parsing
        analysis_url = url
        if not url.startswith(("http://", "https://", "ftp://")):
            analysis_url = f"http://{url}"

        # Extract the domain for list checks
        extracted = tldextract.extract(analysis_url)
        domain = f"{extracted.domain}.{extracted.suffix}".strip(".")

        # ── Step 1: Check Blacklist ────────────────────────
        if user_id:
            if BlacklistModel.is_blacklisted(user_id, domain):
                features = extract_features(analysis_url)
                return {
                    "url": url,
                    "score": 100,
                    "status": "phishing",
                    "confidence": 1.0,
                    "features": features,
                    "reasons": [
                        "Domain is in your blacklist",
                        *generate_reasons(features, analysis_url)
                    ],
                    "source_match": "blacklist"
                }

        # ── Step 2: Check Whitelist ────────────────────────
        if user_id:
            if WhitelistModel.is_whitelisted(user_id, domain):
                features = extract_features(analysis_url)
                return {
                    "url": url,
                    "score": 0,
                    "status": "safe",
                    "confidence": 1.0,
                    "features": features,
                    "reasons": [],
                    "source_match": "whitelist"
                }

        # ── Step 3: Extract Features ───────────────────────
        features = extract_features(analysis_url)

        # ── Step 4: Try External APIs (non-blocking) ───────
        # Update domain age with real WHOIS data if available
        whois_data = get_whois_info(domain)
        if whois_data and whois_data.get("domain_age_days") is not None:
            features["domain_age_days"] = whois_data["domain_age_days"]

        # Check Google Safe Browsing
        gsb_result = check_google_safe_browsing(url)

        # ── Step 5: ML Model Prediction ────────────────────
        model = PhishingModel.get_instance()
        prediction = model.predict(features)

        score = prediction["score"]
        status = prediction["status"]
        confidence = prediction["confidence"]

        # ── Step 6: Adjust based on external data ──────────
        # If Google Safe Browsing flags it, boost the score
        if gsb_result and gsb_result.get("is_threat"):
            score = max(score, 85)
            status = "phishing"
            confidence = max(confidence, 0.95)

        # ── Step 7: Apply protection level thresholds ──────
        if user_id:
            thresholds = SettingsModel.get_protection_thresholds(user_id)
            if score >= thresholds["block_threshold"]:
                status = "phishing"
            elif score >= thresholds["warn_threshold"]:
                status = "suspicious"
            else:
                status = "safe"

        # ── Step 8: Generate Reasons ───────────────────────
        reasons = generate_reasons(features, analysis_url)

        # Add external API reasons
        if gsb_result and gsb_result.get("is_threat"):
            reasons.insert(0, "Flagged by Google Safe Browsing API")

        if whois_data and whois_data.get("registrar"):
            if features["domain_age_days"] < 30:
                reasons.append(f"Registered with {whois_data['registrar']}")

        # Remove reasons for safe URLs (score under 10)
        if score < 10:
            reasons = []

        return {
            "url": url,
            "score": score,
            "status": status,
            "confidence": confidence,
            "features": features,
            "reasons": reasons,
            "source_match": None
        }

    @staticmethod
    def analyze_bulk(urls, user_id=None):
        """
        Analyze multiple URLs.

        Args:
            urls (list): List of URLs to analyze
            user_id (str, optional): User ID for list checks

        Returns:
            list: List of analysis results
        """
        results = []
        for url in urls:
            try:
                result = URLAnalyzer.analyze_url(url, user_id)
                results.append(result)
            except Exception as e:
                results.append({
                    "url": url,
                    "score": 50,
                    "status": "suspicious",
                    "confidence": 0.0,
                    "features": {},
                    "reasons": [f"Analysis error: {str(e)}"],
                    "source_match": None,
                    "error": str(e)
                })
        return results

    @staticmethod
    def quick_check(url):
        """
        Quick URL check without database operations.
        Used by the extension for fast responses.

        Args:
            url (str): URL to check

        Returns:
            dict: Minimal result with score and status
        """
        analysis_url = url if url.startswith(("http://", "https://")) else f"http://{url}"

        features = extract_features(analysis_url)
        model = PhishingModel.get_instance()
        prediction = model.predict(features)

        reasons = generate_reasons(features, analysis_url)
        if prediction["score"] < 10:
            reasons = []

        return {
            "url": url,
            "score": prediction["score"],
            "status": prediction["status"],
            "confidence": prediction["confidence"],
            "features": features,
            "reasons": reasons
        }
