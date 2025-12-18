# SHATTER - First-Person Breakout

## Vision

A breakout game that puts you *inside* the arena. You stand at the center of a cylindrical colosseum, bricks embedded in the walls around you 360°. The ball ricochets through 3D space. Your paddle is a shield that follows your gaze. It's breakout reimagined as a survival experience - the action comes TO you.

---

## 1. The Arena

### Spatial Design
- **Shape:** Cylindrical arena, player at center
- **Perspective:** First-person camera, locked position, free mouse look
- **Dimensions:** ~50 units radius, ~30 units tall
- **Walls:** Bricks embedded in the curved surface
- **Floor:** Energy grid/platform beneath player
- **Ceiling:** Open void with stars/particles

### The Player's Space
- Player cannot move - they are the anchor point
- A spherical "core" surrounds the player (~5 unit radius)
- If ball penetrates this core from behind, life is lost
- The paddle protects the front hemisphere

---

## 2. Visual Identity

### Aesthetic: Digital Colosseum
Ancient gladiatorial energy meets cyberspace. Dark void punctuated by aggressive neon. A trial by light.

### Color Palette
| Role | Color | Hex |
|------|-------|-----|
| Void/Background | Near-black | `#050508` |
| Arena walls | Dark metallic | `#1a1a2e` |
| Wall edges | Cyan accent | `#00ffff` |
| Brick: Standard | Hot magenta | `#ff0066` |
| Brick: Armored | Electric blue | `#0099ff` |
| Brick: Volatile | Warning orange | `#ff6600` |
| Brick: Phasing | Toxic green | `#00ff88` |
| Brick: Anchor | Chrome | `#444455` |
| Paddle | White + cyan glow | `#ffffff` / `#00ffff` |
| Ball | Blazing white-yellow | `#ffffcc` |

### Atmospheric Effects
- Volumetric fog for depth
- God rays pierce through gaps as bricks clear
- Arena walls pulse subtly with energy
- Stars/particles drift in the void above
- Dynamic lighting from explosions

### Ball Presence
- Distant: Small glowing dot
- Close: Fills vision, motion blur intensifies
- Passing by: Whoosh distortion, screen edge flare
- Paddle hit: Shield ripples, flash effect

### Destruction Effects
- Bricks shatter into 3D fragments
- Fragments rain down with physics
- Explosions cast dynamic light
- Chain reactions create light cascades
- Cleared sections reveal light from "outside"

---

## 3. Controls

### Input
- **Mouse movement:** Look around (standard FPS controls)
- **Mouse click:** Launch ball when docked

### Paddle Behavior
- Paddle is a curved shield arc
- Always positioned in front of player's view direction
- Where you look = where your defense is
- No separate paddle control - view IS defense

### Design Philosophy
Gameplay is purely awareness and positioning. Constantly scanning, tracking, predicting, intercepting. Meditative until frantic.

---

## 4. Core Mechanics

### Ball Physics
- 3D reflections off all surfaces
- Slight speed increase after each paddle hit
- Subtle attraction toward nearest brick cluster (keeps it playable)
- Zero gravity environment

### Lives System
- 3 lives total
- Life lost when ball hits core behind player
- On life lost: Screen flash red, alarm, brief slow-motion
- Ball respawns docked to paddle

### Skill Progression
- **Early:** Track slow ball, hit obvious bricks
- **Mid:** Faster ball, whipping view around quickly
- **Late:** Predicting ricochets, strategic wall angles, 3D pool

---

## 5. Brick System

### Brick Types

| Type | Color | Hits | Behavior |
|------|-------|------|----------|
| Standard | Magenta | 1 | Static, basic target |
| Armored | Blue | 2 | Cracks on first hit, breaks on second |
| Volatile | Orange | 1 | Explodes on hit, destroys adjacent bricks |
| Phasing | Green | 1 | Flickers in/out, only hittable when solid |
| Anchor | Chrome | ∞ | Indestructible, structural obstacle |

### Brick Arrangement
- Bricks embedded in cylindrical wall
- Arranged in rings and patterns
- Each level has unique "mural" layout
- Patterns range from sparse/strategic to dense/overwhelming

---

## 6. Level Design

### Level 1: "AWAKENING"
- Simple ring of standard bricks
- Tutorial pacing
- Learn to track ball in 3D space
- Ball speed: Slow

### Level 2: "FORTRESS"
- Armored bricks introduced
- Dense defensive pattern
- Requires patience and precision
- Ball speed: Medium

