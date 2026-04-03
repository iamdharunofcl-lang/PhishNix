"""
============================================================
PhishNix Backend - Application Entry Point
============================================================
Initializes and runs the Flask application server.
"""

from app import create_app

# Create the Flask application using the factory pattern
app = create_app()

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )
