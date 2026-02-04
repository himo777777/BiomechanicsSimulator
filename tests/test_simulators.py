"""
Unit tests for biomechanical simulators.
"""
import pytest
from app.simulators import (
    HipLeverModel,
    PelvicSpineModel,
    KneeKinematicsModel,
    ShoulderModel,
    SpineModel,
    FractureAnalysisModel,
)


class TestHipLeverModel:
    """Tests for Hip Lever Model."""

    def test_initialization(self):
        """Test model initialization with valid parameters."""
        model = HipLeverModel(body_weight_kg=80, l1_bw_lever_cm=10, l2_abd_lever_cm=4)
        assert model.body_weight_kg == 80
        assert model.l1 == 10
        assert model.l2 == 4
        assert model.body_weight_n == pytest.approx(784.8, rel=0.01)

    def test_invalid_weight(self):
        """Test that negative weight raises error."""
        with pytest.raises(ValueError):
            HipLeverModel(body_weight_kg=-10, l1_bw_lever_cm=10, l2_abd_lever_cm=4)

    def test_invalid_lever_arms(self):
        """Test that negative lever arms raise error."""
        with pytest.raises(ValueError):
            HipLeverModel(body_weight_kg=80, l1_bw_lever_cm=-10, l2_abd_lever_cm=4)

    def test_lever_ratio(self):
        """Test lever ratio calculation."""
        model = HipLeverModel(body_weight_kg=80, l1_bw_lever_cm=10, l2_abd_lever_cm=4)
        assert model.lever_ratio == 2.5

    def test_walking_mechanics(self):
        """Test mechanics during walking (2.5x multiplier)."""
        model = HipLeverModel(body_weight_kg=80, l1_bw_lever_cm=10, l2_abd_lever_cm=4)
        result = model.calculate_mechanics('walking')

        assert result['activity'] == 'walking'
        assert result['activity_multiplier'] == 2.5
        assert result['lever_ratio'] == 2.5
        # JRF should be significantly higher than body weight during walking
        assert result['jrf_body_weight_multiple'] > 3

    def test_lying_mechanics(self):
        """Test mechanics when lying (0x multiplier)."""
        model = HipLeverModel(body_weight_kg=80, l1_bw_lever_cm=10, l2_abd_lever_cm=4)
        result = model.calculate_mechanics('lying')

        assert result['body_weight_force_n'] == 0
        assert result['required_abductor_force_n'] == 0
        assert result['joint_reactive_force_n'] == 0

    def test_invalid_activity(self):
        """Test that invalid activity raises error."""
        model = HipLeverModel(body_weight_kg=80, l1_bw_lever_cm=10, l2_abd_lever_cm=4)
        with pytest.raises(ValueError):
            model.calculate_mechanics('swimming')

    def test_all_activities(self):
        """Test calculation for all activities."""
        model = HipLeverModel(body_weight_kg=80, l1_bw_lever_cm=10, l2_abd_lever_cm=4)
        results = model.calculate_all_activities()

        assert len(results) == 8  # Number of defined activities
        assert all('activity' in r for r in results)
        assert all('jrf_body_weight_multiple' in r for r in results)

    def test_pathology_simulation(self):
        """Test neck shortening simulation."""
        model = HipLeverModel(body_weight_kg=80, l1_bw_lever_cm=10, l2_abd_lever_cm=4)
        result = model.simulate_pathology(neck_shortening_cm=1)

        assert 'normal' in result
        assert 'pathological' in result
        assert result['pathological']['lever_ratio'] > result['normal']['lever_ratio']
        assert result['jrf_increase_percent'] > 0

    def test_obesity_simulation(self):
        """Test weight gain simulation."""
        model = HipLeverModel(body_weight_kg=80, l1_bw_lever_cm=10, l2_abd_lever_cm=4)
        result = model.simulate_obesity_effect(additional_weight_kg=20)

        assert result['weight_increase_kg'] == 20
        assert result['weight_increase_percent'] == 25
        assert result['increased_weight']['joint_reactive_force_n'] > result['baseline']['joint_reactive_force_n']


