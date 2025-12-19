// ============================================
// GAME - Main Game Logic for SHATTER
// ============================================

import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Audio and music functions are loaded as global scripts before this module

// ============================================
// CONSTANTS
// ============================================
const COLORS = {
    void: 0x000005,     // Pure black void
    arena: 0x000511,    // Deep dark blue
    cyan: 0x00ffff,     // TRON cyan
    magenta: 0xff0066,
    blue: 0x0099ff,
    orange: 0xff6600,
    green: 0x00ff88,
    chrome: 0x444455,
    white: 0xffffff,
    yellow: 0xffffcc
};

const ARENA = {
    radius: 40,      // Larger dome
    segments: 64
};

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
    document.getElementById('lives').textContent = '\u2666'.repeat(lives);
    document.getElementById('level').textContent = level;
}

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

function checkBallLost() {
    if (!ball.launched) return false;

    const ballPos = ball.getPosition();
    const distFromCenter = ballPos.length();

    // Ball touching the dome wall = life lost
    if (distFromCenter + ball.radius > ARENA.radius - 0.5) {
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

function showGameOver() {
    clearInterval(ambientParticleInterval);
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
    clearInterval(ambientParticleInterval);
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
    ball.speed = 8;
    createLevelBricks(1);
    updateHUD();

    // Restart ambient particle interval
    ambientParticleInterval = setInterval(spawnAmbientParticle, 200);

    // Reset blocker
    const blocker = document.getElementById('blocker');
    blocker.innerHTML = `
        <h1>SHATTER</h1>
        <p>Click to Play</p>
    `;
}

function showLevelTitle(levelNum) {
    const titles = ['AWAKENING', 'FORTRESS', 'CHAIN REACTION', 'GHOST PROTOCOL', 'THE CORE'];
    const titleEl = document.getElementById('levelTitle');
    titleEl.textContent = `LEVEL ${levelNum}: ${titles[levelNum - 1]}`;
    titleEl.classList.add('visible');

    setTimeout(() => {
        titleEl.classList.remove('visible');
    }, 2000);
}

// ============================================
// SCREEN EFFECTS
// ============================================
const screenEffects = {
    shake: { intensity: 0, decay: 0.9 },
    flash: { intensity: 0, color: 0xffffff, decay: 0.85 }
};

function triggerShake(intensity) {
    screenEffects.shake.intensity = Math.max(screenEffects.shake.intensity, intensity);
}

function triggerFlash(intensity, color = 0xffffff) {
    screenEffects.flash.intensity = intensity;
    screenEffects.flash.color = color;
}

// Track shake offset separately so it doesn't interfere with flight
const shakeOffset = { x: 0, y: 0 };

function updateScreenEffects(delta) {
    // Remove previous shake offset
    camera.position.x -= shakeOffset.x;
    camera.position.y -= shakeOffset.y;

    // Calculate new shake offset
    if (screenEffects.shake.intensity > 0.01) {
        shakeOffset.x = (Math.random() - 0.5) * screenEffects.shake.intensity * 0.1;
        shakeOffset.y = (Math.random() - 0.5) * screenEffects.shake.intensity * 0.1;
        screenEffects.shake.intensity *= screenEffects.shake.decay;
    } else {
        shakeOffset.x = 0;
        shakeOffset.y = 0;
    }

    // Apply new shake offset
    camera.position.x += shakeOffset.x;
    camera.position.y += shakeOffset.y;

    // Flash effect (modify bloom)
    if (screenEffects.flash.intensity > 0.01) {
        bloomPass.strength = 0.8 + screenEffects.flash.intensity * 0.6;
        screenEffects.flash.intensity *= screenEffects.flash.decay;
    } else {
        bloomPass.strength = 0.8;
    }
}

// ============================================
// EXPLOSION CHAIN REACTION
// ============================================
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

// ============================================
// THREE.JS SETUP
// ============================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(COLORS.void);
scene.fog = new THREE.Fog(COLORS.void, 20, 100);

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
    1.2,  // strength - TRON glow
    0.4,  // radius - wider bloom
    0.6   // threshold - more things glow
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
    if (gameState === 'gameover' || gameState === 'victory') {
        restartGame();
    }
    controls.lock();
});

controls.addEventListener('lock', () => {
    blocker.classList.add('hidden');
    initAudio();
    music.start(); // Start the synthwave soundtrack
    if (gameState === 'title') {
        gameState = 'playing';
        showLevelTitle(1);
    }
});

controls.addEventListener('unlock', () => {
    blocker.classList.remove('hidden');
});

document.addEventListener('click', () => {
    if (controls.isLocked && !ball.launched) {
        const direction = new THREE.Vector3(0, 0, -1);
        direction.applyQuaternion(camera.quaternion);
        ball.launch(direction);
    }
});

// Wall-sliding paddle controls (spherical coordinates) - full sphere movement
const paddleKeys = { up: false, down: false, left: false, right: false, warp: false };

// Paddle leads, camera follows on a "string"
const paddleState = {
    theta: 0,           // Paddle horizontal angle
    phi: Math.PI / 2,   // Paddle vertical angle
    thetaSpeed: 0,      // Angular velocity horizontal
    phiSpeed: 0         // Angular velocity vertical
};
const cameraState = {
    theta: 0,           // Camera horizontal angle (lags behind paddle)
    phi: Math.PI / 2    // Camera vertical angle (lags behind paddle)
};
const stringLength = 0.5;    // Longer tether - more lag
const stringStiffness = 6;   // Looser camera follow

const paddleAccel = 50;      // Very fast acceleration
const paddleMaxSpeed = 8;    // Double max speed
const paddleDrag = 0.7;      // Quick stops
const spaceBoost = 1.5;      // Space bar speed multiplier
const minPaddlePhi = Math.PI * 0.15;   // Can't go too close to poles
const maxPaddlePhi = Math.PI * 0.85;   // Can't go too close to poles

// Warp system - smooth high-speed travel to opposite side
const warpState = {
    active: false,
    startTheta: 0,
    targetTheta: 0,
    startPhi: 0,
    targetPhi: 0,
    progress: 0,        // 0 to 1
    duration: 0.5       // Total warp time in seconds
};

