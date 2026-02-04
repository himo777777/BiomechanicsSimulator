/**
 * BiomechanicsSimulator - Simplified 3D Visualizations
 * Clean, educational models for clinician-patient consultations
 *
 * Design principles:
 * - Large, clear force arrows with labels
 * - Minimal anatomical detail - focus on concepts
 * - High contrast colors for visibility across the room
 * - Smooth animations to show dynamic concepts
 */

// ============================================
// Color Palette - High Visibility
// ============================================
const COLORS = {
    bone: 0xfff8f0,           // Bright ivory/cream - very visible
    boneHighlight: 0xffffff,  // Pure white highlight
    cartilage: 0x66d9ff,      // Bright cyan
    muscle: 0xff6b6b,         // Bright red
    tendon: 0xffa726,         // Bright orange
    forceBody: 0xff4444,      // Bright red - body weight
    forceMuscle: 0x44ff88,    // Bright green - muscle force
    forceJoint: 0xffcc00,     // Bright yellow/gold - joint reaction
    fulcrum: 0xffd700,        // Gold - pivot point
    dangerZone: 0xff4444,     // Warning red
    safeZone: 0x44ff88,       // Safe green
    neutral: 0xb0bec5,        // Light gray
    highlight: 0x29b6f6,      // Bright blue
    background: 0x1a2332      // Slightly lighter dark blue
};

// ============================================
// Simple Hip Model - Lever Arm Concept
// ============================================
class SimpleHipModel {
    constructor(containerId) {
        console.log('SimpleHipModel: Initializing with container:', containerId);

        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.error('SimpleHipModel: Container not found:', containerId);
            return;
        }

        // Check if THREE is loaded
        if (typeof THREE === 'undefined') {
            console.error('SimpleHipModel: THREE.js not loaded!');
            return;
        }

        console.log('SimpleHipModel: THREE.js version:', THREE.REVISION);

        // Get dimensions with fallbacks
        this.width = this.container.clientWidth || this.container.offsetWidth || 600;
        this.height = this.container.clientHeight || this.container.offsetHeight || 450;

        console.log('SimpleHipModel: Dimensions:', this.width, 'x', this.height);

        // If still no dimensions, wait for layout
        if (this.width < 100 || this.height < 100) {
            console.log('SimpleHipModel: Waiting for layout...');
            setTimeout(() => {
                this.width = this.container.clientWidth || 600;
                this.height = this.container.clientHeight || 450;
                console.log('SimpleHipModel: Retry dimensions:', this.width, 'x', this.height);
                try {
                    this.init();
                    this.createScene();
                    this.animate();
                } catch (e) {
                    console.error('SimpleHipModel: Error in delayed init:', e);
                }
            }, 200);
            return;
        }

