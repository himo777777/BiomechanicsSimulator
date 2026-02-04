#!/usr/bin/env python3
"""
BiomechanicsSimulator - Entry Point

A web-based platform for orthopedic biomechanical simulations.
Educational tool for understanding forces, moments, and joint mechanics.
"""
import os
from app import create_app

# Create application instance
app = create_app(os.environ.get('FLASK_CONFIG', 'development'))

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5002))
    debug = os.environ.get('FLASK_DEBUG', 'true').lower() == 'true'

    print(f"""
    ╔══════════════════════════════════════════════════════════╗
    ║           BiomechanicsSimulator v1.0.0                   ║
    ║      Orthopedic Biomechanics Educational Platform        ║
    ╠══════════════════════════════════════════════════════════╣
    ║  Server running at: http://localhost:{port}                 ║
    ║                                                          ║
    ║  Available Simulators:                                   ║
    ║  • Hip Lever Mechanics  →  /hip/lever                    ║
    ║  • Pelvic Spine Balance →  /hip/pelvic                   ║
    ║                                                          ║
    ║  API Health Check: http://localhost:{port}/api/health       ║
    ╚══════════════════════════════════════════════════════════╝
    """)

    app.run(host='0.0.0.0', port=port, debug=debug)