class TestPelvicSpineModel:
    """Tests for Pelvic Spine Model."""

    def test_initialization(self):
        """Test model initialization with valid PI."""
        model = PelvicSpineModel(pelvic_incidence=50)
        assert model.pi == 50

    def test_invalid_pi(self):
        """Test that invalid PI values raise error."""
        with pytest.raises(ValueError):
            PelvicSpineModel(pelvic_incidence=0)
        with pytest.raises(ValueError):
            PelvicSpineModel(pelvic_incidence=100)

    def test_standing_posture(self):
        """Test calculation for standing posture."""
        model = PelvicSpineModel(pelvic_incidence=50)
        result = model.calculate_posture('standing')

        assert result['posture'] == 'standing'
        assert result['pelvic_incidence_deg'] == 50
        # PI = PT + SS should hold
        assert result['pelvic_tilt_deg'] + result['sacral_slope_deg'] == pytest.approx(50)

    def test_sitting_posture(self):
        """Test calculation for sitting posture."""
        model = PelvicSpineModel(pelvic_incidence=50)
        result = model.calculate_posture('sitting')

        assert result['posture'] == 'sitting'
        # PT should increase when sitting (normal spine)
        standing = model.calculate_posture('standing')
        assert result['pelvic_tilt_deg'] > standing['pelvic_tilt_deg']

    def test_fusion_effect(self):
        """Test effect of spinal fusion on sitting posture."""
        model = PelvicSpineModel(pelvic_incidence=50)

        # Normal spine sitting
        normal_sitting = model.calculate_posture('sitting', lumbar_stiffness=0)

        # Fused spine sitting
        fused_sitting = model.calculate_posture('sitting', lumbar_stiffness=0.8)

        # With fusion, PT increase is limited
        assert fused_sitting['pelvic_tilt_deg'] < normal_sitting['pelvic_tilt_deg']
        assert fused_sitting['anteversion_change_deg'] < normal_sitting['anteversion_change_deg']

    def test_posture_comparison(self):
        """Test standing vs sitting comparison."""
        model = PelvicSpineModel(pelvic_incidence=50)
        result = model.compare_postures(lumbar_stiffness=0)

        assert 'standing' in result
        assert 'sitting' in result
        assert 'transition' in result
        assert result['transition']['pt_change_deg'] > 0

    def test_fusion_progression(self):
        """Test fusion progression simulation."""
        model = PelvicSpineModel(pelvic_incidence=50)
        results = model.simulate_fusion_progression()

        assert len(results) == 11  # 0%, 10%, ..., 100%
        # Mobility should decrease with stiffness
        assert results[0]['mobility_preserved'] == 100
        assert results[-1]['mobility_preserved'] == 0

    def test_cup_position_recommendation(self):
        """Test acetabular cup position recommendation."""
        model = PelvicSpineModel(pelvic_incidence=50)

        # Normal spine - standard positioning
        normal = model.calculate_safe_cup_position(lumbar_stiffness=0)
        assert normal['adjustment_deg'] == pytest.approx(0, abs=1)

        # Fused spine - needs adjustment
        fused = model.calculate_safe_cup_position(lumbar_stiffness=0.8)
        assert fused['adjustment_deg'] > 0
        assert fused['recommended_anteversion_deg'] > fused['standard_anteversion_deg']

    def test_risk_assessment(self):
        """Test dislocation risk assessment."""
        model = PelvicSpineModel(pelvic_incidence=50)

        # Normal spine sitting - low risk
        normal = model.calculate_posture('sitting', lumbar_stiffness=0)
        assert normal['risk_level'] == 'low'

        # Severely fused spine sitting - high risk
        fused = model.calculate_posture('sitting', lumbar_stiffness=0.9)
        assert fused['risk_level'] in ('moderate', 'high')


class TestKneeKinematicsModel:
    """Tests for Knee Kinematics Model."""

    def test_initialization(self):
        """Test model initialization."""
        model = KneeKinematicsModel(body_weight_kg=80)
        assert model.body_weight_kg == 80
        assert model.q_angle == 14  # default

    def test_patellofemoral_force(self):
        """Test patellofemoral force calculation."""
        model = KneeKinematicsModel(body_weight_kg=80)
        result = model.calculate_patellofemoral_force(90, 1500)

        assert 'patellofemoral_force_n' in result
        assert 'contact_pressure_mpa' in result
        assert result['knee_flexion_deg'] == 90

    def test_tibiofemoral_load(self):
        """Test tibiofemoral loading."""
        model = KneeKinematicsModel(body_weight_kg=80)
        result = model.calculate_tibiofemoral_load('walking')

        assert result['activity'] == 'walking'
        assert result['load_body_weight_multiple'] == 2.8

    def test_all_activities(self):
        """Test all activities calculation."""
        model = KneeKinematicsModel(body_weight_kg=80)
        results = model.calculate_all_activities()

        assert len(results) == 8
        assert all('activity' in r for r in results)

    def test_acl_strain_analysis(self):
        """Test ACL strain analysis."""
        model = KneeKinematicsModel(body_weight_kg=80)
        result = model.analyze_acl_strain(15, 500)

        assert 'strain_factor' in result
        assert 'risk_level' in result
        # Low flexion should have higher strain factor
        assert result['strain_factor'] > 0.8