        try {
            this.init();
            this.createScene();
            this.animate();
            console.log('SimpleHipModel: Initialized successfully');
        } catch (e) {
            console.error('SimpleHipModel: Error during init:', e);
        }
    }

    init() {
        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(COLORS.background);

        // Camera - orthographic for clean 2D-like view
        const aspect = this.width / this.height;
        this.camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 1000);
        this.camera.position.set(0, 0, 15);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.container.appendChild(this.renderer.domElement);

        // Controls - limited for focused view
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enablePan = false;
        this.controls.minDistance = 10;
        this.controls.maxDistance = 25;
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;

        // Lighting - bright and clear for clinical visibility
        const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
        this.scene.add(ambientLight);

        const mainLight = new THREE.DirectionalLight(0xffffff, 1.2);
        mainLight.position.set(5, 10, 7);
        this.scene.add(mainLight);

        // Fill light from opposite side
        const fillLight = new THREE.DirectionalLight(0xffffff, 0.8);
        fillLight.position.set(-5, 5, 5);
        this.scene.add(fillLight);

        // Back light for rim highlighting
        const backLight = new THREE.DirectionalLight(0xffffff, 0.5);
        backLight.position.set(0, -5, -10);
        this.scene.add(backLight);

        // Labels renderer (optional - may not be available)
        if (typeof THREE.CSS2DRenderer !== 'undefined') {
            this.labelRenderer = new THREE.CSS2DRenderer();
            this.labelRenderer.setSize(this.width, this.height);
            this.labelRenderer.domElement.style.position = 'absolute';
            this.labelRenderer.domElement.style.top = '0';
            this.labelRenderer.domElement.style.left = '0';
            this.labelRenderer.domElement.style.pointerEvents = 'none';
            this.labelRenderer.domElement.style.background = 'transparent';
            this.labelRenderer.domElement.style.backgroundColor = 'transparent';
            this.container.style.position = 'relative';
            this.container.appendChild(this.labelRenderer.domElement);
        } else {
            console.warn('SimpleHipModel: CSS2DRenderer not available, labels disabled');
            this.labelRenderer = null;
        }

        // Animation state
        this.animationTime = 0;
        this.forces = { jrf: 3.5, abductor: 1960, leverRatio: 2.5, l1: 10, l2: 4 };
    }

    createScene() {
        // Main group for all anatomy
        this.anatomyGroup = new THREE.Group();
        this.scene.add(this.anatomyGroup);

        // Create simplified pelvis (semi-circle)
        this.createPelvis();

        // Create simplified femur (angled cylinder)
        this.createFemur();

        // Create fulcrum point (hip center)
        this.createFulcrum();

        // Create force arrows
        this.createForceArrows();

        // Create lever arm indicators
        this.createLeverArms();

        // Position anatomy
        this.anatomyGroup.position.y = -1;
    }

    createPelvis() {
        // Simplified pelvis - curved shape
        const pelvisGeom = new THREE.Shape();
        pelvisGeom.moveTo(-4, 0);
        pelvisGeom.quadraticCurveTo(-3, 3, 0, 4);
        pelvisGeom.quadraticCurveTo(3, 3, 4, 0);
        pelvisGeom.lineTo(3.5, -1);
        pelvisGeom.lineTo(-3.5, -1);
        pelvisGeom.closePath();

        const pelvisExtrudeSettings = { depth: 1.5, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.1 };
        const pelvisGeometry = new THREE.ExtrudeGeometry(pelvisGeom, pelvisExtrudeSettings);

        const pelvisMaterial = new THREE.MeshStandardMaterial({
            color: COLORS.bone,
            roughness: 0.3,
            metalness: 0.0,
            emissive: 0x222222,
            emissiveIntensity: 0.1
        });

        this.pelvis = new THREE.Mesh(pelvisGeometry, pelvisMaterial);
        this.pelvis.position.set(0, 3, 0);
        this.pelvis.rotation.x = -Math.PI / 2;
        this.anatomyGroup.add(this.pelvis);

        // Add acetabulum (socket)
        const socketGeom = new THREE.SphereGeometry(1.1, 32, 16, 0, Math.PI);
        const socketMat = new THREE.MeshStandardMaterial({
            color: COLORS.cartilage,
            roughness: 0.2,
            metalness: 0.0,
            emissive: 0x113344,
            emissiveIntensity: 0.2,
            side: THREE.BackSide
        });
        this.socket = new THREE.Mesh(socketGeom, socketMat);
        this.socket.position.set(0, 0, 0);
        this.socket.rotation.x = Math.PI / 2;
        this.anatomyGroup.add(this.socket);
    }

    createFemur() {
        // Bright bone material - shared
        const boneMaterial = new THREE.MeshStandardMaterial({
            color: COLORS.bone,
            roughness: 0.25,
            metalness: 0.0,
            emissive: 0x333322,
            emissiveIntensity: 0.15
        });

        // Femoral head (ball)
        const headGeom = new THREE.SphereGeometry(1, 32, 32);
        this.femoralHead = new THREE.Mesh(headGeom, boneMaterial);
        this.femoralHead.position.set(0, 0, 0);
        this.anatomyGroup.add(this.femoralHead);

        // Femoral neck (cylinder angled)
        const neckGeom = new THREE.CylinderGeometry(0.5, 0.6, 2.5, 16);
        this.femoralNeck = new THREE.Mesh(neckGeom, boneMaterial.clone());
        this.femoralNeck.position.set(1.5, -1.5, 0);
        this.femoralNeck.rotation.z = Math.PI / 4;
        this.anatomyGroup.add(this.femoralNeck);

        // Femoral shaft
        const shaftGeom = new THREE.CylinderGeometry(0.8, 0.6, 6, 16);
        this.femoralShaft = new THREE.Mesh(shaftGeom, boneMaterial.clone());
        this.femoralShaft.position.set(2.5, -5, 0);
        this.anatomyGroup.add(this.femoralShaft);

        // Greater trochanter (muscle attachment) - highlighted
        const trochGeom = new THREE.SphereGeometry(0.6, 16, 16);
        const trochMat = new THREE.MeshStandardMaterial({
            color: COLORS.boneHighlight,
            roughness: 0.2,
            metalness: 0.0,
            emissive: 0x444433,
            emissiveIntensity: 0.2
        });
        this.greaterTrochanter = new THREE.Mesh(trochGeom, trochMat);
        this.greaterTrochanter.position.set(3, -2.5, 0);
        this.anatomyGroup.add(this.greaterTrochanter);
    }

    createFulcrum() {
        // Glowing fulcrum point at hip center
        const fulcrumGeom = new THREE.SphereGeometry(0.25, 32, 32);
        const fulcrumMat = new THREE.MeshBasicMaterial({
            color: COLORS.fulcrum,
            transparent: true,
            opacity: 0.9
        });
        this.fulcrum = new THREE.Mesh(fulcrumGeom, fulcrumMat);
        this.anatomyGroup.add(this.fulcrum);

        // Glow ring around fulcrum
        const ringGeom = new THREE.RingGeometry(0.4, 0.6, 32);
        const ringMat = new THREE.MeshBasicMaterial({
            color: COLORS.fulcrum,
            transparent: true,
            opacity: 0.4,
            side: THREE.DoubleSide
        });
        this.fulcrumRing = new THREE.Mesh(ringGeom, ringMat);
        this.fulcrumRing.rotation.x = Math.PI / 2;
        this.anatomyGroup.add(this.fulcrumRing);

        // Fulcrum label
        this.addLabel('Fulcrum', this.fulcrum, { class: 'force-label fulcrum-label' });
    }

    createForceArrows() {
        this.forceArrows = new THREE.Group();
        this.anatomyGroup.add(this.forceArrows);

        // Body Weight Force (downward, to the left)
        this.bodyWeightArrow = this.createArrow(
            new THREE.Vector3(-4, 3, 0),
            new THREE.Vector3(0, -1, 0),
            3,
            COLORS.forceBody,
            'Body Weight'
        );

        // Abductor Force (upward/outward at trochanter)
        this.abductorArrow = this.createArrow(
            new THREE.Vector3(3, -2.5, 0),
            new THREE.Vector3(0.5, 1, 0).normalize(),
            2,
            COLORS.forceMuscle,
            'Abductor Force'
        );

        // Joint Reaction Force (internal, at fulcrum)
        this.jrfArrow = this.createArrow(
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(-0.3, -1, 0).normalize(),
            2.5,
            COLORS.forceJoint,
            'Joint Reaction'
        );

        this.forceArrows.add(this.bodyWeightArrow.group);
        this.forceArrows.add(this.abductorArrow.group);
        this.forceArrows.add(this.jrfArrow.group);
    }

    createArrow(origin, direction, length, color, labelText) {
        const group = new THREE.Group();

        // Arrow shaft
        const shaftGeom = new THREE.CylinderGeometry(0.08, 0.08, length, 8);
        const shaftMat = new THREE.MeshBasicMaterial({ color: color });
        const shaft = new THREE.Mesh(shaftGeom, shaftMat);

        // Arrow head
        const headGeom = new THREE.ConeGeometry(0.2, 0.5, 8);
        const head = new THREE.Mesh(headGeom, shaftMat);
        head.position.y = length / 2 + 0.25;

        // Position shaft
        shaft.position.y = 0;

        // Arrow group
        const arrow = new THREE.Group();
        arrow.add(shaft);
        arrow.add(head);

        // Align arrow to direction
        const axis = new THREE.Vector3(0, 1, 0);
        const quaternion = new THREE.Quaternion();
        quaternion.setFromUnitVectors(axis, direction.clone().normalize());
        arrow.quaternion.copy(quaternion);
        arrow.position.copy(origin);

        // Offset arrow so it starts at origin
        arrow.translateOnAxis(direction.clone().normalize(), length / 2);

        group.add(arrow);

        // Label (only if CSS2DObject is available)
        let label = null;
        if (typeof THREE.CSS2DObject !== 'undefined') {
            const labelDiv = document.createElement('div');
            labelDiv.className = 'force-label';
            labelDiv.style.cssText = `
                background: ${colorToCSS(color)};
                color: white;
                padding: 4px 10px;
                border-radius: 4px;
                font-size: 12px;
                font-weight: 600;
                white-space: nowrap;
                pointer-events: none;
            `;
            labelDiv.textContent = labelText;

            label = new THREE.CSS2DObject(labelDiv);
            label.position.copy(origin.clone().add(direction.clone().multiplyScalar(length + 0.5)));
            group.add(label);
        }

        return { group, shaft, head, arrow, label, direction, length, origin };
    }

    createLeverArms() {
        this.leverArms = new THREE.Group();
        this.anatomyGroup.add(this.leverArms);

        // L1 line (body weight lever arm)
        this.l1Line = this.createLeverLine(
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(-4, 0, 0),
            0x64748b,
            'L1'
        );

        // L2 line (abductor lever arm)
        this.l2Line = this.createLeverLine(
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(3, 0, 0),
            0x64748b,
            'L2'
        );

        this.leverArms.add(this.l1Line.group);
        this.leverArms.add(this.l2Line.group);
    }

    createLeverLine(start, end, color, labelText) {
        const group = new THREE.Group();

        // Dashed line
        const points = [start, end];
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineDashedMaterial({
            color: color,
            dashSize: 0.2,
            gapSize: 0.1,
            linewidth: 2
        });
        const line = new THREE.Line(geometry, material);
        line.computeLineDistances();
        group.add(line);

        // End markers
        const markerGeom = new THREE.SphereGeometry(0.1, 8, 8);
        const markerMat = new THREE.MeshBasicMaterial({ color: color });

        const startMarker = new THREE.Mesh(markerGeom, markerMat);
        startMarker.position.copy(start);
        group.add(startMarker);

        const endMarker = new THREE.Mesh(markerGeom, markerMat);
        endMarker.position.copy(end);
        group.add(endMarker);

        // Label (only if CSS2DObject is available)
        let label = null;
        if (typeof THREE.CSS2DObject !== 'undefined') {
            const midpoint = start.clone().add(end).multiplyScalar(0.5);
            midpoint.y -= 0.5;

            const labelDiv = document.createElement('div');
            labelDiv.className = 'lever-label';
            labelDiv.style.cssText = `
                background: rgba(100, 116, 139, 0.9);
                color: white;
                padding: 2px 8px;
                border-radius: 4px;
                font-size: 11px;
                font-weight: 600;
            `;
            labelDiv.textContent = labelText;

            label = new THREE.CSS2DObject(labelDiv);
            label.position.copy(midpoint);
            group.add(label);
        }

        return { group, line, label };
    }

    addLabel(text, object, options = {}) {
        if (typeof THREE.CSS2DObject === 'undefined') return null;

        const labelDiv = document.createElement('div');
        labelDiv.className = options.class || 'model-label';
        labelDiv.textContent = text;

        const label = new THREE.CSS2DObject(labelDiv);
        label.position.set(0, 0.5, 0);
        object.add(label);

        return label;
    }

    updateForces(jrf, abductorForce, leverRatio, l1, l2) {
        this.forces = { jrf, abductor: abductorForce, leverRatio, l1, l2 };

        // Scale arrows based on forces
        const baseScale = 0.3;

        // Body weight arrow (always scale of 1 as reference)
        // Abductor arrow scales with lever ratio
        const abdScale = Math.min(leverRatio * 0.4, 2);
        if (this.abductorArrow) {
            this.abductorArrow.arrow.scale.y = abdScale;
        }

        // JRF arrow scales with total force
        const jrfScale = Math.min(jrf * 0.3, 2.5);
        if (this.jrfArrow) {
            this.jrfArrow.arrow.scale.y = jrfScale;
        }

        // Update lever arm lengths
        this.updateLeverArms(l1, l2);

        // Update labels with values
        this.updateLabels();
    }

    updateLeverArms(l1, l2) {
        // Scale lever arms proportionally (visual representation)
        const l1Visual = l1 / 2.5; // Scale down for display
        const l2Visual = l2 / 1.2;

        if (this.l1Line) {
            const newEnd = new THREE.Vector3(-l1Visual, 0, 0);
            this.l1Line.line.geometry.setFromPoints([
                new THREE.Vector3(0, 0, 0),
                newEnd
            ]);
            this.l1Line.line.computeLineDistances();
            if (this.l1Line.label && this.l1Line.label.element) {
                this.l1Line.label.element.textContent = `L1: ${l1}cm`;
            }
        }

        if (this.l2Line) {
            const newEnd = new THREE.Vector3(l2Visual, 0, 0);
            this.l2Line.line.geometry.setFromPoints([
                new THREE.Vector3(0, 0, 0),
                newEnd
            ]);
            this.l2Line.line.computeLineDistances();
            if (this.l2Line.label && this.l2Line.label.element) {
                this.l2Line.label.element.textContent = `L2: ${l2}cm`;
            }
        }
    }

    updateLabels() {
        // Update force arrow labels with actual values
        if (this.bodyWeightArrow && this.bodyWeightArrow.label && this.bodyWeightArrow.label.element) {
            this.bodyWeightArrow.label.element.innerHTML = `Body Weight<br><small>×1.0</small>`;
        }
        if (this.abductorArrow && this.abductorArrow.label && this.abductorArrow.label.element) {
            this.abductorArrow.label.element.innerHTML = `Abductors<br><small>${Math.round(this.forces.abductor)}N</small>`;
        }
        if (this.jrfArrow && this.jrfArrow.label && this.jrfArrow.label.element) {
            this.jrfArrow.label.element.innerHTML = `Joint Force<br><small>${this.forces.jrf.toFixed(1)}× BW</small>`;
        }
    }

    resize() {
        this.width = this.container.clientWidth || 600;
        this.height = this.container.clientHeight || 450;

        this.camera.aspect = this.width / this.height;
        this.camera.updateProjectionMatrix();

        this.renderer.setSize(this.width, this.height);
        if (this.labelRenderer) {
            this.labelRenderer.setSize(this.width, this.height);
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        this.animationTime += 0.01;

        // Subtle fulcrum glow animation
        if (this.fulcrumRing) {
            this.fulcrumRing.scale.setScalar(1 + Math.sin(this.animationTime * 2) * 0.1);
            this.fulcrumRing.material.opacity = 0.3 + Math.sin(this.animationTime * 2) * 0.1;
        }

        this.controls.update();
        this.renderer.render(this.scene, this.camera);
        if (this.labelRenderer) {
            this.labelRenderer.render(this.scene, this.camera);
        }
    }

    dispose() {
        this.renderer.dispose();
        this.container.removeChild(this.renderer.domElement);
        if (this.labelRenderer) {
            this.container.removeChild(this.labelRenderer.domElement);
        }
    }
}

