"""
Hip Lever Model - Charnley Mechanics

Simulates the hip joint as a lever system based on Sir John Charnley's
biomechanical principles. Calculates the forces required for equilibrium
during various activities.

Key Concepts:
- L1: Lever arm from hip center to body's center of gravity
- L2: Lever arm from hip center to greater trochanter (abductor insertion)
- For equilibrium: Abductor Force × L2 = Body Weight Force × L1
"""


class HipLeverModel:
    """
    Biomechanical model of hip joint lever mechanics.

    The hip functions as a first-class lever during single-leg stance:
    - Fulcrum: Femoral head center
    - Load: Body weight acting through center of gravity
    - Effort: Abductor muscles (gluteus medius/minimus)

    In a normal hip, L1/L2 ratio is approximately 2.5, meaning abductors
    must generate 2.5× body weight just for static equilibrium.
    """

    # Activity multipliers based on biomechanical studies
    ACTIVITY_MULTIPLIERS = {
        'lying': 0.0,
        'standing_bilateral': 0.5,
        'standing_unilateral': 1.0,
        'walking': 2.5,
        'stairs_up': 3.0,
        'stairs_down': 3.5,
        'jogging': 6.0,
        'running': 8.0,
    }

    def __init__(self, body_weight_kg: float, l1_bw_lever_cm: float, l2_abd_lever_cm: float):
        """
        Initialize the hip lever model.

        Args:
            body_weight_kg: Patient's body weight in kilograms
            l1_bw_lever_cm: Distance from hip center to body's center of gravity (cm)
            l2_abd_lever_cm: Distance from hip center to greater trochanter (cm)
        """
        if body_weight_kg <= 0:
            raise ValueError("Body weight must be positive")
        if l1_bw_lever_cm <= 0 or l2_abd_lever_cm <= 0:
            raise ValueError("Lever arms must be positive")

        self.body_weight_kg = body_weight_kg
        self.body_weight_n = body_weight_kg * 9.81  # Convert to Newtons
        self.l1 = l1_bw_lever_cm  # Body weight lever arm
        self.l2 = l2_abd_lever_cm  # Abductor lever arm

    @property
    def lever_ratio(self) -> float:
        """Calculate the mechanical disadvantage ratio (L1/L2)."""
        return self.l1 / self.l2

    def calculate_mechanics(self, activity: str = 'standing_unilateral') -> dict:
        """
        Calculate hip joint forces for a given activity.

        Args:
            activity: Type of activity (see ACTIVITY_MULTIPLIERS)

        Returns:
            Dictionary containing:
            - body_weight_force_n: Effective body weight force
            - required_abductor_force_n: Force abductors must generate
            - joint_reactive_force_n: Total force across hip joint
            - jrf_body_weight_multiple: JRF expressed as multiple of body weight
            - lever_ratio: L1/L2 ratio
            - activity: Activity type used
            - activity_multiplier: Multiplier applied
        """
        if activity not in self.ACTIVITY_MULTIPLIERS:
            valid = ', '.join(self.ACTIVITY_MULTIPLIERS.keys())
            raise ValueError(f"Unknown activity. Valid options: {valid}")

        multiplier = self.ACTIVITY_MULTIPLIERS[activity]

        # Effective body weight force during activity
        bw_force = self.body_weight_n * multiplier

        # For equilibrium: Torque_abductor = Torque_bodyweight
        # F_abd × L2 = F_bw × L1
        # F_abd = (F_bw × L1) / L2
        torque_bw = bw_force * self.l1
        required_abductor_force = torque_bw / self.l2

        # Joint Reactive Force (simplified vector sum)
        # JRF = Body weight force + Abductor force (both compress the joint)
        jrf = bw_force + required_abductor_force

        return {
            'body_weight_force_n': round(bw_force, 1),
            'required_abductor_force_n': round(required_abductor_force, 1),
            'joint_reactive_force_n': round(jrf, 1),
            'jrf_body_weight_multiple': round(jrf / self.body_weight_n, 2),
            'lever_ratio': round(self.lever_ratio, 2),
            'activity': activity,
            'activity_multiplier': multiplier,
        }

    def calculate_all_activities(self) -> list[dict]:
        """Calculate mechanics for all defined activities."""
        results = []
        for activity in self.ACTIVITY_MULTIPLIERS:
            results.append(self.calculate_mechanics(activity))
        return results

    def simulate_pathology(self, neck_shortening_cm: float) -> dict:
        """
        Simulate the effect of femoral neck shortening (e.g., arthritis, fracture).

        Neck shortening reduces L2 (abductor lever arm), increasing mechanical
        disadvantage and joint loading.

        Args:
            neck_shortening_cm: Amount of neck shortening in cm

        Returns:
            Comparison of normal vs pathological mechanics
        """
        if neck_shortening_cm < 0:
            raise ValueError("Shortening must be non-negative")
        if neck_shortening_cm >= self.l2:
            raise ValueError("Shortening cannot exceed original lever arm")

        # Normal mechanics
        normal = self.calculate_mechanics('walking')

        # Pathological mechanics with shortened neck
        pathological_l2 = self.l2 - neck_shortening_cm
        pathological_model = HipLeverModel(
            self.body_weight_kg, self.l1, pathological_l2
        )
        pathological = pathological_model.calculate_mechanics('walking')

        return {
            'normal': normal,
            'pathological': pathological,
            'neck_shortening_cm': neck_shortening_cm,
            'jrf_increase_percent': round(
                (pathological['joint_reactive_force_n'] / normal['joint_reactive_force_n'] - 1) * 100, 1
            ),
            'abductor_force_increase_percent': round(
                (pathological['required_abductor_force_n'] / normal['required_abductor_force_n'] - 1) * 100, 1
            ),
            'clinical_implication': self._get_clinical_implication(
                pathological['jrf_body_weight_multiple']
            ),
        }

    def simulate_obesity_effect(self, additional_weight_kg: float) -> dict:
        """
        Simulate the effect of increased body weight on hip loading.

        Args:
            additional_weight_kg: Additional weight in kg

        Returns:
            Comparison of baseline vs increased weight mechanics
        """
        if additional_weight_kg < 0:
            raise ValueError("Additional weight must be non-negative")

        # Baseline mechanics
        baseline = self.calculate_mechanics('walking')

        # Increased weight mechanics
        new_weight = self.body_weight_kg + additional_weight_kg
        heavier_model = HipLeverModel(new_weight, self.l1, self.l2)
        heavier = heavier_model.calculate_mechanics('walking')

        return {
            'baseline': baseline,
            'increased_weight': heavier,
            'weight_increase_kg': additional_weight_kg,
            'weight_increase_percent': round(additional_weight_kg / self.body_weight_kg * 100, 1),
            'jrf_increase_n': round(heavier['joint_reactive_force_n'] - baseline['joint_reactive_force_n'], 1),
            'clinical_note': (
                f"Each additional kg adds approximately "
                f"{round((heavier['joint_reactive_force_n'] - baseline['joint_reactive_force_n']) / additional_weight_kg, 1)} N "
                f"to joint loading during walking."
            ) if additional_weight_kg > 0 else "No weight change."
        }

    @staticmethod
    def _get_clinical_implication(jrf_multiple: float) -> str:
        """Get clinical interpretation of JRF loading."""
        if jrf_multiple < 3:
            return "Normal loading range"
        elif jrf_multiple < 5:
            return "Elevated loading - monitor for cartilage wear"
        elif jrf_multiple < 7:
            return "High loading - increased osteoarthritis risk"
        else:
            return "Very high loading - significant joint stress"
