# SHATTER Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a first-person 3D breakout game where the player stands inside a cylindrical arena, defending against a ricocheting ball with a gaze-controlled shield.

**Architecture:** Single HTML file using Three.js (CDN) for 3D rendering, PointerLockControls for first-person mouse look, UnrealBloomPass for neon glow effects, and Web Audio API for spatial sound. All game logic in ES6 classes.

**Tech Stack:** Three.js r169 (CDN), WebGL, Web Audio API, vanilla JavaScript ES6 modules

---

## Task 1: HTML Shell with Three.js Imports

**Files:**
- Create: `index.html`

**Step 1: Create the HTML foundation**

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SHATTER</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            overflow: hidden;
            background: #050508;
            font-family: 'Segoe UI', Arial, sans-serif;
        }
        canvas { display: block; }
        #blocker {
            position: fixed;
            top: 0; left: 0;
            width: 100%; height: 100%;
            background: rgba(5, 5, 8, 0.9);
            display: flex;
            justify-content: center;
            align-items: center;
            flex-direction: column;
            cursor: pointer;
            z-index: 100;
        }
        #blocker h1 {
            font-size: 72px;
            color: #ff0066;
            text-shadow: 0 0 20px #ff0066, 0 0 40px #ff0066;
            margin-bottom: 20px;
        }
        #blocker p {
            font-size: 24px;
            color: #00ffff;
            text-shadow: 0 0 10px #00ffff;
        }
        #blocker.hidden { display: none; }
        #hud {
            position: fixed;
            top: 20px; left: 20px;
            color: #00ffff;
            font-size: 18px;
            text-shadow: 0 0 10px #00ffff;
            z-index: 50;
            pointer-events: none;
        }
        #crosshair {
            position: fixed;
            top: 50%; left: 50%;
            transform: translate(-50%, -50%);
            width: 20px; height: 20px;
            border: 2px solid rgba(0, 255, 255, 0.5);
            border-radius: 50%;
            z-index: 50;
            pointer-events: none;
        }
    </style>
</head>
<body>
    <div id="blocker">
        <h1>SHATTER</h1>
        <p>Click to Play</p>
    </div>
    <div id="hud">
        <div>SCORE: <span id="score">0</span></div>
        <div>LIVES: <span id="lives">♦♦♦</span></div>
        <div>LEVEL: <span id="level">1</span></div>
    </div>
    <div id="crosshair"></div>

    <script type="importmap">
    {
        "imports": {
            "three": "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js",
            "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/"
        }
    }
    </script>
    <script type="module">
        // Game code will go here
        console.log('SHATTER initializing...');
    </script>
</body>
</html>
```

**Step 2: Verify in browser**

Open `index.html` in browser.
Expected: Black screen with "SHATTER" title and "Click to Play" prompt. Console shows "SHATTER initializing..."

**Step 3: Commit**

```bash
git init
git add index.html
git commit -m "feat: initial HTML shell with Three.js import map"
```

---

## Task 2: Three.js Scene Setup

**Files:**
- Modify: `index.html` (script section)

**Step 1: Add Three.js imports and basic scene**

Replace the script module content with:

```javascript
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ============================================
// CONSTANTS
// ============================================
const COLORS = {
    void: 0x050508,
    arena: 0x1a1a2e,
    cyan: 0x00ffff,
    magenta: 0xff0066,
    blue: 0x0099ff,
    orange: 0xff6600,
    green: 0x00ff88,
    chrome: 0x444455,
    white: 0xffffff,
    yellow: 0xffffcc
};

const ARENA = {
    radius: 20,
    height: 12,
    segments: 64
};

// ============================================
// THREE.JS SETUP
// ============================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(COLORS.void);
scene.fog = new THREE.Fog(COLORS.void, 10, 50);

const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);
camera.position.set(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.5;
document.body.appendChild(renderer.domElement);

// ============================================
// POST-PROCESSING (BLOOM)
// ============================================
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    1.5,  // strength
    0.4,  // radius
    0.85  // threshold
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// ============================================
// CONTROLS
// ============================================
const controls = new PointerLockControls(camera, document.body);
scene.add(controls.object);

const blocker = document.getElementById('blocker');

blocker.addEventListener('click', () => {
    controls.lock();
});

controls.addEventListener('lock', () => {
    blocker.classList.add('hidden');
});

controls.addEventListener('unlock', () => {
    blocker.classList.remove('hidden');
});

// ============================================
// LIGHTING
// ============================================
const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
scene.add(ambientLight);

const centerLight = new THREE.PointLight(COLORS.cyan, 20, 30, 2);
centerLight.position.set(0, 0, 0);
scene.add(centerLight);

// ============================================
// TEST GEOMETRY
// ============================================
const testSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 32, 16),
    new THREE.MeshStandardMaterial({
        color: COLORS.cyan,
        emissive: COLORS.cyan,
        emissiveIntensity: 0.8
    })
);
testSphere.position.set(0, 0, -5);
scene.add(testSphere);

// ============================================
// ANIMATION LOOP
// ============================================
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    const elapsed = clock.getElapsedTime();

    // Test animation
    testSphere.position.x = Math.sin(elapsed) * 2;

    composer.render();
}

// ============================================
// RESIZE HANDLER
// ============================================
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});