// Mouse sensitivity for paddle control
const mouseSensitivity = 0.002;

document.addEventListener('mousemove', (e) => {
    if (!controls.isLocked) return;
    if (warpState.active) return;

    // Mouse X controls theta (horizontal rotation)
    paddleState.theta -= e.movementX * mouseSensitivity;

    // Mouse Y controls phi (vertical angle)
    paddleState.phi += e.movementY * mouseSensitivity;

    // Wrap theta
    while (paddleState.theta > Math.PI) paddleState.theta -= Math.PI * 2;
    while (paddleState.theta < -Math.PI) paddleState.theta += Math.PI * 2;

    // Clamp phi
    paddleState.phi = Math.max(minPaddlePhi, Math.min(maxPaddlePhi, paddleState.phi));
});

document.addEventListener('keydown', (e) => {
    const key = e.code;
    if (key === 'KeyW' || key === 'ArrowUp') paddleKeys.up = true;
    if (key === 'KeyS' || key === 'ArrowDown') paddleKeys.down = true;
    if (key === 'KeyA' || key === 'ArrowLeft') paddleKeys.left = true;
    if (key === 'KeyD' || key === 'ArrowRight') paddleKeys.right = true;
    if (key === 'Space') paddleKeys.warp = true;
});

document.addEventListener('keyup', (e) => {
    const key = e.code;
    if (key === 'KeyW' || key === 'ArrowUp') paddleKeys.up = false;
    if (key === 'KeyS' || key === 'ArrowDown') paddleKeys.down = false;
    if (key === 'KeyA' || key === 'ArrowLeft') paddleKeys.left = false;
    if (key === 'KeyD' || key === 'ArrowRight') paddleKeys.right = false;
    if (key === 'Space') paddleKeys.warp = false;
});

let warpCooldown = 0;

