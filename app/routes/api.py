"""
REST API routes for biomechanical calculations.
"""
from flask import Blueprint, request, jsonify
from app.simulators import (
    HipLeverModel,
    PelvicSpineModel,
    KneeKinematicsModel,
    ShoulderModel,
    SpineModel,
    FractureAnalysisModel,
)

api_bp = Blueprint('api', __name__)


@api_bp.route('/hip/lever/calculate', methods=['POST'])
def calculate_hip_lever():
    """
    Calculate hip lever mechanics.

    Request JSON:
        {
            "body_weight_kg": float,
            "l1_cm": float,
            "l2_cm": float,
            "activity": string (optional, default: "walking")
        }

    Returns:
        JSON with calculation results
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        l1 = data.get('l1_cm')
        l2 = data.get('l2_cm')
        activity = data.get('activity', 'walking')

        if not all([body_weight, l1, l2]):
            return jsonify({'error': 'Missing required parameters: body_weight_kg, l1_cm, l2_cm'}), 400

        model = HipLeverModel(
            body_weight_kg=float(body_weight),
            l1_bw_lever_cm=float(l1),
            l2_abd_lever_cm=float(l2)
        )

        result = model.calculate_mechanics(activity)
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/hip/lever/all-activities', methods=['POST'])
def calculate_hip_lever_all():
    """
    Calculate hip lever mechanics for all activities.

    Request JSON:
        {
            "body_weight_kg": float,
            "l1_cm": float,
            "l2_cm": float
        }

    Returns:
        JSON with results for all activity levels
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        l1 = data.get('l1_cm')
        l2 = data.get('l2_cm')

        if not all([body_weight, l1, l2]):
            return jsonify({'error': 'Missing required parameters'}), 400

        model = HipLeverModel(
            body_weight_kg=float(body_weight),
            l1_bw_lever_cm=float(l1),
            l2_abd_lever_cm=float(l2)
        )

        results = model.calculate_all_activities()
        return jsonify({'success': True, 'data': results})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/hip/lever/pathology', methods=['POST'])
def simulate_hip_pathology():
    """
    Simulate effect of femoral neck shortening.

    Request JSON:
        {
            "body_weight_kg": float,
            "l1_cm": float,
            "l2_cm": float,
            "neck_shortening_cm": float
        }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        l1 = data.get('l1_cm')
        l2 = data.get('l2_cm')
        shortening = data.get('neck_shortening_cm', 0)

        if not all([body_weight, l1, l2]):
            return jsonify({'error': 'Missing required parameters'}), 400

        model = HipLeverModel(
            body_weight_kg=float(body_weight),
            l1_bw_lever_cm=float(l1),
            l2_abd_lever_cm=float(l2)
        )

        result = model.simulate_pathology(float(shortening))
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/hip/lever/obesity', methods=['POST'])
def simulate_obesity_effect():
    """
    Simulate effect of weight gain on hip loading.

    Request JSON:
        {
            "body_weight_kg": float,
            "l1_cm": float,
            "l2_cm": float,
            "additional_weight_kg": float
        }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        l1 = data.get('l1_cm')
        l2 = data.get('l2_cm')
        additional = data.get('additional_weight_kg', 0)

        if not all([body_weight, l1, l2]):
            return jsonify({'error': 'Missing required parameters'}), 400

        model = HipLeverModel(
            body_weight_kg=float(body_weight),
            l1_bw_lever_cm=float(l1),
            l2_abd_lever_cm=float(l2)
        )

        result = model.simulate_obesity_effect(float(additional))
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/pelvic/calculate', methods=['POST'])
def calculate_pelvic_balance():
    """
    Calculate pelvic spine balance for a given posture.

    Request JSON:
        {
            "pelvic_incidence": float,
            "posture": string ("standing" or "sitting"),
            "lumbar_stiffness": float (0-1, optional, default: 0)
        }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        pi = data.get('pelvic_incidence')
        posture = data.get('posture', 'standing')
        stiffness = data.get('lumbar_stiffness', 0)

        if pi is None:
            return jsonify({'error': 'Missing required parameter: pelvic_incidence'}), 400

        model = PelvicSpineModel(pelvic_incidence=float(pi))
        result = model.calculate_posture(posture, float(stiffness))

        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/pelvic/compare', methods=['POST'])
def compare_pelvic_postures():
    """
    Compare standing and sitting pelvic parameters.

    Request JSON:
        {
            "pelvic_incidence": float,
            "lumbar_stiffness": float (0-1, optional, default: 0)
        }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        pi = data.get('pelvic_incidence')
        stiffness = data.get('lumbar_stiffness', 0)

        if pi is None:
            return jsonify({'error': 'Missing required parameter: pelvic_incidence'}), 400

        model = PelvicSpineModel(pelvic_incidence=float(pi))
        result = model.compare_postures(float(stiffness))

        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/pelvic/fusion-progression', methods=['POST'])
