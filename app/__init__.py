"""
BiomechanicsSimulator - Flask Application Factory

A web-based platform for orthopedic biomechanical simulations.
"""
from flask import Flask
from config import config


def create_app(config_name='default'):
    """
    Application factory for creating Flask app instances.

    Args:
        config_name: Configuration to use ('development', 'production', 'testing')

    Returns:
        Configured Flask application instance
    """
    app = Flask(__name__)
    app.config.from_object(config[config_name])

    # Register blueprints
    from app.routes.main import main_bp
    from app.routes.api import api_bp

    app.register_blueprint(main_bp)
    app.register_blueprint(api_bp, url_prefix='/api')

    return app
