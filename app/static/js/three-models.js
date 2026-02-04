/**
 * BiomechanicsSimulator - Advanced 3D Anatomical Models v2.0
 *
 * Enhanced with:
 * - Procedural PBR textures for realistic materials
 * - Interactive hover effects with raycasting
 * - Smooth animations with easing functions
 * - Environment (ground plane, gradient sky)
 * - Improved lighting and shadows
 *
 * Supports loading real GLTF/GLB anatomical models from:
 * - NIH 3D Print Exchange (3d.nih.gov)
 * - Sketchfab (CC licensed models)
 * - Local /static/models/ directory
 */

// ============== MODEL URLS (Free CC-Licensed Sources) ==============
const MODEL_SOURCES = {
    hip: {
        pelvis: '/static/models/pelvis.glb',
        femur: '/static/models/femur.glb',
    },
    knee: {
        full: '/static/models/knee.glb',
        patella: '/static/models/patella.glb',
    },
    shoulder: {
        scapula: '/static/models/scapula.glb',
        humerus: '/static/models/humerus.glb',
    },
    spine: {
        lumbar: '/static/models/lumbar_spine.glb',
    },
    fracture: {
        tibia: '/static/models/tibia.glb',
    }
};

// ============== EASING FUNCTIONS ==============
const Easing = {
    linear: t => t,
    easeInQuad: t => t * t,
    easeOutQuad: t => t * (2 - t),
    easeInOutQuad: t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
    easeInCubic: t => t * t * t,
    easeOutCubic: t => (--t) * t * t + 1,
    easeInOutCubic: t => t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
    easeOutElastic: t => {
        const c4 = (2 * Math.PI) / 3;
        return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
    },
    easeOutBounce: t => {
        const n1 = 7.5625, d1 = 2.75;
        if (t < 1 / d1) return n1 * t * t;
        if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
        if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
        return n1 * (t -= 2.625 / d1) * t + 0.984375;
    }
};

// ============== PROCEDURAL TEXTURE GENERATOR ==============
class ProceduralTextures {
    static createCanvas(size = 512) {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        return canvas;
    }

    static boneTexture(size = 512) {
        const canvas = this.createCanvas(size);
        const ctx = canvas.getContext('2d');

        // Base bone color
        ctx.fillStyle = '#f5e6d3';
        ctx.fillRect(0, 0, size, size);

        // Add porous texture
        for (let i = 0; i < 2000; i++) {
            const x = Math.random() * size;
            const y = Math.random() * size;
            const r = Math.random() * 3 + 0.5;
            const alpha = Math.random() * 0.3 + 0.1;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(200, 180, 160, ${alpha})`;
            ctx.fill();
        }

        // Add trabecular pattern
        ctx.strokeStyle = 'rgba(180, 160, 140, 0.15)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 100; i++) {
            ctx.beginPath();
            ctx.moveTo(Math.random() * size, Math.random() * size);
            ctx.lineTo(Math.random() * size, Math.random() * size);
            ctx.stroke();
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        return texture;
    }

    static boneNormalMap(size = 512) {
        const canvas = this.createCanvas(size);
        const ctx = canvas.getContext('2d');

        // Neutral normal map base
        ctx.fillStyle = '#8080ff';
        ctx.fillRect(0, 0, size, size);

        // Add surface variation
        for (let i = 0; i < 500; i++) {
            const x = Math.random() * size;
            const y = Math.random() * size;
            const r = Math.random() * 6 + 2;
            const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
            gradient.addColorStop(0, 'rgba(140, 140, 255, 0.4)');
            gradient.addColorStop(0.5, 'rgba(128, 128, 255, 0.2)');
            gradient.addColorStop(1, 'rgba(128, 128, 255, 0)');
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fillStyle = gradient;
            ctx.fill();
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        return texture;
    }

    static muscleTexture(size = 512) {
        const canvas = this.createCanvas(size);
        const ctx = canvas.getContext('2d');

        // Base muscle color
        ctx.fillStyle = '#b85450';
        ctx.fillRect(0, 0, size, size);

        // Add fiber striations
        ctx.strokeStyle = 'rgba(160, 60, 55, 0.3)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < size; i += 4) {
            ctx.beginPath();
            ctx.moveTo(0, i + Math.sin(i * 0.1) * 2);
            for (let x = 0; x < size; x += 10) {
                ctx.lineTo(x, i + Math.sin((i + x) * 0.1) * 3);
            }
            ctx.stroke();
        }

        // Add fascia highlights
        for (let i = 0; i < 100; i++) {
            const x = Math.random() * size;
            const y = Math.random() * size;
            ctx.fillStyle = `rgba(200, 100, 90, ${Math.random() * 0.15})`;
            ctx.fillRect(x, y, Math.random() * 30 + 5, 2);
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        return texture;
    }

    static cartilageTexture(size = 256) {
        const canvas = this.createCanvas(size);
        const ctx = canvas.getContext('2d');

        // Base translucent blue-white
        const gradient = ctx.createLinearGradient(0, 0, size, size);
        gradient.addColorStop(0, '#e8f4f8');
        gradient.addColorStop(0.5, '#d0e8f0');
        gradient.addColorStop(1, '#e8f4f8');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, size, size);

        // Add subtle surface texture
        for (let i = 0; i < 300; i++) {
            const x = Math.random() * size;
            const y = Math.random() * size;
            ctx.beginPath();
            ctx.arc(x, y, Math.random() * 2 + 0.5, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(200, 220, 235, ${Math.random() * 0.3})`;
            ctx.fill();
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        return texture;
    }

    static metalTexture(size = 256) {
        const canvas = this.createCanvas(size);
        const ctx = canvas.getContext('2d');

        // Brushed metal effect
        const gradient = ctx.createLinearGradient(0, 0, 0, size);
        gradient.addColorStop(0, '#d0d0d0');
        gradient.addColorStop(0.3, '#e8e8e8');
        gradient.addColorStop(0.5, '#c0c0c0');
        gradient.addColorStop(0.7, '#e0e0e0');
        gradient.addColorStop(1, '#c8c8c8');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, size, size);

        // Brushed lines
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < size; i += 2) {
            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(size, i + (Math.random() - 0.5) * 2);
            ctx.stroke();
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        return texture;
    }
}

// ============== TWEEN ANIMATION MANAGER ==============
class TweenManager {
    constructor() {
        this.tweens = [];
    }

    add(tween) {
        this.tweens.push(tween);
        return tween;
    }

    update(deltaTime) {
        this.tweens = this.tweens.filter(tween => !tween.update(deltaTime));
    }

    clear() {
        this.tweens = [];
    }
}

class Tween {
    constructor(target, property, endValue, duration, easing = Easing.easeOutCubic) {
        this.target = target;
        this.property = property;
        this.startValue = this.getValue();
        this.endValue = endValue;
        this.duration = duration;
        this.elapsed = 0;
        this.easing = easing;
        this.onComplete = null;
        this.completed = false;
    }

    getValue() {
        const props = this.property.split('.');
        let obj = this.target;
        for (let i = 0; i < props.length; i++) {
            obj = obj[props[i]];
        }
        return obj;
    }

    setValue(value) {
        const props = this.property.split('.');
        let obj = this.target;
        for (let i = 0; i < props.length - 1; i++) {
            obj = obj[props[i]];
        }
        obj[props[props.length - 1]] = value;
    }

    update(deltaTime) {
        if (this.completed) return true;

        this.elapsed += deltaTime;
        const progress = Math.min(this.elapsed / this.duration, 1);
        const easedProgress = this.easing(progress);

        const currentValue = this.startValue + (this.endValue - this.startValue) * easedProgress;
        this.setValue(currentValue);

        if (progress >= 1) {
            this.completed = true;
            if (this.onComplete) this.onComplete();
            return true;
        }
        return false;
    }
}