def simulate_fusion_progression():
    """
    Simulate progressive spinal fusion effects.

    Request JSON:
        {
            "pelvic_incidence": float
        }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        pi = data.get('pelvic_incidence')

        if pi is None:
            return jsonify({'error': 'Missing required parameter: pelvic_incidence'}), 400

        model = PelvicSpineModel(pelvic_incidence=float(pi))
        result = model.simulate_fusion_progression()

        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/pelvic/cup-position', methods=['POST'])
def calculate_cup_position():
    """
    Calculate recommended acetabular cup positioning.

    Request JSON:
        {
            "pelvic_incidence": float,
            "lumbar_stiffness": float (0-1, optional, default: 0)
        }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        pi = data.get('pelvic_incidence')
        stiffness = data.get('lumbar_stiffness', 0)

        if pi is None:
            return jsonify({'error': 'Missing required parameter: pelvic_incidence'}), 400

        model = PelvicSpineModel(pelvic_incidence=float(pi))
        result = model.calculate_safe_cup_position(float(stiffness))

        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/health', methods=['GET'])
def health_check():
    """API health check endpoint."""
    return jsonify({
        'status': 'healthy',
        'service': 'BiomechanicsSimulator API',
        'version': '1.0.0'
    })


# ============== KNEE KINEMATICS API ==============