// ============================================
// Simple Force Diagram - 2D Educational View
// ============================================
class SimpleForceDiagram {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        if (!this.container) return;

        this.width = this.container.clientWidth;
        this.height = options.height || 200;

        this.init();
        this.draw();
    }

    init() {
        // Create canvas
        this.canvas = document.createElement('canvas');
        this.canvas.width = this.width * 2; // Retina
        this.canvas.height = this.height * 2;
        this.canvas.style.width = this.width + 'px';
        this.canvas.style.height = this.height + 'px';
        this.container.appendChild(this.canvas);

        this.ctx = this.canvas.getContext('2d');
        this.ctx.scale(2, 2);

        this.forces = {
            bodyWeight: { value: 784, x: 100, direction: 'down' },
            abductor: { value: 1960, x: 300, direction: 'up' },
            jrf: { value: 2744, x: 200, direction: 'down' }
        };
    }

    draw() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.width, this.height);

        // Background
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, this.width, this.height);

        // Draw fulcrum (lever bar)
        ctx.fillStyle = '#64748b';
        ctx.fillRect(50, this.height / 2 - 5, this.width - 100, 10);

        // Draw fulcrum point
        ctx.beginPath();
        ctx.arc(this.width / 2, this.height / 2, 15, 0, Math.PI * 2);
        ctx.fillStyle = '#fbbf24';
        ctx.fill();

        // Draw forces as arrows
        this.drawForceArrow(100, 'Body Weight', '#ef4444', this.forces.bodyWeight.value, 'down');
        this.drawForceArrow(this.width - 100, 'Muscle Force', '#22c55e', this.forces.abductor.value, 'up');
        this.drawForceArrow(this.width / 2, 'Joint Reaction', '#f59e0b', this.forces.jrf.value, 'down', true);
    }

    drawForceArrow(x, label, color, value, direction, isCenter = false) {
        const ctx = this.ctx;
        const y = this.height / 2;
        const arrowLength = Math.min(value / 30, 60);

        ctx.save();
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 4;

        const startY = direction === 'down' ? y - 10 : y + 10;
        const endY = direction === 'down' ? startY + arrowLength : startY - arrowLength;

        // Arrow line
        ctx.beginPath();
        ctx.moveTo(x, startY);
        ctx.lineTo(x, endY);
        ctx.stroke();

        // Arrow head
        ctx.beginPath();
        if (direction === 'down') {
            ctx.moveTo(x - 8, endY - 10);
            ctx.lineTo(x, endY);
            ctx.lineTo(x + 8, endY - 10);
        } else {
            ctx.moveTo(x - 8, endY + 10);
            ctx.lineTo(x, endY);
            ctx.lineTo(x + 8, endY + 10);
        }
        ctx.fill();

        // Label
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px system-ui';
        ctx.textAlign = 'center';
        const labelY = direction === 'down' ? endY + 20 : endY - 15;
        ctx.fillText(label, x, labelY);
        ctx.font = '10px system-ui';
        ctx.fillText(`${value}N`, x, labelY + 14);

        ctx.restore();
    }

    update(forces) {
        this.forces = { ...this.forces, ...forces };
        this.draw();
    }

    resize() {
        this.width = this.container.clientWidth;
        this.canvas.width = this.width * 2;
        this.canvas.style.width = this.width + 'px';
        this.ctx.scale(2, 2);
        this.draw();
    }
}