// Start
animate();
console.log('SHATTER initialized');
```

**Step 2: Verify in browser**

Open `index.html` in browser.
Expected:
- Title screen shows
- Click locks pointer
- Glowing cyan sphere oscillates in front of you
- Mouse look works
- ESC unlocks pointer and shows title again

**Step 3: Commit**

```bash
git add index.html
git commit -m "feat: Three.js scene with bloom, controls, and test geometry"
```

---

## Task 3: Build the Arena

**Files:**
- Modify: `index.html` (add arena code after lighting section)

**Step 1: Add arena creation**

Add this after the LIGHTING section, replacing the TEST GEOMETRY section:

```javascript
// ============================================
// ARENA
// ============================================
function createArena() {
    const group = new THREE.Group();

    // Main cylinder walls (viewed from inside)
    const wallGeometry = new THREE.CylinderGeometry(
        ARENA.radius,
        ARENA.radius,
        ARENA.height,
        ARENA.segments,
        1,
        true
    );

    const wallMaterial = new THREE.MeshStandardMaterial({
        color: COLORS.arena,
        side: THREE.BackSide,
        metalness: 0.8,
        roughness: 0.3
    });

    const walls = new THREE.Mesh(wallGeometry, wallMaterial);
    group.add(walls);

    // Floor grid
    const floorGeometry = new THREE.CircleGeometry(ARENA.radius, ARENA.segments);
    const floorMaterial = new THREE.MeshStandardMaterial({
        color: 0x0a0a1a,
        metalness: 0.9,
        roughness: 0.2
    });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -ARENA.height / 2;
    group.add(floor);

    // Grid lines on floor
    const gridHelper = new THREE.GridHelper(
        ARENA.radius * 2,
        20,
        COLORS.cyan,
        0x1a1a2e
    );
    gridHelper.position.y = -ARENA.height / 2 + 0.01;
    gridHelper.material.opacity = 0.3;
    gridHelper.material.transparent = true;
    group.add(gridHelper);

    // Edge rings (top and bottom)
    const ringGeometry = new THREE.TorusGeometry(ARENA.radius, 0.1, 8, ARENA.segments);
    const ringMaterial = new THREE.MeshStandardMaterial({
        color: COLORS.cyan,
        emissive: COLORS.cyan,
        emissiveIntensity: 0.5
    });

    const topRing = new THREE.Mesh(ringGeometry, ringMaterial);
    topRing.rotation.x = Math.PI / 2;
    topRing.position.y = ARENA.height / 2;
    group.add(topRing);

    const bottomRing = new THREE.Mesh(ringGeometry, ringMaterial.clone());
    bottomRing.rotation.x = Math.PI / 2;
    bottomRing.position.y = -ARENA.height / 2;
    group.add(bottomRing);

    // Vertical edge lines
    const lineCount = 16;
    for (let i = 0; i < lineCount; i++) {
        const angle = (i / lineCount) * Math.PI * 2;
        const x = Math.cos(angle) * ARENA.radius;
        const z = Math.sin(angle) * ARENA.radius;

        const lineGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(x, -ARENA.height / 2, z),
            new THREE.Vector3(x, ARENA.height / 2, z)
        ]);
        const lineMaterial = new THREE.LineBasicMaterial({
            color: COLORS.cyan,
            transparent: true,
            opacity: 0.3
        });
        const line = new THREE.Line(lineGeometry, lineMaterial);
        group.add(line);
    }

    return group;
}

const arena = createArena();
scene.add(arena);

// Add some ambient lights around the arena
for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const light = new THREE.PointLight(COLORS.cyan, 30, 25, 2);
    light.position.set(
        Math.cos(angle) * (ARENA.radius - 2),
        0,
        Math.sin(angle) * (ARENA.radius - 2)
    );
    scene.add(light);
}
```

**Step 2: Verify in browser**

Expected:
- Cylindrical arena surrounds you
- Floor has cyan grid
- Glowing cyan rings at top and bottom edges
- Vertical accent lines on walls
- Looking around shows the full 360° space

**Step 3: Commit**

```bash
git add index.html
git commit -m "feat: cylindrical arena with neon edge lighting"
```

---

## Task 4: Create the Ball

**Files:**
- Modify: `index.html` (add Ball class after arena)

**Step 1: Add Ball class**

Add after arena code:

```javascript
// ============================================
// BALL
// ============================================
class Ball {
    constructor() {
        this.radius = 0.4;
        this.speed = 15;
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.launched = false;

        // Main ball mesh
        const geometry = new THREE.SphereGeometry(this.radius, 32, 16);
        const material = new THREE.MeshStandardMaterial({
            color: COLORS.yellow,
            emissive: COLORS.yellow,
            emissiveIntensity: 1.0,
            metalness: 0.3,
            roughness: 0.2
        });

        this.mesh = new THREE.Mesh(geometry, material);

        // Point light attached to ball
        this.light = new THREE.PointLight(COLORS.cyan, 30, 15, 2);
        this.mesh.add(this.light);

        // Trail
        this.trail = [];
        this.maxTrailLength = 20;
        this.trailMeshes = [];

        for (let i = 0; i < this.maxTrailLength; i++) {
            const trailGeometry = new THREE.SphereGeometry(
                this.radius * (1 - i / this.maxTrailLength) * 0.8,
                8, 8
            );
            const trailMaterial = new THREE.MeshBasicMaterial({
                color: COLORS.cyan,
                transparent: true,
                opacity: (1 - i / this.maxTrailLength) * 0.5
            });
            const trailMesh = new THREE.Mesh(trailGeometry, trailMaterial);
            trailMesh.visible = false;
            this.trailMeshes.push(trailMesh);
        }

        this.reset();
    }

    addToScene(scene) {
        scene.add(this.mesh);
        this.trailMeshes.forEach(m => scene.add(m));
    }

    reset() {
        this.launched = false;
        this.velocity.set(0, 0, 0);
        this.mesh.position.set(0, 0, -3);
        this.trail = [];
        this.trailMeshes.forEach(m => m.visible = false);
    }

    launch(direction) {
        if (this.launched) return;
        this.launched = true;
        this.velocity.copy(direction).normalize().multiplyScalar(this.speed);
    }

    update(delta) {
        if (!this.launched) {
            // Follow camera direction when docked
            const dir = new THREE.Vector3(0, 0, -3);
            dir.applyQuaternion(camera.quaternion);
            this.mesh.position.copy(camera.position).add(dir);
            return;
        }

        // Store position for trail
        this.trail.unshift(this.mesh.position.clone());
        if (this.trail.length > this.maxTrailLength) {
            this.trail.pop();
        }

        // Update trail meshes
        this.trail.forEach((pos, i) => {
            if (i < this.trailMeshes.length) {
                this.trailMeshes[i].position.copy(pos);
                this.trailMeshes[i].visible = true;
            }
        });

        // Move ball
        const movement = this.velocity.clone().multiplyScalar(delta);
        this.mesh.position.add(movement);

        // Wall collision
        this.checkWallCollision();

        // Floor/ceiling collision
        this.checkVerticalCollision();
    }

    checkWallCollision() {
        const pos = this.mesh.position;
        const distFromCenter = Math.sqrt(pos.x * pos.x + pos.z * pos.z);

        if (distFromCenter + this.radius > ARENA.radius) {
            // Calculate normal (pointing inward)
            const normal = new THREE.Vector3(-pos.x, 0, -pos.z).normalize();

            // Reflect velocity
            this.velocity.reflect(normal);

            // Push ball inside
            const penetration = distFromCenter + this.radius - ARENA.radius;
            pos.x += normal.x * penetration;
            pos.z += normal.z * penetration;

            return true;
        }
        return false;
    }

    checkVerticalCollision() {
        const pos = this.mesh.position;
        const halfHeight = ARENA.height / 2;

        if (pos.y + this.radius > halfHeight) {
            pos.y = halfHeight - this.radius;
            this.velocity.y = -Math.abs(this.velocity.y);
            return true;
        }

        if (pos.y - this.radius < -halfHeight) {
            pos.y = -halfHeight + this.radius;
            this.velocity.y = Math.abs(this.velocity.y);
            return true;
        }

        return false;
    }