// Easing function: fast start, slow end (exponential ease-out)
function easeOutExpo(t) {
    return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

// Easing function: slow start, fast middle, slow end
function easeInOutQuart(t) {
    return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

function updatePaddleControls(delta) {
    if (!controls.isLocked) return;

    // Warp cooldown
    if (warpCooldown > 0) warpCooldown -= delta;

    // Handle active warp animation
    if (warpState.active) {
        warpState.progress += delta / warpState.duration;

        if (warpState.progress >= 1) {
            // Warp complete
            warpState.active = false;
            warpState.progress = 1;
            paddleState.theta = warpState.targetTheta;
            paddleState.phi = warpState.targetPhi;
            // Snap camera to paddle on warp end
            cameraState.theta = paddleState.theta;
            cameraState.phi = paddleState.phi;
            paddleState.thetaSpeed = 0;
            paddleState.phiSpeed = 0;
            warpCooldown = 0.3;

            playWarpEnd();
            triggerShake(0.8);
        } else {
            // Interpolate both theta and phi using easing
            const easedProgress = easeInOutQuart(warpState.progress);
            paddleState.theta = warpState.startTheta + (warpState.targetTheta - warpState.startTheta) * easedProgress;
            paddleState.phi = warpState.startPhi + (warpState.targetPhi - warpState.startPhi) * easedProgress;
            // Camera follows during warp
            cameraState.theta = paddleState.theta;
            cameraState.phi = paddleState.phi;

            playWarpSound(warpState.progress);

            const warpIntensity = Math.sin(warpState.progress * Math.PI);
            triggerFlash(0.1 + warpIntensity * 0.5, COLORS.cyan);
            if (warpIntensity > 0.7) {
                triggerShake(warpIntensity * 0.3);
            }
        }
    } else {
        // Initiate warp to opposite side (Space key)
        if (paddleKeys.warp && warpCooldown <= 0 && !warpState.active) {
            warpState.active = true;
            warpState.startTheta = paddleState.theta;
            warpState.startPhi = paddleState.phi;
            warpState.targetTheta = paddleState.theta + Math.PI;
            warpState.targetPhi = Math.PI - paddleState.phi;
            warpState.targetPhi = Math.max(minPaddlePhi, Math.min(maxPaddlePhi, warpState.targetPhi));
            while (warpState.targetTheta > Math.PI) warpState.targetTheta -= Math.PI * 2;
            warpState.progress = 0;
            paddleState.thetaSpeed = 0;
            paddleState.phiSpeed = 0;

            playWarpStart();
            triggerShake(1.0);
            triggerFlash(0.3, COLORS.cyan);
        }

        // Normal movement - space bar boosts speed
        const accel = paddleKeys.warp ? paddleAccel * spaceBoost : paddleAccel;
        const maxSpd = paddleKeys.warp ? paddleMaxSpeed * spaceBoost : paddleMaxSpeed;

        if (paddleKeys.up) paddleState.phiSpeed -= accel * delta;
        if (paddleKeys.down) paddleState.phiSpeed += accel * delta;
        if (paddleKeys.left) paddleState.thetaSpeed += accel * delta;
        if (paddleKeys.right) paddleState.thetaSpeed -= accel * delta;

        // Apply drag (less drag when boosting)
        const drag = paddleKeys.warp ? 0.85 : paddleDrag;
        paddleState.thetaSpeed *= Math.pow(drag, delta * 60);
        paddleState.phiSpeed *= Math.pow(drag, delta * 60);

        // Clamp speeds
        paddleState.thetaSpeed = Math.max(-maxSpd, Math.min(maxSpd, paddleState.thetaSpeed));
        paddleState.phiSpeed = Math.max(-maxSpd, Math.min(maxSpd, paddleState.phiSpeed));

        // Update paddle position
        paddleState.theta += paddleState.thetaSpeed * delta;
        paddleState.phi += paddleState.phiSpeed * delta;

        // Wrap theta
        while (paddleState.theta > Math.PI) paddleState.theta -= Math.PI * 2;
        while (paddleState.theta < -Math.PI) paddleState.theta += Math.PI * 2;
    }

    // Clamp paddle phi
    paddleState.phi = Math.max(minPaddlePhi, Math.min(maxPaddlePhi, paddleState.phi));

    // CAMERA FOLLOWS PADDLE ON STRING
    // Calculate angle difference (handle wrap-around)
    let thetaDiff = paddleState.theta - cameraState.theta;
    while (thetaDiff > Math.PI) thetaDiff -= Math.PI * 2;
    while (thetaDiff < -Math.PI) thetaDiff += Math.PI * 2;

    let phiDiff = paddleState.phi - cameraState.phi;

    // Spring physics - camera accelerates toward paddle
    cameraState.theta += thetaDiff * stringStiffness * delta;
    cameraState.phi += phiDiff * stringStiffness * delta;

    // Wrap camera theta
    while (cameraState.theta > Math.PI) cameraState.theta -= Math.PI * 2;
    while (cameraState.theta < -Math.PI) cameraState.theta += Math.PI * 2;

    // Clamp camera phi
    cameraState.phi = Math.max(minPaddlePhi, Math.min(maxPaddlePhi, cameraState.phi));

    // Position CAMERA inside dome, close to wall
    const cameraRadius = ARENA.radius - 2;  // Right against the wall
    camera.position.x = Math.sin(cameraState.phi) * Math.cos(cameraState.theta) * cameraRadius;
    camera.position.y = Math.cos(cameraState.phi) * cameraRadius;
    camera.position.z = Math.sin(cameraState.phi) * Math.sin(cameraState.theta) * cameraRadius;

    // Camera looks toward center
    camera.lookAt(0, 0, 0);
}

// ============================================
// LIGHTING
// ============================================
const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
scene.add(ambientLight);

const centerLight = new THREE.PointLight(COLORS.cyan, 50, 60, 2);
centerLight.position.set(0, 0, 0);
scene.add(centerLight);

// ============================================
// ARENA
// ============================================
function createArena() {
    const group = new THREE.Group();

    // Main sphere - dark void
    const wallGeometry = new THREE.SphereGeometry(
        ARENA.radius,
        ARENA.segments,
        ARENA.segments / 2
    );

    const wallMaterial = new THREE.MeshStandardMaterial({
        color: 0x000511,
        side: THREE.BackSide,
        metalness: 0.95,
        roughness: 0.2,
        emissive: 0x000208,
        emissiveIntensity: 0.1
    });

    const walls = new THREE.Mesh(wallGeometry, wallMaterial);
    group.add(walls);

    // TRON GRID - bright neon latitude lines
    const latitudes = 12;
    for (let i = 1; i < latitudes; i++) {
        const phi = (i / latitudes) * Math.PI;
        const ringRadius = Math.sin(phi) * ARENA.radius;
        const ringY = Math.cos(phi) * ARENA.radius;

        // Thin bright ring
        const ringGeometry = new THREE.TorusGeometry(ringRadius, 0.03, 8, ARENA.segments);
        const ringMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 0.8
        });
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = ringY;
        group.add(ring);

        // Glow ring (larger, additive)
        const glowGeometry = new THREE.TorusGeometry(ringRadius, 0.08, 8, ARENA.segments);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0x00aaff,
            transparent: true,
            opacity: 0.3,
            blending: THREE.AdditiveBlending
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        glow.rotation.x = Math.PI / 2;
        glow.position.y = ringY;
        group.add(glow);
    }

    // TRON GRID - bright neon longitude lines
    const longitudes = 24;
    for (let i = 0; i < longitudes; i++) {
        const theta = (i / longitudes) * Math.PI * 2;
        const points = [];

        for (let j = 0; j <= 48; j++) {
            const phi = (j / 48) * Math.PI;
            points.push(new THREE.Vector3(
                Math.sin(phi) * Math.cos(theta) * ARENA.radius,
                Math.cos(phi) * ARENA.radius,
                Math.sin(phi) * Math.sin(theta) * ARENA.radius
            ));
        }

        const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
        const lineMaterial = new THREE.LineBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 0.6
        });
        const line = new THREE.Line(lineGeometry, lineMaterial);
        group.add(line);
    }

    // Equator ring - SUPER BRIGHT
    const equatorGeometry = new THREE.TorusGeometry(ARENA.radius, 0.15, 16, ARENA.segments);
    const equatorMaterial = new THREE.MeshBasicMaterial({
        color: 0x00ffff
    });
    const equator = new THREE.Mesh(equatorGeometry, equatorMaterial);
    equator.rotation.x = Math.PI / 2;
    group.add(equator);

    // Equator glow
    const equatorGlowGeometry = new THREE.TorusGeometry(ARENA.radius, 0.4, 16, ARENA.segments);
    const equatorGlowMaterial = new THREE.MeshBasicMaterial({
        color: 0x0088ff,
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending
    });
    const equatorGlow = new THREE.Mesh(equatorGlowGeometry, equatorGlowMaterial);
    equatorGlow.rotation.x = Math.PI / 2;
    group.add(equatorGlow);

    return group;
}

const arena = createArena();
scene.add(arena);

// Add some ambient lights around the arena (spherical arrangement)
for (let i = 0; i < 8; i++) {
    const theta = (i / 8) * Math.PI * 2;
    const phi = Math.PI / 2;  // On equator
    const r = ARENA.radius - 5;
    const light = new THREE.PointLight(COLORS.cyan, 40, 50, 2);
    light.position.set(
        Math.sin(phi) * Math.cos(theta) * r,
        Math.cos(phi) * r,
        Math.sin(phi) * Math.sin(theta) * r
    );
    scene.add(light);
}

