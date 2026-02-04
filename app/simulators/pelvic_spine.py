"""
Pelvic Spine Model - Sagittal Balance

Simulates the spinopelvic relationship and its effect on hip mechanics.
Based on the fundamental equation: PI = PT + SS

Key Parameters:
- PI (Pelvic Incidence): Anatomical constant for each individual (normal: 48-53°)
- PT (Pelvic Tilt): Positional parameter, changes with posture
- SS (Sacral Slope): Positional parameter, related to lumbar lordosis

Clinical Relevance:
- Spinal fusion reduces pelvic mobility
- Reduced mobility increases dislocation risk after hip replacement
- 1° increase in PT ≈ 0.7° increase in acetabular anteversion
"""


class PelvicSpineModel:
    """
    Biomechanical model of spinopelvic sagittal balance.

    The relationship PI = PT + SS is fundamental to understanding
    hip-spine interactions. When the spine is fused, the pelvis
    loses its ability to compensate, affecting hip joint mechanics.
    """

    # Normal ranges for spinopelvic parameters
    NORMAL_PI_RANGE = (45, 60)  # degrees
    NORMAL_PT_STANDING = (10, 22)  # degrees
    NORMAL_SS_RANGE = (30, 50)  # degrees

    # Physiological relationships
    PT_TO_ANTEVERSION_RATIO = 0.7  # 1° PT change = 0.7° anteversion change
    NORMAL_SITTING_PT_INCREASE = 20  # degrees (normal spinopelvic motion)

    def __init__(self, pelvic_incidence: float):
        """
        Initialize the pelvic spine model.

        Args:
            pelvic_incidence: Patient's PI in degrees (anatomical constant)
        """
        if pelvic_incidence <= 0 or pelvic_incidence > 90:
            raise ValueError("Pelvic incidence must be between 0 and 90 degrees")

        self.pi = pelvic_incidence

    def calculate_posture(
        self,
        posture: str,
        lumbar_stiffness: float = 0.0,
        baseline_pt_standing: float = 15.0
    ) -> dict:
        """
        Calculate spinopelvic parameters for a given posture.

        Args:
            posture: 'standing' or 'sitting'
            lumbar_stiffness: 0.0 (normal mobility) to 1.0 (complete fusion)
            baseline_pt_standing: Patient's PT when standing (default 15°)

        Returns:
            Dictionary containing spinopelvic parameters and risk assessment
        """
        if posture not in ('standing', 'sitting'):
            raise ValueError("Posture must be 'standing' or 'sitting'")
        if not 0 <= lumbar_stiffness <= 1:
            raise ValueError("Lumbar stiffness must be between 0 and 1")

        # Calculate PT based on posture and spine mobility
        if posture == 'standing':
            pt = baseline_pt_standing
        else:  # sitting
            # Normal spine: PT increases significantly when sitting
            # Fused spine: Limited PT change
            available_motion = self.NORMAL_SITTING_PT_INCREASE * (1 - lumbar_stiffness)
            pt = baseline_pt_standing + available_motion

        # SS is derived from PI = PT + SS
        ss = self.pi - pt

        # Calculate acetabular anteversion change from standing reference
        delta_pt = pt - baseline_pt_standing
        anteversion_change = delta_pt * self.PT_TO_ANTEVERSION_RATIO

        # Risk assessment
        risk_level, risk_explanation = self._assess_dislocation_risk(
            posture, anteversion_change, lumbar_stiffness
        )

        return {
            'posture': posture,
            'pelvic_incidence_deg': self.pi,
            'pelvic_tilt_deg': round(pt, 1),
            'sacral_slope_deg': round(ss, 1),
            'anteversion_change_deg': round(anteversion_change, 1),
            'lumbar_stiffness': lumbar_stiffness,
            'risk_level': risk_level,
            'risk_explanation': risk_explanation,
            'pt_within_normal': self.NORMAL_PT_STANDING[0] <= pt <= self.NORMAL_PT_STANDING[1],
            'ss_within_normal': self.NORMAL_SS_RANGE[0] <= ss <= self.NORMAL_SS_RANGE[1],
        }

    def compare_postures(self, lumbar_stiffness: float = 0.0) -> dict:
        """
        Compare standing and sitting positions.

        Args:
            lumbar_stiffness: Degree of spinal stiffness (0-1)

        Returns:
            Comparison of both postures with transition analysis
        """
        standing = self.calculate_posture('standing', lumbar_stiffness)
        sitting = self.calculate_posture('sitting', lumbar_stiffness)

        pt_change = sitting['pelvic_tilt_deg'] - standing['pelvic_tilt_deg']
        ss_change = sitting['sacral_slope_deg'] - standing['sacral_slope_deg']

        # Mobility assessment
        normal_pt_change = self.NORMAL_SITTING_PT_INCREASE
        actual_mobility_percent = (pt_change / normal_pt_change) * 100 if normal_pt_change > 0 else 0

        return {
            'standing': standing,
            'sitting': sitting,
            'transition': {
                'pt_change_deg': round(pt_change, 1),
                'ss_change_deg': round(ss_change, 1),
                'anteversion_change_deg': round(pt_change * self.PT_TO_ANTEVERSION_RATIO, 1),
                'mobility_preserved_percent': round(actual_mobility_percent, 1),
            },
            'clinical_summary': self._generate_clinical_summary(
                lumbar_stiffness, actual_mobility_percent
            ),
        }

    def simulate_fusion_progression(self) -> list[dict]:
        """
        Simulate the effect of progressive spinal fusion on hip mechanics.

        Returns:
            List of results for stiffness levels from 0% to 100%
        """
        results = []
        for stiffness_percent in range(0, 101, 10):
            stiffness = stiffness_percent / 100
            comparison = self.compare_postures(stiffness)
            results.append({
                'stiffness_percent': stiffness_percent,
                'pt_change_sitting': comparison['transition']['pt_change_deg'],
                'anteversion_change': comparison['transition']['anteversion_change_deg'],
                'mobility_preserved': comparison['transition']['mobility_preserved_percent'],
                'risk_level': comparison['sitting']['risk_level'],
            })
        return results

    def calculate_safe_cup_position(self, lumbar_stiffness: float = 0.0) -> dict:
        """
        Calculate recommended acetabular cup positioning based on spine mobility.

        For patients with limited spine mobility, cup anteversion may need
        adjustment to compensate for lack of pelvic accommodation.

        Args:
            lumbar_stiffness: Degree of spinal stiffness (0-1)

        Returns:
            Recommended cup positioning parameters
        """
        comparison = self.compare_postures(lumbar_stiffness)
        lost_anteversion = (
            self.NORMAL_SITTING_PT_INCREASE * self.PT_TO_ANTEVERSION_RATIO
            - comparison['transition']['anteversion_change_deg']
        )

        # Standard safe zone (Lewinnek): 15° ± 10° anteversion
        base_anteversion = 15

        # Adjust for lost mobility
        recommended_anteversion = base_anteversion + (lost_anteversion * 0.5)

        return {
            'standard_anteversion_deg': base_anteversion,
            'lost_dynamic_anteversion_deg': round(lost_anteversion, 1),
            'recommended_anteversion_deg': round(recommended_anteversion, 1),
            'adjustment_deg': round(recommended_anteversion - base_anteversion, 1),
            'rationale': (
                f"With {round(lumbar_stiffness * 100)}% spinal stiffness, "
                f"the patient loses {round(lost_anteversion, 1)}° of dynamic anteversion "
                f"when sitting. Increasing cup anteversion by "
                f"{round((recommended_anteversion - base_anteversion), 1)}° may help "
                f"reduce anterior impingement risk."
            ) if lumbar_stiffness > 0.2 else "Normal spine mobility - standard cup positioning appropriate.",
            'caution': (
                "This is a simplified calculation. Clinical decision should consider "
                "patient-specific factors, activity level, and surgical approach."
            ),
        }

    def _assess_dislocation_risk(
        self,
        posture: str,
        anteversion_change: float,
        lumbar_stiffness: float
    ) -> tuple[str, str]:
        """Assess hip dislocation risk based on spinopelvic mechanics."""
        if posture == 'standing':
            return ('low', 'Standing position typically has lowest dislocation risk.')

        # Sitting with limited spine mobility is high risk
        if lumbar_stiffness > 0.6 and anteversion_change < 5:
            return (
                'high',
                'Significant spinal stiffness with minimal pelvic compensation. '
                'High risk of posterior dislocation due to anterior impingement when sitting.'
            )
        elif lumbar_stiffness > 0.3 and anteversion_change < 10:
            return (
                'moderate',
                'Reduced spinal mobility limiting pelvic accommodation. '
                'Monitor for impingement symptoms when sitting in low chairs.'
            )
        else:
            return (
                'low',
                'Adequate spinopelvic motion allows pelvis to accommodate sitting position.'
            )

    def _generate_clinical_summary(
        self,
        lumbar_stiffness: float,
        mobility_preserved: float
    ) -> str:
        """Generate clinical interpretation of spinopelvic analysis."""
        if lumbar_stiffness < 0.2:
            return (
                "Normal spinal mobility. Standard hip replacement planning appropriate. "
                "Patient can accommodate positional changes through natural pelvic motion."
            )
        elif lumbar_stiffness < 0.5:
            return (
                f"Mild spinal stiffness ({round(mobility_preserved)}% mobility preserved). "
                "Consider patient education about sitting posture and chair height. "
                "May benefit from slightly increased cup anteversion."
            )
        elif lumbar_stiffness < 0.8:
            return (
                f"Moderate spinal stiffness ({round(mobility_preserved)}% mobility preserved). "
                "Recommend preoperative spine evaluation. Higher dislocation risk requires "
                "careful cup positioning and potentially dual-mobility bearing consideration."
            )
        else:
            return (
                f"Severe spinal stiffness ({round(mobility_preserved)}% mobility preserved). "
                "HIGH RISK for hip instability. Strongly recommend dual-mobility or "
                "constrained liner. Extensive patient counseling about activity restrictions "
                "and dislocation precautions required."
            )