    getPosition() {
        return this.mesh.position;
    }
}

const ball = new Ball();
ball.addToScene(scene);
```

**Step 2: Add click handler to launch ball**

Add after controls event listeners:

```javascript
document.addEventListener('click', () => {
    if (controls.isLocked && !ball.launched) {
        const direction = new THREE.Vector3(0, 0, -1);
        direction.applyQuaternion(camera.quaternion);
        ball.launch(direction);
    }
});
```

**Step 3: Update animation loop**

Modify the animate function:

```javascript
function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    const elapsed = clock.getElapsedTime();

    ball.update(delta);

    composer.render();
}
```

**Step 4: Verify in browser**

Expected:
- Ball follows your view when not launched
- Click launches ball in look direction
- Ball bounces off arena walls
- Ball bounces off floor and ceiling
- Glowing trail follows ball

**Step 5: Commit**

```bash
git add index.html
git commit -m "feat: ball with physics, wall collision, and trail effect"
```

---

## Task 5: Create the Paddle

**Files:**
- Modify: `index.html` (add Paddle class after Ball)

**Step 1: Add Paddle class**

```javascript
// ============================================
// PADDLE
// ============================================
class Paddle {
    constructor() {
        this.width = 4;
        this.height = 2;
        this.distance = 3; // Distance from camera
        this.curveSegments = 16;

        // Create curved paddle shape
        const shape = new THREE.Shape();
        const curveRadius = this.width / 2;

        shape.moveTo(-this.width / 2, -this.height / 2);
        shape.lineTo(-this.width / 2, this.height / 2);
        shape.lineTo(this.width / 2, this.height / 2);
        shape.lineTo(this.width / 2, -this.height / 2);
        shape.lineTo(-this.width / 2, -this.height / 2);

        const geometry = new THREE.ShapeGeometry(shape, this.curveSegments);

        // Curve the geometry
        const positions = geometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
            const x = positions.getX(i);
            const y = positions.getY(i);
            const z = positions.getZ(i);

            // Apply curve based on x position
            const curve = Math.cos((x / this.width) * Math.PI) * 0.5;
            positions.setZ(i, z - curve);
        }
        geometry.computeVertexNormals();

        const material = new THREE.MeshStandardMaterial({
            color: COLORS.white,
            emissive: COLORS.cyan,
            emissiveIntensity: 0.5,
            metalness: 0.8,
            roughness: 0.2,
            side: THREE.DoubleSide
        });

        this.mesh = new THREE.Mesh(geometry, material);

        // Edge glow
        const edgeGeometry = new THREE.EdgesGeometry(geometry);
        const edgeMaterial = new THREE.LineBasicMaterial({
            color: COLORS.cyan,
            linewidth: 2
        });
        this.edge = new THREE.LineSegments(edgeGeometry, edgeMaterial);
        this.mesh.add(this.edge);
    }

    addToScene(scene) {
        scene.add(this.mesh);
    }

    update() {
        // Position paddle in front of camera
        const offset = new THREE.Vector3(0, 0, -this.distance);
        offset.applyQuaternion(camera.quaternion);

        this.mesh.position.copy(camera.position).add(offset);
        this.mesh.quaternion.copy(camera.quaternion);
    }

    checkCollision(ball) {
        if (!ball.launched) return false;

        const ballPos = ball.getPosition();
        const paddlePos = this.mesh.position;

        // Get paddle's local coordinate system
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.mesh.quaternion);
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.mesh.quaternion);
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.mesh.quaternion);

        // Vector from paddle center to ball
        const toBall = ballPos.clone().sub(paddlePos);

        // Project onto paddle's local axes
        const localX = toBall.dot(right);
        const localY = toBall.dot(up);
        const localZ = toBall.dot(forward);

        // Check if ball is within paddle bounds
        const halfWidth = this.width / 2;
        const halfHeight = this.height / 2;

        if (Math.abs(localX) < halfWidth + ball.radius &&
            Math.abs(localY) < halfHeight + ball.radius &&
            localZ > -ball.radius && localZ < ball.radius + 0.5) {

            // Check if ball is moving toward paddle
            if (ball.velocity.dot(forward) > 0) {
                // Reflect ball
                ball.velocity.reflect(forward.negate());

                // Add spin based on hit position
                const spinX = (localX / halfWidth) * 5;
                const spinY = (localY / halfHeight) * 3;
                ball.velocity.x += spinX;
                ball.velocity.y += spinY;

                // Normalize to maintain speed
                ball.velocity.normalize().multiplyScalar(ball.speed);

                // Slight speed increase
                ball.speed *= 1.02;

                // Push ball away from paddle
                ballPos.add(forward.multiplyScalar(ball.radius + 0.2));

                return true;
            }
        }

        return false;
    }
}

const paddle = new Paddle();
paddle.addToScene(scene);
```

**Step 2: Update animation loop**

```javascript
function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    const elapsed = clock.getElapsedTime();

    paddle.update();
    ball.update(delta);
    paddle.checkCollision(ball);

    composer.render();
}
```

**Step 3: Verify in browser**

Expected:
- Curved paddle appears in front of your view
- Paddle follows your gaze
- Ball reflects off paddle when it hits
- Hit position affects ball angle

**Step 4: Commit**

```bash
git add index.html
git commit -m "feat: gaze-following paddle with collision detection"
```

---

## Task 6: Create Bricks

**Files:**
- Modify: `index.html` (add Brick class and brick management)

**Step 1: Add Brick class**

```javascript
// ============================================
// BRICK
// ============================================
const BRICK_TYPES = {
    STANDARD: { color: COLORS.magenta, hits: 1, points: 100 },
    ARMORED: { color: COLORS.blue, hits: 2, points: 250 },
    VOLATILE: { color: COLORS.orange, hits: 1, points: 150, explosive: true },
    PHASING: { color: COLORS.green, hits: 1, points: 200, phasing: true },
    ANCHOR: { color: COLORS.chrome, hits: Infinity, points: 0 }
};