class TestShoulderModel:
    """Tests for Shoulder Model."""

    def test_initialization(self):
        """Test model initialization."""
        model = ShoulderModel(body_weight_kg=80)
        assert model.body_weight_kg == 80
        assert model.arm_length == 60  # default

    def test_abduction_forces(self):
        """Test abduction force calculation."""
        model = ShoulderModel(body_weight_kg=80)
        result = model.calculate_abduction_forces(90, 5)

        assert 'deltoid_force_n' in result
        assert 'rotator_cuff_force_n' in result
        assert 'in_impingement_zone' in result
        assert result['in_impingement_zone'] is True  # 90° is in impingement zone

    def test_rotator_cuff_balance(self):
        """Test rotator cuff balance analysis."""
        model = ShoulderModel(body_weight_kg=80)

        # Normal
        normal = model.calculate_rotator_cuff_balance(100)
        assert normal['force_couple_ratio'] < 1.5

        # Torn supraspinatus
        torn = model.calculate_rotator_cuff_balance(25)
        assert torn['force_couple_ratio'] > normal['force_couple_ratio']

    def test_lifting_task(self):
        """Test lifting task simulation."""
        model = ShoulderModel(body_weight_kg=80)
        result = model.simulate_lifting_task(10, 'shoulder')

        assert 'forces' in result
        assert 'repetitive_strain_risk' in result


class TestSpineModel:
    """Tests for Spine Model."""

    def test_initialization(self):
        """Test model initialization."""
        model = SpineModel(body_weight_kg=80)
        assert model.body_weight_kg == 80

    def test_disc_pressure(self):
        """Test disc pressure calculation."""
        model = SpineModel(body_weight_kg=80)

        standing = model.calculate_disc_pressure('standing_relaxed')
        sitting = model.calculate_disc_pressure('sitting_slouched')

        assert standing['pressure_multiplier'] == 1.0
        assert sitting['disc_pressure_mpa'] > standing['disc_pressure_mpa']

    def test_all_postures(self):
        """Test all postures calculation."""
        model = SpineModel(body_weight_kg=80)
        results = model.calculate_all_postures()

        assert len(results) == 10
        assert all('disc_pressure_mpa' in r for r in results)

    def test_lifting_load(self):
        """Test lifting load calculation."""
        model = SpineModel(body_weight_kg=80)

        good = model.calculate_lifting_load(20, 'close_to_body', 20)
        bad = model.calculate_lifting_load(20, 'jerky_lift', 40)

        assert bad['disc_pressure_mpa'] > good['disc_pressure_mpa']

    def test_sitting_comparison(self):
        """Test sitting comparison."""
        model = SpineModel(body_weight_kg=80)
        result = model.compare_sitting_options()

        assert 'best_option' in result
        assert result['best_option'] == 'sitting_with_back_support'


class TestFractureAnalysisModel:
    """Tests for Fracture Analysis Model."""

    def test_initialization(self):
        """Test model initialization."""
        model = FractureAnalysisModel(body_weight_kg=80)
        assert model.body_weight_kg == 80

    def test_plate_analysis(self):
        """Test plate fixation analysis."""
        model = FractureAnalysisModel(body_weight_kg=80)
        result = model.analyze_plate_fixation(
            'titanium', 4.5, 12, 60, 'simple_transverse'
        )

        assert 'plate_load_share_percent' in result
        assert 'bone_load_share_percent' in result
        assert 'stress_shielding' in result
        assert result['plate_load_share_percent'] + result['bone_load_share_percent'] == pytest.approx(100, abs=1)

    def test_nail_analysis(self):
        """Test nail fixation analysis."""
        model = FractureAnalysisModel(body_weight_kg=80)
        result = model.analyze_nail_fixation('titanium', 11, 'simple_transverse')

        assert 'bending_stiffness_nmm2' in result
        assert 'advantages' in result

    def test_healing_progression(self):
        """Test healing progression calculation."""
        model = FractureAnalysisModel(body_weight_kg=80)

        early = model.calculate_healing_progression('simple_transverse', 2)
        late = model.calculate_healing_progression('simple_transverse', 10)

        assert early['healing_progress_percent'] < late['healing_progress_percent']
        assert early['estimated_callus_strength_percent'] < late['estimated_callus_strength_percent']

    def test_healing_risk_factors(self):
        """Test healing with risk factors."""
        model = FractureAnalysisModel(body_weight_kg=80)

        normal = model.calculate_healing_progression('simple_transverse', 6)
        smoker = model.calculate_healing_progression('simple_transverse', 6, smoking=True)

        assert smoker['expected_healing_weeks'] > normal['expected_healing_weeks']

    def test_fixation_comparison(self):
        """Test fixation method comparison."""
        model = FractureAnalysisModel(body_weight_kg=80)
        result = model.compare_fixation_methods('simple_transverse')

        assert 'plate_analysis' in result
        assert 'nail_analysis' in result
        assert 'recommendation' in result


if __name__ == '__main__':
    pytest.main([__file__, '-v'])