// ============================================
// BALL
// ============================================
class Ball {
    constructor() {
        this.radius = 0.55;
        this.speed = 15;    // Quick starting pace
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.launched = false;

        // Create ball group
        this.mesh = new THREE.Group();

        // BRIGHT PIN OF LIGHT - tiny intense core

        // 1. Tiny blazing white core
        const coreGeom = new THREE.SphereGeometry(this.radius * 0.15, 16, 16);
        const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        this.core = new THREE.Mesh(coreGeom, coreMat);
        this.mesh.add(this.core);

        // 2. Tight glow sprite
        const glowTexture = this.createPinGlowTexture();
        this.glow = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: glowTexture,
                color: 0xffffff,
                transparent: true,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                depthTest: false
            })
        );
        this.glow.scale.set(this.radius * 4, this.radius * 4, 1);
        this.glow.renderOrder = 999;
        this.mesh.add(this.glow);

        // Intense point light
        this.light = new THREE.PointLight(0xffffff, 200, 50, 2);
        this.mesh.add(this.light);

        this.light2 = new THREE.PointLight(0x00ffff, 100, 30, 2);
        this.mesh.add(this.light2);

        // Comet tail particles
        this.particles = [];
        this.maxParticles = 80;
        this.particleGroup = new THREE.Group();

        // Pre-create particle meshes for pooling - use sprites for light particles
        this.particlePool = [];
        const particleTexture = this.createGlowTexture(0.5);
        for (let i = 0; i < this.maxParticles; i++) {
            const pMat = new THREE.SpriteMaterial({
                map: particleTexture,
                color: 0xffffaa,
                transparent: true,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            const pSprite = new THREE.Sprite(pMat);
            const size = 0.15 + Math.random() * 0.25;
            pSprite.scale.set(size, size, 1);
            pSprite.visible = false;
            this.particlePool.push({
                mesh: pSprite,
                velocity: new THREE.Vector3(),
                life: 0,
                maxLife: 1,
                active: false,
                baseSize: size
            });
            this.particleGroup.add(pSprite);
        }

        // Animation time tracker
        this.time = 0;
        this.emitTimer = 0;

        this.reset();
    }

    // Generate a radial gradient texture for glow effect
    createGlowTexture(falloff = 0.5) {
        const size = 256; // Higher res for sharper core
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        const gradient = ctx.createRadialGradient(
            size / 2, size / 2, 0,
            size / 2, size / 2, size / 2
        );

        // INTENSE center - neutron star density
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.05, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.1, 'rgba(255, 255, 255, 0.95)');
        gradient.addColorStop(falloff * 0.3, 'rgba(255, 255, 255, 0.7)');
        gradient.addColorStop(falloff * 0.5, 'rgba(255, 255, 255, 0.4)');
        gradient.addColorStop(falloff, 'rgba(255, 255, 255, 0.1)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, size, size);

        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;
        return texture;
    }

    // Bright pin of light - intense white center, fast falloff
    createPinGlowTexture() {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        const cx = size / 2;
        const cy = size / 2;

        // Tight intense glow
        const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, size / 2);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.05, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.1, 'rgba(255, 255, 255, 0.9)');
        gradient.addColorStop(0.2, 'rgba(200, 240, 255, 0.5)');
        gradient.addColorStop(0.4, 'rgba(100, 200, 255, 0.15)');
        gradient.addColorStop(0.7, 'rgba(0, 150, 255, 0.03)');
        gradient.addColorStop(1, 'rgba(0, 100, 255, 0)');

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, size, size);

        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;
        return texture;
    }

    addToScene(scene) {
        scene.add(this.mesh);
        scene.add(this.particleGroup);
    }

    reset() {
        this.launched = false;
        this.velocity.set(0, 0, 0);
        this.mesh.position.set(0, 0, -5);
        // Reset all particles
        this.particlePool.forEach(p => {
            p.active = false;
            p.mesh.visible = false;
        });
    }

    launch(direction) {
        if (this.launched) return;
        this.launched = true;
        this.velocity.copy(direction).normalize().multiplyScalar(this.speed);
    }

    increaseSpeed(amount = 0.15) {
        this.speed += amount;
        // Preserve direction, update magnitude
        if (this.launched && this.velocity.length() > 0) {
            this.velocity.normalize().multiplyScalar(this.speed);
        }
    }

    update(delta) {
        this.time += delta;

        // Animate glow effects regardless of launch state
        this.animateEffects(delta);

        // Update and emit particles
        this.updateParticles(delta);

        if (!this.launched) {
            // Follow camera direction when docked
            const dir = new THREE.Vector3(0, 0, -5);
            dir.applyQuaternion(camera.quaternion);
            this.mesh.position.copy(camera.position).add(dir);
            return;
        }

        // Emit particles while moving
        this.emitParticles(delta);

        // Move ball
        const movement = this.velocity.clone().multiplyScalar(delta);
        this.mesh.position.add(movement);

        // No gravity - ball floats in zero-G space

        // Pole caps - bounce ball back if it goes too high or low
        const poleCapHeight = ARENA.radius * 0.85;  // Invisible caps near poles
        if (this.mesh.position.y > poleCapHeight) {
            this.mesh.position.y = poleCapHeight;
            this.velocity.y = -Math.abs(this.velocity.y);  // Bounce down
            this.emitImpactBurst(8, 0x00ffff);
        } else if (this.mesh.position.y < -poleCapHeight) {
            this.mesh.position.y = -poleCapHeight;
            this.velocity.y = Math.abs(this.velocity.y);   // Bounce up
            this.emitImpactBurst(8, 0x00ffff);
        }

        // Sphere collision
        this.checkSphereCollision();
    }

    emitParticles(delta) {
        this.emitTimer += delta;
        const emitRate = 0.008; // Faster emit for denser tail

        while (this.emitTimer >= emitRate) {
            this.emitTimer -= emitRate;

            // Find inactive particle
            const particle = this.particlePool.find(p => !p.active);
            if (!particle) continue;

            // Activate particle at ball position with slight offset behind
            particle.active = true;
            particle.mesh.visible = true;

            // Spawn slightly behind the ball for comet effect
            const velDir = this.velocity.clone().normalize();
            const offset = velDir.multiplyScalar(-this.radius * 0.5);
            particle.mesh.position.copy(this.mesh.position).add(offset);

            // Comet tail - particles mostly stationary, slight drift outward
            const spread = 0.3;
            particle.velocity.set(
                (Math.random() - 0.5) * spread,
                (Math.random() - 0.5) * spread,
                (Math.random() - 0.5) * spread
            );

            // Longer life for comet tail
            particle.maxLife = 0.4 + Math.random() * 0.3;
            particle.life = particle.maxLife;

            // Varying sizes - bigger near ball, smaller at tail end
            particle.baseSize = 0.2 + Math.random() * 0.3;
            particle.mesh.scale.set(particle.baseSize, particle.baseSize, 1);

            // Comet colors - white/cyan gradient
            const colorChoice = Math.random();
            if (colorChoice < 0.3) {
                particle.mesh.material.color.setHex(0xffffff); // White core
            } else if (colorChoice < 0.7) {
                particle.mesh.material.color.setHex(0xaaffff); // Light cyan
            } else {
                particle.mesh.material.color.setHex(0x44ddff); // Deeper cyan
            }
        }
    }

    updateParticles(delta) {
        for (const particle of this.particlePool) {
            if (!particle.active) continue;

            // Update position
            particle.mesh.position.add(
                particle.velocity.clone().multiplyScalar(delta)
            );

            // Slow down
            particle.velocity.multiplyScalar(0.95);

            // Decrease life
            particle.life -= delta;

            // Update opacity based on life
            const lifeRatio = particle.life / particle.maxLife;
            particle.mesh.material.opacity = lifeRatio;

            // Scale down as it dies - use baseSize for sprites
            const scale = particle.baseSize * (0.5 + lifeRatio * 0.5);
            particle.mesh.scale.set(scale, scale, 1);

            // Deactivate if dead
            if (particle.life <= 0) {
                particle.active = false;
                particle.mesh.visible = false;
            }
        }
    }

    animateEffects(delta) {
        // Subtle glow pulse
        const pulse = 1 + Math.sin(this.time * 10) * 0.1;
        const glowScale = this.radius * 4 * pulse;
        this.glow.scale.set(glowScale, glowScale, 1);

        // Light flicker
        this.light.intensity = 180 + Math.sin(this.time * 20) * 40 + Math.random() * 20;
        this.light2.intensity = 80 + Math.sin(this.time * 15) * 30;
    }

    // Emit burst of particles on impact
    emitImpactBurst(count = 15, color = 0x00ffff) {
        for (let i = 0; i < count; i++) {
            const particle = this.particlePool.find(p => !p.active);
            if (!particle) break;

            particle.active = true;
            particle.mesh.visible = true;
            particle.mesh.position.copy(this.mesh.position);

            // Spherical burst
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;
            const speed = 4 + Math.random() * 6;

            particle.velocity.set(
                Math.sin(phi) * Math.cos(theta) * speed,
                Math.sin(phi) * Math.sin(theta) * speed,
                Math.cos(phi) * speed
            );

            particle.maxLife = 0.2 + Math.random() * 0.3;
            particle.life = particle.maxLife;
            particle.mesh.material.color.setHex(color);

            // Reset scale for impact bursts - larger for visibility
            particle.baseSize = 0.3 + Math.random() * 0.3;
            particle.mesh.scale.set(particle.baseSize, particle.baseSize, 1);
        }
    }

    checkSphereCollision() {
        const pos = this.mesh.position;
        const distFromCenter = pos.length();

        // Ball hitting wall = life lost (handled in checkBallLost)
        // Just return true if ball hit wall, don't bounce
        if (distFromCenter + this.radius > ARENA.radius) {
            return true; // Wall hit detected
        }
        return false;
    }

    getPosition() {
        return this.mesh.position;
    }
}

