"""
Fracture Analysis Model

Simulates fracture biomechanics and fixation principles:
- Stress distribution around fracture sites
- Plate fixation mechanics
- Intramedullary nail loading
- Fracture healing load optimization

Key Concepts:
- Load sharing between implant and bone affects healing
- Too rigid fixation → stress shielding → bone resorption
- Too flexible → excessive motion → nonunion
- Optimal: controlled micromotion (0.2-1mm) promotes callus formation
"""
import math


class FractureAnalysisModel:
    """
    Biomechanical model for fracture analysis and fixation.

    Models the load distribution between bone and implant,
    and estimates optimal loading for fracture healing.
    """

    # Bone material properties (approximate values)
    BONE_PROPERTIES = {
        'cortical': {
            'elastic_modulus_gpa': 17.0,
            'yield_stress_mpa': 130,
            'ultimate_stress_mpa': 180,
        },
        'cancellous': {
            'elastic_modulus_gpa': 0.5,
            'yield_stress_mpa': 5,
            'ultimate_stress_mpa': 10,
        },
    }

    # Implant material properties
    IMPLANT_MATERIALS = {
        'titanium': {
            'elastic_modulus_gpa': 110,
            'name': 'Titanium Alloy (Ti-6Al-4V)',
        },
        'stainless_steel': {
            'elastic_modulus_gpa': 200,
            'name': 'Stainless Steel 316L',
        },
        'cobalt_chrome': {
            'elastic_modulus_gpa': 230,
            'name': 'Cobalt-Chrome Alloy',
        },
        'peek': {
            'elastic_modulus_gpa': 3.5,
            'name': 'PEEK (Polyetheretherketone)',
        },
    }

    # Fracture types and typical healing times
    FRACTURE_TYPES = {
        'simple_transverse': {'healing_weeks': 12, 'stability_factor': 0.8},
        'oblique': {'healing_weeks': 10, 'stability_factor': 0.6},
        'spiral': {'healing_weeks': 10, 'stability_factor': 0.5},
        'comminuted': {'healing_weeks': 16, 'stability_factor': 0.3},
        'segmental': {'healing_weeks': 20, 'stability_factor': 0.2},
    }

    def __init__(self, body_weight_kg: float, bone_diameter_mm: float = 25):
        """
        Initialize the fracture analysis model.

        Args:
            body_weight_kg: Patient's body weight in kilograms
            bone_diameter_mm: Diameter of fractured bone (default 25mm for femur)
        """
        if body_weight_kg <= 0:
            raise ValueError("Body weight must be positive")
        if bone_diameter_mm <= 0:
            raise ValueError("Bone diameter must be positive")

        self.body_weight_kg = body_weight_kg
        self.body_weight_n = body_weight_kg * 9.81
        self.bone_diameter = bone_diameter_mm
        self.bone_radius = bone_diameter_mm / 2

    def analyze_plate_fixation(
        self,
        plate_material: str,
        plate_thickness_mm: float,
        plate_width_mm: float,
        working_length_mm: float,
        fracture_type: str
    ) -> dict:
        """
        Analyze plate fixation construct.

        Args:
            plate_material: Material type (see IMPLANT_MATERIALS)
            plate_thickness_mm: Plate thickness
            plate_width_mm: Plate width
            working_length_mm: Distance between screws on either side of fracture
            fracture_type: Type of fracture (see FRACTURE_TYPES)

        Returns:
            Plate fixation analysis
        """
        if plate_material not in self.IMPLANT_MATERIALS:
            valid = ', '.join(self.IMPLANT_MATERIALS.keys())
            raise ValueError(f"Unknown material. Valid options: {valid}")
        if fracture_type not in self.FRACTURE_TYPES:
            valid = ', '.join(self.FRACTURE_TYPES.keys())
            raise ValueError(f"Unknown fracture type. Valid options: {valid}")

        material = self.IMPLANT_MATERIALS[plate_material]
        fracture = self.FRACTURE_TYPES[fracture_type]

        # Calculate plate moment of inertia (rectangular cross-section)
        # I = (width × thickness³) / 12
        plate_moi = (plate_width_mm * plate_thickness_mm**3) / 12  # mm⁴

        # Plate stiffness (simplified bending stiffness)
        plate_stiffness = (material['elastic_modulus_gpa'] * 1000 * plate_moi) / (working_length_mm**3)

        # Bone stiffness (hollow cylinder approximation)
        # Cortical thickness approximately 25% of radius
        cortical_thickness = self.bone_radius * 0.25
        inner_radius = self.bone_radius - cortical_thickness
        bone_moi = (math.pi / 4) * (self.bone_radius**4 - inner_radius**4)
        bone_e = self.BONE_PROPERTIES['cortical']['elastic_modulus_gpa'] * 1000
        bone_stiffness = (bone_e * bone_moi) / (working_length_mm**3)

        # Load sharing ratio
        total_stiffness = plate_stiffness + bone_stiffness * fracture['stability_factor']
        plate_load_share = plate_stiffness / total_stiffness if total_stiffness > 0 else 1
        bone_load_share = 1 - plate_load_share

        # Stress shielding assessment
        stress_shielding_severity = self._assess_stress_shielding(plate_load_share, plate_material)

        # Estimated interfragmentary motion under walking load (simplified)
        walking_load = self.body_weight_n * 2.5  # Walking multiplier
        estimated_motion_mm = (walking_load * bone_load_share) / (bone_stiffness * 1000) if bone_stiffness > 0 else 0

        return {
            'plate_material': material['name'],
            'plate_dimensions_mm': f"{plate_width_mm} × {plate_thickness_mm}",
            'working_length_mm': working_length_mm,
            'fracture_type': fracture_type,
            'plate_stiffness_n_mm': round(plate_stiffness, 2),
            'plate_load_share_percent': round(plate_load_share * 100, 1),
            'bone_load_share_percent': round(bone_load_share * 100, 1),
            'estimated_ifm_mm': round(estimated_motion_mm, 3),
            'ifm_assessment': self._assess_ifm(estimated_motion_mm),
            'stress_shielding': stress_shielding_severity,
            'healing_time_weeks': fracture['healing_weeks'],
            'recommendations': self._get_plate_recommendations(
                plate_load_share, estimated_motion_mm, fracture_type
            ),
        }

    def analyze_nail_fixation(
        self,
        nail_material: str,
        nail_diameter_mm: float,
        fracture_type: str
    ) -> dict:
        """
        Analyze intramedullary nail fixation.

        Args:
            nail_material: Material type
            nail_diameter_mm: Nail outer diameter
            fracture_type: Type of fracture

        Returns:
            Nail fixation analysis
        """
        if nail_material not in self.IMPLANT_MATERIALS:
            valid = ', '.join(self.IMPLANT_MATERIALS.keys())
            raise ValueError(f"Unknown material. Valid options: {valid}")
        if fracture_type not in self.FRACTURE_TYPES:
            valid = ', '.join(self.FRACTURE_TYPES.keys())
            raise ValueError(f"Unknown fracture type. Valid options: {valid}")

        material = self.IMPLANT_MATERIALS[nail_material]
        fracture = self.FRACTURE_TYPES[fracture_type]

        # Nail is typically hollow - wall thickness ~2-3mm
        wall_thickness = 2.5
        inner_diameter = nail_diameter_mm - 2 * wall_thickness
        if inner_diameter < 0:
            inner_diameter = 0

        # Nail moment of inertia (hollow cylinder)
        nail_moi = (math.pi / 64) * (nail_diameter_mm**4 - inner_diameter**4)

        # Nail bending stiffness
        nail_stiffness = material['elastic_modulus_gpa'] * nail_moi

        # Central position reduces moment arm vs plate
        moment_arm_reduction = 0.3  # Nail is more central than plate

        # Torsional stiffness (important for spiral/oblique fractures)
        polar_moi = (math.pi / 32) * (nail_diameter_mm**4 - inner_diameter**4)
        shear_modulus = material['elastic_modulus_gpa'] * 0.4  # Approximate
        torsional_stiffness = shear_modulus * polar_moi

        return {
            'nail_material': material['name'],
            'nail_diameter_mm': nail_diameter_mm,
            'fracture_type': fracture_type,
            'bending_stiffness_nmm2': round(nail_stiffness, 1),
            'torsional_stiffness_nmm2': round(torsional_stiffness, 1),
            'load_sharing': 'Improved vs plate due to central position',
            'advantages': [
                'Load sharing with cortex',
                'Preserves periosteal blood supply',
                'Allows controlled micromotion',
                'Minimally invasive insertion',
            ],
            'disadvantages': [
                'Less rotational control (spiral fractures)',
                'Requires intact cortical contact for stability',
                'Entry point morbidity',
            ],
            'healing_time_weeks': fracture['healing_weeks'],
            'ideal_for': self._get_nail_indications(fracture_type),
        }

    def calculate_healing_progression(
        self,
        fracture_type: str,
        weeks_post_injury: int,
        smoking: bool = False,
        diabetes: bool = False
    ) -> dict:
        """
        Estimate fracture healing progression.

        Args:
            fracture_type: Type of fracture
            weeks_post_injury: Weeks since injury
            smoking: Patient smokes
            diabetes: Patient has diabetes

        Returns:
            Healing progression estimate
        """
        if fracture_type not in self.FRACTURE_TYPES:
            valid = ', '.join(self.FRACTURE_TYPES.keys())
            raise ValueError(f"Unknown fracture type. Valid options: {valid}")

        base_healing_time = self.FRACTURE_TYPES[fracture_type]['healing_weeks']

        # Risk factor adjustments
        healing_multiplier = 1.0
        risk_factors = []

        if smoking:
            healing_multiplier *= 1.5
            risk_factors.append("Smoking delays healing by ~50%")
        if diabetes:
            healing_multiplier *= 1.3
            risk_factors.append("Diabetes delays healing by ~30%")

        adjusted_healing_time = base_healing_time * healing_multiplier

        # Estimate current healing stage
        healing_progress = min(weeks_post_injury / adjusted_healing_time, 1.0)

        if healing_progress < 0.25:
            stage = 'Inflammatory phase'
            callus_strength = 0
        elif healing_progress < 0.5:
            stage = 'Soft callus formation'
            callus_strength = 25
        elif healing_progress < 0.75:
            stage = 'Hard callus formation'
            callus_strength = 60
        else:
            stage = 'Remodeling'
            callus_strength = 85 + (healing_progress - 0.75) * 60

        # Weight bearing recommendation
        if callus_strength < 30:
            weight_bearing = 'Non-weight bearing or toe-touch only'
        elif callus_strength < 60:
            weight_bearing = 'Partial weight bearing (25-50%)'
        elif callus_strength < 85:
            weight_bearing = 'Progressive weight bearing (50-100%)'
        else:
            weight_bearing = 'Full weight bearing as tolerated'

        return {
            'fracture_type': fracture_type,
            'weeks_post_injury': weeks_post_injury,
            'expected_healing_weeks': round(adjusted_healing_time, 1),
            'healing_progress_percent': round(healing_progress * 100, 1),
            'current_stage': stage,
            'estimated_callus_strength_percent': round(min(callus_strength, 100), 1),
            'weight_bearing_recommendation': weight_bearing,
            'risk_factors': risk_factors if risk_factors else ['No additional risk factors'],
            'optimal_loading': self._get_optimal_loading(healing_progress),
        }

    def compare_fixation_methods(self, fracture_type: str) -> dict:
        """
        Compare plate vs nail fixation for a given fracture.

        Args:
            fracture_type: Type of fracture

        Returns:
            Comparison of fixation methods
        """
        if fracture_type not in self.FRACTURE_TYPES:
            valid = ', '.join(self.FRACTURE_TYPES.keys())
            raise ValueError(f"Unknown fracture type. Valid options: {valid}")

        # Standard plate analysis
        plate = self.analyze_plate_fixation(
            plate_material='titanium',
            plate_thickness_mm=4.5,
            plate_width_mm=12,
            working_length_mm=60,
            fracture_type=fracture_type
        )

        # Standard nail analysis
        nail = self.analyze_nail_fixation(
            nail_material='titanium',
            nail_diameter_mm=11,
            fracture_type=fracture_type
        )

        # Recommendation based on fracture type
        if fracture_type in ('simple_transverse', 'oblique'):
            recommendation = 'nail'
            reason = "Nail provides adequate stability with better load sharing for simple patterns."
        elif fracture_type == 'comminuted':
            recommendation = 'plate'
            reason = "Plate provides better stability for comminuted patterns. Consider bridge plating."
        elif fracture_type == 'segmental':
            recommendation = 'nail'
            reason = "Nail spans the entire bone, ideal for segmental fractures."
        else:
            recommendation = 'either'
            reason = "Both methods acceptable. Consider surgeon experience and patient factors."

        return {
            'fracture_type': fracture_type,
            'plate_analysis': plate,
            'nail_analysis': nail,
            'recommendation': recommendation,
            'recommendation_reason': reason,
            'patient_factors_to_consider': [
                'Patient activity level and compliance',
                'Soft tissue quality',
                'Associated injuries',
                'Surgeon experience',
                'Implant availability',
            ],
        }

    def _assess_stress_shielding(self, plate_share: float, material: str) -> dict:
        """Assess stress shielding severity."""
        material_factor = {
            'titanium': 1.0,
            'stainless_steel': 1.3,
            'cobalt_chrome': 1.5,
            'peek': 0.3,
        }.get(material, 1.0)

        severity_score = plate_share * material_factor

        if severity_score > 0.8:
            level = 'severe'
            note = "High stress shielding risk. Consider less rigid construct or earlier implant removal."
        elif severity_score > 0.6:
            level = 'moderate'
            note = "Moderate stress shielding. Monitor for bone loss under plate."
        else:
            level = 'mild'
            note = "Acceptable stress shielding. Good load sharing expected."

        return {'level': level, 'note': note}

    def _assess_ifm(self, motion_mm: float) -> dict:
        """Assess interfragmentary motion for healing."""
        if motion_mm < 0.2:
            return {
                'status': 'too_rigid',
                'note': 'Motion may be too low. Risk of primary bone healing failure or stress shielding.',
            }
        elif motion_mm <= 1.0:
            return {
                'status': 'optimal',
                'note': 'Optimal motion range for secondary bone healing with callus formation.',
            }
        elif motion_mm <= 2.0:
            return {
                'status': 'borderline',
                'note': 'Motion slightly elevated. Monitor for delayed union.',
            }
        else:
            return {
                'status': 'excessive',
                'note': 'Excessive motion. High risk of nonunion or hypertrophic nonunion.',
            }

    def _get_plate_recommendations(
        self,
        load_share: float,
        ifm: float,
        fracture_type: str
    ) -> list[str]:
        """Get recommendations for plate fixation."""
        recs = []

        if load_share > 0.8:
            recs.append("Consider longer working length or bridge plating to reduce construct stiffness.")
        if ifm < 0.2:
            recs.append("Construct may be too rigid. Consider fewer screws near fracture site.")
        if ifm > 1.5:
            recs.append("Construct may be too flexible. Consider additional fixation or shorter working length.")
        if fracture_type == 'comminuted':
            recs.append("Avoid compression - use bridge plating principles to preserve biology.")

        if not recs:
            recs.append("Fixation construct appears well-balanced.")

        return recs

    def _get_nail_indications(self, fracture_type: str) -> list[str]:
        """Get ideal indications for nail fixation."""
        indications = {
            'simple_transverse': ['Excellent indication', 'Good rotational control with locking screws'],
            'oblique': ['Good indication', 'May need blocking screws for alignment'],
            'spiral': ['Acceptable', 'Consider cerclage wires for rotational control'],
            'comminuted': ['Possible', 'Requires intact cortical contact proximally and distally'],
            'segmental': ['Excellent indication', 'Spans entire bone length'],
        }
        return indications.get(fracture_type, ['Evaluate on case-by-case basis'])

    def _get_optimal_loading(self, healing_progress: float) -> dict:
        """Get optimal loading recommendations based on healing stage."""
        if healing_progress < 0.3:
            return {
                'load_percent': 10,
                'note': 'Early phase - protect fixation. Allow inflammation resolution.',
            }
        elif healing_progress < 0.5:
            return {
                'load_percent': 30,
                'note': 'Soft callus forming. Gentle, controlled loading stimulates healing.',
            }
        elif healing_progress < 0.75:
            return {
                'load_percent': 70,
                'note': 'Hard callus forming. Progressive loading converts callus to lamellar bone.',
            }
        else:
            return {
                'load_percent': 100,
                'note': 'Remodeling phase. Full loading helps bone adapt to functional demands.',
            }