### Level 3: "CHAIN REACTION"
- Volatile bricks scattered among standards
- Strategic hits trigger cascading explosions
- Spectacle level - fireworks of destruction
- Ball speed: Medium

### Level 4: "GHOST PROTOCOL"
- Phasing bricks dominate
- Wall flickers and shifts
- Timing-based gameplay
- Ball speed: Medium-fast

### Level 5: "THE CORE"
- All brick types combined
- Anchor bricks create maze-like structure
- Volatile bricks hidden inside clusters
- Ultimate test of all skills
- Ball speed: Fast

### Level Transitions
- Brief pause between levels
- Arena "reconstructs" - bricks materialize from particles
- Watch next challenge build itself around you

---

## 7. Audio Design

### Spatial Audio
All sounds 3D-positioned. Player can hear ball location even when not looking. Creates awareness through audio.

### Sound Effects

| Event | Sound Design |
|-------|--------------|
| Paddle hit | Deep "THWOM" - chest-thumping bass |
| Wall bounce | Metallic ping with reverb |
| Standard brick | Crystalline shatter |
| Armored crack | Heavy crunch |
| Armored break | Delayed double-shatter |
| Volatile explode | Bass explosion + debris cascade |
| Phasing brick | Glitchy digital disintegration |
| Ball whoosh | Doppler effect on close passes |
| Life lost | Deep alarm drone, muffled audio |
| Level complete | Ascending tone, arena exhale |

### Music
Ambient synthwave drone. Builds intensity as fewer bricks remain. Pulsing, breathing. Atmospheric, not distracting.

---

## 8. Screen Effects

| Trigger | Effect |
|---------|--------|
| Hard impacts | Chromatic aberration |
| Ball incoming fast | Radial blur toward center |
| Any impact | Screen shake (scaled to intensity) |
| Paddle contact | Brief white vignette flash |
| Life lost | 0.5s slow-motion |
| Volatile explosion | Screen flash + heavy shake |

---

## 9. Technical Architecture

### Technology
- **Three.js** for WebGL 3D rendering
- **Single HTML file** with embedded JS for portability
- **Web Audio API** for spatial sound

### Core Classes

```
Game
├── state: 'title' | 'playing' | 'paused' | 'gameover' | 'victory'
├── scene, camera, renderer (Three.js)
├── score, lives, level
├── update(delta)
├── render()

Arena
├── geometry: CylinderGeometry
├── wallMaterial
├── buildWalls()

Paddle
├── mesh: curved plane
├── followCamera() - positions in front of view
├── checkCollision(ball)

Ball
├── mesh: SphereGeometry
├── velocity: Vector3
├── trail: array of positions
├── update() - physics
├── checkWallCollision()
├── checkBrickCollision()

Brick
├── mesh: BoxGeometry embedded in cylinder surface
├── type, hits, maxHits
├── position on cylinder (angle, height)
├── hit() - damage/destroy
├── phase() - for phasing type

ParticleSystem
├── particles: array
├── spawn(position, color, count)
├── update()

AudioManager
├── context: AudioContext
├── listener: AudioListener (positioned at camera)
├── playSound(name, position)

Level
├── layouts: array of brick configurations
├── load(levelNum)
├── isComplete()
```

### Coordinate System
- Y-up
- Player at origin (0, 0, 0)
- Bricks positioned on cylinder surface using (angle, height)
- Ball moves in full 3D space

### Collision Detection
- Ball vs Paddle: Sphere-to-curved-plane
- Ball vs Bricks: Sphere-to-box (transformed to cylinder surface)
- Ball vs Wall: Sphere-to-cylinder-interior
- Ball vs Core: Sphere-to-sphere (behind player check)

---

## 10. Performance Targets

- 60fps on mid-range hardware
- Limit active particles to 500
- Use instanced rendering for bricks
- LOD for distant effects if needed

---

## Summary

SHATTER takes the familiar breakout formula and literally flips the perspective. Instead of looking down at a 2D playfield, you're standing inside a 3D arena, defending yourself with a shield of light while chaos ricochets around you.

The game is visually striking (neon geometry in void space), mechanically intuitive (look = aim), and progressively intense (5 levels building on each other). Every system reinforces the core fantasy: you are at the center of beautiful destruction.

Scope is intentional: 5 levels, 5 brick types, focused mechanics. Small enough to polish, ambitious enough to impress.