const ball = new Ball();
ball.addToScene(scene);

// ============================================
// PADDLE (curved against dome wall)
// ============================================
class Paddle {
    constructor() {
        this.arcWidth = 0.6;    // Width in radians on sphere
        this.arcHeight = 0.4;   // Height in radians on sphere
        this.paddleRadius = ARENA.radius - 15;  // Between camera (radius-5) and center
        this.segments = 12;

        // Create curved paddle that matches dome surface
        const geometry = new THREE.BufferGeometry();
        const vertices = [];
        const indices = [];
        const uvs = [];

        // Generate vertices on sphere surface
        for (let j = 0; j <= this.segments; j++) {
            for (let i = 0; i <= this.segments; i++) {
                // Local UV coordinates
                const u = i / this.segments;
                const v = j / this.segments;

                // Map to arc angles (will be offset by paddle position later)
                const localTheta = (u - 0.5) * this.arcWidth;
                const localPhi = (v - 0.5) * this.arcHeight;

                // Store as local coordinates - will transform in update()
                vertices.push(localTheta, localPhi, this.paddleRadius);
                uvs.push(u, v);
            }
        }

        // Generate indices
        for (let j = 0; j < this.segments; j++) {
            for (let i = 0; i < this.segments; i++) {
                const a = j * (this.segments + 1) + i;
                const b = a + 1;
                const c = a + (this.segments + 1);
                const d = c + 1;

                indices.push(a, b, c);
                indices.push(b, d, c);
            }
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geometry.setIndex(indices);

        // Store original vertices for transformation
        this.baseVertices = new Float32Array(vertices);

        // Clear glass with cyan tint - lets light through
        const material = new THREE.MeshPhysicalMaterial({
            color: 0x88ffff,
            metalness: 0.0,
            roughness: 0.0,
            transmission: 0.95,
            thickness: 0.1,
            ior: 1.1,
            transparent: true,
            opacity: 0.15,
            side: THREE.DoubleSide,
            emissive: 0x003344,
            emissiveIntensity: 0.2,
            depthWrite: false
        });

        this.mesh = new THREE.Mesh(geometry, material);

        // NEON GLOW EDGE - bright cyan, Tron style
        const edgeMaterial = new THREE.LineBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 1.0,
            linewidth: 2
        });