class Brick {
    constructor(angle, height, type = 'STANDARD') {
        this.angle = angle;
        this.height = height;
        this.type = type;
        this.typeData = BRICK_TYPES[type];
        this.hits = this.typeData.hits;
        this.alive = true;
        this.phaseTimer = Math.random() * Math.PI * 2;
        this.visible = true;

        // Brick dimensions
        this.width = 2.5;
        this.brickHeight = 1;
        this.depth = 0.5;

        // Create mesh
        const geometry = new THREE.BoxGeometry(this.width, this.brickHeight, this.depth);
        const material = new THREE.MeshStandardMaterial({
            color: this.typeData.color,
            emissive: this.typeData.color,
            emissiveIntensity: 0.4,
            metalness: 0.5,
            roughness: 0.3
        });

        this.mesh = new THREE.Mesh(geometry, material);
        this.originalEmissive = 0.4;

        // Position on cylinder wall
        this.positionOnWall();

        // Edge glow
        const edgeGeometry = new THREE.EdgesGeometry(geometry);
        const edgeMaterial = new THREE.LineBasicMaterial({
            color: this.typeData.color,
            transparent: true,
            opacity: 0.8
        });
        this.edge = new THREE.LineSegments(edgeGeometry, edgeMaterial);
        this.mesh.add(this.edge);
    }

    positionOnWall() {
        const wallRadius = ARENA.radius - this.depth / 2 - 0.1;
        const x = Math.cos(this.angle) * wallRadius;
        const z = Math.sin(this.angle) * wallRadius;

        this.mesh.position.set(x, this.height, z);

        // Rotate to face center
        this.mesh.rotation.y = -this.angle + Math.PI / 2;
    }

    addToScene(scene) {
        scene.add(this.mesh);
    }

    removeFromScene(scene) {
        scene.remove(this.mesh);
    }

    update(delta, elapsed) {
        if (!this.alive) return;

        // Phasing bricks flicker
        if (this.typeData.phasing) {
            this.phaseTimer += delta * 3;
            this.visible = Math.sin(this.phaseTimer) > 0;
            this.mesh.visible = this.visible;
            this.mesh.material.opacity = this.visible ? 1 : 0.2;
            this.mesh.material.transparent = !this.visible;
        }

        // Subtle floating animation
        const floatOffset = Math.sin(elapsed * 2 + this.angle * 3) * 0.05;
        const wallRadius = ARENA.radius - this.depth / 2 - 0.1;
        const x = Math.cos(this.angle) * wallRadius;
        const z = Math.sin(this.angle) * wallRadius;
        this.mesh.position.set(x, this.height + floatOffset, z);
    }

    hit() {
        if (!this.alive) return false;
        if (this.typeData.phasing && !this.visible) return false;
        if (this.type === 'ANCHOR') return false;

        this.hits--;

        // Flash effect
        this.mesh.material.emissiveIntensity = 2;
        setTimeout(() => {
            if (this.mesh.material) {
                this.mesh.material.emissiveIntensity = this.originalEmissive;
            }
        }, 100);

        if (this.hits <= 0) {
            this.alive = false;
            return true; // Destroyed
        }

        // Damage visual for armored bricks
        if (this.type === 'ARMORED') {
            this.mesh.material.emissiveIntensity = 0.2;
            this.originalEmissive = 0.2;
        }

        return false;
    }

    checkCollision(ball) {
        if (!this.alive) return false;
        if (this.typeData.phasing && !this.visible) return false;

        const ballPos = ball.getPosition();
        const brickPos = this.mesh.position;

        // Simple sphere-box collision
        const halfWidth = this.width / 2;
        const halfHeight = this.brickHeight / 2;
        const halfDepth = this.depth / 2;

        // Transform ball position to brick's local space
        const localBall = ballPos.clone().sub(brickPos);
        const invQuat = this.mesh.quaternion.clone().invert();
        localBall.applyQuaternion(invQuat);

        // Find closest point on box
        const closest = new THREE.Vector3(
            Math.max(-halfWidth, Math.min(halfWidth, localBall.x)),
            Math.max(-halfHeight, Math.min(halfHeight, localBall.y)),
            Math.max(-halfDepth, Math.min(halfDepth, localBall.z))
        );

        const distance = localBall.distanceTo(closest);

        if (distance < ball.radius) {
            // Determine collision normal
            const diff = localBall.clone().sub(closest);
            if (diff.lengthSq() < 0.001) {
                // Ball center inside brick
                diff.set(0, 0, 1);
            }
            diff.normalize();

            // Transform normal back to world space
            diff.applyQuaternion(this.mesh.quaternion);

            // Reflect velocity
            ball.velocity.reflect(diff);

            // Push ball out
            const overlap = ball.radius - distance;
            ballPos.add(diff.multiplyScalar(overlap + 0.1));

            return true;
        }

        return false;
    }
}
```

**Step 2: Add brick management**

```javascript
// ============================================
// BRICK MANAGEMENT
// ============================================
let bricks = [];

function createLevelBricks(levelNum) {
    // Clear existing bricks
    bricks.forEach(b => b.removeFromScene(scene));
    bricks = [];

    const layouts = [
        // Level 1: Simple ring
        () => {
            const count = 16;
            for (let i = 0; i < count; i++) {
                const angle = (i / count) * Math.PI * 2;
                const brick = new Brick(angle, 2, 'STANDARD');
                brick.addToScene(scene);
                bricks.push(brick);
            }
        },
        // Level 2: Double ring with armored
        () => {
            const count = 16;
            for (let i = 0; i < count; i++) {
                const angle = (i / count) * Math.PI * 2;
                const brick1 = new Brick(angle, 2, 'STANDARD');
                brick1.addToScene(scene);
                bricks.push(brick1);

                const brick2 = new Brick(angle + Math.PI / count, 3.5, i % 2 === 0 ? 'ARMORED' : 'STANDARD');
                brick2.addToScene(scene);
                bricks.push(brick2);
            }
        },
        // Level 3: Volatile chain reaction
        () => {
            const count = 20;
            for (let i = 0; i < count; i++) {
                const angle = (i / count) * Math.PI * 2;
                const type = i % 4 === 0 ? 'VOLATILE' : 'STANDARD';
                const brick = new Brick(angle, 2 + (i % 3), type);
                brick.addToScene(scene);
                bricks.push(brick);
            }
        },
        // Level 4: Phasing bricks
        () => {
            const count = 16;
            for (let i = 0; i < count; i++) {
                const angle = (i / count) * Math.PI * 2;
                const type = i % 2 === 0 ? 'PHASING' : 'STANDARD';
                const brick = new Brick(angle, 2.5, type);
                brick.addToScene(scene);
                bricks.push(brick);
            }
            for (let i = 0; i < 8; i++) {
                const angle = (i / 8) * Math.PI * 2 + Math.PI / 16;
                const brick = new Brick(angle, 4, 'ARMORED');
                brick.addToScene(scene);
                bricks.push(brick);
            }
        },
        // Level 5: The Core
        () => {
            const count = 24;
            // Outer ring of anchors with gaps
            for (let i = 0; i < 8; i++) {
                const angle = (i / 8) * Math.PI * 2;
                const brick = new Brick(angle, 2, 'ANCHOR');
                brick.addToScene(scene);
                bricks.push(brick);
            }
            // Middle ring
            for (let i = 0; i < 16; i++) {
                const angle = (i / 16) * Math.PI * 2;
                const type = i % 3 === 0 ? 'VOLATILE' : (i % 3 === 1 ? 'ARMORED' : 'STANDARD');
                const brick = new Brick(angle, 3.5, type);
                brick.addToScene(scene);
                bricks.push(brick);
            }
            // Inner ring
            for (let i = 0; i < 12; i++) {
                const angle = (i / 12) * Math.PI * 2;
                const brick = new Brick(angle, 5, 'PHASING');
                brick.addToScene(scene);
                bricks.push(brick);
            }
        }
    ];

    const layoutIndex = Math.min(levelNum - 1, layouts.length - 1);
    layouts[layoutIndex]();
}

