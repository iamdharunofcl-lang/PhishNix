"""
============================================================
PhishNix Backend - Configuration
============================================================
Application configuration loaded from environment variables
with sensible defaults for development.
"""

import os
from datetime import timedelta
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()


class Config:
    """Base configuration class for the PhishNix Flask application."""

    # ── Flask Core ──────────────────────────────────────────
    SECRET_KEY = os.getenv("SECRET_KEY", "phishnix-secret-key-change-in-production")
    DEBUG = os.getenv("FLASK_DEBUG", "True").lower() == "true"

    # ── MongoDB ─────────────────────────────────────────────
    MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/")
    MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "phishnix")

    # ── JWT Authentication ──────────────────────────────────
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "phishnix-jwt-secret-change-in-production")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(
        hours=int(os.getenv("JWT_ACCESS_TOKEN_HOURS", "24"))
    )
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(
        days=int(os.getenv("JWT_REFRESH_TOKEN_DAYS", "30"))
    )
    JWT_TOKEN_LOCATION = ["headers"]
    JWT_HEADER_NAME = "Authorization"
    JWT_HEADER_TYPE = "Bearer"

    # ── CORS ────────────────────────────────────────────────
    CORS_ORIGINS = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://localhost:3000,chrome-extension://*"
    ).split(",")

    # ── ML Model ────────────────────────────────────────────
    ML_MODEL_PATH = os.getenv(
        "ML_MODEL_PATH",
        os.path.join(os.path.dirname(os.path.dirname(__file__)), "ml_models", "phishing_model.joblib")
    )
    ML_SCALER_PATH = os.getenv(
        "ML_SCALER_PATH",
        os.path.join(os.path.dirname(os.path.dirname(__file__)), "ml_models", "scaler.joblib")
    )

    # ── External APIs ──────────────────────────────────────
    GOOGLE_SAFE_BROWSING_KEY = os.getenv("GOOGLE_SAFE_BROWSING_KEY", "")
    WHOIS_TIMEOUT = int(os.getenv("WHOIS_TIMEOUT", "5"))

    # ── Report Storage ──────────────────────────────────────
    REPORTS_DIR = os.getenv(
        "REPORTS_DIR",
        os.path.join(os.path.dirname(os.path.dirname(__file__)), "reports")
    )

    # ── Rate Limiting ───────────────────────────────────────
    SCAN_RATE_LIMIT = int(os.getenv("SCAN_RATE_LIMIT", "100"))  # scans per minute
    BULK_SCAN_MAX = int(os.getenv("BULK_SCAN_MAX", "50"))  # max URLs in bulk scan