        // Inner glow edge (slightly larger, more transparent)
        this.glowEdgeMaterial = new THREE.LineBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending
        });

        // Create edge loop manually
        const edgePoints = [];
        // Top edge
        for (let i = 0; i <= this.segments; i++) {
            edgePoints.push(new THREE.Vector3(
                (i / this.segments - 0.5) * this.arcWidth,
                0.5 * this.arcHeight,
                0
            ));
        }
        // Right edge
        for (let j = this.segments; j >= 0; j--) {
            edgePoints.push(new THREE.Vector3(
                0.5 * this.arcWidth,
                (j / this.segments - 0.5) * this.arcHeight,
                0
            ));
        }
        // Bottom edge
        for (let i = this.segments; i >= 0; i--) {
            edgePoints.push(new THREE.Vector3(
                (i / this.segments - 0.5) * this.arcWidth,
                -0.5 * this.arcHeight,
                0
            ));
        }
        // Left edge
        for (let j = 0; j <= this.segments; j++) {
            edgePoints.push(new THREE.Vector3(
                -0.5 * this.arcWidth,
                (j / this.segments - 0.5) * this.arcHeight,
                0
            ));
        }

        const edgeGeometry = new THREE.BufferGeometry().setFromPoints(edgePoints);
        this.edge = new THREE.Line(edgeGeometry, edgeMaterial);
        this.edgeBaseVertices = new Float32Array(edgeGeometry.attributes.position.array);

        // Outer glow edge (additive, larger)
        this.glowEdge = new THREE.Line(edgeGeometry.clone(), this.glowEdgeMaterial);
        this.glowEdgeBaseVertices = new Float32Array(edgeGeometry.attributes.position.array);

        // Paddle point light - neon glow
        this.paddleLight = new THREE.PointLight(0x00ffff, 30, 15, 2);

        this.speedLines = []; // Removed - relying on glow and lean for speed feel
    }

    addToScene(scene) {
        scene.add(this.mesh);
        scene.add(this.edge);
        scene.add(this.glowEdge);
        scene.add(this.paddleLight);
    }

    update(delta = 0.016) {
        // Position paddle at paddleState position (ahead of camera)
        const centerTheta = paddleState.theta;
        const centerPhi = paddleState.phi;

        // Calculate speed for effects
        const speed = Math.sqrt(paddleState.thetaSpeed ** 2 + paddleState.phiSpeed ** 2);
        const speedNormalized = Math.min(speed / paddleMaxSpeed, 1);

        // LEAN - exaggerated tilt based on movement direction
        // Horizontal movement = roll tilt, Vertical movement = pitch tilt
        const leanAmount = 0.4;  // Max lean in radians (~23 degrees)
        const horizontalLean = (paddleState.thetaSpeed / paddleMaxSpeed) * leanAmount;
        const verticalLean = (paddleState.phiSpeed / paddleMaxSpeed) * leanAmount;

        // Space bar adds forward lean boost
        const spaceLean = paddleKeys.warp ? 0.3 : 0;

        // Smooth the lean
        this.currentHLean = this.currentHLean || 0;
        this.currentVLean = this.currentVLean || 0;
        this.currentSLean = this.currentSLean || 0;
        this.currentHLean += (horizontalLean - this.currentHLean) * 10 * delta;
        this.currentVLean += (verticalLean - this.currentVLean) * 10 * delta;
        this.currentSLean += (spaceLean - this.currentSLean) * 15 * delta;

        // Edge glow intensifies with speed - TRON cyan to white
        this.edge.material.opacity = 0.8 + speedNormalized * 0.2;
        this.edge.material.color.setHex(speedNormalized > 0.6 ? 0xffffff : 0x00ffff);

        // Transform mesh vertices to world position on sphere WITH LEAN
        const positions = this.mesh.geometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
            const localTheta = this.baseVertices[i * 3];
            const localPhi = this.baseVertices[i * 3 + 1];

            // Apply lean: offset based on local position
            // Horizontal lean tilts left/right edges differently
            // Vertical lean tilts top/bottom edges differently
            // Space lean pushes top forward
            const leanTheta = localTheta * (1 + Math.abs(this.currentHLean) * 0.5);
            const leanPhi = localPhi + (localPhi * this.currentVLean * 2) + (localPhi * this.currentSLean * 2);

            // Radius varies with lean to create tilt effect
            const leanRadius = this.paddleRadius + (localTheta * this.currentHLean * 8) + (localPhi * this.currentSLean * 5);

            const worldTheta = centerTheta + leanTheta;
            const worldPhi = centerPhi + leanPhi;

            // Spherical to Cartesian
            const x = Math.sin(worldPhi) * Math.cos(worldTheta) * leanRadius;
            const y = Math.cos(worldPhi) * leanRadius;
            const z = Math.sin(worldPhi) * Math.sin(worldTheta) * leanRadius;

            positions.setXYZ(i, x, y, z);
        }
        positions.needsUpdate = true;
        this.mesh.geometry.computeVertexNormals();

        // Transform edge vertices WITH LEAN
        const edgePositions = this.edge.geometry.attributes.position;
        for (let i = 0; i < edgePositions.count; i++) {
            const localTheta = this.edgeBaseVertices[i * 3];
            const localPhi = this.edgeBaseVertices[i * 3 + 1];

            const leanTheta = localTheta * (1 + Math.abs(this.currentHLean) * 0.5);
            const leanPhi = localPhi + (localPhi * this.currentVLean * 2) + (localPhi * this.currentSLean * 2);
            const leanRadius = this.paddleRadius + 0.05 + (localTheta * this.currentHLean * 8) + (localPhi * this.currentSLean * 5);

            const worldTheta = centerTheta + leanTheta;
            const worldPhi = centerPhi + leanPhi;

            const x = Math.sin(worldPhi) * Math.cos(worldTheta) * leanRadius;
            const y = Math.cos(worldPhi) * leanRadius;
            const z = Math.sin(worldPhi) * Math.sin(worldTheta) * leanRadius;

            edgePositions.setXYZ(i, x, y, z);

            // Also update glow edge (slightly offset outward)
            const glowRadius = leanRadius + 0.1;
            const gx = Math.sin(worldPhi) * Math.cos(worldTheta) * glowRadius;
            const gy = Math.cos(worldPhi) * glowRadius;
            const gz = Math.sin(worldPhi) * Math.sin(worldTheta) * glowRadius;
            this.glowEdge.geometry.attributes.position.setXYZ(i, gx, gy, gz);
        }
        edgePositions.needsUpdate = true;
        this.glowEdge.geometry.attributes.position.needsUpdate = true;

        // Position paddle light at center of paddle
        const lightX = Math.sin(centerPhi) * Math.cos(centerTheta) * this.paddleRadius;
        const lightY = Math.cos(centerPhi) * this.paddleRadius;
        const lightZ = Math.sin(centerPhi) * Math.sin(centerTheta) * this.paddleRadius;
        this.paddleLight.position.set(lightX, lightY, lightZ);

        // Pulse the light and edges with speed
        const pulse = 1 + Math.sin(Date.now() * 0.01) * 0.2;
        this.paddleLight.intensity = 30 + speedNormalized * 50 * pulse;
        this.edge.material.opacity = 0.8 + speedNormalized * 0.2;
        this.glowEdge.material.opacity = 0.4 + speedNormalized * 0.4;
    }

    checkCollision(ball) {
        if (!ball.launched) return false;

        const ballPos = ball.getPosition();

        // Get ball position in spherical coordinates
        const ballDist = ballPos.length();
        const ballTheta = Math.atan2(ballPos.z, ballPos.x);
        const ballPhi = Math.acos(Math.max(-1, Math.min(1, ballPos.y / ballDist)));

        // Check if ball is near the paddle radius
        if (Math.abs(ballDist - this.paddleRadius) > ball.radius + 1) {
            return false; // Ball not at paddle depth
        }

        // Check if ball is within paddle arc
        let thetaDiff = ballTheta - paddleState.theta;
        while (thetaDiff > Math.PI) thetaDiff -= Math.PI * 2;
        while (thetaDiff < -Math.PI) thetaDiff += Math.PI * 2;

        const phiDiff = ballPhi - paddleState.phi;

        const halfWidth = this.arcWidth / 2;
        const halfHeight = this.arcHeight / 2;

        if (Math.abs(thetaDiff) < halfWidth + ball.radius / this.paddleRadius &&
            Math.abs(phiDiff) < halfHeight + ball.radius / this.paddleRadius) {

            // Get paddle center position in world space
            const paddleCenter = new THREE.Vector3(
                Math.sin(paddleState.phi) * Math.cos(paddleState.theta) * this.paddleRadius,
                Math.cos(paddleState.phi) * this.paddleRadius,
                Math.sin(paddleState.phi) * Math.sin(paddleState.theta) * this.paddleRadius
            );

            // Normal points toward center (ball coming from center hits paddle)
            const normal = paddleCenter.clone().normalize();

            // Check if ball is moving toward paddle (away from center)
            if (ball.velocity.dot(normal) > 0) {
                // Reflect ball
                ball.velocity.reflect(normal);

                // Add spin based on where ball hit paddle
                const spinFactor = 3;
                const tangentTheta = new THREE.Vector3(
                    -Math.sin(paddleState.theta),
                    0,
                    Math.cos(paddleState.theta)
                );
                const tangentPhi = new THREE.Vector3(
                    Math.cos(paddleState.phi) * Math.cos(paddleState.theta),
                    -Math.sin(paddleState.phi),
                    Math.cos(paddleState.phi) * Math.sin(paddleState.theta)
                );

                ball.velocity.add(tangentTheta.multiplyScalar(thetaDiff * spinFactor));
                ball.velocity.add(tangentPhi.multiplyScalar(phiDiff * spinFactor));

                // Normalize to maintain speed
                ball.velocity.normalize().multiplyScalar(ball.speed);

                // Slight speed increase
                ball.speed = Math.min(ball.speed * 1.02, 15);

                // Push ball back toward center
                ballPos.add(normal.clone().negate().multiplyScalar(ball.radius + 0.3));

                return true;
            }
        }

        return false;
    }
}