// Initialize level 1
createLevelBricks(1);
```

**Step 3: Update animation loop for bricks**

```javascript
function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    const elapsed = clock.getElapsedTime();

    paddle.update();
    ball.update(delta);
    paddle.checkCollision(ball);

    // Update and check brick collisions
    bricks.forEach(brick => {
        brick.update(delta, elapsed);
        if (brick.checkCollision(ball)) {
            const destroyed = brick.hit();
            if (destroyed) {
                brick.removeFromScene(scene);
                // TODO: Add particles, score, etc.
            }
        }
    });

    composer.render();
}
```

**Step 4: Verify in browser**

Expected:
- Ring of magenta bricks on arena wall
- Ball bounces off bricks
- Bricks flash when hit
- Bricks disappear when destroyed
- Bricks have subtle floating animation

**Step 5: Commit**

```bash
git add index.html
git commit -m "feat: brick system with 5 types and level layouts"
```

---

## Task 7: Particle System

**Files:**
- Modify: `index.html` (add particle system)

**Step 1: Add Particle class and system**

```javascript
// ============================================
// PARTICLES
// ============================================
class Particle {
    constructor(position, color, velocity) {
        const size = 0.1 + Math.random() * 0.2;
        const geometry = new THREE.SphereGeometry(size, 8, 8);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 1
        });

        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.copy(position);

        this.velocity = velocity.clone();
        this.gravity = -15;
        this.life = 1;
        this.decay = 0.8 + Math.random() * 0.5;
    }

    update(delta) {
        this.velocity.y += this.gravity * delta;
        this.mesh.position.add(this.velocity.clone().multiplyScalar(delta));

        this.life -= this.decay * delta;
        this.mesh.material.opacity = Math.max(0, this.life);

        return this.life > 0;
    }
}

class ParticleSystem {
    constructor(scene) {
        this.scene = scene;
        this.particles = [];
        this.maxParticles = 500;
    }

    spawn(position, color, count = 20) {
        for (let i = 0; i < count && this.particles.length < this.maxParticles; i++) {
            const velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 15,
                Math.random() * 10 + 5,
                (Math.random() - 0.5) * 15
            );

            const particle = new Particle(position, color, velocity);
            this.scene.add(particle.mesh);
            this.particles.push(particle);
        }
    }

    spawnExplosion(position, color, count = 40) {
        for (let i = 0; i < count && this.particles.length < this.maxParticles; i++) {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;
            const speed = 10 + Math.random() * 15;

            const velocity = new THREE.Vector3(
                Math.sin(phi) * Math.cos(theta) * speed,
                Math.sin(phi) * Math.sin(theta) * speed,
                Math.cos(phi) * speed
            );

            const particle = new Particle(position, color, velocity);
            this.scene.add(particle.mesh);
            this.particles.push(particle);
        }
    }

    update(delta) {
        this.particles = this.particles.filter(particle => {
            const alive = particle.update(delta);
            if (!alive) {
                this.scene.remove(particle.mesh);
                particle.mesh.geometry.dispose();
                particle.mesh.material.dispose();
            }
            return alive;
        });
    }
}

const particleSystem = new ParticleSystem(scene);
```

**Step 2: Integrate particles with brick destruction**

Update the brick collision code in the animation loop:

```javascript
// Update and check brick collisions
bricks.forEach(brick => {
    brick.update(delta, elapsed);
    if (brick.checkCollision(ball)) {
        const destroyed = brick.hit();
        if (destroyed) {
            // Spawn particles
            const count = brick.typeData.explosive ? 60 : 25;
            if (brick.typeData.explosive) {
                particleSystem.spawnExplosion(brick.mesh.position, brick.typeData.color, count);
            } else {
                particleSystem.spawn(brick.mesh.position, brick.typeData.color, count);
            }
            brick.removeFromScene(scene);
        } else {
            // Small particle burst on hit
            particleSystem.spawn(brick.mesh.position, brick.typeData.color, 5);
        }
    }
});

// Update particles
particleSystem.update(delta);
```

**Step 3: Verify in browser**

Expected:
- Particles explode from bricks when destroyed
- Particles fall with gravity and fade out
- Volatile bricks create bigger explosions
- Performance stays smooth

**Step 4: Commit**

```bash
git add index.html
git commit -m "feat: particle system for brick destruction effects"
```

---

## Task 8: Game State and Lives

**Files:**
- Modify: `index.html` (add game state management)

**Step 1: Add game state variables and logic**

Add after constants:

```javascript
// ============================================
// GAME STATE
// ============================================
let gameState = 'title'; // title, playing, gameover, victory
let score = 0;
let lives = 3;
let level = 1;
const MAX_LEVEL = 5;

function updateHUD() {
    document.getElementById('score').textContent = score.toLocaleString();
    document.getElementById('lives').textContent = '♦'.repeat(lives);
    document.getElementById('level').textContent = level;
}

function loseLife() {
    lives--;
    updateHUD();

    if (lives <= 0) {
        gameState = 'gameover';
        showGameOver();
    } else {
        ball.reset();
    }
}

function checkBallLost() {
    if (!ball.launched) return false;

    // Ball is "lost" if it passes behind the player
    const ballPos = ball.getPosition();
    const cameraDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const toBall = ballPos.clone().sub(camera.position);

    // Check if ball is behind camera and close to center
    const dot = toBall.dot(cameraDir);
    const distFromCenter = Math.sqrt(
        toBall.x * toBall.x + toBall.z * toBall.z - dot * dot
    );

    // Lost if ball passed behind and is within the "core" radius
    if (dot > 2 && distFromCenter < 3) {
        return true;
    }

    return false;
}

function checkLevelComplete() {
    const remainingBricks = bricks.filter(b => b.alive && b.type !== 'ANCHOR');
    return remainingBricks.length === 0;
}

function nextLevel() {
    level++;
    if (level > MAX_LEVEL) {
        gameState = 'victory';
        showVictory();
    } else {
        ball.reset();
        createLevelBricks(level);
        updateHUD();
    }
}