@api_bp.route('/knee/patellofemoral', methods=['POST'])
def calculate_patellofemoral():
    """Calculate patellofemoral forces."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        q_angle = data.get('q_angle_deg', 14)
        flexion = data.get('knee_flexion_deg')
        quad_force = data.get('quadriceps_force_n')

        if not all([body_weight, flexion, quad_force]):
            return jsonify({'error': 'Missing required parameters'}), 400

        model = KneeKinematicsModel(float(body_weight), float(q_angle))
        result = model.calculate_patellofemoral_force(float(flexion), float(quad_force))
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/knee/tibiofemoral', methods=['POST'])
def calculate_tibiofemoral():
    """Calculate tibiofemoral loading."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        activity = data.get('activity', 'walking')

        if not body_weight:
            return jsonify({'error': 'Missing body_weight_kg'}), 400

        model = KneeKinematicsModel(float(body_weight))
        result = model.calculate_tibiofemoral_load(activity)
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/knee/all-activities', methods=['POST'])
def knee_all_activities():
    """Calculate knee loading for all activities."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        if not body_weight:
            return jsonify({'error': 'Missing body_weight_kg'}), 400

        model = KneeKinematicsModel(float(body_weight))
        result = model.calculate_all_activities()
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/knee/flexion-range', methods=['POST'])
def knee_flexion_range():
    """Calculate forces across knee flexion range."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        q_angle = data.get('q_angle_deg', 14)

        if not body_weight:
            return jsonify({'error': 'Missing body_weight_kg'}), 400

        model = KneeKinematicsModel(float(body_weight), float(q_angle))
        result = model.calculate_flexion_range()
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/knee/acl-strain', methods=['POST'])
def knee_acl_strain():
    """Analyze ACL strain."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        flexion = data.get('knee_flexion_deg')
        anterior_force = data.get('anterior_force_n')

        if not all([body_weight, flexion, anterior_force]):
            return jsonify({'error': 'Missing required parameters'}), 400

        model = KneeKinematicsModel(float(body_weight))
        result = model.analyze_acl_strain(float(flexion), float(anterior_force))
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


# ============== SHOULDER API ==============

@api_bp.route('/shoulder/abduction', methods=['POST'])
def calculate_shoulder_abduction():
    """Calculate shoulder forces during abduction."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        angle = data.get('abduction_angle_deg')
        load = data.get('external_load_kg', 0)

        if not all([body_weight, angle is not None]):
            return jsonify({'error': 'Missing required parameters'}), 400

        model = ShoulderModel(float(body_weight))
        result = model.calculate_abduction_forces(float(angle), float(load))
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/shoulder/abduction-range', methods=['POST'])
def shoulder_abduction_range():
    """Calculate forces across abduction range."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        load = data.get('external_load_kg', 0)

        if not body_weight:
            return jsonify({'error': 'Missing body_weight_kg'}), 400

        model = ShoulderModel(float(body_weight))
        result = model.calculate_abduction_range(float(load))
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/shoulder/rotator-cuff', methods=['POST'])
def shoulder_rotator_cuff():
    """Analyze rotator cuff balance."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        supra_strength = data.get('supraspinatus_strength_percent', 100)

        if not body_weight:
            return jsonify({'error': 'Missing body_weight_kg'}), 400

        model = ShoulderModel(float(body_weight))
        result = model.calculate_rotator_cuff_balance(float(supra_strength))
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/shoulder/lifting', methods=['POST'])
def shoulder_lifting():
    """Simulate shoulder loading during lifting."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        weight = data.get('weight_kg')
        height = data.get('lift_height', 'shoulder')

        if not all([body_weight, weight]):
            return jsonify({'error': 'Missing required parameters'}), 400

        model = ShoulderModel(float(body_weight))
        result = model.simulate_lifting_task(float(weight), height)
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


# ============== SPINE API ==============

@api_bp.route('/spine/disc-pressure', methods=['POST'])
def calculate_disc_pressure():
    """Calculate intervertebral disc pressure."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        posture = data.get('posture', 'standing_relaxed')

        if not body_weight:
            return jsonify({'error': 'Missing body_weight_kg'}), 400

        model = SpineModel(float(body_weight))
        result = model.calculate_disc_pressure(posture)
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/spine/all-postures', methods=['POST'])
def spine_all_postures():
    """Calculate disc pressure for all postures."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        if not body_weight:
            return jsonify({'error': 'Missing body_weight_kg'}), 400

        model = SpineModel(float(body_weight))
        result = model.calculate_all_postures()
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/spine/lifting', methods=['POST'])
def spine_lifting():
    """Calculate spine loading during lifting."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        load = data.get('load_kg')
        technique = data.get('technique', 'close_to_body')
        flexion = data.get('trunk_flexion_deg', 0)

        if not all([body_weight, load is not None]):
            return jsonify({'error': 'Missing required parameters'}), 400

        model = SpineModel(float(body_weight))
        result = model.calculate_lifting_load(float(load), technique, float(flexion))
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/spine/sitting-comparison', methods=['POST'])
def spine_sitting_comparison():
    """Compare sitting posture options."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        if not body_weight:
            return jsonify({'error': 'Missing body_weight_kg'}), 400

        model = SpineModel(float(body_weight))
        result = model.compare_sitting_options()
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


# ============== FRACTURE API ==============

@api_bp.route('/fracture/plate-analysis', methods=['POST'])
def fracture_plate_analysis():
    """Analyze plate fixation."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        material = data.get('plate_material', 'titanium')
        thickness = data.get('plate_thickness_mm', 4.5)
        width = data.get('plate_width_mm', 12)
        working_length = data.get('working_length_mm', 60)
        fracture_type = data.get('fracture_type', 'simple_transverse')

        if not body_weight:
            return jsonify({'error': 'Missing body_weight_kg'}), 400

        model = FractureAnalysisModel(float(body_weight))
        result = model.analyze_plate_fixation(
            material, float(thickness), float(width),
            float(working_length), fracture_type
        )
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/fracture/nail-analysis', methods=['POST'])
def fracture_nail_analysis():
    """Analyze intramedullary nail fixation."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        material = data.get('nail_material', 'titanium')
        diameter = data.get('nail_diameter_mm', 11)
        fracture_type = data.get('fracture_type', 'simple_transverse')

        if not body_weight:
            return jsonify({'error': 'Missing body_weight_kg'}), 400

        model = FractureAnalysisModel(float(body_weight))
        result = model.analyze_nail_fixation(material, float(diameter), fracture_type)
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/fracture/healing', methods=['POST'])
def fracture_healing():
    """Calculate fracture healing progression."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        fracture_type = data.get('fracture_type', 'simple_transverse')
        weeks = data.get('weeks_post_injury', 0)
        smoking = data.get('smoking', False)
        diabetes = data.get('diabetes', False)

        if not body_weight:
            return jsonify({'error': 'Missing body_weight_kg'}), 400

        model = FractureAnalysisModel(float(body_weight))
        result = model.calculate_healing_progression(
            fracture_type, int(weeks), smoking, diabetes
        )
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500


@api_bp.route('/fracture/compare-fixation', methods=['POST'])
def fracture_compare_fixation():
    """Compare plate vs nail fixation."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        body_weight = data.get('body_weight_kg')
        fracture_type = data.get('fracture_type', 'simple_transverse')

        if not body_weight:
            return jsonify({'error': 'Missing body_weight_kg'}), 400

        model = FractureAnalysisModel(float(body_weight))
        result = model.compare_fixation_methods(fracture_type)
        return jsonify({'success': True, 'data': result})

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Calculation error: {str(e)}'}), 500