// ============== BASE MODEL CLASS ==============
class BaseModel3D {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            throw new Error(`Container ${containerId} not found`);
        }

        // Get dimensions with fallbacks
        this.width = this.container.clientWidth || this.container.offsetWidth || 600;
        this.height = this.container.clientHeight || this.container.offsetHeight || 450;

        // If dimensions are too small, wait and retry
        if (this.width < 100 || this.height < 100) {
            setTimeout(() => this.initWithDimensions(), 100);
            return;
        }

        this.initWithDimensions();
    }

    initWithDimensions() {
        this.width = this.container.clientWidth || this.container.offsetWidth || 600;
        this.height = this.container.clientHeight || this.container.offsetHeight || 450;

        this.scene = new THREE.Scene();
        this.labels = [];
        this.loadedModels = {};
        this.isLoading = false;
        this.interactiveObjects = [];
        this.hoveredObject = null;
        this.tweenManager = new TweenManager();
        this.clock = new THREE.Clock();
        this.tooltipDiv = null;

        // Camera setup
        this.camera = new THREE.PerspectiveCamera(
            45,
            this.width / this.height,
            0.1,
            1000
        );

        // WebGL Renderer with better quality
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: "high-performance"
        });
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.outputEncoding = THREE.sRGBEncoding;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.2;
        this.container.appendChild(this.renderer.domElement);

        // CSS2D Renderer for labels
        if (typeof THREE.CSS2DRenderer !== 'undefined') {
            this.labelRenderer = new THREE.CSS2DRenderer();
            this.labelRenderer.setSize(this.width, this.height);
            this.labelRenderer.domElement.style.position = 'absolute';
            this.labelRenderer.domElement.style.top = '0';
            this.labelRenderer.domElement.style.left = '0';
            this.labelRenderer.domElement.style.pointerEvents = 'none';
            this.labelRenderer.domElement.style.background = 'transparent';
            this.labelRenderer.domElement.style.backgroundColor = 'transparent';
            this.container.appendChild(this.labelRenderer.domElement);
        }

        // GLTF Loader setup
        if (typeof THREE.GLTFLoader !== 'undefined') {
            this.gltfLoader = new THREE.GLTFLoader();

            // Optional: Setup Draco decoder for compressed models
            if (typeof THREE.DRACOLoader !== 'undefined') {
                const dracoLoader = new THREE.DRACOLoader();
                dracoLoader.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/js/libs/draco/');
                this.gltfLoader.setDRACOLoader(dracoLoader);
            }
        }

        // Raycaster for hover detection
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this.setupLights();
        this.setupControls();
        this.setupEnvironment();
        this.setupHoverEffects();
        this.addLoadingIndicator();
        this.createTooltip();
    }

    setupEnvironment() {
        // Gradient sky background
        const topColor = new THREE.Color(0x1a1a2e);
        const bottomColor = new THREE.Color(0x16213e);
        const middleColor = new THREE.Color(0x1f2937);

        const canvas = document.createElement('canvas');
        canvas.width = 2;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        const gradient = ctx.createLinearGradient(0, 0, 0, 512);
        gradient.addColorStop(0, '#0f0f1a');
        gradient.addColorStop(0.3, '#1a1a2e');
        gradient.addColorStop(0.6, '#16213e');
        gradient.addColorStop(1, '#0a1628');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 2, 512);

        const skyTexture = new THREE.CanvasTexture(canvas);
        skyTexture.mapping = THREE.EquirectangularReflectionMapping;
        this.scene.background = skyTexture;

        // Semi-transparent ground plane
        const groundGeometry = new THREE.PlaneGeometry(100, 100, 32, 32);
        const groundMaterial = new THREE.MeshStandardMaterial({
            color: 0x1a1a2e,
            roughness: 0.8,
            metalness: 0.2,
            transparent: true,
            opacity: 0.6
        });

        // Add subtle grid to ground
        const gridTexture = this.createGridTexture();
        groundMaterial.map = gridTexture;

        this.ground = new THREE.Mesh(groundGeometry, groundMaterial);
        this.ground.rotation.x = -Math.PI / 2;
        this.ground.position.y = -15;
        this.ground.receiveShadow = true;
        this.scene.add(this.ground);

        // Add fog for depth
        this.scene.fog = new THREE.Fog(0x16213e, 30, 80);
    }

    createGridTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = 'rgba(26, 26, 46, 0.8)';
        ctx.fillRect(0, 0, 512, 512);

        ctx.strokeStyle = 'rgba(100, 120, 160, 0.15)';
        ctx.lineWidth = 1;

        // Main grid
        for (let i = 0; i <= 512; i += 32) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, 512);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(512, i);
            ctx.stroke();
        }

        // Highlight center lines
        ctx.strokeStyle = 'rgba(100, 140, 200, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(256, 0);
        ctx.lineTo(256, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, 256);
        ctx.lineTo(512, 256);
        ctx.stroke();

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(8, 8);
        return texture;
    }

    setupHoverEffects() {
        this.container.addEventListener('mousemove', (event) => this.onMouseMove(event));
        this.container.addEventListener('mouseleave', () => this.onMouseLeave());
        this.container.style.cursor = 'grab';
    }

    onMouseMove(event) {
        const rect = this.container.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObjects(this.interactiveObjects, true);

        if (intersects.length > 0) {
            const object = this.findInteractiveParent(intersects[0].object);
            if (object && object !== this.hoveredObject) {
                this.onObjectHoverExit(this.hoveredObject);
                this.hoveredObject = object;
                this.onObjectHoverEnter(object, event);
                this.container.style.cursor = 'pointer';
            }
            // Update tooltip position
            if (this.hoveredObject && this.tooltipDiv) {
                this.updateTooltipPosition(event);
            }
        } else {
            if (this.hoveredObject) {
                this.onObjectHoverExit(this.hoveredObject);
                this.hoveredObject = null;
                this.hideTooltip();
            }
            this.container.style.cursor = 'grab';
        }
    }

    onMouseLeave() {
        if (this.hoveredObject) {
            this.onObjectHoverExit(this.hoveredObject);
            this.hoveredObject = null;
        }
        this.hideTooltip();
        this.container.style.cursor = 'grab';
    }

    findInteractiveParent(object) {
        let current = object;
        while (current) {
            if (current.userData && current.userData.interactive) {
                return current;
            }
            current = current.parent;
        }
        return null;
    }

    onObjectHoverEnter(object, event) {
        if (!object) return;

        // Highlight effect
        if (object.userData.originalColor === undefined && object.material) {
            object.userData.originalColor = object.material.color.getHex();
            object.userData.originalEmissive = object.material.emissive ? object.material.emissive.getHex() : 0;
        }

        if (object.material && object.material.emissive) {
            object.material.emissive.setHex(0x333355);
        }

        // Scale up animation
        if (object.userData.originalScale === undefined) {
            object.userData.originalScale = object.scale.clone();
        }
        this.tweenManager.add(new Tween(object.scale, 'x', object.userData.originalScale.x * 1.05, 200, Easing.easeOutCubic));
        this.tweenManager.add(new Tween(object.scale, 'y', object.userData.originalScale.y * 1.05, 200, Easing.easeOutCubic));
        this.tweenManager.add(new Tween(object.scale, 'z', object.userData.originalScale.z * 1.05, 200, Easing.easeOutCubic));

        // Show tooltip
        if (object.userData.tooltip) {
            this.showTooltip(object.userData.tooltip, event);
        }
    }

    onObjectHoverExit(object) {
        if (!object) return;

        // Restore original color
        if (object.material && object.material.emissive && object.userData.originalEmissive !== undefined) {
            object.material.emissive.setHex(object.userData.originalEmissive);
        }

        // Scale back animation
        if (object.userData.originalScale) {
            this.tweenManager.add(new Tween(object.scale, 'x', object.userData.originalScale.x, 200, Easing.easeOutCubic));
            this.tweenManager.add(new Tween(object.scale, 'y', object.userData.originalScale.y, 200, Easing.easeOutCubic));
            this.tweenManager.add(new Tween(object.scale, 'z', object.userData.originalScale.z, 200, Easing.easeOutCubic));
        }
    }

    createTooltip() {
        this.tooltipDiv = document.createElement('div');
        this.tooltipDiv.className = 'model-tooltip';
        this.tooltipDiv.style.display = 'none';
        this.container.appendChild(this.tooltipDiv);
    }

    showTooltip(content, event) {
        if (!this.tooltipDiv) return;
        this.tooltipDiv.innerHTML = content;
        this.tooltipDiv.style.display = 'block';
        this.updateTooltipPosition(event);
    }

    updateTooltipPosition(event) {
        if (!this.tooltipDiv) return;
        const rect = this.container.getBoundingClientRect();
        const x = event.clientX - rect.left + 15;
        const y = event.clientY - rect.top + 15;
        this.tooltipDiv.style.left = `${x}px`;
        this.tooltipDiv.style.top = `${y}px`;
    }

    hideTooltip() {
        if (this.tooltipDiv) {
            this.tooltipDiv.style.display = 'none';
        }
    }

    makeInteractive(object, tooltip) {
        object.userData.interactive = true;
        object.userData.tooltip = tooltip;
        this.interactiveObjects.push(object);
    }

    addLoadingIndicator() {
        this.loadingDiv = document.createElement('div');
        this.loadingDiv.className = 'model-loading';
        this.loadingDiv.innerHTML = `
            <div class="spinner-border text-light" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
            <div class="mt-2 text-light">Loading 3D Model...</div>
        `;
        this.loadingDiv.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            text-align: center;
            display: none;
            z-index: 100;
        `;
        this.container.appendChild(this.loadingDiv);
    }

    showLoading(show = true) {
        this.loadingDiv.style.display = show ? 'block' : 'none';
        this.isLoading = show;
    }

    setupLights() {
        // HDR-like lighting setup
        const ambient = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambient);

        // Key light
        const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
        keyLight.position.set(10, 15, 10);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.width = 2048;
        keyLight.shadow.mapSize.height = 2048;
        keyLight.shadow.camera.near = 0.5;
        keyLight.shadow.camera.far = 50;
        keyLight.shadow.bias = -0.0001;
        this.scene.add(keyLight);

        // Fill light (softer, from opposite side)
        const fillLight = new THREE.DirectionalLight(0xb4c6e7, 0.5);
        fillLight.position.set(-10, 5, -5);
        this.scene.add(fillLight);

        // Rim light (for depth and separation)
        const rimLight = new THREE.DirectionalLight(0xffd4a3, 0.3);
        rimLight.position.set(0, -10, 10);
        this.scene.add(rimLight);

        // Bottom fill for shadows
        const bottomFill = new THREE.HemisphereLight(0x8899aa, 0x443333, 0.3);
        this.scene.add(bottomFill);
    }

    setupControls() {
        if (typeof THREE.OrbitControls !== 'undefined') {
            this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
            this.controls.enableDamping = true;
            this.controls.dampingFactor = 0.08;
            this.controls.minDistance = 3;
            this.controls.maxDistance = 50;
            this.controls.maxPolarAngle = Math.PI * 0.95;
            this.controls.autoRotate = false;
            this.controls.autoRotateSpeed = 0.5;
        }
    }

    async loadGLTFModel(url, name, options = {}) {
        if (!this.gltfLoader) {
            console.warn('GLTFLoader not available');
            return null;
        }

        this.showLoading(true);

        try {
            const gltf = await new Promise((resolve, reject) => {
                this.gltfLoader.load(
                    url,
                    resolve,
                    (progress) => {
                        const percent = (progress.loaded / progress.total * 100).toFixed(0);
                        console.log(`Loading ${name}: ${percent}%`);
                    },
                    reject
                );
            });

            const model = gltf.scene;

            // Apply options
            if (options.scale) {
                model.scale.setScalar(options.scale);
            }
            if (options.position) {
                model.position.set(...options.position);
            }
            if (options.rotation) {
                model.rotation.set(...options.rotation);
            }

            // Enable shadows on all meshes
            model.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;

                    // Improve material quality
                    if (child.material) {
                        child.material.needsUpdate = true;
                    }
                }
            });

            this.loadedModels[name] = model;
            this.scene.add(model);

            console.log(`Loaded model: ${name}`);
            this.showLoading(false);
            return model;

        } catch (error) {
            console.warn(`Could not load model ${name} from ${url}:`, error.message);
            this.showLoading(false);
            return null;
        }
    }

    createLabel(text, position, className = '') {
        if (typeof THREE.CSS2DObject === 'undefined') return null;

        const div = document.createElement('div');
        div.className = `model-label ${className}`;
        div.textContent = text;

        const label = new THREE.CSS2DObject(div);
        label.position.copy(position);
        this.labels.push(label);
        return label;
    }

    createForceArrow(color, length = 3, label = '', thickness = 0.08) {
        const group = new THREE.Group();

        // Arrow shaft with gradient-like effect
        const shaftGeom = new THREE.CylinderGeometry(thickness, thickness * 1.2, length - 0.5, 12);
        const shaftMat = new THREE.MeshPhongMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: 0.2,
            shininess: 30
        });
        const shaft = new THREE.Mesh(shaftGeom, shaftMat);
        shaft.position.y = (length - 0.5) / 2;
        group.add(shaft);

        // Arrow head
        const headGeom = new THREE.ConeGeometry(thickness * 3, 0.6, 12);
        const head = new THREE.Mesh(headGeom, shaftMat);
        head.position.y = length - 0.3;
        group.add(head);

        // Glow effect
        const glowGeom = new THREE.CylinderGeometry(thickness * 2, thickness * 2.5, length - 0.5, 8);
        const glowMat = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.15
        });
        const glow = new THREE.Mesh(glowGeom, glowMat);
        glow.position.y = (length - 0.5) / 2;
        group.add(glow);

        if (label && typeof THREE.CSS2DObject !== 'undefined') {
            const labelObj = this.createLabel(label, new THREE.Vector3(0.8, length / 2, 0), 'force');
            if (labelObj) group.add(labelObj);
        }

        return group;
    }

    // Enhanced materials with procedural PBR textures
    get boneMaterial() {
        if (!this._boneMaterial) {
            this._boneMaterial = new THREE.MeshStandardMaterial({
                color: 0xf5e6d3,
                roughness: 0.7,
                metalness: 0.0,
                flatShading: false,
                map: ProceduralTextures.boneTexture(),
                normalMap: ProceduralTextures.boneNormalMap(),
                normalScale: new THREE.Vector2(0.3, 0.3)
            });
        }
        return this._boneMaterial.clone();
    }

    get cartilageMaterial() {
        if (!this._cartilageMaterial) {
            this._cartilageMaterial = new THREE.MeshStandardMaterial({
                color: 0xe8f4f8,
                roughness: 0.2,
                metalness: 0.0,
                transparent: true,
                opacity: 0.9,
                map: ProceduralTextures.cartilageTexture(),
                envMapIntensity: 0.5
            });
        }
        return this._cartilageMaterial.clone();
    }

    get muscleMaterial() {
        if (!this._muscleMaterial) {
            this._muscleMaterial = new THREE.MeshStandardMaterial({
                color: 0xb85450,
                roughness: 0.55,
                metalness: 0.0,
                map: ProceduralTextures.muscleTexture()
            });
        }
        return this._muscleMaterial.clone();
    }

    get tendonMaterial() {
        if (!this._tendonMaterial) {
            this._tendonMaterial = new THREE.MeshStandardMaterial({
                color: 0xf5f5dc,
                roughness: 0.35,
                metalness: 0.05,
                emissive: 0x222211,
                emissiveIntensity: 0.05
            });
        }
        return this._tendonMaterial.clone();
    }

    get metalImplantMaterial() {
        if (!this._metalImplantMaterial) {
            this._metalImplantMaterial = new THREE.MeshStandardMaterial({
                color: 0xc0c0c0,
                roughness: 0.15,
                metalness: 0.95,
                map: ProceduralTextures.metalTexture(),
                envMapIntensity: 1.2
            });
        }
        return this._metalImplantMaterial.clone();
    }

    // Additional specialized materials
    get ligamentMaterial() {
        return new THREE.MeshStandardMaterial({
            color: 0xd4c4a8,
            roughness: 0.5,
            metalness: 0.0,
            transparent: true,
            opacity: 0.85
        });
    }

    get nerveMaterial() {
        return new THREE.MeshStandardMaterial({
            color: 0xffffcc,
            roughness: 0.4,
            metalness: 0.0,
            emissive: 0x444400,
            emissiveIntensity: 0.2
        });
    }

    get bloodVesselMaterial() {
        return new THREE.MeshStandardMaterial({
            color: 0x8b0000,
            roughness: 0.3,
            metalness: 0.0
        });
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const deltaTime = this.clock.getDelta() * 1000; // Convert to ms

        // Update tweens
        this.tweenManager.update(deltaTime);

        // Update controls
        if (this.controls) this.controls.update();

        // Render scene
        this.renderer.render(this.scene, this.camera);
        if (this.labelRenderer) {
            this.labelRenderer.render(this.scene, this.camera);
        }

        // Custom animation hook
        if (this.onAnimate) this.onAnimate(deltaTime);

        // Subtle ambient animation (floating effect)
        if (this.ambientAnimation) {
            const time = Date.now() * 0.001;
            this.scene.children.forEach(child => {
                if (child.userData && child.userData.floatAnimation) {
                    child.position.y += Math.sin(time * 2) * 0.001;
                }
            });
        }
    }

    resize() {
        const width = this.container.clientWidth || this.container.offsetWidth || 600;
        const height = this.container.clientHeight || this.container.offsetHeight || 450;

        if (width < 50 || height < 50) return;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);

        if (this.labelRenderer) {
            this.labelRenderer.setSize(width, height);
        }
    }
}

// ============== HIP LEVER MODEL ==============
class HipModel3D extends BaseModel3D {
    constructor(containerId) {
        super(containerId);

        this.camera.position.set(0, 5, 30);
        this.camera.lookAt(0, 0, 0);

        this.init();
    }

    async init() {
        // Try to load real GLTF models first
        const pelvisLoaded = await this.loadGLTFModel(
            MODEL_SOURCES.hip.pelvis,
            'pelvis',
            { scale: 0.1, position: [0, 3, 0] }
        );

        const femurLoaded = await this.loadGLTFModel(
            MODEL_SOURCES.hip.femur,
            'femur',
            { scale: 0.1, position: [-4, -5, 0] }
        );

        // If models didn't load, create procedural geometry
        if (!pelvisLoaded || !femurLoaded) {
            this.createProceduralHipGeometry();
        }

        this.createForceVectors();
        this.createLeverArmVisualization();
        this.createEducationalLabels();
        this.animate();
    }

    createProceduralHipGeometry() {
        // === ENHANCED PELVIS ===
        const pelvisGroup = new THREE.Group();

        // Iliac wing - more anatomically accurate shape
        const wingShape = new THREE.Shape();
        wingShape.moveTo(-6, 0);
        wingShape.bezierCurveTo(-7, 2, -6.5, 4, -4, 5.5);
        wingShape.bezierCurveTo(-1, 6.5, 2, 6, 4, 5.5);
        wingShape.bezierCurveTo(6.5, 4, 7, 2, 6, 0);
        wingShape.bezierCurveTo(5, -1.5, 0, -2, -6, 0);

        const wingGeom = new THREE.ExtrudeGeometry(wingShape, {
            depth: 4,
            bevelEnabled: true,
            bevelThickness: 0.5,
            bevelSize: 0.3,
            bevelSegments: 3
        });

        this.pelvis = new THREE.Mesh(wingGeom, this.boneMaterial);
        this.pelvis.position.set(0, 3, -2);
        this.pelvis.castShadow = true;
        this.pelvis.receiveShadow = true;
        pelvisGroup.add(this.pelvis);

        // Acetabulum (hip socket) - deeper and more detailed
        const socketOuter = new THREE.TorusGeometry(2.3, 0.4, 16, 32);
        const socketMesh = new THREE.Mesh(socketOuter, this.boneMaterial);
        socketMesh.rotation.y = Math.PI / 2;
        socketMesh.position.set(-4, 0, 0);
        pelvisGroup.add(socketMesh);

        // Socket cavity
        const cavityGeom = new THREE.SphereGeometry(2.0, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.55);
        const cavityMat = new THREE.MeshStandardMaterial({
            color: 0xd4a574,
            roughness: 0.5,
            side: THREE.DoubleSide
        });
        const cavity = new THREE.Mesh(cavityGeom, cavityMat);
        cavity.rotation.x = Math.PI * 0.8;
        cavity.position.set(-4, 0, 0);
        pelvisGroup.add(cavity);

        // Labrum (cartilage ring)
        const labrumGeom = new THREE.TorusGeometry(2.1, 0.25, 12, 32);
        const labrumMat = this.cartilageMaterial.clone();
        labrumMat.color.setHex(0xc8dce8);
        const labrum = new THREE.Mesh(labrumGeom, labrumMat);
        labrum.rotation.y = Math.PI / 2;
        labrum.position.set(-4, 0, 0.3);
        pelvisGroup.add(labrum);

        this.scene.add(pelvisGroup);

        // === ENHANCED FEMUR ===
        const femurGroup = new THREE.Group();

        // Femoral head with articular cartilage
        const headCore = new THREE.SphereGeometry(1.6, 32, 32);
        this.femoralHead = new THREE.Mesh(headCore, this.boneMaterial);
        this.femoralHead.position.set(-4, 0, 0);
        femurGroup.add(this.femoralHead);

        // Articular surface (cartilage on femoral head)
        const cartilageGeom = new THREE.SphereGeometry(1.75, 32, 32, 0, Math.PI * 1.5, 0, Math.PI * 0.7);
        const cartilageMesh = new THREE.Mesh(cartilageGeom, this.cartilageMaterial);
        cartilageMesh.position.set(-4, 0, 0);
        cartilageMesh.rotation.x = -0.3;
        femurGroup.add(cartilageMesh);

        // Femoral neck - angled cylinder
        const neckPath = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-4, 0, 0),
            new THREE.Vector3(-5.5, -1.5, 0),
            new THREE.Vector3(-7, -3, 0)
        ]);
        const neckGeom = new THREE.TubeGeometry(neckPath, 20, 1.0, 12, false);
        this.femoralNeck = new THREE.Mesh(neckGeom, this.boneMaterial);
        femurGroup.add(this.femoralNeck);

        // Greater trochanter - muscle attachment site
        const trochGeom = new THREE.SphereGeometry(1.8, 16, 16);
        this.trochanter = new THREE.Mesh(trochGeom, this.boneMaterial);
        this.trochanter.scale.set(0.9, 1.4, 0.7);
        this.trochanter.position.set(-8, -2, 0);
        this.trochanter.castShadow = true;
        femurGroup.add(this.trochanter);

        // Lesser trochanter
        const lesserTroch = new THREE.SphereGeometry(0.8, 12, 12);
        const lesserMesh = new THREE.Mesh(lesserTroch, this.boneMaterial);
        lesserMesh.position.set(-6.5, -4.5, -1);
        femurGroup.add(lesserMesh);

        // Femoral shaft with slight curve
        const shaftPath = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-7.5, -4, 0),
            new THREE.Vector3(-7.8, -10, 0.3),
            new THREE.Vector3(-7.5, -16, 0)
        ]);
        const shaftGeom = new THREE.TubeGeometry(shaftPath, 32, 1.2, 16, false);
        this.femoralShaft = new THREE.Mesh(shaftGeom, this.boneMaterial);
        this.femoralShaft.castShadow = true;
        femurGroup.add(this.femoralShaft);

        this.scene.add(femurGroup);

        // === ABDUCTOR MUSCLES (Gluteus medius/minimus) ===
        const muscleGroup = new THREE.Group();

        // Gluteus medius (main abductor)
        const gluteusMedShape = new THREE.Shape();
        gluteusMedShape.moveTo(0, 0);
        gluteusMedShape.bezierCurveTo(2, 1, 3, 3, 2, 5);
        gluteusMedShape.bezierCurveTo(0, 6, -2, 5, -2, 3);
        gluteusMedShape.bezierCurveTo(-2, 1, -1, 0, 0, 0);

        const gluteusGeom = new THREE.ExtrudeGeometry(gluteusMedShape, {
            depth: 2,
            bevelEnabled: true,
            bevelThickness: 0.3,
            bevelSize: 0.2
        });

        this.gluteusMedius = new THREE.Mesh(gluteusGeom, this.muscleMaterial);
        this.gluteusMedius.position.set(-3, 4, -1);
        this.gluteusMedius.rotation.z = -0.3;
        muscleGroup.add(this.gluteusMedius);

        // Tendon from muscle to trochanter
        const tendonPath = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-4, 3, 0),
            new THREE.Vector3(-6, 1, 0),
            new THREE.Vector3(-8, -1, 0)
        ]);
        const tendonGeom = new THREE.TubeGeometry(tendonPath, 16, 0.35, 8, false);
        this.abductorTendon = new THREE.Mesh(tendonGeom, this.tendonMaterial);
        muscleGroup.add(this.abductorTendon);

        this.scene.add(muscleGroup);

        // Fulcrum indicator (hip center of rotation)
        const fulcrumGeom = new THREE.SphereGeometry(0.35, 16, 16);
        const fulcrumMat = new THREE.MeshBasicMaterial({
            color: 0xffff00,
            transparent: true,
            opacity: 0.9
        });
        this.fulcrum = new THREE.Mesh(fulcrumGeom, fulcrumMat);
        this.fulcrum.position.set(-4, 0, 0);
        this.scene.add(this.fulcrum);

        // Fulcrum glow
        const glowGeom = new THREE.SphereGeometry(0.6, 16, 16);
        const glowMat = new THREE.MeshBasicMaterial({
            color: 0xffff00,
            transparent: true,
            opacity: 0.2
        });
        const glow = new THREE.Mesh(glowGeom, glowMat);
        glow.position.copy(this.fulcrum.position);
        this.scene.add(glow);

        // Make anatomical parts interactive
        this.makeInteractive(this.pelvis, `
            <h6>Iliac Wing (Pelvis)</h6>
            <p>The broad, fan-shaped upper portion of the hip bone. Provides attachment for gluteal muscles.</p>
        `);

        this.makeInteractive(this.femoralHead, `
            <h6>Femoral Head</h6>
            <p>Ball-shaped top of the femur that articulates with the acetabulum. Covered with articular cartilage for smooth movement.</p>
        `);

        this.makeInteractive(this.trochanter, `
            <h6>Greater Trochanter</h6>
            <p>Bony prominence on the lateral femur. Critical attachment point for hip abductor muscles (gluteus medius & minimus).</p>
        `);

        this.makeInteractive(this.gluteusMedius, `
            <h6>Gluteus Medius Muscle</h6>
            <p>Primary hip abductor. Essential for pelvic stability during single-leg stance and walking.</p>
        `);

        this.makeInteractive(this.fulcrum, `
            <h6>Fulcrum (Center of Rotation)</h6>
            <p>The pivot point of the hip joint lever system. All force calculations reference this point.</p>
        `);
    }

    createForceVectors() {
        // Body weight force (red, pointing down from center of mass)
        this.bwForce = this.createForceArrow(0xff4444, 5, 'Body Weight', 0.12);
        this.bwForce.position.set(3, 5, 0);
        this.bwForce.rotation.z = Math.PI;
        this.scene.add(this.bwForce);

        // Abductor force (green, pulling up-medially)
        this.abdForce = this.createForceArrow(0x44ff44, 5, 'Abductor Force', 0.12);
        this.abdForce.position.set(-8, -2, 0);
        this.abdForce.rotation.z = -Math.PI / 5;
        this.scene.add(this.abdForce);

        // Joint Reaction Force (blue, resultant force through joint)
        this.jrfForce = this.createForceArrow(0x4488ff, 4, 'JRF', 0.12);
        this.jrfForce.position.set(-4, 0, 0);
        this.jrfForce.rotation.z = Math.PI + Math.PI / 7;
        this.scene.add(this.jrfForce);
    }

    createLeverArmVisualization() {
        // L1 lever arm (body weight moment arm) - dashed line
        const l1Material = new THREE.LineDashedMaterial({
            color: 0xff4444,
            linewidth: 2,
            dashSize: 0.3,
            gapSize: 0.15
        });

        const l1Points = [
            new THREE.Vector3(-4, 0, 1),
            new THREE.Vector3(3, 0, 1)
        ];
        const l1Geom = new THREE.BufferGeometry().setFromPoints(l1Points);
        this.l1Line = new THREE.Line(l1Geom, l1Material);
        this.l1Line.computeLineDistances();
        this.scene.add(this.l1Line);

        // L1 bracket ends
        this.createBracket(-4, 0, 1, 'left');
        this.createBracket(3, 0, 1, 'right');

        // L1 label
        this.l1LabelObj = this.createLabel('L1 = 10 cm', new THREE.Vector3(-0.5, 1, 1), 'force');
        if (this.l1LabelObj) this.scene.add(this.l1LabelObj);

        // L2 lever arm (abductor moment arm)
        const l2Material = new THREE.LineDashedMaterial({
            color: 0x44ff44,
            linewidth: 2,
            dashSize: 0.3,
            gapSize: 0.15
        });

        const l2Points = [
            new THREE.Vector3(-4, 0, 1),
            new THREE.Vector3(-8, 0, 1)
        ];
        const l2Geom = new THREE.BufferGeometry().setFromPoints(l2Points);
        this.l2Line = new THREE.Line(l2Geom, l2Material);
        this.l2Line.computeLineDistances();
        this.scene.add(this.l2Line);

        // L2 bracket
        this.createBracket(-8, 0, 1, 'left');

        // L2 label
        this.l2LabelObj = this.createLabel('L2 = 4 cm', new THREE.Vector3(-6, 1, 1), 'force');
        if (this.l2LabelObj) this.scene.add(this.l2LabelObj);
    }

    createBracket(x, y, z, side) {
        const points = [];
        const height = 0.4;
        if (side === 'left') {
            points.push(new THREE.Vector3(x, y - height, z));
            points.push(new THREE.Vector3(x, y + height, z));
        } else {
            points.push(new THREE.Vector3(x, y - height, z));
            points.push(new THREE.Vector3(x, y + height, z));
        }
        const geom = new THREE.BufferGeometry().setFromPoints(points);
        const mat = new THREE.LineBasicMaterial({ color: 0xffffff, linewidth: 2 });
        const line = new THREE.Line(geom, mat);
        this.scene.add(line);
    }

    createEducationalLabels() {
        // Minimal labels - only the essentials to avoid cluttering the view
        const labels = [
            { text: 'Pelvis', pos: new THREE.Vector3(0, 8, 3), class: 'bone' },
            { text: 'Femur', pos: new THREE.Vector3(-8, -6, 3), class: 'bone' },
            { text: 'Hip Joint', pos: new THREE.Vector3(-2, 1, 3), class: 'joint' }
        ];

        labels.forEach(({ text, pos, class: className }) => {
            const label = this.createLabel(text, pos, className);
            if (label) this.scene.add(label);
        });
    }

    updateForces(bwMultiplier, abdForceN, leverRatio, l1, l2) {
        // Scale force arrows based on magnitude
        const bwScale = Math.min(bwMultiplier / 3, 2.5);
        this.bwForce.scale.set(1, bwScale, 1);

        const abdScale = Math.min(abdForceN / 1500, 2.5);
        this.abdForce.scale.set(1, abdScale, 1);

        const jrfScale = Math.min((bwMultiplier * 1.2) / 5, 2.5);
        this.jrfForce.scale.set(1, jrfScale, 1);

        // Update lever arm labels
        if (this.l1LabelObj && this.l1LabelObj.element) {
            this.l1LabelObj.element.textContent = `L1 = ${l1} cm`;
        }
        if (this.l2LabelObj && this.l2LabelObj.element) {
            this.l2LabelObj.element.textContent = `L2 = ${l2} cm`;
        }

        // Color intensity based on force magnitude
        if (bwMultiplier > 5) {
            this.jrfForce.children[0].material.color.setHex(0xff0000);
            this.jrfForce.children[0].material.emissive.setHex(0xff0000);
        } else {
            this.jrfForce.children[0].material.color.setHex(0x4488ff);
            this.jrfForce.children[0].material.emissive.setHex(0x4488ff);
        }
    }
}

// ============== KNEE MODEL ==============
class KneeModel3D extends BaseModel3D {
    constructor(containerId) {
        super(containerId);

        this.camera.position.set(15, 8, 20);
        this.camera.lookAt(0, -2, 0);

        this.flexionAngle = 0;

        this.init();
    }

    async init() {
        const kneeLoaded = await this.loadGLTFModel(
            MODEL_SOURCES.knee.full,
            'knee',
            { scale: 0.1 }
        );

        if (!kneeLoaded) {
            this.createProceduralKneeGeometry();
        }

        this.createForceVectors();
        this.createEducationalLabels();
        this.animate();
    }

    createProceduralKneeGeometry() {
        // === FEMUR (Distal portion) ===
        const femurGeom = new THREE.CylinderGeometry(1.5, 1.7, 12, 24);
        this.femur = new THREE.Mesh(femurGeom, this.boneMaterial);
        this.femur.position.set(0, 7, 0);
        this.femur.castShadow = true;
        this.scene.add(this.femur);

        // Femoral condyles (detailed)
        const condyleGroup = new THREE.Group();

        // Medial condyle
        const medCondyleGeom = new THREE.SphereGeometry(1.8, 32, 32);
        this.medialCondyle = new THREE.Mesh(medCondyleGeom, this.cartilageMaterial);
        this.medialCondyle.scale.set(0.85, 1.1, 1.2);
        this.medialCondyle.position.set(-0.9, 0, 0);
        condyleGroup.add(this.medialCondyle);

        // Lateral condyle
        this.lateralCondyle = new THREE.Mesh(medCondyleGeom.clone(), this.cartilageMaterial);
        this.lateralCondyle.scale.set(0.85, 1.1, 1.2);
        this.lateralCondyle.position.set(0.9, 0, 0);
        condyleGroup.add(this.lateralCondyle);

        // Intercondylar notch
        const notchGeom = new THREE.BoxGeometry(1.2, 1.5, 2);
        const notchMesh = new THREE.Mesh(notchGeom, this.boneMaterial);
        notchMesh.position.set(0, -0.5, -0.3);
        condyleGroup.add(notchMesh);

        // Trochlear groove
        const grooveGeom = new THREE.TorusGeometry(1.5, 0.4, 12, 24, Math.PI);
        this.trochlearGroove = new THREE.Mesh(grooveGeom, this.cartilageMaterial);
        this.trochlearGroove.rotation.x = Math.PI / 2;
        this.trochlearGroove.rotation.z = Math.PI / 2;
        this.trochlearGroove.position.set(0, 0.4, 1.8);
        condyleGroup.add(this.trochlearGroove);

        condyleGroup.position.set(0, 0.5, 0);
        this.scene.add(condyleGroup);

        // === TIBIA GROUP (rotates with flexion) ===
        this.tibiaGroup = new THREE.Group();

        // Tibial plateau
        const plateauGeom = new THREE.CylinderGeometry(2.5, 2.2, 1.5, 24);
        this.tibialPlateau = new THREE.Mesh(plateauGeom, this.boneMaterial);
        this.tibialPlateau.position.set(0, -0.7, 0);
        this.tibiaGroup.add(this.tibialPlateau);

        // Tibial spines (eminence)
        const spineGeom = new THREE.ConeGeometry(0.3, 0.8, 8);
        const spine1 = new THREE.Mesh(spineGeom, this.boneMaterial);
        spine1.position.set(-0.3, 0.2, 0);
        this.tibiaGroup.add(spine1);
        const spine2 = new THREE.Mesh(spineGeom.clone(), this.boneMaterial);
        spine2.position.set(0.3, 0.2, 0);
        this.tibiaGroup.add(spine2);

        // Tibial shaft
        const tibiaGeom = new THREE.CylinderGeometry(1.2, 1.0, 14, 24);
        this.tibia = new THREE.Mesh(tibiaGeom, this.boneMaterial);
        this.tibia.position.set(0, -8.5, 0);
        this.tibia.castShadow = true;
        this.tibiaGroup.add(this.tibia);

        // Menisci (C-shaped cartilage)
        const meniscusShape = new THREE.Shape();
        meniscusShape.absarc(0, 0, 1.8, 0, Math.PI * 1.5, false);
        meniscusShape.absarc(0, 0, 1.2, Math.PI * 1.5, 0, true);

        const meniscusGeom = new THREE.ExtrudeGeometry(meniscusShape, {
            depth: 0.4,
            bevelEnabled: false
        });

        const meniscusMat = new THREE.MeshStandardMaterial({
            color: 0x88aacc,
            transparent: true,
            opacity: 0.8,
            roughness: 0.3
        });

        // Medial meniscus
        this.medialMeniscus = new THREE.Mesh(meniscusGeom, meniscusMat);
        this.medialMeniscus.rotation.x = -Math.PI / 2;
        this.medialMeniscus.position.set(-0.8, 0.1, -0.2);
        this.tibiaGroup.add(this.medialMeniscus);

        // Lateral meniscus
        this.lateralMeniscus = new THREE.Mesh(meniscusGeom.clone(), meniscusMat);
        this.lateralMeniscus.rotation.x = -Math.PI / 2;
        this.lateralMeniscus.rotation.z = Math.PI;
        this.lateralMeniscus.position.set(0.8, 0.1, -0.2);
        this.tibiaGroup.add(this.lateralMeniscus);

        this.tibiaGroup.position.set(0, -1.8, 0);
        this.scene.add(this.tibiaGroup);

        // === PATELLA (Kneecap) ===
        const patellaGeom = new THREE.SphereGeometry(1.4, 32, 32);
        const patellaMat = new THREE.MeshStandardMaterial({
            color: 0xffd700,
            roughness: 0.3,
            metalness: 0.1
        });
        this.patella = new THREE.Mesh(patellaGeom, patellaMat);
        this.patella.scale.set(1.2, 0.8, 0.5);
        this.patella.position.set(0, 0.5, 3);
        this.patella.castShadow = true;
        this.scene.add(this.patella);

        // Patellar articular surface
        const patellaCartilage = new THREE.Mesh(
            new THREE.SphereGeometry(1.3, 24, 24, Math.PI * 0.7, Math.PI * 0.6),
            this.cartilageMaterial
        );
        patellaCartilage.rotation.y = Math.PI;
        patellaCartilage.position.copy(this.patella.position);
        patellaCartilage.position.z -= 0.4;
        this.scene.add(patellaCartilage);

        // Make interactive
        this.makeInteractive(this.femur, `
            <h6>Femur (Thigh Bone)</h6>
            <p>The longest and strongest bone in the body. Forms the upper part of the knee joint.</p>
        `);

        this.makeInteractive(this.patella, `
            <h6>Patella (Kneecap)</h6>
            <p>Sesamoid bone that increases quadriceps leverage. Patellofemoral contact force increases dramatically with knee flexion.</p>
        `);

        this.makeInteractive(this.tibialPlateau, `
            <h6>Tibial Plateau</h6>
            <p>The flat upper surface of the tibia. Bears body weight and provides attachment for menisci and ligaments.</p>
        `);

        this.makeInteractive(this.medialMeniscus, `
            <h6>Medial Meniscus</h6>
            <p>C-shaped cartilage that distributes load and provides stability. More commonly injured than lateral meniscus.</p>
        `);

        // === QUADRICEPS TENDON ===
        const quadPath = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 6, 2.5),
            new THREE.Vector3(0, 3, 2.8),
            new THREE.Vector3(0, 1.5, 3)
        ]);
        const quadGeom = new THREE.TubeGeometry(quadPath, 16, 0.5, 12, false);
        this.quadTendon = new THREE.Mesh(quadGeom, this.tendonMaterial);
        this.scene.add(this.quadTendon);

        // === PATELLAR TENDON ===
        const patPath = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, -0.5, 2.8),
            new THREE.Vector3(0, -1.5, 2.2),
            new THREE.Vector3(0, -2.5, 1.5)
        ]);
        const patGeom = new THREE.TubeGeometry(patPath, 12, 0.4, 12, false);
        this.patTendon = new THREE.Mesh(patGeom, this.tendonMaterial);
        this.scene.add(this.patTendon);
    }

    createForceVectors() {
        // Quadriceps force
        this.quadForce = this.createForceArrow(0xff6666, 3.5, 'Quad Force');
        this.quadForce.position.set(0, 6, 2.5);
        this.quadForce.rotation.z = Math.PI;
        this.quadForce.rotation.x = -0.15;
        this.scene.add(this.quadForce);

        // Patellofemoral contact force
        this.pfForce = this.createForceArrow(0xff0000, 2.5, 'PF Contact');
        this.pfForce.position.set(0, 0.5, 3.8);
        this.pfForce.rotation.x = Math.PI / 2;
        this.scene.add(this.pfForce);

        // Patellar tendon force
        this.ptForce = this.createForceArrow(0x66ff66, 2, 'PT Force');
        this.ptForce.position.set(0, -2.5, 1.5);
        this.ptForce.rotation.z = Math.PI;
        this.ptForce.rotation.x = 0.25;
        this.scene.add(this.ptForce);
    }

    createEducationalLabels() {
        // Minimal labels - only the essentials to avoid cluttering the view
        const labels = [
            { text: 'Femur', pos: new THREE.Vector3(3.5, 10, 0), class: 'bone' },
            { text: 'Patella', pos: new THREE.Vector3(3.5, 1, 4), class: 'bone' },
            { text: 'Tibia', pos: new THREE.Vector3(3.5, -10, 0), class: 'bone' }
        ];

        labels.forEach(({ text, pos, class: className }) => {
            const label = this.createLabel(text, pos, className);
            if (label) this.scene.add(label);
        });
    }

    setFlexion(degrees) {
        this.flexionAngle = degrees;
        const rad = THREE.MathUtils.degToRad(degrees);

        // Rotate tibia around knee center
        this.tibiaGroup.rotation.x = rad;
        this.tibiaGroup.position.z = Math.sin(rad) * 2;
        this.tibiaGroup.position.y = -1.8 - Math.sin(rad) * 1;

        // Move patella along trochlear groove
        const t = degrees / 140;
        this.patella.position.y = 0.5 - t * 4;
        this.patella.position.z = 3 - t * 2;

        // Update patellar tendon
        this.patTendon.position.y = -t * 2;
        this.patTendon.position.z = -t * 0.5;

        // Update PF force position
        this.pfForce.position.y = this.patella.position.y;
        this.pfForce.position.z = this.patella.position.z + 1;

        // Scale PF force based on flexion (increases dramatically)
        const pfScale = 0.5 + Math.pow(Math.sin(rad), 2) * 2;
        this.pfForce.scale.set(1, pfScale, 1);
    }

    updateForces(pfForceN, lateralForceN) {
        const scale = Math.min(pfForceN / 2500, 3);
        this.pfForce.scale.y = Math.max(0.5, scale);
    }
}

// ============== SHOULDER MODEL ==============
class ShoulderModel3D extends BaseModel3D {
    constructor(containerId) {
        super(containerId);

        this.camera.position.set(18, 8, 20);
        this.camera.lookAt(0, 0, 0);

        this.abductionAngle = 0;

        this.init();
    }

    async init() {
        this.createProceduralShoulderGeometry();
        this.createForceVectors();
        this.createImpingementZone();
        this.createEducationalLabels();
        this.animate();
    }

    createProceduralShoulderGeometry() {
        // === SCAPULA (Shoulder blade) ===
        const scapulaGroup = new THREE.Group();

        // Scapula body
        const scapulaShape = new THREE.Shape();
        scapulaShape.moveTo(0, 0);
        scapulaShape.bezierCurveTo(-2, 1, -3, 3, -2.5, 5);
        scapulaShape.bezierCurveTo(-1, 6.5, 1.5, 6, 2.5, 4.5);
        scapulaShape.bezierCurveTo(3.5, 3, 3, 1, 1.5, 0);
        scapulaShape.bezierCurveTo(0.5, -0.5, 0, 0, 0, 0);

        const scapulaGeom = new THREE.ExtrudeGeometry(scapulaShape, {
            depth: 0.6,
            bevelEnabled: true,
            bevelThickness: 0.15,
            bevelSize: 0.1
        });
        this.scapula = new THREE.Mesh(scapulaGeom, this.boneMaterial);
        this.scapula.position.set(-5, -3, -2);
        this.scapula.rotation.y = 0.4;
        scapulaGroup.add(this.scapula);

        // Spine of scapula
        const spineGeom = new THREE.BoxGeometry(5, 0.4, 1.2);
        const spineMesh = new THREE.Mesh(spineGeom, this.boneMaterial);
        spineMesh.position.set(-3, 2, -1.5);
        spineMesh.rotation.y = 0.3;
        spineMesh.rotation.z = 0.15;
        scapulaGroup.add(spineMesh);

        // Acromion
        const acromionGeom = new THREE.BoxGeometry(4.5, 0.6, 1.8);
        this.acromion = new THREE.Mesh(acromionGeom, this.boneMaterial);
        this.acromion.position.set(0, 3.8, 0);
        scapulaGroup.add(this.acromion);

        // Coracoid process
        const coracoidPath = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-1, 2, 0),
            new THREE.Vector3(0, 2.5, 1),
            new THREE.Vector3(0.5, 2, 2)
        ]);
        const coracoidGeom = new THREE.TubeGeometry(coracoidPath, 12, 0.4, 8, false);
        const coracoid = new THREE.Mesh(coracoidGeom, this.boneMaterial);
        scapulaGroup.add(coracoid);

        // Glenoid fossa (socket)
        const glenoidGeom = new THREE.SphereGeometry(1.4, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.45);
        const glenoidMat = new THREE.MeshStandardMaterial({
            color: 0xd0e8f0,
            roughness: 0.3,
            side: THREE.DoubleSide
        });
        this.glenoid = new THREE.Mesh(glenoidGeom, glenoidMat);
        this.glenoid.rotation.x = Math.PI / 2;
        this.glenoid.rotation.z = Math.PI / 2;
        this.glenoid.position.set(0.8, 0, 0);
        scapulaGroup.add(this.glenoid);

        // Glenoid labrum
        const labrumGeom = new THREE.TorusGeometry(1.2, 0.2, 12, 24);
        const labrum = new THREE.Mesh(labrumGeom, this.cartilageMaterial);
        labrum.rotation.y = Math.PI / 2;
        labrum.position.set(0.9, 0, 0);
        scapulaGroup.add(labrum);

        this.scene.add(scapulaGroup);

        // === ARM GROUP (rotates with abduction) ===
        this.armGroup = new THREE.Group();
        this.armGroup.position.set(0.8, 0, 0);

        // Humeral head
        const headGeom = new THREE.SphereGeometry(1.7, 32, 32);
        this.humeralHead = new THREE.Mesh(headGeom, this.cartilageMaterial);
        this.humeralHead.position.set(1.5, 0, 0);
        this.armGroup.add(this.humeralHead);

        // Humerus shaft
        const humerusGeom = new THREE.CylinderGeometry(0.8, 0.7, 16, 24);
        this.humerus = new THREE.Mesh(humerusGeom, this.boneMaterial);
        this.humerus.position.set(1.5, -9, 0);
        this.humerus.castShadow = true;
        this.armGroup.add(this.humerus);

        // Greater tuberosity
        const tuberosityGeom = new THREE.SphereGeometry(0.8, 16, 16);
        const tuberosity = new THREE.Mesh(tuberosityGeom, this.boneMaterial);
        tuberosity.position.set(2.5, 0, 0);
        this.armGroup.add(tuberosity);

        this.scene.add(this.armGroup);

        // === DELTOID MUSCLE ===
        const deltoidShape = new THREE.Shape();
        deltoidShape.moveTo(0, 0);
        deltoidShape.bezierCurveTo(2, 0.5, 3, 2, 2.5, 4);
        deltoidShape.bezierCurveTo(1.5, 5, -1, 4, -2, 2);
        deltoidShape.bezierCurveTo(-2.5, 0.5, -1, 0, 0, 0);

        const deltoidGeom = new THREE.ExtrudeGeometry(deltoidShape, {
            depth: 2.5,
            bevelEnabled: true,
            bevelThickness: 0.3,
            bevelSize: 0.2
        });
        this.deltoid = new THREE.Mesh(deltoidGeom, this.muscleMaterial);
        this.deltoid.position.set(3, -1, -1.2);
        this.deltoid.rotation.z = -0.3;
        this.scene.add(this.deltoid);

        // === ROTATOR CUFF (visualized as ring of muscles) ===
        const rcGeom = new THREE.TorusGeometry(2.2, 0.5, 16, 32);
        const rcMat = new THREE.MeshStandardMaterial({
            color: 0x228b22,
            transparent: true,
            opacity: 0.7,
            roughness: 0.6
        });
        this.rotatorCuff = new THREE.Mesh(rcGeom, rcMat);
        this.rotatorCuff.rotation.y = Math.PI / 2;
        this.rotatorCuff.position.set(1.2, 0, 0);
        this.scene.add(this.rotatorCuff);

        // Supraspinatus tendon (commonly injured)
        const supraPath = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-2, 3, -1),
            new THREE.Vector3(0, 3.2, 0),
            new THREE.Vector3(2, 2, 0)
        ]);
        const supraGeom = new THREE.TubeGeometry(supraPath, 16, 0.35, 8, false);
        this.supraspinatus = new THREE.Mesh(supraGeom, this.tendonMaterial);
        this.scene.add(this.supraspinatus);

        // Make parts interactive
        this.makeInteractive(this.scapula, `
            <h6>Scapula (Shoulder Blade)</h6>
            <p>Triangular bone providing attachment for shoulder muscles. Forms the socket (glenoid) of the shoulder joint.</p>
        `);

        this.makeInteractive(this.acromion, `
            <h6>Acromion</h6>
            <p>Bony projection forming the "roof" of the shoulder. Can cause impingement of rotator cuff tendons during abduction.</p>
        `);

        this.makeInteractive(this.humeralHead, `
            <h6>Humeral Head</h6>
            <p>Ball-shaped top of the humerus. Articulates with the glenoid to form the most mobile joint in the body.</p>
        `);

        this.makeInteractive(this.deltoid, `
            <h6>Deltoid Muscle</h6>
            <p>Primary shoulder abductor. Creates shear force on the humeral head, countered by the rotator cuff.</p>
        `);

        this.makeInteractive(this.rotatorCuff, `
            <h6>Rotator Cuff</h6>
            <p>Four muscles (SITS: Supraspinatus, Infraspinatus, Teres minor, Subscapularis) that stabilize the glenohumeral joint.</p>
        `);

        this.makeInteractive(this.supraspinatus, `
            <h6>Supraspinatus Tendon</h6>
            <p>Most commonly injured rotator cuff tendon. Passes under the acromion and can become impinged during arm elevation.</p>
        `);
    }

    createImpingementZone() {
        // Impingement zone arc (60-120 degrees) - where supraspinatus can get pinched
        const arcGeom = new THREE.TorusGeometry(7, 0.2, 8, 48, Math.PI / 3);
        const arcMat = new THREE.MeshBasicMaterial({
            color: 0xff4444,
            transparent: true,
            opacity: 0.4
        });
        this.impingementArc = new THREE.Mesh(arcGeom, arcMat);
        this.impingementArc.rotation.y = Math.PI / 2;
        this.impingementArc.rotation.x = -Math.PI / 6; // Position at 60 degrees
        this.impingementArc.position.set(0.8, 0, 0);
        this.scene.add(this.impingementArc);

        // Warning label for impingement zone
        this.impingementLabel = this.createLabel(
            '⚠️ PAINFUL ARC (60-120°)',
            new THREE.Vector3(6, 5, 0),
            'danger'
        );
        if (this.impingementLabel) {
            this.impingementLabel.element.style.display = 'none';
            this.scene.add(this.impingementLabel);
        }
    }

    createForceVectors() {
        // Deltoid force
        this.deltoidForce = this.createForceArrow(0x8b0000, 3.5, 'Deltoid');
        this.deltoidForce.position.set(5, 1, 0);
        this.scene.add(this.deltoidForce);

        // Rotator cuff compressive force
        this.rcForce = this.createForceArrow(0x228b22, 2.5, 'RC Compression');
        this.rcForce.position.set(2.5, -1.5, 0);
        this.rcForce.rotation.z = Math.PI / 3;
        this.scene.add(this.rcForce);

        // Supraspinatus force
        this.supraForce = this.createForceArrow(0xdaa520, 2, 'Supraspinatus');
        this.supraForce.position.set(1, 3.5, 0);
        this.supraForce.rotation.z = -Math.PI / 6;
        this.scene.add(this.supraForce);
    }

    createEducationalLabels() {
        const labels = [
            { text: 'Acromion', pos: new THREE.Vector3(0, 5, 2), class: 'bone' },
            { text: 'Scapula', pos: new THREE.Vector3(-5, 1, -1), class: 'bone' },
            { text: 'Glenoid (Socket)', pos: new THREE.Vector3(-1, 0, 2), class: 'joint' },
            { text: 'Humeral Head', pos: new THREE.Vector3(3, 1.5, 2), class: 'bone' },
            { text: 'Humerus', pos: new THREE.Vector3(4, -6, 2), class: 'bone' },
            { text: 'Deltoid Muscle', pos: new THREE.Vector3(6, 1, 2), class: 'muscle' },
            { text: 'Rotator Cuff', pos: new THREE.Vector3(-2, 2.5, 2), class: 'muscle' },
            { text: 'Supraspinatus Tendon', pos: new THREE.Vector3(1, 4.5, 2), class: 'muscle' },
            { text: 'Coracoid Process', pos: new THREE.Vector3(1, 3, 3), class: 'bone' }
        ];

        labels.forEach(({ text, pos, class: className }) => {
            const label = this.createLabel(text, pos, className);
            if (label) this.scene.add(label);
        });
    }

    setAbduction(degrees) {
        this.abductionAngle = degrees;
        const rad = THREE.MathUtils.degToRad(degrees);

        // Rotate arm
        this.armGroup.rotation.z = -rad;

        // Move deltoid with arm
        const deltoidX = 3 + Math.sin(rad) * 2.5;
        const deltoidY = -1 + Math.cos(rad) * 2.5;
        this.deltoid.position.set(deltoidX, deltoidY, -1.2);
        this.deltoid.rotation.z = -0.3 - rad * 0.3;

        // Highlight impingement zone when in range
        const inZone = degrees >= 60 && degrees <= 120;
        this.impingementArc.material.opacity = inZone ? 0.7 : 0.25;
        this.impingementArc.material.color.setHex(inZone ? 0xff0000 : 0xffaa00);

        if (this.impingementLabel && this.impingementLabel.element) {
            this.impingementLabel.element.style.display = inZone ? 'block' : 'none';
        }

        // Supraspinatus gets compressed in impingement zone
        if (inZone) {
            this.supraspinatus.scale.y = 0.7;
            this.supraspinatus.material.color.setHex(0xff6600);
        } else {
            this.supraspinatus.scale.y = 1.0;
            this.supraspinatus.material.color.setHex(0xdaa520);
        }
    }

    updateForces(deltoidForceN, rcForceN) {
        const deltoidScale = Math.min(deltoidForceN / 500, 3);
        this.deltoidForce.scale.set(1, deltoidScale, 1);

        const rcScale = Math.min(rcForceN / 250, 2.5);
        this.rcForce.scale.set(1, rcScale, 1);
        this.rotatorCuff.scale.set(1 + rcScale * 0.1, 1 + rcScale * 0.1, 1);
    }
}

// ============== SPINE MODEL ==============
class SpineModel3D extends BaseModel3D {
    constructor(containerId) {
        super(containerId);

        this.camera.position.set(14, 5, 20);
        this.camera.lookAt(0, 0, 0);

        this.vertebrae = [];
        this.discs = [];

        this.init();
    }

    async init() {
        this.createProceduralSpineGeometry();
        this.createForceVectors();
        this.createEducationalLabels();
        this.animate();
    }

    createProceduralSpineGeometry() {
        const vertebraNames = ['L1', 'L2', 'L3', 'L4', 'L5', 'S1'];

        // Create 6 vertebrae with detailed anatomy
        for (let i = 0; i < 6; i++) {
            const y = 6 - i * 2.8;
            const vertebraGroup = new THREE.Group();

            // Vertebral body (more detailed shape)
            const bodyGeom = new THREE.CylinderGeometry(1.7 + i * 0.1, 1.8 + i * 0.1, 1.6, 20);
            const vertebralBody = new THREE.Mesh(bodyGeom, this.boneMaterial);
            vertebralBody.position.set(0, y, 0);
            vertebralBody.castShadow = true;
            vertebraGroup.add(vertebralBody);
            this.vertebrae.push(vertebralBody);

            // Pedicles
            const pedicleGeom = new THREE.CylinderGeometry(0.4, 0.4, 1, 8);
            [-1.2, 1.2].forEach(x => {
                const pedicle = new THREE.Mesh(pedicleGeom, this.boneMaterial);
                pedicle.rotation.z = Math.PI / 2;
                pedicle.position.set(x, y, -0.8);
                vertebraGroup.add(pedicle);
            });

            // Laminae
            const laminaGeom = new THREE.BoxGeometry(1.2, 0.4, 0.8);
            [-0.8, 0.8].forEach(x => {
                const lamina = new THREE.Mesh(laminaGeom, this.boneMaterial);
                lamina.position.set(x, y, -1.6);
                vertebraGroup.add(lamina);
            });

            // Spinous process
            const spinousGeom = new THREE.BoxGeometry(0.5, 0.5, 2.8);
            const spinous = new THREE.Mesh(spinousGeom, this.boneMaterial);
            spinous.position.set(0, y - 0.1, -2.5);
            vertebraGroup.add(spinous);

            // Transverse processes
            const transGeom = new THREE.BoxGeometry(2, 0.4, 0.5);
            [-2.2, 2.2].forEach(x => {
                const trans = new THREE.Mesh(transGeom, this.boneMaterial);
                trans.position.set(x, y, -0.6);
                vertebraGroup.add(trans);
            });

            this.scene.add(vertebraGroup);

            // Vertebra label
            const label = this.createLabel(vertebraNames[i], new THREE.Vector3(3, y, 0), 'bone');
            if (label) this.scene.add(label);

            // Intervertebral disc (except after S1)
            if (i < 5) {
                const discGroup = new THREE.Group();

                // Annulus fibrosus (outer ring)
                const annulusGeom = new THREE.CylinderGeometry(1.6, 1.6, 0.8, 24);
                const annulusMat = new THREE.MeshStandardMaterial({
                    color: 0x4169e1,
                    transparent: true,
                    opacity: 0.85,
                    roughness: 0.4
                });
                const annulus = new THREE.Mesh(annulusGeom, annulusMat);
                annulus.position.set(0, y - 1.2, 0);
                discGroup.add(annulus);
                this.discs.push(annulus);

                // Nucleus pulposus (inner gel-like core)
                const nucleusGeom = new THREE.SphereGeometry(0.9, 24, 24);
                const nucleusMat = new THREE.MeshStandardMaterial({
                    color: 0x87ceeb,
                    transparent: true,
                    opacity: 0.7,
                    roughness: 0.2
                });
                const nucleus = new THREE.Mesh(nucleusGeom, nucleusMat);
                nucleus.scale.set(1, 0.4, 1);
                nucleus.position.set(0, y - 1.2, 0);
                discGroup.add(nucleus);

                this.scene.add(discGroup);
            }
        }

        // Highlight L4-L5 disc (most common problem area)
        this.targetDisc = this.discs[3];
        this.targetDiscIndex = 3;

        // Create pressure indicator sphere at L4-L5
        const pressureGeom = new THREE.SphereGeometry(0.3, 16, 16);
        const pressureMat = new THREE.MeshBasicMaterial({
            color: 0x00ff00,
            transparent: true,
            opacity: 0.8
        });
        this.pressureIndicator = new THREE.Mesh(pressureGeom, pressureMat);
        this.pressureIndicator.position.set(0, this.discs[3].position.y, 2.5);
        this.scene.add(this.pressureIndicator);

        // Make vertebrae interactive
        this.vertebrae.forEach((vertebra, i) => {
            this.makeInteractive(vertebra, `
                <h6>Vertebra ${vertebraNames[i]}</h6>
                <p>Load-bearing structure of the spine. Size increases from L1 to S1 to handle increasing body weight.</p>
            `);
        });

        // Make target disc (L4-L5) interactive
        this.makeInteractive(this.discs[3], `
            <h6>L4-L5 Intervertebral Disc</h6>
            <p>Most common site of disc herniation. Bears significant load during bending and lifting activities.</p>
            <p><strong>Pressure increases with:</strong> Flexion, sitting, lifting</p>
        `);

        this.makeInteractive(this.pressureIndicator, `
            <h6>Disc Pressure Indicator</h6>
            <p>Visual representation of intradiscal pressure. Color changes from green (safe) to red (high risk).</p>
        `);
    }

    createForceVectors() {
        // Axial compression force
        this.compressionForce = this.createForceArrow(0xff4444, 5, 'Compression');
        this.compressionForce.position.set(0, 9, 0);
        this.compressionForce.rotation.z = Math.PI;
        this.scene.add(this.compressionForce);

        // Shear force visualization (for flexed positions)
        this.shearForce = this.createForceArrow(0xffaa00, 2, 'Shear');
        this.shearForce.position.set(0, this.discs[3].position.y, 0);
        this.shearForce.rotation.z = Math.PI / 2;
        this.shearForce.visible = false;
        this.scene.add(this.shearForce);
    }

    createEducationalLabels() {
        const labels = [
            { text: 'Vertebral Body', pos: new THREE.Vector3(-3.5, 6, 1.5), class: 'bone' },
            { text: 'Spinous Process', pos: new THREE.Vector3(0, 6, -4.5), class: 'bone' },
            { text: 'Transverse Process', pos: new THREE.Vector3(-4, 3, -0.5), class: 'bone' },
            { text: 'Intervertebral Disc', pos: new THREE.Vector3(-3.5, 4.5, 1.5), class: 'joint' },
            { text: 'Nucleus Pulposus', pos: new THREE.Vector3(-3.5, 2, 1.5), class: 'info' },
            { text: '↓ L4-L5 (Most Common Injury)', pos: new THREE.Vector3(-4, this.discs[3].position.y, 1.5), class: 'danger' }
        ];

        labels.forEach(({ text, pos, class: className }) => {
            const label = this.createLabel(text, pos, className);
            if (label) this.scene.add(label);
        });
    }

    setPosture(posture) {
        let flexion = 0;
        let showShear = false;

        switch(posture) {
            case 'lying_supine': flexion = 0; break;
            case 'lying_side': flexion = 0.02; break;
            case 'standing_relaxed': flexion = 0.03; break;
            case 'standing_slouched': flexion = 0.08; showShear = true; break;
            case 'sitting_relaxed': flexion = 0.06; break;
            case 'sitting_slouched': flexion = 0.12; showShear = true; break;
            case 'sitting_with_back_support': flexion = 0.04; break;
            case 'standing_flexed_20': flexion = 0.18; showShear = true; break;
            case 'standing_flexed_40': flexion = 0.3; showShear = true; break;
            default: flexion = 0.03;
        }

        // Animate spine curvature
        this.vertebrae.forEach((v, i) => {
            const angle = flexion * (i + 1) * 0.7;
            v.rotation.x = angle;
            v.position.z = Math.sin(angle) * (i * 0.4);
        });

        // Show/hide shear force in flexed positions
        this.shearForce.visible = showShear;
        if (showShear) {
            this.shearForce.scale.set(1, flexion * 5, 1);
        }
    }

    updatePressure(pressureMPa) {
        // Change disc color based on pressure
        let color;
        if (pressureMPa < 0.5) {
            color = 0x00ff00; // Green - safe
        } else if (pressureMPa < 0.75) {
            color = 0xffff00; // Yellow - caution
        } else if (pressureMPa < 1.0) {
            color = 0xffa500; // Orange - elevated
        } else {
            color = 0xff0000; // Red - high risk
        }

        // Update target disc color
        this.targetDisc.material.color.setHex(color);
        this.pressureIndicator.material.color.setHex(color);

        // Scale pressure indicator
        const scale = 0.3 + (pressureMPa / 1.5);
        this.pressureIndicator.scale.setScalar(scale);

        // Update compression force scale
        const forceScale = Math.min(pressureMPa / 0.5, 3);
        this.compressionForce.scale.set(1, forceScale, 1);
    }
}

// ============== FRACTURE MODEL ==============
class FractureModel3D extends BaseModel3D {
    constructor(containerId) {
        super(containerId);

        this.camera.position.set(14, 5, 20);
        this.camera.lookAt(0, 0, 0);

        this.fixationType = 'plate';
        this.healingProgress = 0;

        this.init();
    }

    async init() {
        this.createProceduralFractureGeometry();
        this.createFixationHardware();
        this.createLoadVisualization();
        this.createEducationalLabels();
        this.animate();
    }

    createProceduralFractureGeometry() {
        // === PROXIMAL BONE FRAGMENT ===
        const proxGeom = new THREE.CylinderGeometry(1.4, 1.4, 8, 24);
        this.proximalBone = new THREE.Mesh(proxGeom, this.boneMaterial);
        this.proximalBone.position.set(0, 5, 0);
        this.proximalBone.castShadow = true;
        this.scene.add(this.proximalBone);

        // Cortical detail (outer layer)
        const cortexGeom = new THREE.CylinderGeometry(1.45, 1.45, 8, 24, 1, true);
        const cortexMat = new THREE.MeshStandardMaterial({
            color: 0xf0e6d2,
            roughness: 0.8,
            side: THREE.DoubleSide
        });
        const proxCortex = new THREE.Mesh(cortexGeom, cortexMat);
        proxCortex.position.copy(this.proximalBone.position);
        this.scene.add(proxCortex);

        // Medullary canal (inside bone)
        const canalGeom = new THREE.CylinderGeometry(0.7, 0.7, 8, 16);
        const canalMat = new THREE.MeshStandardMaterial({
            color: 0xffcccc,
            roughness: 0.5
        });
        const proxCanal = new THREE.Mesh(canalGeom, canalMat);
        proxCanal.position.copy(this.proximalBone.position);
        this.scene.add(proxCanal);

        // === DISTAL BONE FRAGMENT ===
        this.distalBone = new THREE.Mesh(proxGeom.clone(), this.boneMaterial);
        this.distalBone.position.set(0, -5, 0);
        this.distalBone.castShadow = true;
        this.scene.add(this.distalBone);

        const distCortex = new THREE.Mesh(cortexGeom.clone(), cortexMat);
        distCortex.position.copy(this.distalBone.position);
        this.scene.add(distCortex);

        const distCanal = new THREE.Mesh(canalGeom.clone(), canalMat);
        distCanal.position.copy(this.distalBone.position);
        this.scene.add(distCanal);

        // === FRACTURE LINE ===
        const fractureGeom = new THREE.TorusGeometry(1.5, 0.15, 12, 32);
        const fractureMat = new THREE.MeshBasicMaterial({
            color: 0xff0000,
            transparent: true,
            opacity: 0.9
        });
        this.fractureLine = new THREE.Mesh(fractureGeom, fractureMat);
        this.fractureLine.rotation.x = Math.PI / 2;
        this.fractureLine.position.set(0, 0, 0);
        this.scene.add(this.fractureLine);

        // Fracture gap indicator
        const gapGeom = new THREE.CylinderGeometry(1.5, 1.5, 0.4, 24, 1, true);
        const gapMat = new THREE.MeshBasicMaterial({
            color: 0x330000,
            transparent: true,
            opacity: 0.5,
            side: THREE.DoubleSide
        });
        this.fractureGap = new THREE.Mesh(gapGeom, gapMat);
        this.fractureGap.position.set(0, 0, 0);
        this.scene.add(this.fractureGap);

        // === CALLUS (healing tissue) ===
        const callusGeom = new THREE.SphereGeometry(2.2, 32, 32);
        const callusMat = new THREE.MeshStandardMaterial({
            color: 0xff6666, // Start as inflammatory (red)
            transparent: true,
            opacity: 0,
            roughness: 0.6
        });
        this.callus = new THREE.Mesh(callusGeom, callusMat);
        this.callus.scale.set(1, 0.4, 1);
        this.callus.position.set(0, 0, 0);
        this.scene.add(this.callus);

        // Make parts interactive
        this.makeInteractive(this.proximalBone, `
            <h6>Proximal Bone Fragment</h6>
            <p>The bone segment closer to the body center. Stability depends on fixation method and fragment size.</p>
        `);

        this.makeInteractive(this.distalBone, `
            <h6>Distal Bone Fragment</h6>
            <p>The bone segment further from body center. Must be aligned and stabilized for proper healing.</p>
        `);

        this.makeInteractive(this.fractureLine, `
            <h6>Fracture Line</h6>
            <p>The site of bone discontinuity. Healing occurs through callus formation bridging this gap.</p>
        `);

        this.makeInteractive(this.callus, `
            <h6>Fracture Callus</h6>
            <p>New bone tissue forming at fracture site. Progresses through inflammatory → soft callus → hard callus → remodeling phases.</p>
        `);
    }

    createFixationHardware() {
        // === LOCKING PLATE GROUP ===
        this.plateGroup = new THREE.Group();

        // Anatomic locking plate
        const plateShape = new THREE.Shape();
        plateShape.moveTo(-0.6, -6);
        plateShape.lineTo(0.6, -6);
        plateShape.lineTo(0.6, 6);
        plateShape.lineTo(-0.6, 6);
        plateShape.lineTo(-0.6, -6);

        const plateGeom = new THREE.ExtrudeGeometry(plateShape, {
            depth: 0.4,
            bevelEnabled: true,
            bevelThickness: 0.05,
            bevelSize: 0.05
        });

        this.plate = new THREE.Mesh(plateGeom, this.metalImplantMaterial);
        this.plate.rotation.y = -Math.PI / 2;
        this.plate.position.set(2, 0, -0.2);
        this.plateGroup.add(this.plate);

        // Locking screws
        const screwMat = new THREE.MeshStandardMaterial({
            color: 0x909090,
            roughness: 0.2,
            metalness: 0.9
        });

        [-4.5, -2.5, 2.5, 4.5].forEach(y => {
            // Screw shaft
            const screwGeom = new THREE.CylinderGeometry(0.18, 0.18, 3.2, 12);
            const screw = new THREE.Mesh(screwGeom, screwMat);
            screw.rotation.z = Math.PI / 2;
            screw.position.set(0.5, y, 0);
            this.plateGroup.add(screw);

            // Locking screw head
            const headGeom = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12);
            const head = new THREE.Mesh(headGeom, screwMat);
            head.rotation.z = Math.PI / 2;
            head.position.set(2.2, y, 0);
            this.plateGroup.add(head);

            // Thread visualization
            const threadGeom = new THREE.TorusGeometry(0.18, 0.03, 4, 12);
            for (let t = 0; t < 8; t++) {
                const thread = new THREE.Mesh(threadGeom, screwMat);
                thread.rotation.y = Math.PI / 2;
                thread.position.set(0.5 - t * 0.3, y, 0);
                this.plateGroup.add(thread);
            }
        });

        this.scene.add(this.plateGroup);

        // === INTRAMEDULLARY NAIL GROUP ===
        this.nailGroup = new THREE.Group();

        // IM nail (titanium rod)
        const nailGeom = new THREE.CylinderGeometry(0.8, 0.8, 18, 24);
        const nailMat = new THREE.MeshStandardMaterial({
            color: 0xd4af37, // Gold titanium
            roughness: 0.15,
            metalness: 0.95
        });
        this.nail = new THREE.Mesh(nailGeom, nailMat);
        this.nailGroup.add(this.nail);

        // Interlocking screws
        const lockGeom = new THREE.CylinderGeometry(0.15, 0.15, 4, 12);
        [5.5, -5.5].forEach(y => {
            const lock = new THREE.Mesh(lockGeom, screwMat);
            lock.rotation.z = Math.PI / 2;
            lock.position.set(0, y, 0);
            this.nailGroup.add(lock);
        });

        // Nail entry point indicator
        const entryGeom = new THREE.TorusGeometry(0.9, 0.1, 8, 16);
        const entryMat = new THREE.MeshBasicMaterial({ color: 0xffd700, transparent: true, opacity: 0.6 });
        const entry = new THREE.Mesh(entryGeom, entryMat);
        entry.rotation.x = Math.PI / 2;
        entry.position.y = 9;
        this.nailGroup.add(entry);

        this.nailGroup.visible = false;
        this.scene.add(this.nailGroup);

        // Make fixation hardware interactive
        this.makeInteractive(this.plate, `
            <h6>Locking Compression Plate</h6>
            <p>Provides angular stability through locked screws. Best for periarticular fractures and when nail insertion is contraindicated.</p>
            <p><strong>Advantages:</strong> Anatomic reduction, less blood supply disruption</p>
        `);

        this.makeInteractive(this.nail, `
            <h6>Intramedullary Nail</h6>
            <p>Load-sharing device inserted into the medullary canal. Ideal for diaphyseal fractures of long bones.</p>
            <p><strong>Advantages:</strong> Early weight bearing, minimal soft tissue disruption</p>
        `);
    }

    createLoadVisualization() {
        // Load sharing visualization bars
        const barGroup = new THREE.Group();
        barGroup.position.set(5.5, 0, 0);

        // Implant load bar (blue)
        const implantBarGeom = new THREE.BoxGeometry(0.8, 5, 0.8);
        const implantBarMat = new THREE.MeshStandardMaterial({ color: 0x0066ff, roughness: 0.3 });
        this.implantLoadBar = new THREE.Mesh(implantBarGeom, implantBarMat);
        this.implantLoadBar.position.y = 2.5;
        barGroup.add(this.implantLoadBar);

        // Bone load bar (green)
        const boneBarMat = new THREE.MeshStandardMaterial({ color: 0x00cc00, roughness: 0.3 });
        this.boneLoadBar = new THREE.Mesh(implantBarGeom.clone(), boneBarMat);
        this.boneLoadBar.position.y = -2.5;
        barGroup.add(this.boneLoadBar);

        // Scale markers
        for (let i = 0; i <= 100; i += 25) {
            const markerGeom = new THREE.BoxGeometry(1.2, 0.05, 0.05);
            const markerMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
            const marker = new THREE.Mesh(markerGeom, markerMat);
            marker.position.y = (i / 100) * 5;
            barGroup.add(marker);

            const markerNeg = new THREE.Mesh(markerGeom.clone(), markerMat);
            markerNeg.position.y = -(i / 100) * 5;
            barGroup.add(markerNeg);
        }

        this.scene.add(barGroup);

        // Labels
        const implantLabel = this.createLabel('Implant Load', new THREE.Vector3(7, 3, 0), 'force');
        const boneLabel = this.createLabel('Bone Load', new THREE.Vector3(7, -3, 0), 'force');
        if (implantLabel) this.scene.add(implantLabel);
        if (boneLabel) this.scene.add(boneLabel);
    }

    createEducationalLabels() {
        const labels = [
            { text: 'Proximal Fragment', pos: new THREE.Vector3(-3, 6, 2), class: 'bone' },
            { text: 'Distal Fragment', pos: new THREE.Vector3(-3, -6, 2), class: 'bone' },
            { text: 'Fracture Line', pos: new THREE.Vector3(-3, 0, 2), class: 'danger' },
            { text: 'Medullary Canal', pos: new THREE.Vector3(-3, 3, 2), class: 'info' }
        ];

        labels.forEach(({ text, pos, class: className }) => {
            const label = this.createLabel(text, pos, className);
            if (label) this.scene.add(label);
        });

        // Fixation-specific labels
        this.plateLabel = this.createLabel('Locking Plate', new THREE.Vector3(4, 0, 2), 'info');
        this.nailLabel = this.createLabel('IM Nail', new THREE.Vector3(1.5, 0, 2), 'info');
        if (this.plateLabel) {
            this.scene.add(this.plateLabel);
        }
        if (this.nailLabel) {
            this.nailLabel.element.style.display = 'none';
            this.scene.add(this.nailLabel);
        }
    }

    setFixationType(type) {
        this.fixationType = type;
        this.plateGroup.visible = (type === 'plate' || type === 'either');
        this.nailGroup.visible = (type === 'nail');

        if (this.plateLabel && this.plateLabel.element) {
            this.plateLabel.element.style.display = (type === 'plate' || type === 'either') ? 'block' : 'none';
        }
        if (this.nailLabel && this.nailLabel.element) {
            this.nailLabel.element.style.display = (type === 'nail') ? 'block' : 'none';
        }
    }

    updateLoadSharing(implantPercent, bonePercent) {
        // Scale load sharing bars
        const implantScale = implantPercent / 50;
        const boneScale = bonePercent / 50;

        this.implantLoadBar.scale.y = implantScale;
        this.implantLoadBar.position.y = (implantScale * 5) / 2;

        this.boneLoadBar.scale.y = boneScale;
        this.boneLoadBar.position.y = -(boneScale * 5) / 2;

        // Color based on stress shielding
        if (implantPercent > 70) {
            this.implantLoadBar.material.color.setHex(0xff4444); // High stress shielding - bad
        } else if (implantPercent > 50) {
            this.implantLoadBar.material.color.setHex(0xffaa00); // Moderate
        } else {
            this.implantLoadBar.material.color.setHex(0x0066ff); // Good load sharing
        }
    }

    setHealingProgress(percent) {
        this.healingProgress = percent;

        // Callus opacity and size
        const callusOpacity = Math.min(percent / 100, 0.8);
        const callusScale = 0.8 + (percent / 100) * 0.8;

        this.callus.material.opacity = callusOpacity;
        this.callus.scale.set(callusScale, 0.4 + (percent / 100) * 0.4, callusScale);

        // Callus color based on healing stage
        if (percent < 20) {
            // Inflammatory phase - red/purple
            this.callus.material.color.setHex(0xff4444);
        } else if (percent < 45) {
            // Soft callus - orange
            this.callus.material.color.setHex(0xff9944);
        } else if (percent < 75) {
            // Hard callus - green
            this.callus.material.color.setHex(0x88cc88);
        } else {
            // Remodeling - bone color
            this.callus.material.color.setHex(0xf5e6d3);
        }

        // Fracture line fades as healing progresses
        this.fractureLine.material.opacity = Math.max(0.2, 1 - (percent / 100));
        this.fractureGap.material.opacity = Math.max(0.1, 0.5 - (percent / 200));
    }
}