function showGameOver() {
    const blocker = document.getElementById('blocker');
    blocker.innerHTML = `
        <h1 style="color: #ff0066;">GAME OVER</h1>
        <p>Final Score: ${score.toLocaleString()}</p>
        <p style="margin-top: 20px;">Click to Restart</p>
    `;
    blocker.classList.remove('hidden');
    controls.unlock();
}

function showVictory() {
    const blocker = document.getElementById('blocker');
    blocker.innerHTML = `
        <h1 style="color: #00ff88;">VICTORY</h1>
        <p>You conquered the void!</p>
        <p>Final Score: ${score.toLocaleString()}</p>
        <p style="margin-top: 20px;">Click to Play Again</p>
    `;
    blocker.classList.remove('hidden');
    controls.unlock();
}

function restartGame() {
    score = 0;
    lives = 3;
    level = 1;
    gameState = 'playing';
    ball.reset();
    ball.speed = 15;
    createLevelBricks(1);
    updateHUD();

    // Reset blocker
    const blocker = document.getElementById('blocker');
    blocker.innerHTML = `
        <h1>SHATTER</h1>
        <p>Click to Play</p>
    `;
}
```

**Step 2: Update blocker click handler**

Replace the blocker click handler:

```javascript
blocker.addEventListener('click', () => {
    if (gameState === 'gameover' || gameState === 'victory') {
        restartGame();
    }
    controls.lock();
});

controls.addEventListener('lock', () => {
    blocker.classList.add('hidden');
    if (gameState === 'title') {
        gameState = 'playing';
    }
});
```

**Step 3: Update animation loop with game state**

```javascript
function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    const elapsed = clock.getElapsedTime();

    if (gameState === 'playing') {
        paddle.update();
        ball.update(delta);

        // Check paddle collision
        if (paddle.checkCollision(ball)) {
            // Paddle hit feedback could go here
        }

        // Check ball lost
        if (checkBallLost()) {
            loseLife();
        }

        // Update and check brick collisions
        bricks.forEach(brick => {
            brick.update(delta, elapsed);
            if (brick.checkCollision(ball)) {
                const destroyed = brick.hit();
                if (destroyed) {
                    score += brick.typeData.points;
                    updateHUD();

                    const count = brick.typeData.explosive ? 60 : 25;
                    if (brick.typeData.explosive) {
                        particleSystem.spawnExplosion(brick.mesh.position, brick.typeData.color, count);
                    } else {
                        particleSystem.spawn(brick.mesh.position, brick.typeData.color, count);
                    }
                    brick.removeFromScene(scene);
                }
            }
        });

        // Check level complete
        if (checkLevelComplete()) {
            nextLevel();
        }

        // Update particles
        particleSystem.update(delta);
    }

    composer.render();
}
```

**Step 4: Verify in browser**

Expected:
- Score increases when bricks are destroyed
- Lives decrease when ball is lost
- Game over screen shows at 0 lives
- Level advances when all bricks cleared
- Victory screen after level 5

**Step 5: Commit**

```bash
git add index.html
git commit -m "feat: game state, lives, scoring, and level progression"
```

---

## Task 9: Screen Effects

**Files:**
- Modify: `index.html` (add screen shake and flash effects)

**Step 1: Add screen effects system**

```javascript
// ============================================
// SCREEN EFFECTS
// ============================================
const screenEffects = {
    shake: { intensity: 0, decay: 0.9 },
    flash: { intensity: 0, color: COLORS.white, decay: 0.85 },
    originalCameraPos: new THREE.Vector3()
};

function triggerShake(intensity) {
    screenEffects.shake.intensity = Math.max(screenEffects.shake.intensity, intensity);
}

function triggerFlash(intensity, color = COLORS.white) {
    screenEffects.flash.intensity = intensity;
    screenEffects.flash.color = color;
}

function updateScreenEffects(delta) {
    // Screen shake
    if (screenEffects.shake.intensity > 0.01) {
        const shake = screenEffects.shake.intensity;
        camera.position.x += (Math.random() - 0.5) * shake * 0.1;
        camera.position.y += (Math.random() - 0.5) * shake * 0.1;
        screenEffects.shake.intensity *= screenEffects.shake.decay;
    }

    // Flash effect (modify bloom)
    if (screenEffects.flash.intensity > 0.01) {
        bloomPass.strength = 1.5 + screenEffects.flash.intensity * 2;
        screenEffects.flash.intensity *= screenEffects.flash.decay;
    } else {
        bloomPass.strength = 1.5;
    }
}
```

**Step 2: Integrate effects with game events**

Update paddle collision in animate:

```javascript
// Check paddle collision
if (paddle.checkCollision(ball)) {
    triggerFlash(0.3, COLORS.cyan);
    triggerShake(0.5);
    particleSystem.spawn(ball.getPosition(), COLORS.cyan, 10);
}
```

Update brick destruction:

```javascript
if (destroyed) {
    score += brick.typeData.points;
    updateHUD();

    const count = brick.typeData.explosive ? 60 : 25;
    if (brick.typeData.explosive) {
        particleSystem.spawnExplosion(brick.mesh.position, brick.typeData.color, count);
        triggerShake(2);
        triggerFlash(0.8, brick.typeData.color);
    } else {
        particleSystem.spawn(brick.mesh.position, brick.typeData.color, count);
        triggerShake(0.3);
        triggerFlash(0.2, brick.typeData.color);
    }
    brick.removeFromScene(scene);
}
```

Add to animation loop:

```javascript
// Update screen effects
updateScreenEffects(delta);
```

**Step 3: Verify in browser**

Expected:
- Screen shakes on impacts
- Bloom intensifies briefly on hits
- Explosive bricks cause big shake
- Effects feel impactful but not nauseating

**Step 4: Commit**

```bash
git add index.html
git commit -m "feat: screen shake and flash effects"
```

---

## Task 10: Audio System

**Files:**
- Modify: `index.html` (add Web Audio synthesizer)

**Step 1: Add audio system**

```javascript
// ============================================
// AUDIO
// ============================================
let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playTone(frequency, duration, type = 'sine', volume = 0.3, pan = 0) {
    if (!audioCtx) return;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const panner = audioCtx.createStereoPanner();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, audioCtx.currentTime);

    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);

    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), audioCtx.currentTime);

    osc.connect(gain);
    gain.connect(panner);
    panner.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

function playNoise(duration, volume = 0.2, filterFreq = 1000) {
    if (!audioCtx) return;

    const bufferSize = audioCtx.sampleRate * duration;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(filterFreq, audioCtx.currentTime);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start();
}

