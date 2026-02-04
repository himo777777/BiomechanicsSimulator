"""
Main routes for BiomechanicsSimulator web interface.
"""
from flask import Blueprint, render_template

main_bp = Blueprint('main', __name__)


@main_bp.route('/')
def index():
    """Home page with simulator selection."""
    simulators = [
        {
            'id': 'hip-lever',
            'name': 'Hip Lever Mechanics',
            'description': 'Calculate joint reactive forces using Charnley lever-arm concept',
            'icon': 'bi-arrow-left-right',
            'url': '/hip/lever',
            'category': 'hip',
        },
        {
            'id': 'pelvic-balance',
            'name': 'Pelvic Spine Balance',
            'description': 'Analyze spinopelvic parameters (PI, PT, SS) and fusion effects',
            'icon': 'bi-rulers',
            'url': '/hip/pelvic',
            'category': 'hip',
        },
        {
            'id': 'knee-kinematics',
            'name': 'Knee Kinematics',
            'description': 'Patellofemoral forces, tibiofemoral loading, and ACL strain analysis',
            'icon': 'bi-gear',
            'url': '/knee/kinematics',
            'category': 'knee',
        },
        {
            'id': 'shoulder-mechanics',
            'name': 'Shoulder Mechanics',
            'description': 'Rotator cuff balance, deltoid forces, and impingement risk',
            'icon': 'bi-arrows-angle-expand',
            'url': '/shoulder/mechanics',
            'category': 'shoulder',
        },
        {
            'id': 'spine-loading',
            'name': 'Spine Loading',
            'description': 'Intervertebral disc pressure based on Nachemson studies',
            'icon': 'bi-box-seam',
            'url': '/spine/loading',
            'category': 'spine',
        },
        {
            'id': 'fracture-analysis',
            'name': 'Fracture Mechanics',
            'description': 'Plate vs nail fixation, stress shielding, and healing progression',
            'icon': 'bi-bandaid',
            'url': '/fracture/analysis',
            'category': 'fracture',
        },
    ]
    return render_template('index.html', simulators=simulators)


@main_bp.route('/hip/lever')
def hip_lever():
    """Hip lever mechanics simulator page."""
    return render_template('hip/lever.html')


@main_bp.route('/hip/pelvic')
def hip_pelvic():
    """Pelvic spine balance simulator page."""
    return render_template('hip/pelvic.html')


@main_bp.route('/knee/kinematics')
def knee_kinematics():
    """Knee kinematics simulator page."""
    return render_template('knee/kinematics.html')


@main_bp.route('/shoulder/mechanics')
def shoulder_mechanics():
    """Shoulder mechanics simulator page."""
    return render_template('shoulder/mechanics.html')


@main_bp.route('/spine/loading')
def spine_loading():
    """Spine loading simulator page."""
    return render_template('spine/loading.html')


@main_bp.route('/fracture/analysis')
def fracture_analysis():
    """Fracture analysis simulator page."""
    return render_template('fracture/analysis.html')