// ============================================
// Animated Value Display
// ============================================
class AnimatedValue {
    constructor(element, options = {}) {
        this.element = typeof element === 'string' ? document.getElementById(element) : element;
        this.options = {
            duration: 500,
            decimals: 1,
            suffix: '',
            prefix: '',
            ...options
        };
        this.currentValue = 0;
    }

    animateTo(newValue) {
        const startValue = this.currentValue;
        const startTime = performance.now();
        const duration = this.options.duration;

        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Ease out cubic
            const eased = 1 - Math.pow(1 - progress, 3);

            this.currentValue = startValue + (newValue - startValue) * eased;
            this.render();

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        requestAnimationFrame(animate);
    }

    render() {
        if (!this.element) return;
        const formatted = this.currentValue.toFixed(this.options.decimals);
        this.element.textContent = `${this.options.prefix}${formatted}${this.options.suffix}`;
    }

    setValue(value) {
        this.currentValue = value;
        this.render();
    }
}

// ============================================
// Patient-Friendly Explanation Generator
// ============================================
class PatientExplanation {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.templates = {
            hipForce: {
                icon: '🦴',
                title: 'What This Means For Your Hip',
                generate: (jrf, bodyWeight) => {
                    const totalKg = Math.round(jrf * bodyWeight);
                    const bagsOfSugar = Math.round(totalKg / 2);
                    return `
                        <p>Every time you take a step, your hip joint experiences
                        <strong>${jrf.toFixed(1)} times your body weight</strong> in force.</p>
                        <p>That's <span class="highlight">${totalKg} kg</span> of pressure -
                        like balancing ${bagsOfSugar} bags of sugar on your hip joint!</p>
                        <p><em>This is why activities like running or climbing stairs put more stress
                        on arthritic hips than walking on flat ground.</em></p>
                    `;
                }
            },
            weightLoss: {
                icon: '⚖️',
                title: 'The Power of Weight Loss',
                generate: (reduction, jrfMultiple) => {
                    const forceReduction = Math.round(reduction * jrfMultiple);
                    const dailySteps = 5000;
                    const dailySaving = Math.round((forceReduction * dailySteps) / 1000);
                    return `
                        <p>Losing just <strong>${reduction} kg</strong> reduces the force on your hip by
                        <span class="highlight">${forceReduction} kg</span> with every step.</p>
                        <p>Over ${dailySteps.toLocaleString()} daily steps, that's
                        <strong>${dailySaving} tonnes</strong> less total stress on your joint!</p>
                    `;
                }
            },
            walkingAid: {
                icon: '🚶',
                title: 'Using a Walking Stick',
                generate: (reduction) => {
                    return `
                        <p>A walking stick held in the <strong>opposite hand</strong> can reduce
                        hip joint force by up to <span class="highlight">${reduction}%</span>.</p>
                        <p>The stick acts like a third leg, sharing the work that your hip muscles
                        would normally do alone.</p>
                    `;
                }
            }
        };
    }

    show(type, ...values) {
        if (!this.container || !this.templates[type]) return;

        const template = this.templates[type];
        const content = template.generate(...values);

        this.container.innerHTML = `
            <div class="patient-explanation animate-in">
                <div class="patient-explanation-icon">${template.icon}</div>
                <h6>${template.title}</h6>
                ${content}
            </div>
        `;
    }

    hide() {
        if (this.container) {
            this.container.innerHTML = '';
        }
    }
}

// ============================================
// Utility Functions
// ============================================
function colorToCSS(hex) {
    const r = (hex >> 16) & 255;
    const g = (hex >> 8) & 255;
    const b = hex & 255;
    return `rgb(${r}, ${g}, ${b})`;
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

// ============================================
// Export for global use
// ============================================
window.SimpleHipModel = SimpleHipModel;
window.SimpleForceDiagram = SimpleForceDiagram;
window.AnimatedValue = AnimatedValue;
window.PatientExplanation = PatientExplanation;
