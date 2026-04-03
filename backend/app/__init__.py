"""
============================================================
PhishNix Backend - Flask Application Factory
============================================================
Creates and configures the Flask application with all
extensions, middleware, and blueprint registrations.
"""

from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from pymongo import MongoClient
import os

from app.config import Config

# ── Global Extensions ──────────────────────────────────────
jwt = JWTManager()
mongo_client = None
db = None


def get_db():
    """Get the MongoDB database instance."""
    global db
    return db


def create_app(config_class=Config):
    """
    Flask application factory.
    Creates and configures the Flask app with all extensions and blueprints.
    """
    global mongo_client, db

    app = Flask(__name__)
    app.config.from_object(config_class)

    # ── Initialize CORS ────────────────────────────────────
    CORS(
        app,
        origins=app.config.get("CORS_ORIGINS", ["*"]),
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    )

    # ── Initialize JWT ─────────────────────────────────────
    jwt.init_app(app)

    # ── JWT Error Handlers ─────────────────────────────────
    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return {
            "success": False,
            "error": "Token has expired",
            "code": "TOKEN_EXPIRED"
        }, 401

    @jwt.invalid_token_loader
    def invalid_token_callback(error):
        return {
            "success": False,
            "error": "Invalid token",
            "code": "INVALID_TOKEN"
        }, 401

    @jwt.unauthorized_loader
    def missing_token_callback(error):
        return {
            "success": False,
            "error": "Authorization token is missing",
            "code": "MISSING_TOKEN"
        }, 401

    @jwt.revoked_token_loader
    def revoked_token_callback(jwt_header, jwt_payload):
        return {
            "success": False,
            "error": "Token has been revoked",
            "code": "TOKEN_REVOKED"
        }, 401

    # ── Initialize MongoDB ─────────────────────────────────
    try:
        mongo_client = MongoClient(
            app.config["MONGO_URI"],
            serverSelectionTimeoutMS=5000
        )
        db = mongo_client[app.config["MONGO_DB_NAME"]]

        # Create indexes for performance
        _create_indexes(db)
        app.logger.info("✅ MongoDB connected successfully")
    except Exception as e:
        app.logger.warning(f"⚠️  MongoDB connection failed: {e}")
        app.logger.warning("   Backend will run with limited functionality")

    # ── Ensure directories exist ───────────────────────────
    os.makedirs(app.config.get("REPORTS_DIR", "reports"), exist_ok=True)
    os.makedirs(
        os.path.dirname(app.config.get("ML_MODEL_PATH", "ml_models/model.joblib")),
        exist_ok=True
    )

    # ── Register Blueprints ────────────────────────────────
    from app.routes.auth import auth_bp
    from app.routes.scan import scan_bp
    from app.routes.history import history_bp
    from app.routes.stats import stats_bp
    from app.routes.blacklist import blacklist_bp
    from app.routes.whitelist import whitelist_bp
    from app.routes.settings import settings_bp
    from app.routes.report import report_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(scan_bp, url_prefix="/api/scan")
    app.register_blueprint(history_bp, url_prefix="/api/history")
    app.register_blueprint(stats_bp, url_prefix="/api/stats")
    app.register_blueprint(blacklist_bp, url_prefix="/api/blacklist")
    app.register_blueprint(whitelist_bp, url_prefix="/api/whitelist")
    app.register_blueprint(settings_bp, url_prefix="/api/settings")
    app.register_blueprint(report_bp, url_prefix="/api/report")

    # ── Health Check Route ─────────────────────────────────
    @app.route("/api/health", methods=["GET"])
    def health_check():
        """Health check endpoint for monitoring."""
        mongo_status = "connected"
        try:
            if mongo_client:
                mongo_client.admin.command("ping")
            else:
                mongo_status = "disconnected"
        except Exception:
            mongo_status = "disconnected"

        return {
            "success": True,
            "service": "PhishNix API",
            "version": "1.0.0",
            "status": "running",
            "database": mongo_status
        }, 200

    return app


def _create_indexes(database):
    """
    Create MongoDB indexes for optimal query performance.
    Called once during app initialization.
    """
    try:
        # Users collection indexes
        database.users.create_index("email", unique=True)

        # Scans collection indexes
        database.scans.create_index([("user_id", 1), ("timestamp", -1)])
        database.scans.create_index("timestamp")
        database.scans.create_index("status")
        database.scans.create_index("url")

        # Blacklist/Whitelist indexes
        database.blacklist.create_index([("user_id", 1), ("domain", 1)], unique=True)
        database.whitelist.create_index([("user_id", 1), ("domain", 1)], unique=True)

        # Settings index
        database.settings.create_index("user_id", unique=True)

        # Reports index
        database.reports.create_index([("user_id", 1), ("created_at", -1)])

    except Exception:
        pass  # Indexes may already exist
