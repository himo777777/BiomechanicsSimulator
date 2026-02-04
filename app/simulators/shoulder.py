"""
Shoulder Model - Rotator Cuff Mechanics

Simulates shoulder joint biomechanics including:
- Glenohumeral joint forces
- Rotator cuff muscle contributions
- Subacromial impingement risk
- Deltoid vs rotator cuff force balance

Key Concepts:
- Rotator cuff stabilizes humeral head in glenoid (concavity compression)
- Deltoid generates abduction torque but also superior shear
- Imbalance leads to superior migration and impingement
"""
import math


class ShoulderModel:
    """
    Biomechanical model of shoulder joint mechanics.

    The shoulder has the greatest range of motion of any joint but
    relies heavily on muscular stabilization. The rotator cuff muscles
    compress the humeral head into the shallow glenoid while the
    deltoid provides powerful abduction.
    """

    # Muscle contribution factors for abduction (simplified)
    MUSCLE_CONTRIBUTIONS = {
        'deltoid': 0.50,           # Primary abductor
        'supraspinatus': 0.25,     # Initiates abduction, stabilizer
        'infraspinatus': 0.10,     # External rotation, stabilizer
        'subscapularis': 0.10,     # Internal rotation, stabilizer
        'teres_minor': 0.05,       # External rotation, stabilizer
    }

    # Critical angle for subacromial impingement (degrees)
    IMPINGEMENT_ZONE = (60, 120)  # "Painful arc"

    def __init__(self, body_weight_kg: float, arm_length_cm: float = 60):
        """
        Initialize the shoulder model.

        Args:
            body_weight_kg: Patient's body weight in kilograms
            arm_length_cm: Arm length from shoulder to hand (default 60cm)
        """
        if body_weight_kg <= 0:
            raise ValueError("Body weight must be positive")
        if arm_length_cm <= 0:
            raise ValueError("Arm length must be positive")

        self.body_weight_kg = body_weight_kg
        self.body_weight_n = body_weight_kg * 9.81
        self.arm_length = arm_length_cm
        # Arm mass approximately 5% of body weight
        self.arm_mass_kg = body_weight_kg * 0.05
        self.arm_weight_n = self.arm_mass_kg * 9.81

    def calculate_abduction_forces(
        self,
        abduction_angle_deg: float,
        external_load_kg: float = 0
    ) -> dict:
        """
        Calculate shoulder forces during arm abduction.

        Args:
            abduction_angle_deg: Angle of arm abduction (0 = arm at side)
            external_load_kg: Weight held in hand (kg)

        Returns:
            Dictionary with force calculations
        """
        if abduction_angle_deg < 0 or abduction_angle_deg > 180:
            raise ValueError("Abduction angle must be between 0 and 180 degrees")
        if external_load_kg < 0:
            raise ValueError("External load must be non-negative")

        # Convert to radians
        angle_rad = math.radians(abduction_angle_deg)

        # Calculate moments
        # Arm center of mass at ~50% of arm length
        arm_moment_arm = (self.arm_length / 2) * math.cos(angle_rad) / 100  # meters
        hand_moment_arm = self.arm_length * math.cos(angle_rad) / 100  # meters

        # Total gravitational moment
        external_load_n = external_load_kg * 9.81
        total_moment = (self.arm_weight_n * arm_moment_arm +
                       external_load_n * hand_moment_arm)

        # Deltoid moment arm (approximately 2-3 cm at 90° abduction)
        deltoid_moment_arm = 0.025 * math.sin(angle_rad) + 0.01  # meters

        # Required deltoid force
        deltoid_force = total_moment / deltoid_moment_arm if deltoid_moment_arm > 0 else 0

        # Rotator cuff compressive force (stabilization)
        # RC must compress to counteract deltoid's superior shear
        deltoid_shear_component = deltoid_force * 0.3  # Simplified
        rc_compressive_force = deltoid_shear_component * 1.5

        # Total joint reaction force (simplified vector sum)
        total_jrf = math.sqrt(deltoid_force**2 + rc_compressive_force**2)

        # Subacromial pressure estimation
        in_impingement_zone = self.IMPINGEMENT_ZONE[0] <= abduction_angle_deg <= self.IMPINGEMENT_ZONE[1]

        return {
            'abduction_angle_deg': abduction_angle_deg,
            'external_load_kg': external_load_kg,
            'gravitational_moment_nm': round(total_moment, 2),
            'deltoid_force_n': round(deltoid_force, 1),
            'rotator_cuff_force_n': round(rc_compressive_force, 1),
            'total_joint_force_n': round(total_jrf, 1),
            'jrf_body_weight_multiple': round(total_jrf / self.body_weight_n, 2),
            'in_impingement_zone': in_impingement_zone,
            'impingement_risk': self._assess_impingement_risk(abduction_angle_deg, deltoid_force, rc_compressive_force),
        }

    def calculate_rotator_cuff_balance(self, supraspinatus_strength_percent: float = 100) -> dict:
        """
        Analyze rotator cuff force balance and tear implications.

        Supraspinatus is the most commonly torn RC tendon. When torn,
        other muscles must compensate, altering mechanics.

        Args:
            supraspinatus_strength_percent: Remaining supraspinatus function (0-100%)

        Returns:
            Analysis of RC balance and compensation
        """
        if not 0 <= supraspinatus_strength_percent <= 100:
            raise ValueError("Strength percent must be between 0 and 100")

        # Normal contributions
        normal_contributions = self.MUSCLE_CONTRIBUTIONS.copy()

        # Calculate deficit
        supra_deficit = (100 - supraspinatus_strength_percent) / 100 * normal_contributions['supraspinatus']

        # Redistribute to other muscles (simplified compensation model)
        compensated = normal_contributions.copy()
        compensated['supraspinatus'] *= (supraspinatus_strength_percent / 100)

        # Deltoid takes most of the compensatory load
        compensated['deltoid'] += supra_deficit * 0.6
        compensated['infraspinatus'] += supra_deficit * 0.2
        compensated['subscapularis'] += supra_deficit * 0.2

        # Calculate superior migration risk
        # With less supraspinatus, deltoid dominates → superior humeral head migration
        force_couple_ratio = compensated['deltoid'] / (
            compensated['supraspinatus'] + compensated['infraspinatus'] +
            compensated['subscapularis'] + compensated['teres_minor']
        )

        return {
            'supraspinatus_strength_percent': supraspinatus_strength_percent,
            'normal_contributions': {k: round(v * 100, 1) for k, v in normal_contributions.items()},
            'compensated_contributions': {k: round(v * 100, 1) for k, v in compensated.items()},
            'force_couple_ratio': round(force_couple_ratio, 2),
            'superior_migration_risk': 'high' if force_couple_ratio > 1.5 else 'moderate' if force_couple_ratio > 1.2 else 'low',
            'clinical_implications': self._get_rc_tear_implications(supraspinatus_strength_percent, force_couple_ratio),
        }

    def calculate_abduction_range(self, external_load_kg: float = 0, step: float = 15) -> list[dict]:
        """
        Calculate forces across full abduction range.

        Args:
            external_load_kg: Weight held in hand
            step: Angle increment

        Returns:
            List of calculations for each angle
        """
        results = []
        angle = 0
        while angle <= 180:
            result = self.calculate_abduction_forces(angle, external_load_kg)
            results.append(result)
            angle += step

        return results

    def simulate_lifting_task(self, weight_kg: float, lift_height: str = 'shoulder') -> dict:
        """
        Simulate shoulder loading during a lifting task.

        Args:
            weight_kg: Weight being lifted
            lift_height: 'waist', 'shoulder', or 'overhead'

        Returns:
            Lifting task analysis
        """
        height_angles = {
            'waist': 30,
            'shoulder': 90,
            'overhead': 150,
        }

        if lift_height not in height_angles:
            raise ValueError(f"Lift height must be one of: {list(height_angles.keys())}")

        angle = height_angles[lift_height]
        forces = self.calculate_abduction_forces(angle, weight_kg)

        # Estimate repetitive strain risk
        if forces['deltoid_force_n'] > 500:
            strain_risk = 'high'
        elif forces['deltoid_force_n'] > 300:
            strain_risk = 'moderate'
        else:
            strain_risk = 'low'

        return {
            'lift_height': lift_height,
            'weight_kg': weight_kg,
            'shoulder_angle_deg': angle,
            'forces': forces,
            'repetitive_strain_risk': strain_risk,
            'ergonomic_recommendation': self._get_lifting_recommendation(lift_height, weight_kg, forces['deltoid_force_n']),
        }

    def _assess_impingement_risk(
        self,
        angle: float,
        deltoid_force: float,
        rc_force: float
    ) -> dict:
        """Assess subacromial impingement risk."""
        risk_factors = []

        if self.IMPINGEMENT_ZONE[0] <= angle <= self.IMPINGEMENT_ZONE[1]:
            risk_factors.append("Arm position in 'painful arc' zone (60-120°)")

        if deltoid_force > rc_force * 2:
            risk_factors.append("Deltoid dominance may cause superior humeral migration")

        if deltoid_force > 400:
            risk_factors.append("High deltoid force increasing subacromial pressure")

        if len(risk_factors) >= 2:
            level = 'high'
        elif len(risk_factors) == 1:
            level = 'moderate'
        else:
            level = 'low'

        return {
            'level': level,
            'factors': risk_factors if risk_factors else ['No significant impingement risk factors'],
        }

    def _get_rc_tear_implications(self, strength: float, ratio: float) -> list[str]:
        """Get clinical implications of RC weakness."""
        implications = []

        if strength < 25:
            implications.append("Severe supraspinatus dysfunction - likely complete tear")
            implications.append("Consider surgical repair if patient is appropriate candidate")
        elif strength < 50:
            implications.append("Significant supraspinatus weakness - possible partial or complete tear")
            implications.append("Physical therapy to strengthen compensatory muscles")
        elif strength < 75:
            implications.append("Mild supraspinatus weakness - may indicate early tendinopathy")
            implications.append("Activity modification and strengthening exercises recommended")

        if ratio > 1.5:
            implications.append("High risk of progressive superior migration")
            implications.append("Monitor for cuff tear arthropathy development")

        if not implications:
            implications.append("Normal rotator cuff function")

        return implications

    def _get_lifting_recommendation(self, height: str, weight: float, force: float) -> str:
        """Get ergonomic recommendation for lifting task."""
        if height == 'overhead' and weight > 5:
            return "Avoid overhead lifting with heavy loads. Use step stool to lower effective height."
        elif height == 'shoulder' and weight > 10:
            return "Keep heavy loads close to body. Consider mechanical assistance for weights >10kg."
        elif force > 400:
            return "High shoulder stress. Limit repetitions and take frequent breaks."
        else:
            return "Acceptable loading. Maintain good posture and avoid jerky movements."