const paddle = new Paddle();
paddle.addToScene(scene);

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
    constructor(x, y, z, type = 'STANDARD') {
        // Bricks now float in center - use direct x,y,z coordinates
        this.x = x;
        this.y = y;
        this.z = z;
        this.type = type;
        this.typeData = BRICK_TYPES[type];
        this.hits = this.typeData.hits;
        this.alive = true;
        this.phaseTimer = Math.random() * Math.PI * 2;
        this.visible = true;

        // Brick dimensions
        this.width = 3;
        this.brickHeight = 3;
        this.depth = 3;

        // Create mesh - cube bricks floating in space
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

        // Position floating in center
        this.mesh.position.set(x, y, z);

        // Random initial rotation for variety
        this.rotationSpeed = {
            x: (Math.random() - 0.5) * 0.5,
            y: (Math.random() - 0.5) * 0.5,
            z: (Math.random() - 0.5) * 0.5
        };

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

    addToScene(scene) {
        scene.add(this.mesh);
    }

    removeFromScene(scene) {
        scene.remove(this.mesh);
        this.mesh.geometry.dispose();
        this.mesh.material.dispose();
        if (this.edge) {
            this.edge.geometry.dispose();
            this.edge.material.dispose();
        }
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

        // Slow rotation for floating effect
        this.mesh.rotation.x += this.rotationSpeed.x * delta;
        this.mesh.rotation.y += this.rotationSpeed.y * delta;
        this.mesh.rotation.z += this.rotationSpeed.z * delta;

        // Subtle bobbing
        const bobOffset = Math.sin(elapsed * 1.5 + this.x + this.z) * 0.1;
        this.mesh.position.y = this.y + bobOffset;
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

// ============================================
// BRICK MANAGEMENT
// ============================================
let bricks = [];

function createLevelBricks(levelNum) {
    // Clear existing bricks
    bricks.forEach(b => b.removeFromScene(scene));
    bricks = [];

    // Bricks now float in center - use x,y,z coordinates
    // Keep bricks within safe radius so player has time to react
    const maxBrickRadius = 8;

    const layouts = [
        // Level 1: Simple cube of bricks in center
        () => {
            const spacing = 4;
            for (let x = -1; x <= 1; x++) {
                for (let z = -1; z <= 1; z++) {
                    if (x === 0 && z === 0) continue; // Leave center empty
                    const brick = new Brick(x * spacing, 0, z * spacing, 'STANDARD');
                    brick.addToScene(scene);
                    bricks.push(brick);
                }
            }
        },
        // Level 2: Two layers with armored
        () => {
            const spacing = 4;
            for (let y = -1; y <= 1; y += 2) {
                for (let x = -1; x <= 1; x++) {
                    for (let z = -1; z <= 1; z++) {
                        if (x === 0 && z === 0) continue;
                        const type = (x + z) % 2 === 0 ? 'ARMORED' : 'STANDARD';
                        const brick = new Brick(x * spacing, y * spacing * 0.7, z * spacing, type);
                        brick.addToScene(scene);
                        bricks.push(brick);
                    }
                }
            }
        },
        // Level 3: Volatile chain reaction cluster
        () => {
            const spacing = 3.5;
            // Core of volatile bricks
            for (let i = 0; i < 4; i++) {
                const angle = (i / 4) * Math.PI * 2;
                const brick = new Brick(
                    Math.cos(angle) * 2,
                    0,
                    Math.sin(angle) * 2,
                    'VOLATILE'
                );
                brick.addToScene(scene);
                bricks.push(brick);
            }
            // Outer ring of standard bricks
            for (let i = 0; i < 8; i++) {
                const angle = (i / 8) * Math.PI * 2;
                const brick = new Brick(
                    Math.cos(angle) * spacing * 1.5,
                    (i % 2 - 0.5) * 3,
                    Math.sin(angle) * spacing * 1.5,
                    'STANDARD'
                );
                brick.addToScene(scene);
                bricks.push(brick);
            }
        },
        // Level 4: Phasing bricks maze
        () => {
            const spacing = 4;
            // Scattered phasing and standard bricks
            const positions = [
                [0, 2, 0], [0, -2, 0],
                [spacing, 0, 0], [-spacing, 0, 0],
                [0, 0, spacing], [0, 0, -spacing],
                [spacing*0.7, spacing*0.7, spacing*0.7],
                [-spacing*0.7, spacing*0.7, -spacing*0.7],
                [spacing*0.7, -spacing*0.7, -spacing*0.7],
                [-spacing*0.7, -spacing*0.7, spacing*0.7]
            ];
            positions.forEach((pos, i) => {
                const type = i % 2 === 0 ? 'PHASING' : (i % 3 === 0 ? 'ARMORED' : 'STANDARD');
                const brick = new Brick(pos[0], pos[1], pos[2], type);
                brick.addToScene(scene);
                bricks.push(brick);
            });
        },
        // Level 5: The gauntlet - dense sphere of all types
        () => {
            const spacing = 3;
            // Inner core
            const types = ['STANDARD', 'ARMORED', 'VOLATILE', 'PHASING'];
            let typeIndex = 0;

            // Center vertical stack
            for (let y = -1; y <= 1; y++) {
                const brick = new Brick(0, y * spacing, 0, types[typeIndex++ % types.length]);
                brick.addToScene(scene);
                bricks.push(brick);
            }

            // Two rings around center
            for (let ring = 0; ring < 2; ring++) {
                const radius = (ring + 1) * spacing;
                const count = 6 + ring * 2;
                for (let i = 0; i < count; i++) {
                    const angle = (i / count) * Math.PI * 2;
                    const y = (i % 3 - 1) * 2;
                    const brick = new Brick(
                        Math.cos(angle) * radius,
                        y,
                        Math.sin(angle) * radius,
                        types[typeIndex++ % types.length]
                    );
                    brick.addToScene(scene);
                    bricks.push(brick);
                }
            }
        }
    ];

    const layoutIndex = Math.min(levelNum - 1, layouts.length - 1);
    layouts[layoutIndex]();
}

// Initialize level 1
createLevelBricks(1);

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
        this.maxParticles = 300; // Reduced from 500 for better performance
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

// ============================================
// AMBIENT PARTICLES
// ============================================
function spawnAmbientParticle() {
    if (gameState !== 'playing') return;

    const particle = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 4, 4),
        new THREE.MeshBasicMaterial({
            color: COLORS.cyan,
            transparent: true,
            opacity: 0.3
        })
    );

    // Spawn on sphere surface and drift inward
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const startRadius = ARENA.radius * 0.95;
    particle.position.set(
        Math.sin(phi) * Math.cos(theta) * startRadius,
        Math.cos(phi) * startRadius,
        Math.sin(phi) * Math.sin(theta) * startRadius
    );

    scene.add(particle);

    const drift = () => {
        // Drift toward center
        particle.position.multiplyScalar(0.997);
        particle.material.opacity -= 0.001;

        const dist = particle.position.length();
        if (dist < 3 || particle.material.opacity <= 0) {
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
let ambientParticleInterval = setInterval(spawnAmbientParticle, 200);

// ============================================
// ANIMATION LOOP
// ============================================
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    const elapsed = clock.getElapsedTime();

    // Always update flight controls
    updatePaddleControls(delta);

    if (gameState === 'playing') {
        paddle.update(delta);
        ball.update(delta);

        // Check paddle collision
        if (paddle.checkCollision(ball)) {
            playPaddleHit();
            triggerFlash(0.3, COLORS.cyan);
            triggerShake(0.5);
            ball.emitImpactBurst(20, 0x00ffff);
            particleSystem.spawn(ball.getPosition(), COLORS.cyan, 10);
        }

        // Check ball lost
        if (checkBallLost()) {
            loseLife();
        }

        // Update and check brick collisions
        bricks.forEach(brick => {
            if (!brick.alive) return; // Early return for dead bricks
            brick.update(delta, elapsed);
            if (brick.checkCollision(ball)) {
                const destroyed = brick.hit();
                // Ball emits particles on brick impact
                ball.emitImpactBurst(12, brick.typeData.color);

                if (destroyed) {
                    score += brick.typeData.points;
                    updateHUD();

                    // Ball speeds up with each brick destroyed
                    ball.increaseSpeed(0.15);

                    // Spawn particles and screen effects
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
                } else {
                    // Small particle burst on brick hit (not destroyed)
                    playBrickHit();
                    particleSystem.spawn(brick.mesh.position, brick.typeData.color, 5);
                }
            }
        });

        // Check level complete
        if (checkLevelComplete()) {
            nextLevel();
        }

        // Update particles
        particleSystem.update(delta);

        // Update screen effects
        updateScreenEffects(delta);
    }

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
