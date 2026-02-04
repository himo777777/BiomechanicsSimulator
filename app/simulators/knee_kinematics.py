"""
Knee Kinematics Model

Simulates knee joint biomechanics including:
- Patellofemoral contact forces
- Tibiofemoral loading during activities
- Quadriceps force requirements
- ACL/PCL strain estimation

Key Concepts:
- Patellofemoral force increases exponentially with knee flexion
- Tibiofemoral load can reach 6-8x body weight during stairs
- Q-angle affects patellar tracking and lateral forces
"""
import math


class KneeKinematicsModel:
    """
    Biomechanical model of knee joint kinematics and loading.

    The knee is the largest joint in the body and experiences complex
    loading patterns during daily activities. This model calculates
    forces based on established biomechanical relationships.
    """

    # Activity multipliers for tibiofemoral loading (based on literature)
    ACTIVITY_LOADS = {
        'lying': 0.0,
        'standing': 1.0,
        'walking': 2.8,
        'stairs_up': 4.4,
        'stairs_down': 5.5,
        'squatting': 7.6,
        'running': 8.0,
        'jumping_landing': 12.0,
    }

    # Normal ranges
    NORMAL_Q_ANGLE_MALE = (10, 14)  # degrees
    NORMAL_Q_ANGLE_FEMALE = (14, 18)  # degrees
    MAX_FLEXION_NORMAL = 140  # degrees

    def __init__(self, body_weight_kg: float, q_angle_deg: float = 14):
        """
        Initialize the knee kinematics model.

        Args:
            body_weight_kg: Patient's body weight in kilograms
            q_angle_deg: Quadriceps angle in degrees (normal: 10-18°)
        """
        if body_weight_kg <= 0:
            raise ValueError("Body weight must be positive")
        if q_angle_deg < 0 or q_angle_deg > 30:
            raise ValueError("Q-angle must be between 0 and 30 degrees")

        self.body_weight_kg = body_weight_kg
        self.body_weight_n = body_weight_kg * 9.81
        self.q_angle = q_angle_deg

    def calculate_patellofemoral_force(self, knee_flexion_deg: float, quadriceps_force_n: float) -> dict:
        """
        Calculate patellofemoral contact force.

        The patellofemoral force increases with knee flexion due to the
        changing angle between patellar tendon and quadriceps tendon.

        PF Force ≈ 2 × Q_force × sin(flexion/2)

        Args:
            knee_flexion_deg: Knee flexion angle in degrees (0 = full extension)
            quadriceps_force_n: Quadriceps muscle force in Newtons

        Returns:
            Dictionary with patellofemoral force calculations
        """
        if knee_flexion_deg < 0 or knee_flexion_deg > 160:
            raise ValueError("Knee flexion must be between 0 and 160 degrees")
        if quadriceps_force_n < 0:
            raise ValueError("Quadriceps force must be non-negative")

        # Convert to radians
        flexion_rad = math.radians(knee_flexion_deg)

        # Patellofemoral force calculation (simplified model)
        # Based on: PF = 2 * Fq * sin(theta/2)
        pf_force = 2 * quadriceps_force_n * math.sin(flexion_rad / 2)

        # Contact area decreases with flexion (simplified)
        # At 0°: ~2.5 cm², at 90°: ~4 cm², at 120°: ~3 cm²
        if knee_flexion_deg <= 90:
            contact_area_cm2 = 2.5 + (knee_flexion_deg / 90) * 1.5
        else:
            contact_area_cm2 = 4.0 - ((knee_flexion_deg - 90) / 30) * 1.0

        # Contact pressure (MPa)
        contact_pressure_mpa = (pf_force / (contact_area_cm2 * 100)) if contact_area_cm2 > 0 else 0

        # Lateral force component (influenced by Q-angle)
        lateral_force = pf_force * math.sin(math.radians(self.q_angle))

        return {
            'knee_flexion_deg': knee_flexion_deg,
            'quadriceps_force_n': round(quadriceps_force_n, 1),
            'patellofemoral_force_n': round(pf_force, 1),
            'pf_force_body_weight': round(pf_force / self.body_weight_n, 2),
            'contact_area_cm2': round(contact_area_cm2, 2),
            'contact_pressure_mpa': round(contact_pressure_mpa, 2),
            'lateral_force_n': round(lateral_force, 1),
            'q_angle_deg': self.q_angle,
            'risk_assessment': self._assess_pf_risk(contact_pressure_mpa, lateral_force),
        }

    def calculate_tibiofemoral_load(self, activity: str) -> dict:
        """
        Calculate tibiofemoral joint loading for various activities.

        Args:
            activity: Type of activity (see ACTIVITY_LOADS)

        Returns:
            Dictionary with tibiofemoral loading calculations
        """
        if activity not in self.ACTIVITY_LOADS:
            valid = ', '.join(self.ACTIVITY_LOADS.keys())
            raise ValueError(f"Unknown activity. Valid options: {valid}")

        multiplier = self.ACTIVITY_LOADS[activity]
        load_n = self.body_weight_n * multiplier

        # Estimate quadriceps force needed (rough approximation)
        # Quads need to generate ~4-8x the joint load moment
        quad_force_estimate = load_n * 1.5

        # Estimate typical flexion angle for activity
        typical_flexion = self._get_typical_flexion(activity)

        return {
            'activity': activity,
            'tibiofemoral_load_n': round(load_n, 1),
            'load_body_weight_multiple': multiplier,
            'estimated_quad_force_n': round(quad_force_estimate, 1),
            'typical_flexion_deg': typical_flexion,
            'clinical_note': self._get_activity_note(activity, multiplier),
        }

    def calculate_all_activities(self) -> list[dict]:
        """Calculate tibiofemoral loading for all activities."""
        return [self.calculate_tibiofemoral_load(activity) for activity in self.ACTIVITY_LOADS]

    def calculate_flexion_range(self, max_flexion: float = 140, step: float = 10) -> list[dict]:
        """
        Calculate patellofemoral forces across flexion range.

        Args:
            max_flexion: Maximum flexion angle to calculate
            step: Increment between calculations

        Returns:
            List of results for each flexion angle
        """
        results = []
        # Assume moderate activity quadriceps force (2x BW)
        quad_force = self.body_weight_n * 2

        flexion = 0
        while flexion <= max_flexion:
            result = self.calculate_patellofemoral_force(flexion, quad_force)
            results.append(result)
            flexion += step

        return results

    def analyze_acl_strain(self, knee_flexion_deg: float, anterior_tibial_force_n: float) -> dict:
        """
        Estimate ACL strain based on knee position and applied force.

        ACL strain is highest at low flexion angles (0-30°) with anterior tibial translation.

        Args:
            knee_flexion_deg: Knee flexion angle
            anterior_tibial_force_n: Anterior shear force on tibia

        Returns:
            ACL strain analysis
        """
        if knee_flexion_deg < 0:
            raise ValueError("Flexion angle must be non-negative")

        # ACL strain factor decreases with flexion (simplified model)
        # Peak strain near full extension
        if knee_flexion_deg <= 30:
            strain_factor = 1.0 - (knee_flexion_deg / 30) * 0.3
        elif knee_flexion_deg <= 90:
            strain_factor = 0.7 - ((knee_flexion_deg - 30) / 60) * 0.4
        else:
            strain_factor = 0.3

        # Estimated ACL force
        acl_force = anterior_tibial_force_n * strain_factor

        # ACL can typically withstand ~2000N before failure
        acl_capacity_n = 2000
        load_ratio = acl_force / acl_capacity_n

        return {
            'knee_flexion_deg': knee_flexion_deg,
            'anterior_force_n': round(anterior_tibial_force_n, 1),
            'estimated_acl_force_n': round(acl_force, 1),
            'strain_factor': round(strain_factor, 2),
            'load_ratio': round(load_ratio, 3),
            'risk_level': 'high' if load_ratio > 0.5 else 'moderate' if load_ratio > 0.3 else 'low',
            'clinical_note': (
                f"ACL experiences highest strain near full extension. "
                f"Current load ratio: {round(load_ratio * 100, 1)}% of estimated failure load."
            ),
        }

    def simulate_obesity_effect(self, additional_weight_kg: float) -> dict:
        """
        Simulate effect of weight gain on knee loading.

        Args:
            additional_weight_kg: Additional body weight

        Returns:
            Comparison of knee loads at baseline vs increased weight
        """
        if additional_weight_kg < 0:
            raise ValueError("Additional weight must be non-negative")

        baseline_stair = self.calculate_tibiofemoral_load('stairs_down')

        heavier_model = KneeKinematicsModel(
            self.body_weight_kg + additional_weight_kg,
            self.q_angle
        )
        heavier_stair = heavier_model.calculate_tibiofemoral_load('stairs_down')

        load_increase = heavier_stair['tibiofemoral_load_n'] - baseline_stair['tibiofemoral_load_n']

        return {
            'baseline_load_n': baseline_stair['tibiofemoral_load_n'],
            'increased_load_n': heavier_stair['tibiofemoral_load_n'],
            'load_increase_n': round(load_increase, 1),
            'load_increase_percent': round((load_increase / baseline_stair['tibiofemoral_load_n']) * 100, 1),
            'weight_increase_kg': additional_weight_kg,
            'clinical_note': (
                f"Each kg of body weight adds approximately {round(load_increase / additional_weight_kg * 9.81 / 9.81, 1)}x "
                f"that weight to knee joint loading during stair descent. "
                f"Weight loss is one of the most effective treatments for knee osteoarthritis."
            ) if additional_weight_kg > 0 else "No weight change.",
        }

    def _assess_pf_risk(self, pressure_mpa: float, lateral_force: float) -> dict:
        """Assess patellofemoral pain/OA risk."""
        risk_factors = []

        if pressure_mpa > 3.5:
            risk_factors.append("High contact pressure - increased cartilage wear risk")
        if lateral_force > self.body_weight_n * 0.3:
            risk_factors.append("Elevated lateral force - patellar tracking issues possible")
        if self.q_angle > 20:
            risk_factors.append("Increased Q-angle - higher lateral patellar stress")

        if len(risk_factors) >= 2:
            level = 'high'
        elif len(risk_factors) == 1:
            level = 'moderate'
        else:
            level = 'low'

        return {
            'level': level,
            'factors': risk_factors if risk_factors else ['No significant risk factors identified'],
        }

    def _get_typical_flexion(self, activity: str) -> int:
        """Get typical knee flexion for an activity."""
        flexion_map = {
            'lying': 0,
            'standing': 5,
            'walking': 60,
            'stairs_up': 80,
            'stairs_down': 90,
            'squatting': 130,
            'running': 45,
            'jumping_landing': 30,
        }
        return flexion_map.get(activity, 0)

    def _get_activity_note(self, activity: str, multiplier: float) -> str:
        """Get clinical note for activity."""
        if multiplier <= 1:
            return "Minimal joint loading in this position."
        elif multiplier <= 3:
            return "Moderate loading - generally well tolerated."
        elif multiplier <= 6:
            return "High loading - may cause discomfort in arthritic knees."
        else:
            return "Very high loading - avoid or modify if knee symptoms present."
