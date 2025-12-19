// ============================================
// AUDIO - Sound Effects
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

// Soft, ethereal tone with gentle attack
function playTone(frequency, duration, type = 'sine', volume = 0.3, pan = 0) {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();
    const panner = audioCtx.createStereoPanner();

    osc.type = 'sine'; // Always sine for softness
    osc.frequency.setValueAtTime(frequency, t);

    filter.type = 'lowpass';
    filter.frequency.value = Math.min(frequency * 3, 2000);
    filter.Q.value = 0.5;

    // Gentle attack, smooth decay
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume * 0.5, t + 0.02);
    gain.gain.linearRampToValueAtTime(volume * 0.4, t + duration * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), t);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(panner);
    panner.connect(audioCtx.destination);

    osc.start(t);
    osc.stop(t + duration + 0.1);
}

// Soft filtered noise - more like a breath than static
function playNoise(duration, volume = 0.2, filterFreq = 1000) {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;

    const bufferSize = audioCtx.sampleRate * duration;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const lpFilter = audioCtx.createBiquadFilter();
    lpFilter.type = 'lowpass';
    lpFilter.frequency.setValueAtTime(filterFreq, t);
    lpFilter.Q.value = 0.3;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume * 0.3, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    noise.connect(lpFilter);
    lpFilter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start(t);
}

// Sound effects - all softened for cosmic atmosphere
function playPaddleHit() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    // Soft thud with gentle high shimmer
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.15);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.15, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t); osc.stop(t + 0.25);

    // Shimmer
    const shimmer = audioCtx.createOscillator();
    const shimGain = audioCtx.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.value = 800;
    shimGain.gain.setValueAtTime(0, t);
    shimGain.gain.linearRampToValueAtTime(0.03, t + 0.02);
    shimGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    shimmer.connect(shimGain); shimGain.connect(audioCtx.destination);
    shimmer.start(t); shimmer.stop(t + 0.15);
}

function playBrickHit() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    // Soft crystalline ping
    const freq = 400 + Math.random() * 200;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.08, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t); osc.stop(t + 0.2);
}

function playBrickDestroy() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    // Soft dissolve - descending shimmer
    [600, 500, 400].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const delay = i * 0.04;
        gain.gain.setValueAtTime(0, t + delay);
        gain.gain.linearRampToValueAtTime(0.06, t + delay + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.25);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(t + delay); osc.stop(t + delay + 0.3);
    });
}

function playExplosion() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    // Deep, soft boom - felt more than heard
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(60, t);
    osc.frequency.exponentialRampToValueAtTime(25, t + 0.4);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.2, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t); osc.stop(t + 0.55);

    // Soft shimmer scatter
    for (let i = 0; i < 4; i++) {
        const shim = audioCtx.createOscillator();
        const shimGain = audioCtx.createGain();
        shim.type = 'sine';
        shim.frequency.value = 300 + Math.random() * 400;
        const delay = i * 0.05;
        shimGain.gain.setValueAtTime(0, t + delay);
        shimGain.gain.linearRampToValueAtTime(0.04, t + delay + 0.02);
        shimGain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.2);
        shim.connect(shimGain); shimGain.connect(audioCtx.destination);
        shim.start(t + delay); shim.stop(t + delay + 0.25);
    }
}

function playWallBounce(pan) {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    // Subtle ping
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const panner = audioCtx.createStereoPanner();
    osc.type = 'sine';
    osc.frequency.value = 600;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.04, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    panner.pan.value = pan || 0;
    osc.connect(gain); gain.connect(panner); panner.connect(audioCtx.destination);
    osc.start(t); osc.stop(t + 0.12);
}

function playBallLost() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    // Sad, fading descent
    [180, 140, 100].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const delay = i * 0.15;
        gain.gain.setValueAtTime(0, t + delay);
        gain.gain.linearRampToValueAtTime(0.12, t + delay + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.4);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(t + delay); osc.stop(t + delay + 0.45);
    });
}

function playLevelComplete() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    // Ascending ethereal chime
    const notes = [400, 500, 600, 800, 1000];
    notes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const delay = i * 0.12;
        gain.gain.setValueAtTime(0, t + delay);
        gain.gain.linearRampToValueAtTime(0.1, t + delay + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.5);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(t + delay); osc.stop(t + delay + 0.55);
    });
}

function playGameOver() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    // Gentle descending sigh
    const notes = [350, 300, 250, 200, 150];
    notes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const delay = i * 0.18;
        gain.gain.setValueAtTime(0, t + delay);
        gain.gain.linearRampToValueAtTime(0.08, t + delay + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.5);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(t + delay); osc.stop(t + delay + 0.55);
    });
}

// Warp sound - soft, ethereal whoosh
function playWarpSound(progress) {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;

    const sweepCurve = Math.sin(progress * Math.PI);
    const baseFreq = 100 + sweepCurve * 300;

    // Soft sine sweep
    const osc1 = audioCtx.createOscillator();
    const gain1 = audioCtx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(baseFreq, t);
    osc1.frequency.linearRampToValueAtTime(baseFreq * 1.2, t + 0.08);
    gain1.gain.setValueAtTime(0, t);
    gain1.gain.linearRampToValueAtTime(0.06 * sweepCurve, t + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc1.connect(gain1);
    gain1.connect(audioCtx.destination);
    osc1.start(t);
    osc1.stop(t + 0.12);

    // Gentle shimmer
    const osc2 = audioCtx.createOscillator();
    const gain2 = audioCtx.createGain();
    osc2.type = 'sine';
    osc2.frequency.value = 400 + sweepCurve * 400;
    gain2.gain.setValueAtTime(0, t);
    gain2.gain.linearRampToValueAtTime(0.02 * sweepCurve, t + 0.01);
    gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc2.connect(gain2);
    gain2.connect(audioCtx.destination);
    osc2.start(t);
    osc2.stop(t + 0.08);
}

function playWarpStart() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    // Soft gathering energy
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(80, t);
    osc.frequency.linearRampToValueAtTime(150, t + 0.2);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.12, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t); osc.stop(t + 0.3);
}

function playWarpEnd() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    // Gentle arrival - descending tones
    [500, 350, 200].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const delay = i * 0.08;
        gain.gain.setValueAtTime(0, t + delay);
        gain.gain.linearRampToValueAtTime(0.08, t + delay + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.3);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(t + delay); osc.stop(t + delay + 0.35);
    });
}