// Sound effects
function playPaddleHit() {
    playTone(150, 0.15, 'sine', 0.5);
    playNoise(0.08, 0.15, 500);
}

function playBrickHit() {
    playTone(600 + Math.random() * 300, 0.1, 'square', 0.2);
}

function playBrickDestroy(color) {
    playNoise(0.2, 0.3, 800);
    playTone(400, 0.15, 'sawtooth', 0.25);
    playTone(300, 0.2, 'sawtooth', 0.2);
}

function playExplosion() {
    playNoise(0.4, 0.5, 200);
    playTone(80, 0.3, 'sine', 0.4);
    playTone(60, 0.4, 'sine', 0.3);
}

function playWallBounce(pan) {
    playTone(800, 0.08, 'sine', 0.15, pan);
}

function playBallLost() {
    playTone(200, 0.4, 'sine', 0.4);
    setTimeout(() => playTone(150, 0.4, 'sine', 0.35), 100);
    setTimeout(() => playTone(100, 0.5, 'sine', 0.3), 200);
}

function playLevelComplete() {
    const notes = [523, 659, 784, 1047, 1319];
    notes.forEach((freq, i) => {
        setTimeout(() => playTone(freq, 0.3, 'sine', 0.3), i * 100);
    });
}

function playGameOver() {
    const notes = [400, 350, 300, 250, 200];
    notes.forEach((freq, i) => {
        setTimeout(() => playTone(freq, 0.5, 'sine', 0.25), i * 150);
    });
}
```

**Step 2: Integrate audio with game events**

Add to controls lock event:

```javascript
controls.addEventListener('lock', () => {
    blocker.classList.add('hidden');
    initAudio();
    if (gameState === 'title') {
        gameState = 'playing';
    }
});
```

Update Ball class checkWallCollision to play sound:

```javascript
checkWallCollision() {
    const pos = this.mesh.position;
    const distFromCenter = Math.sqrt(pos.x * pos.x + pos.z * pos.z);

    if (distFromCenter + this.radius > ARENA.radius) {
        const normal = new THREE.Vector3(-pos.x, 0, -pos.z).normalize();
        this.velocity.reflect(normal);

        const penetration = distFromCenter + this.radius - ARENA.radius;
        pos.x += normal.x * penetration;
        pos.z += normal.z * penetration;

        // Calculate stereo pan based on position
        const pan = pos.x / ARENA.radius;
        playWallBounce(pan);

        return true;
    }
    return false;
}
```

Update paddle collision:

```javascript
if (paddle.checkCollision(ball)) {
    playPaddleHit();
    triggerFlash(0.3, COLORS.cyan);
    triggerShake(0.5);
    particleSystem.spawn(ball.getPosition(), COLORS.cyan, 10);
}
```

Update brick hit/destroy:

```javascript
if (destroyed) {
    score += brick.typeData.points;
    updateHUD();

    const count = brick.typeData.explosive ? 60 : 25;
    if (brick.typeData.explosive) {
        playExplosion();
        particleSystem.spawnExplosion(brick.mesh.position, brick.typeData.color, count);
        triggerShake(2);
        triggerFlash(0.8, brick.typeData.color);
    } else {
        playBrickDestroy();
        particleSystem.spawn(brick.mesh.position, brick.typeData.color, count);
        triggerShake(0.3);
        triggerFlash(0.2, brick.typeData.color);
    }
    brick.removeFromScene(scene);
} else {
    playBrickHit();
}
```

Update loseLife and level transitions:

```javascript
function loseLife() {
    lives--;
    updateHUD();
    playBallLost();

    if (lives <= 0) {
        gameState = 'gameover';
        playGameOver();
        showGameOver();
    } else {
        ball.reset();
    }
}

function nextLevel() {
    level++;
    playLevelComplete();
    if (level > MAX_LEVEL) {
        gameState = 'victory';
        showVictory();
    } else {
        ball.reset();
        createLevelBricks(level);
        updateHUD();
    }
}
```

**Step 3: Verify in browser**

Expected:
- Paddle hit makes deep thump
- Wall bounces ping with stereo positioning
- Brick hits make crystal sound
- Destruction has shatter sound
- Explosions boom
- Life lost sounds sad
- Level complete sounds triumphant

**Step 4: Commit**

```bash
git add index.html
git commit -m "feat: spatial audio with synthesized sound effects"
```

---

## Task 11: Chain Reactions for Volatile Bricks

**Files:**
- Modify: `index.html` (add volatile brick explosion propagation)

**Step 1: Add explosion propagation logic**

Add this function:

```javascript
function triggerExplosion(brick) {
    const explosionRadius = 4;
    const brickPos = brick.mesh.position;

    bricks.forEach(otherBrick => {
        if (otherBrick === brick || !otherBrick.alive) return;
        if (otherBrick.type === 'ANCHOR') return;

        const distance = brickPos.distanceTo(otherBrick.mesh.position);
        if (distance < explosionRadius) {
            // Delay based on distance for cascade effect
            const delay = distance * 50;
            setTimeout(() => {
                if (otherBrick.alive) {
                    const destroyed = otherBrick.hit();
                    if (destroyed) {
                        score += otherBrick.typeData.points;
                        updateHUD();

                        if (otherBrick.typeData.explosive) {
                            playExplosion();
                            particleSystem.spawnExplosion(otherBrick.mesh.position, otherBrick.typeData.color, 60);
                            triggerShake(2);
                            triggerFlash(0.8, otherBrick.typeData.color);
                            triggerExplosion(otherBrick); // Chain reaction!
                        } else {
                            playBrickDestroy();
                            particleSystem.spawn(otherBrick.mesh.position, otherBrick.typeData.color, 25);
                            triggerShake(0.3);
                        }
                        otherBrick.removeFromScene(scene);
                    }
                }
            }, delay);
        }
    });
}
```

**Step 2: Call triggerExplosion when volatile brick destroyed**

Update the brick destruction code in animate:

```javascript
if (destroyed) {
    score += brick.typeData.points;
    updateHUD();

    if (brick.typeData.explosive) {
        playExplosion();
        particleSystem.spawnExplosion(brick.mesh.position, brick.typeData.color, 60);
        triggerShake(2);
        triggerFlash(0.8, brick.typeData.color);
        triggerExplosion(brick); // Trigger chain reaction
    } else {
        playBrickDestroy();
        particleSystem.spawn(brick.mesh.position, brick.typeData.color, 25);
        triggerShake(0.3);
        triggerFlash(0.2, brick.typeData.color);
    }
    brick.removeFromScene(scene);
}
```

**Step 3: Verify in browser**

Test on Level 3 (Chain Reaction level).
Expected:
- Hitting a volatile brick causes explosion
- Nearby bricks are damaged/destroyed
- Other volatile bricks cause cascading explosions
- Satisfying chain reaction visuals and audio

**Step 4: Commit**

```bash
git add index.html
git commit -m "feat: volatile brick chain reaction explosions"
```

---

## Task 12: Final Polish

**Files:**
- Modify: `index.html` (final polish and bug fixes)

**Step 1: Add level title display**

Add CSS for level title:

```css
#levelTitle {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    font-size: 48px;
    color: #00ffff;
    text-shadow: 0 0 20px #00ffff, 0 0 40px #00ffff;
    z-index: 60;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.5s;
}
#levelTitle.visible {
    opacity: 1;
}
```

Add HTML element:

```html
<div id="levelTitle"></div>
```

Add level title function:

```javascript
function showLevelTitle(levelNum) {
    const titles = ['AWAKENING', 'FORTRESS', 'CHAIN REACTION', 'GHOST PROTOCOL', 'THE CORE'];
    const titleEl = document.getElementById('levelTitle');
    titleEl.textContent = `LEVEL ${levelNum}: ${titles[levelNum - 1]}`;
    titleEl.classList.add('visible');

    setTimeout(() => {
        titleEl.classList.remove('visible');
    }, 2000);
}
```

Call it when starting a level:

```javascript
function nextLevel() {
    level++;
    playLevelComplete();
    if (level > MAX_LEVEL) {
        gameState = 'victory';
        showVictory();
    } else {
        ball.reset();
        createLevelBricks(level);
        updateHUD();
        showLevelTitle(level);
    }
}

