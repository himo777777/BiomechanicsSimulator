"""
Spine Model - Intervertebral Disc Loading

Simulates spinal biomechanics based on Nachemson's classic studies:
- Intradiscal pressure varies dramatically with posture
- L4-L5 and L5-S1 bear the greatest loads
- Lifting mechanics significantly affect disc stress

Key Concepts:
- Standing pressure ≈ 100% reference
- Sitting increases pressure by 40-90%
- Forward bending with load can increase pressure by 300%+
"""
import math


class SpineModel:
    """
    Biomechanical model of lumbar spine loading.

    Based primarily on Nachemson's intradiscal pressure measurements
    and subsequent biomechanical studies. Models L4-L5 disc loading
    as this is typically the most loaded segment.
    """

    # Posture multipliers relative to relaxed standing (Nachemson data)
    POSTURE_PRESSURES = {
        'lying_supine': 0.25,
        'lying_side': 0.75,
        'standing_relaxed': 1.0,
        'standing_slouched': 1.5,
        'sitting_relaxed': 1.4,
        'sitting_slouched': 1.85,
        'sitting_forward_lean': 1.85,
        'standing_flexed_20': 1.5,
        'standing_flexed_40': 2.0,
        'sitting_with_back_support': 1.0,
    }

    # Lifting multipliers (added to base posture)
    LIFTING_FACTORS = {
        'close_to_body': 1.0,
        'arms_extended': 1.8,
        'arms_extended_flexed': 2.5,
        'jerky_lift': 3.0,
    }

    def __init__(self, body_weight_kg: float, trunk_weight_fraction: float = 0.55):
        """
        Initialize the spine model.

        Args:
            body_weight_kg: Patient's body weight in kilograms
            trunk_weight_fraction: Fraction of body weight above L4-L5 (default 55%)
        """
        if body_weight_kg <= 0:
            raise ValueError("Body weight must be positive")
        if not 0.3 <= trunk_weight_fraction <= 0.7:
            raise ValueError("Trunk weight fraction must be between 0.3 and 0.7")

        self.body_weight_kg = body_weight_kg
        self.body_weight_n = body_weight_kg * 9.81
        self.trunk_fraction = trunk_weight_fraction
        self.trunk_weight_n = self.body_weight_n * trunk_weight_fraction

        # Reference disc pressure in standing (approximately 0.5 MPa for average adult)
        self.reference_pressure_mpa = 0.5

    def calculate_disc_pressure(self, posture: str) -> dict:
        """
        Calculate L4-L5 disc pressure for a given posture.

        Args:
            posture: Posture type (see POSTURE_PRESSURES)

        Returns:
            Dictionary with disc pressure calculations
        """
        if posture not in self.POSTURE_PRESSURES:
            valid = ', '.join(self.POSTURE_PRESSURES.keys())
            raise ValueError(f"Unknown posture. Valid options: {valid}")

        multiplier = self.POSTURE_PRESSURES[posture]
        disc_pressure = self.reference_pressure_mpa * multiplier

        # Estimate compressive force on disc
        # Disc area approximately 15-20 cm² for L4-L5
        disc_area_cm2 = 17
        compressive_force_n = disc_pressure * disc_area_cm2 * 100  # Convert MPa·cm² to N

        return {
            'posture': posture,
            'pressure_multiplier': multiplier,
            'disc_pressure_mpa': round(disc_pressure, 2),
            'compressive_force_n': round(compressive_force_n, 1),
            'force_body_weight_multiple': round(compressive_force_n / self.body_weight_n, 2),
            'risk_level': self._assess_pressure_risk(disc_pressure),
            'clinical_note': self._get_posture_note(posture, disc_pressure),
        }

    def calculate_lifting_load(
        self,
        load_kg: float,
        lifting_technique: str,
        trunk_flexion_deg: float = 0
    ) -> dict:
        """
        Calculate disc loading during a lifting task.

        Args:
            load_kg: Weight being lifted (kg)
            lifting_technique: Lifting method (see LIFTING_FACTORS)
            trunk_flexion_deg: Forward trunk flexion angle

        Returns:
            Lifting analysis with disc loads
        """
        if load_kg < 0:
            raise ValueError("Load must be non-negative")
        if lifting_technique not in self.LIFTING_FACTORS:
            valid = ', '.join(self.LIFTING_FACTORS.keys())
            raise ValueError(f"Unknown technique. Valid options: {valid}")
        if trunk_flexion_deg < 0 or trunk_flexion_deg > 90:
            raise ValueError("Trunk flexion must be between 0 and 90 degrees")

        load_n = load_kg * 9.81

        # Base posture factor based on flexion
        if trunk_flexion_deg <= 20:
            base_posture = 'standing_flexed_20'
        else:
            base_posture = 'standing_flexed_40'

        posture_multiplier = self.POSTURE_PRESSURES[base_posture]
        technique_multiplier = self.LIFTING_FACTORS[lifting_technique]

        # Combined multiplier
        total_multiplier = posture_multiplier * technique_multiplier

        # Disc pressure
        disc_pressure = self.reference_pressure_mpa * total_multiplier

        # Additional load from external weight
        # Load moment increases pressure approximately linearly
        load_contribution = (load_n / self.trunk_weight_n) * 0.3
        total_pressure = disc_pressure * (1 + load_contribution)

        # Shear forces increase with flexion
        shear_force_n = self.trunk_weight_n * math.sin(math.radians(trunk_flexion_deg)) * 0.3

        return {
            'load_kg': load_kg,
            'lifting_technique': lifting_technique,
            'trunk_flexion_deg': trunk_flexion_deg,
            'disc_pressure_mpa': round(total_pressure, 2),
            'pressure_vs_standing': round(total_pressure / self.reference_pressure_mpa, 2),
            'shear_force_n': round(shear_force_n, 1),
            'risk_level': self._assess_lifting_risk(total_pressure, shear_force_n, load_kg),
            'recommendation': self._get_lifting_recommendation(lifting_technique, trunk_flexion_deg, load_kg),
        }

    def calculate_all_postures(self) -> list[dict]:
        """Calculate disc pressure for all defined postures."""
        return [self.calculate_disc_pressure(posture) for posture in self.POSTURE_PRESSURES]

    def compare_sitting_options(self) -> dict:
        """
        Compare different sitting postures for ergonomic guidance.

        Returns:
            Comparison of sitting postures
        """
        sitting_postures = {
            'sitting_relaxed': self.calculate_disc_pressure('sitting_relaxed'),
            'sitting_slouched': self.calculate_disc_pressure('sitting_slouched'),
            'sitting_with_back_support': self.calculate_disc_pressure('sitting_with_back_support'),
        }

        best = min(sitting_postures.items(), key=lambda x: x[1]['disc_pressure_mpa'])
        worst = max(sitting_postures.items(), key=lambda x: x[1]['disc_pressure_mpa'])

        return {
            'postures': sitting_postures,
            'best_option': best[0],
            'worst_option': worst[0],
            'pressure_reduction_percent': round(
                (1 - best[1]['disc_pressure_mpa'] / worst[1]['disc_pressure_mpa']) * 100, 1
            ),
            'ergonomic_advice': (
                "Using lumbar support reduces disc pressure by approximately "
                f"{round((1 - sitting_postures['sitting_with_back_support']['disc_pressure_mpa'] / sitting_postures['sitting_slouched']['disc_pressure_mpa']) * 100)}% "
                "compared to slouched sitting. Take standing breaks every 30-60 minutes."
            ),
        }

    def simulate_workday(self, activities: list[tuple[str, float]]) -> dict:
        """
        Simulate cumulative disc loading over a workday.

        Args:
            activities: List of (posture, hours) tuples

        Returns:
            Workday analysis with cumulative metrics
        """
        total_hours = sum(hours for _, hours in activities)
        if total_hours <= 0:
            raise ValueError("Total activity hours must be positive")

        results = []
        weighted_pressure = 0
        high_load_hours = 0

        for posture, hours in activities:
            if posture not in self.POSTURE_PRESSURES:
                continue
            pressure_data = self.calculate_disc_pressure(posture)
            weighted_pressure += pressure_data['disc_pressure_mpa'] * hours
            if pressure_data['disc_pressure_mpa'] > 0.75:
                high_load_hours += hours
            results.append({
                'posture': posture,
                'hours': hours,
                'pressure_mpa': pressure_data['disc_pressure_mpa'],
            })

        average_pressure = weighted_pressure / total_hours

        return {
            'activities': results,
            'total_hours': total_hours,
            'average_pressure_mpa': round(average_pressure, 2),
            'high_load_hours': high_load_hours,
            'high_load_percent': round(high_load_hours / total_hours * 100, 1),
            'risk_assessment': (
                'High risk' if high_load_hours > total_hours * 0.5 else
                'Moderate risk' if high_load_hours > total_hours * 0.3 else
                'Low risk'
            ),
            'recommendations': self._get_workday_recommendations(average_pressure, high_load_hours / total_hours),
        }

    def _assess_pressure_risk(self, pressure_mpa: float) -> str:
        """Assess disc degeneration risk based on pressure."""
        if pressure_mpa < 0.5:
            return 'low'
        elif pressure_mpa < 0.75:
            return 'moderate'
        elif pressure_mpa < 1.0:
            return 'elevated'
        else:
            return 'high'

    def _assess_lifting_risk(self, pressure: float, shear: float, load: float) -> str:
        """Assess injury risk during lifting."""
        risk_score = 0
        if pressure > 1.0:
            risk_score += 2
        elif pressure > 0.75:
            risk_score += 1

        if shear > 500:
            risk_score += 2
        elif shear > 300:
            risk_score += 1

        if load > 25:
            risk_score += 2
        elif load > 15:
            risk_score += 1

        if risk_score >= 4:
            return 'high'
        elif risk_score >= 2:
            return 'moderate'
        else:
            return 'low'

    def _get_posture_note(self, posture: str, pressure: float) -> str:
        """Get clinical note for posture."""
        notes = {
            'lying_supine': "Lowest disc pressure position. Ideal for recovery.",
            'sitting_slouched': "Significantly elevated pressure. Avoid prolonged slouching.",
            'sitting_with_back_support': "Lumbar support substantially reduces disc load.",
            'standing_flexed_40': "Forward bending dramatically increases disc pressure.",
        }
        return notes.get(posture, f"Disc pressure at {round(pressure / self.reference_pressure_mpa * 100)}% of standing reference.")

    def _get_lifting_recommendation(self, technique: str, flexion: float, load: float) -> str:
        """Get lifting technique recommendation."""
        recommendations = []

        if technique in ('arms_extended', 'arms_extended_flexed'):
            recommendations.append("Keep load close to body to reduce moment arm.")
        if technique == 'jerky_lift':
            recommendations.append("Use smooth, controlled movements to avoid peak forces.")
        if flexion > 30:
            recommendations.append("Bend knees instead of back to reduce trunk flexion.")
        if load > 20:
            recommendations.append("Consider mechanical assistance or team lift for heavy loads.")

        return ' '.join(recommendations) if recommendations else "Good lifting mechanics."

    def _get_workday_recommendations(self, avg_pressure: float, high_load_ratio: float) -> list[str]:
        """Get recommendations based on workday analysis."""
        recs = []

        if avg_pressure > 0.7:
            recs.append("Average disc loading is elevated. Incorporate more lying or supported sitting breaks.")
        if high_load_ratio > 0.3:
            recs.append("Significant time spent in high-load postures. Consider workstation ergonomic review.")

        recs.append("Stand and walk briefly every 30-60 minutes.")
        recs.append("Perform gentle extension exercises to counteract prolonged flexion.")

        return recs