// Also show for level 1
controls.addEventListener('lock', () => {
    blocker.classList.add('hidden');
    initAudio();
    if (gameState === 'title') {
        gameState = 'playing';
        showLevelTitle(1);
    }
});
```

**Step 2: Improve ball lost detection**

Replace checkBallLost with a cleaner version:

```javascript
function checkBallLost() {
    if (!ball.launched) return false;

    const ballPos = ball.getPosition();

    // Ball is lost if it's behind the player (positive Z in camera space)
    // and within a certain radius of the center
    const cameraWorldDir = new THREE.Vector3();
    camera.getWorldDirection(cameraWorldDir);

    const toBall = ballPos.clone().sub(camera.position);
    const behindDist = toBall.dot(cameraWorldDir);

    // If ball is behind camera
    if (behindDist < -1) {
        // And close to center vertically
        const horizontalDist = Math.sqrt(
            Math.pow(toBall.x - cameraWorldDir.x * behindDist, 2) +
            Math.pow(toBall.z - cameraWorldDir.z * behindDist, 2)
        );

        if (horizontalDist < 5) {
            return true;
        }
    }

    return false;
}
```

**Step 3: Add ambient particle drift**

```javascript
// Ambient particles in void above
function spawnAmbientParticle() {
    if (gameState !== 'playing') return;

    const particle = new THREE.Mesh(
        new THREE.SphereGeometry(0.03, 4, 4),
        new THREE.MeshBasicMaterial({
            color: COLORS.cyan,
            transparent: true,
            opacity: 0.3
        })
    );

    const angle = Math.random() * Math.PI * 2;
    const radius = Math.random() * ARENA.radius * 0.8;
    particle.position.set(
        Math.cos(angle) * radius,
        ARENA.height / 2 + Math.random() * 5,
        Math.sin(angle) * radius
    );

    scene.add(particle);

    const drift = () => {
        particle.position.y -= 0.02;
        particle.material.opacity -= 0.002;

        if (particle.position.y < -ARENA.height / 2 || particle.material.opacity <= 0) {
            scene.remove(particle);
            particle.geometry.dispose();
            particle.material.dispose();
        } else {
            requestAnimationFrame(drift);
        }
    };
    drift();
}

// Spawn ambient particles periodically
setInterval(spawnAmbientParticle, 200);
```

**Step 4: Verify everything works**

Full playtest:
- [ ] Title screen displays correctly
- [ ] Click to start works
- [ ] Pointer lock engages
- [ ] Paddle follows gaze
- [ ] Ball launches on click
- [ ] Ball bounces off walls with sound
- [ ] Ball bounces off paddle with effects
- [ ] Bricks take damage and break
- [ ] Particles spawn on destruction
- [ ] Score increases correctly
- [ ] Lives decrease on ball lost
- [ ] Level advances when cleared
- [ ] All 5 levels are playable
- [ ] Chain reactions work on Level 3
- [ ] Phasing bricks work on Level 4
- [ ] Victory screen after Level 5
- [ ] Game over works
- [ ] Restart works
- [ ] No console errors

**Step 5: Commit**

```bash
git add index.html
git commit -m "feat: level titles, polish, and ambient effects"
```

---

## Task 13: Performance Optimization

**Files:**
- Modify: `index.html` (optimize for consistent 60fps)

**Step 1: Add FPS monitoring (debug)**

```javascript
// Debug FPS counter (remove in production)
let frameCount = 0;
let lastFpsUpdate = 0;

function updateFPS(elapsed) {
    frameCount++;
    if (elapsed - lastFpsUpdate >= 1) {
        console.log(`FPS: ${frameCount}`);
        frameCount = 0;
        lastFpsUpdate = elapsed;
    }
}
```

**Step 2: Optimize brick updates**

Only update visible/alive bricks:

```javascript
// In animate loop
bricks.forEach(brick => {
    if (!brick.alive) return;
    brick.update(delta, elapsed);
    // ... collision checks
});
```

**Step 3: Limit particle count more aggressively**

```javascript
// In ParticleSystem constructor
this.maxParticles = 300; // Reduced from 500
```

**Step 4: Verify performance**

Expected: Consistent 60fps on mid-range hardware.

**Step 5: Commit**

```bash
git add index.html
git commit -m "perf: optimize updates and particle limits"
```

---

## Summary

This implementation plan covers the complete SHATTER game in 13 tasks:

1. **HTML Shell** - Foundation with imports
2. **Three.js Setup** - Scene, camera, renderer, bloom
3. **Arena** - Cylindrical playfield
4. **Ball** - Physics, collision, trail
5. **Paddle** - Gaze-following shield
6. **Bricks** - 5 types with behaviors
7. **Particles** - Destruction effects
8. **Game State** - Lives, scoring, levels
9. **Screen Effects** - Shake and flash
10. **Audio** - Synthesized spatial sound
11. **Chain Reactions** - Volatile explosions
12. **Polish** - Level titles, ambient effects
13. **Performance** - Optimization

Total estimated time: 3-4 hours for experienced developer.

Each task builds on the previous, with verification steps to ensure nothing breaks. The result is a polished, visually stunning first-person breakout game that genuinely subverts expectations.
