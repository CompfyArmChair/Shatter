// ============================================
// COSMIC SYNTH ENGINE - VANGELIS / BLADE RUNNER STYLE
// ============================================

const music = {
    playing: false,
    bpm: 100, // Cosmic pace - majestic, not frantic
    currentStep: 0,
    section: 'intro',
    sectionStep: 0,
    intervalId: null,
    baseNote: 45, // A - cosmic key with open voicings

    // Cosmic chord progressions - open voicings with suspensions
    // A=0, B=2, C=3, D=5, E=7, F=8, G=10
    // Using sus2/sus4 for spacey openness, major for warmth
    chordProg: [
        { root: 0, third: 2, fifth: 7, type: 'sus2' },   // Asus2: A-B-E (open, cosmic)
        { root: 8, third: 12, fifth: 15, type: 'maj' },  // F: F-A-C (warmth)
        { root: 3, third: 7, fifth: 10, type: 'maj' },   // C: C-E-G (bright)
        { root: 10, third: 12, fifth: 17, type: 'sus2' } // Gsus2: G-A-D (floating)
    ],
    // Ascending progression for bridge - building wonder
    tensionProg: [
        { root: 0, third: 2, fifth: 7, type: 'sus2' },   // Asus2
        { root: 3, third: 7, fifth: 10, type: 'maj' },   // C
        { root: 5, third: 7, fifth: 12, type: 'sus2' },  // Dsus2: D-E-A (reaching up)
        { root: 7, third: 12, fifth: 14, type: 'sus4' }  // Esus4: E-A-B (tension, hope)
    ],

    // Sparse, atmospheric phrases - only used in chorus
    // Long held notes that emerge and fade like distant signals
    melodyC: [
        { note: 7, dur: 3, vel: 0.8 },
        { note: 12, dur: 4, vel: 1.0, slide: true },
    ],
    melodyD: [
        { note: 12, dur: 3, vel: 0.85 },
        { note: 7, dur: 4, vel: 0.7, slide: true },
    ],
    melodyA: [
        { note: 0, dur: 4, vel: 0.6 },
        { note: 7, dur: 4, vel: 0.7, slide: true },
    ],
    melodyB: [
        { note: 7, dur: 4, vel: 0.7 },
        { note: 0, dur: 4, vel: 0.6, slide: true },
    ],

    // Track current melody state for legato/portamento
    lastMelodyNote: null,
    melodyIndex: 0,
    melodyTimer: 0,

    // Cosmic arp - flowing, with breath and space
    arpPattern: [0, -1, 12, -1, 7, -1, -1, 5, -1, 12, -1, 7, -1, -1, 5, -1],

    // Bass pattern
    bassPattern: [0, -1, -1, -1, 0, -1, -1, -1, 7, -1, -1, -1, 0, -1, -1, -1],

    nodes: {},

    createReverb(duration, decay) {
        if (!audioCtx) return;
        const len = audioCtx.sampleRate * duration;
        const buf = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
            const d = buf.getChannelData(ch);
            for (let i = 0; i < len; i++) {
                const env = Math.pow(1 - i / len, decay);
                d[i] = (Math.random() * 2 - 1) * env * (1 + Math.sin(i * 0.0001) * 0.3);
            }
        }
        return buf;
    },

    createDistortion(k) {
        const n = 44100, curve = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            const x = (i * 2) / n - 1;
            curve[i] = Math.tanh(k * x) / Math.tanh(k);
        }
        return curve;
    },

    // ========== HUMANIZATION - THE SOUL ==========
    getHumanTiming() {
        return (Math.random() * 0.04 - 0.015);
    },

    getVelocity(step) {
        const beat = step % 16;
        let accent = 1.0;
        if (beat === 0) accent = 1.0;
        else if (beat === 8) accent = 0.9;
        else if (beat === 4 || beat === 12) accent = 0.75;
        else accent = 0.6 + Math.random() * 0.2;
        const human = 0.85 + Math.random() * 0.3;
        return Math.min(1.0, accent * human);
    },

    getSwing(step) {
        const beat = step % 2;
        if (beat === 1) {
            return 0.02 + Math.random() * 0.02;
        }
        return 0;
    },

    getExpression() {
        const barInPhrase = Math.floor(this.sectionStep / 16) % 4;
        const stepInBar = this.sectionStep % 16;
        let curve;
        if (barInPhrase < 2) {
            curve = 0.7 + (barInPhrase * 16 + stepInBar) / 64 * 0.3;
        } else {
            curve = 1.0 - ((barInPhrase - 2) * 16 + stepInBar) / 64 * 0.2;
        }
        return curve;
    },

    getFilterLFO(time) {
        const slow = Math.sin(time * 0.1 * Math.PI * 2) * 0.3 + 0.7;
        const fast = Math.sin(time * 0.5 * Math.PI * 2) * 0.1;
        return slow + fast;
    },

    init() {
        if (!audioCtx) return;
        const n = this.nodes;

        // Master chain
        n.comp = audioCtx.createDynamicsCompressor();
        n.comp.threshold.value = -18; n.comp.ratio.value = 3; n.comp.attack.value = 0.01; n.comp.release.value = 0.2;

        n.limiter = audioCtx.createDynamicsCompressor();
        n.limiter.threshold.value = -3; n.limiter.ratio.value = 20; n.limiter.attack.value = 0.001;

        n.masterGain = audioCtx.createGain();
        n.masterGain.gain.value = 0.7;

        n.lowShelf = audioCtx.createBiquadFilter();
        n.lowShelf.type = 'lowshelf'; n.lowShelf.frequency.value = 200; n.lowShelf.gain.value = 4;

        n.highShelf = audioCtx.createBiquadFilter();
        n.highShelf.type = 'highshelf'; n.highShelf.frequency.value = 8000; n.highShelf.gain.value = -3;

        n.comp.connect(n.lowShelf); n.lowShelf.connect(n.highShelf);
        n.highShelf.connect(n.limiter); n.limiter.connect(n.masterGain);
        n.masterGain.connect(audioCtx.destination);

        // Reverb
        n.reverb = audioCtx.createConvolver();
        n.reverb.buffer = this.createReverb(4, 1.8);
        n.reverbGain = audioCtx.createGain(); n.reverbGain.gain.value = 0.45;
        n.reverbLP = audioCtx.createBiquadFilter(); n.reverbLP.type = 'lowpass'; n.reverbLP.frequency.value = 3000;
        n.reverb.connect(n.reverbLP); n.reverbLP.connect(n.reverbGain); n.reverbGain.connect(n.comp);

        // Delay
        n.delayL = audioCtx.createDelay(2); n.delayR = audioCtx.createDelay(2);
        const delayTime = (60 / this.bpm) * 0.75;
        n.delayL.delayTime.value = delayTime; n.delayR.delayTime.value = delayTime * 0.666;
        n.delayFbL = audioCtx.createGain(); n.delayFbR = audioCtx.createGain();
        n.delayFbL.gain.value = 0.35; n.delayFbR.gain.value = 0.35;
        n.delayFilter = audioCtx.createBiquadFilter(); n.delayFilter.type = 'lowpass'; n.delayFilter.frequency.value = 2000;
        n.delayPanL = audioCtx.createStereoPanner(); n.delayPanR = audioCtx.createStereoPanner();
        n.delayPanL.pan.value = -0.8; n.delayPanR.pan.value = 0.8;
        n.delayGain = audioCtx.createGain(); n.delayGain.gain.value = 0.3;

        n.delayL.connect(n.delayFbL); n.delayFbL.connect(n.delayR);
        n.delayR.connect(n.delayFbR); n.delayFbR.connect(n.delayL);
        n.delayL.connect(n.delayPanL); n.delayR.connect(n.delayPanR);
        n.delayPanL.connect(n.delayFilter); n.delayPanR.connect(n.delayFilter);
        n.delayFilter.connect(n.delayGain); n.delayGain.connect(n.comp);

        // Lead synth
        n.leadGain = audioCtx.createGain(); n.leadGain.gain.value = 0.18;
        n.leadFilter = audioCtx.createBiquadFilter(); n.leadFilter.type = 'lowpass'; n.leadFilter.frequency.value = 4000;
        n.leadGain.connect(n.leadFilter); n.leadFilter.connect(n.comp);
        n.leadGain.connect(n.delayL); n.leadGain.connect(n.reverb);

        // Sub bass
        n.subGain = audioCtx.createGain(); n.subGain.gain.value = 0.6;
        n.subFilter = audioCtx.createBiquadFilter(); n.subFilter.type = 'lowpass'; n.subFilter.frequency.value = 120;
        n.subGain.connect(n.subFilter); n.subFilter.connect(n.comp);

        // Mid bass
        n.bassGain = audioCtx.createGain(); n.bassGain.gain.value = 0.35;
        n.bassSat = audioCtx.createWaveShaper(); n.bassSat.curve = this.createDistortion(2.5);
        n.bassLP = audioCtx.createBiquadFilter(); n.bassLP.type = 'lowpass'; n.bassLP.frequency.value = 600;
        n.bassGain.connect(n.bassSat); n.bassSat.connect(n.bassLP); n.bassLP.connect(n.comp);

        // Arp
        n.arpGain = audioCtx.createGain(); n.arpGain.gain.value = 0.14;
        n.arpFilter = audioCtx.createBiquadFilter(); n.arpFilter.type = 'lowpass'; n.arpFilter.frequency.value = 2500;
        n.arpPanL = audioCtx.createStereoPanner(); n.arpPanR = audioCtx.createStereoPanner();
        n.arpPanL.pan.value = -0.5; n.arpPanR.pan.value = 0.5;
        n.arpGain.connect(n.arpFilter);
        n.arpFilter.connect(n.arpPanL); n.arpFilter.connect(n.arpPanR);
        n.arpPanL.connect(n.comp); n.arpPanR.connect(n.comp);
        n.arpGain.connect(n.delayL);

        // Drums
        n.drumGain = audioCtx.createGain(); n.drumGain.gain.value = 0.4;
        n.drumComp = audioCtx.createDynamicsCompressor();
        n.drumComp.threshold.value = -20; n.drumComp.ratio.value = 6; n.drumComp.attack.value = 0.002; n.drumComp.release.value = 0.08;
        n.drumGain.connect(n.drumComp); n.drumComp.connect(n.comp);

        // Pad
        n.padGain = audioCtx.createGain(); n.padGain.gain.value = 0.15;
        n.padFilter = audioCtx.createBiquadFilter(); n.padFilter.type = 'lowpass'; n.padFilter.frequency.value = 1200;
        n.padGain.connect(n.padFilter); n.padFilter.connect(n.comp); n.padFilter.connect(n.reverb);

        // Drone
        n.droneGain = audioCtx.createGain(); n.droneGain.gain.value = 0.12;
        n.droneFilter = audioCtx.createBiquadFilter(); n.droneFilter.type = 'lowpass'; n.droneFilter.frequency.value = 400;
        n.droneGain.connect(n.droneFilter); n.droneFilter.connect(n.comp); n.droneFilter.connect(n.reverb);
    },

    noteToFreq(n) { return 440 * Math.pow(2, (n - 69) / 12); },

    analogOsc(freq, time, type = 'sawtooth') {
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, time);
        const drift = audioCtx.createOscillator();
        const driftGain = audioCtx.createGain();
        drift.frequency.value = 0.3 + Math.random() * 0.4;
        driftGain.gain.value = freq * 0.003;
        drift.connect(driftGain);
        driftGain.connect(osc.frequency);
        drift.start(time);
        return { osc, drift };
    },

    unison(freq, time, voices = 3, detune = 12, type = 'sawtooth') {
        if (!audioCtx) return;
        const oscs = [], master = audioCtx.createGain();
        const spread = detune * 2 / (voices - 1);
        for (let i = 0; i < voices; i++) {
            const { osc, drift } = this.analogOsc(freq, time, type);
            osc.detune.setValueAtTime(-detune + i * spread + (Math.random() - 0.5) * 4, time);
            const g = audioCtx.createGain();
            g.gain.value = 0.4 / voices;
            osc.connect(g); g.connect(master);
            oscs.push({ osc, drift, gain: g });
        }
        return { oscs, master };
    },

    getCurrentChord() {
        const prog = this.section === 'bridge' ? this.tensionProg : this.chordProg;
        const idx = Math.floor(this.currentStep / 32) % prog.length;
        return prog[idx];
    },

    playLead(time) {
        if (!audioCtx) return;
        this.melodyTimer -= 1;
        if (this.melodyTimer > 0) return;

        const chord = this.getCurrentChord();
        const phraseInBar = Math.floor(this.sectionStep / 16) % 2;
        let melody;
        if (this.section === 'chorus') {
            melody = phraseInBar === 0 ? this.melodyC : this.melodyD;
        } else {
            melody = phraseInBar === 0 ? this.melodyA : this.melodyB;
        }

        const noteData = melody[this.melodyIndex % melody.length];
        this.melodyIndex++;
        this.melodyTimer = Math.floor(noteData.dur * 4);

        const interval = noteData.note;
        const vel = noteData.vel;
        const shouldSlide = noteData.slide && this.lastMelodyNote !== null;
        const beatDuration = 60 / this.bpm;
        const noteDuration = noteData.dur * beatDuration;

        const t = time + this.getHumanTiming() * 0.3;
        const targetFreq = this.noteToFreq(this.baseNote + chord.root + interval + 12);
        const startFreq = shouldSlide ? this.lastMelodyNote : targetFreq;
        this.lastMelodyNote = targetFreq;

        const masterGain = audioCtx.createGain();

        const osc1 = audioCtx.createOscillator();
        const gain1 = audioCtx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(startFreq, t);
        if (shouldSlide) {
            osc1.frequency.exponentialRampToValueAtTime(targetFreq, t + 0.15);
        } else {
            osc1.frequency.setValueAtTime(targetFreq, t);
        }
        gain1.gain.value = 0.6;
        osc1.connect(gain1);
        gain1.connect(masterGain);

        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(startFreq * 2, t);
        if (shouldSlide) {
            osc2.frequency.exponentialRampToValueAtTime(targetFreq * 2, t + 0.15);
        } else {
            osc2.frequency.setValueAtTime(targetFreq * 2, t);
        }
        gain2.gain.value = 0.15;
        osc2.connect(gain2);
        gain2.connect(masterGain);

        const voices = [{ osc: osc1 }, { osc: osc2 }];

        const vibrato = audioCtx.createOscillator();
        const vibratoGain = audioCtx.createGain();
        vibrato.frequency.value = 4;
        vibratoGain.gain.setValueAtTime(0, t);
        vibratoGain.gain.linearRampToValueAtTime(0, t + 0.5);
        vibratoGain.gain.linearRampToValueAtTime(targetFreq * 0.004, t + noteDuration * 0.6);
        vibrato.connect(vibratoGain);
        voices.forEach(v => vibratoGain.connect(v.osc.frequency));

        const peakVol = 0.12 * vel;
        const sustainVol = peakVol * 0.8;
        masterGain.gain.setValueAtTime(0, t);
        masterGain.gain.linearRampToValueAtTime(peakVol * 0.5, t + 0.2);
        masterGain.gain.linearRampToValueAtTime(peakVol, t + 0.5);
        masterGain.gain.setValueAtTime(sustainVol, t + noteDuration * 0.4);
        masterGain.gain.linearRampToValueAtTime(sustainVol * 0.6, t + noteDuration * 0.8);
        masterGain.gain.exponentialRampToValueAtTime(0.001, t + noteDuration + 0.5);

        masterGain.connect(this.nodes.leadGain);

        vibrato.start(t);
        voices.forEach(v => v.osc.start(t));

        const stopTime = t + noteDuration + 0.6;
        vibrato.stop(stopTime);
        voices.forEach(v => v.osc.stop(stopTime));
    },

    playBass(time) {
        if (!audioCtx) return;
        const chord = this.getCurrentChord();
        const step = this.currentStep % 16;
        const bassNote = this.bassPattern[step];
        if (bassNote === -1) return;

        const t = time + this.getHumanTiming() * 0.3;
        const vel = this.getVelocity(step);
        const expr = this.getExpression();
        const freq = this.noteToFreq(this.baseNote + chord.root + bassNote - 24);

        const sub = audioCtx.createOscillator();
        const subGain = audioCtx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(freq, t);
        const subVol = 0.7 * vel;
        subGain.gain.setValueAtTime(0, t);
        subGain.gain.linearRampToValueAtTime(subVol, t + 0.008);
        subGain.gain.setValueAtTime(subVol * 0.9, t + 0.04);
        subGain.gain.exponentialRampToValueAtTime(0.01, t + 0.22);
        sub.connect(subGain); subGain.connect(this.nodes.subGain);

        const { oscs, master } = this.unison(freq * 2, t, 2, 6 + Math.random() * 2, 'sawtooth');
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.value = 4 + expr * 4;
        const filterPeak = 800 + vel * 600 + expr * 400;
        filter.frequency.setValueAtTime(filterPeak, t);
        filter.frequency.exponentialRampToValueAtTime(150, t + 0.1);

        const midVol = 0.4 * vel;
        master.gain.setValueAtTime(0, t);
        master.gain.linearRampToValueAtTime(midVol, t + 0.006);
        master.gain.exponentialRampToValueAtTime(0.01, t + 0.16);
        master.connect(filter); filter.connect(this.nodes.bassGain);

        sub.start(t); sub.stop(t + 0.28);
        oscs.forEach(o => { o.osc.start(t); o.osc.stop(t + 0.18); o.drift.stop(t + 0.18); });
    },

    playArp(time) {
        if (!audioCtx) return;
        const chord = this.getCurrentChord();
        const step = this.currentStep % 16;
        const interval = this.arpPattern[step];
        if (interval === -1) return;

        const t = time + this.getSwing(step) + this.getHumanTiming() * 0.5;
        const vel = this.getVelocity(step);
        const expr = this.getExpression();
        const lfo = this.getFilterLFO(time);
        const freq = this.noteToFreq(this.baseNote + chord.root + interval);

        const osc = audioCtx.createOscillator();
        const osc2 = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const filter = audioCtx.createBiquadFilter();

        osc.type = 'triangle';
        osc2.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc2.frequency.setValueAtTime(freq * 2, t);
        osc.detune.setValueAtTime(3, t);
        osc2.detune.setValueAtTime(-3, t);

        filter.type = 'lowpass';
        filter.Q.value = 1 + expr;
        const filterBase = this.section === 'chorus' ? 4000 : 2500;
        filter.frequency.setValueAtTime(filterBase * lfo, t);
        filter.frequency.exponentialRampToValueAtTime(800, t + 0.25);

        const vol = 0.18 * vel * expr;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.02);
        gain.gain.linearRampToValueAtTime(vol * 0.6, t + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);

        const oscGain = audioCtx.createGain();
        const osc2Gain = audioCtx.createGain();
        oscGain.gain.value = 0.7;
        osc2Gain.gain.value = 0.3;

        osc.connect(oscGain); osc2.connect(osc2Gain);
        oscGain.connect(filter); osc2Gain.connect(filter);
        filter.connect(gain); gain.connect(this.nodes.arpGain);
        osc.start(t); osc2.start(t);
        osc.stop(t + 0.35); osc2.stop(t + 0.35);
    },

    playKick(time) {
        if (!audioCtx) return;
        const vel = 0.4 + Math.random() * 0.1;

        const sub = audioCtx.createOscillator();
        const subGain = audioCtx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(80, time);
        sub.frequency.exponentialRampToValueAtTime(40, time + 0.12);
        sub.frequency.exponentialRampToValueAtTime(30, time + 0.4);

        subGain.gain.setValueAtTime(0, time);
        subGain.gain.linearRampToValueAtTime(vel, time + 0.02);
        subGain.gain.setValueAtTime(vel * 0.8, time + 0.08);
        subGain.gain.exponentialRampToValueAtTime(0.01, time + 0.5);
        sub.connect(subGain); subGain.connect(this.nodes.drumGain);

        const clickLen = Math.floor(audioCtx.sampleRate * 0.004);
        const clickBuf = audioCtx.createBuffer(1, clickLen, audioCtx.sampleRate);
        const clickData = clickBuf.getChannelData(0);
        for (let i = 0; i < clickLen; i++) {
            clickData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / clickLen, 15);
        }
        const click = audioCtx.createBufferSource();
        click.buffer = clickBuf;
        const clickGain = audioCtx.createGain();
        const clickFilter = audioCtx.createBiquadFilter();
        clickFilter.type = 'lowpass';
        clickFilter.frequency.value = 800;
        clickGain.gain.value = 0.08 * vel;
        click.connect(clickFilter); clickFilter.connect(clickGain); clickGain.connect(this.nodes.drumGain);

        sub.start(time); click.start(time);
        sub.stop(time + 0.55);
    },

    playSnare(time) {
        if (!audioCtx) return;
        const t = time + this.getHumanTiming() * 0.4;
        const vel = 0.85 + Math.random() * 0.15;

        const noiseLen = Math.floor(audioCtx.sampleRate * 0.2);
        const noiseBuf = audioCtx.createBuffer(1, noiseLen, audioCtx.sampleRate);
        const noiseData = noiseBuf.getChannelData(0);
        for (let i = 0; i < noiseLen; i++) {
            noiseData[i] = Math.random() * 2 - 1;
        }

        const noise = audioCtx.createBufferSource();
        noise.buffer = noiseBuf;
        const noiseGain = audioCtx.createGain();
        const noiseHP = audioCtx.createBiquadFilter();
        const noiseLP = audioCtx.createBiquadFilter();
        noiseHP.type = 'highpass'; noiseHP.frequency.value = 1500;
        noiseLP.type = 'lowpass';
        noiseLP.frequency.setValueAtTime(7000 + Math.random() * 2000, t);
        noiseLP.frequency.exponentialRampToValueAtTime(2000, t + 0.15);

        noiseGain.gain.setValueAtTime(0.45 * vel, t);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.16);

        noise.connect(noiseHP); noiseHP.connect(noiseLP); noiseLP.connect(noiseGain);
        noiseGain.connect(this.nodes.drumGain);

        const body = audioCtx.createOscillator();
        const bodyGain = audioCtx.createGain();
        body.type = 'triangle';
        body.frequency.setValueAtTime(175 + Math.random() * 10, t);
        body.frequency.exponentialRampToValueAtTime(100, t + 0.03);
        bodyGain.gain.setValueAtTime(0.45 * vel, t);
        bodyGain.gain.exponentialRampToValueAtTime(0.01, t + 0.06);
        body.connect(bodyGain); bodyGain.connect(this.nodes.drumGain);

        noise.start(t); body.start(t);
        body.stop(t + 0.08);
    },

    playHiHat(time, open = false) {
        if (!audioCtx) return;
        const step = this.currentStep % 16;
        const t = time + this.getSwing(step) + this.getHumanTiming() * 0.6;
        const vel = this.getVelocity(step) * (0.7 + Math.random() * 0.3);

        const dur = open ? 0.18 : 0.035;
        const noiseLen = Math.floor(audioCtx.sampleRate * dur);
        const noiseBuf = audioCtx.createBuffer(1, noiseLen, audioCtx.sampleRate);
        const noiseData = noiseBuf.getChannelData(0);
        for (let i = 0; i < noiseLen; i++) {
            noiseData[i] = Math.random() * 2 - 1;
        }

        const noise = audioCtx.createBufferSource();
        noise.buffer = noiseBuf;
        const gain = audioCtx.createGain();
        const hp = audioCtx.createBiquadFilter();
        const bp = audioCtx.createBiquadFilter();
        hp.type = 'highpass'; hp.frequency.value = 6500 + Math.random() * 1000;
        bp.type = 'bandpass'; bp.frequency.value = 9500 + Math.random() * 1000; bp.Q.value = 2;

        const vol = (open ? 0.07 : 0.05) * vel;
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

        noise.connect(hp); hp.connect(bp); bp.connect(gain); gain.connect(this.nodes.drumGain);
        noise.start(t);
    },

    playPad(time) {
        if (!audioCtx) return;
        if (this.currentStep % 64 !== 0) return;

        const chord = this.getCurrentChord();
        const chordTones = [chord.root, chord.third, chord.fifth, chord.root + 14];
        const lfo = this.getFilterLFO(time);

        chordTones.forEach((note, idx) => {
            const freq = this.noteToFreq(this.baseNote + note + 12);
            const detune = 10 + Math.random() * 4;
            const { oscs, master } = this.unison(freq, time, 6, detune, 'sawtooth');

            const filter = audioCtx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.Q.value = 0.5;
            const filterBase = 300 + lfo * 150;
            const filterPeak = 1400 + lfo * 600;
            filter.frequency.setValueAtTime(filterBase, time);
            filter.frequency.linearRampToValueAtTime(filterPeak, time + 3);
            filter.frequency.setValueAtTime(filterPeak * 0.8, time + 5);
            filter.frequency.exponentialRampToValueAtTime(filterBase, time + 7);

            const vol = idx === 3 ? 0.06 : 0.1;
            master.gain.setValueAtTime(0, time);
            master.gain.linearRampToValueAtTime(vol, time + 2);
            master.gain.setValueAtTime(vol * 0.85, time + 5);
            master.gain.exponentialRampToValueAtTime(0.01, time + 7.5);

            master.connect(filter); filter.connect(this.nodes.padGain);

            oscs.forEach(o => {
                o.osc.start(time + idx * 0.08);
                o.osc.stop(time + 8);
                o.drift.stop(time + 8);
            });
        });
    },

    playDrone(time) {
        if (!audioCtx) return;
        if (this.currentStep % 128 !== 0) return;

        const chord = this.getCurrentChord();
        const freq = this.noteToFreq(this.baseNote + chord.root - 12);

        const drone = audioCtx.createOscillator();
        const droneGain = audioCtx.createGain();
        drone.type = 'sine';
        drone.frequency.setValueAtTime(freq, time);

        const vib = audioCtx.createOscillator();
        const vibGain = audioCtx.createGain();
        vib.frequency.value = 0.05;
        vibGain.gain.value = freq * 0.003;
        vib.connect(vibGain); vibGain.connect(drone.frequency);

        droneGain.gain.setValueAtTime(0, time);
        droneGain.gain.linearRampToValueAtTime(0.4, time + 5);
        droneGain.gain.setValueAtTime(0.35, time + 10);
        droneGain.gain.exponentialRampToValueAtTime(0.01, time + 14);

        drone.connect(droneGain); droneGain.connect(this.nodes.droneGain);

        if (this.section === 'bridge' || this.section === 'chorus') {
            const fifth = audioCtx.createOscillator();
            const fifthGain = audioCtx.createGain();
            fifth.type = 'sine';
            fifth.frequency.setValueAtTime(freq * 1.5, time);
            fifthGain.gain.setValueAtTime(0, time);
            fifthGain.gain.linearRampToValueAtTime(0.06, time + 6);
            fifthGain.gain.exponentialRampToValueAtTime(0.01, time + 12);
            fifth.connect(fifthGain); fifthGain.connect(this.nodes.droneGain);
            fifth.start(time); fifth.stop(time + 13);
        }

        vib.start(time); drone.start(time);
        vib.stop(time + 15); drone.stop(time + 15);
    },

    playMelodicSwell(time) {
        if (!audioCtx) return;
        if (this.currentStep % 32 !== 0) return;

        const chord = this.getCurrentChord();
        const baseFreq = this.noteToFreq(this.baseNote + chord.root + 24);

        const intervals = [0, 7, 12, 14];
        const idx = Math.floor(this.currentStep / 32) % intervals.length;
        const nextIdx = (idx + 1) % intervals.length;

        const freq1 = baseFreq * Math.pow(2, intervals[idx] / 12);
        const osc1 = audioCtx.createOscillator();
        const gain1 = audioCtx.createGain();
        osc1.type = 'sine';
        osc1.frequency.value = freq1;

        const swellTime = (60 / this.bpm) * 8;
        gain1.gain.setValueAtTime(0, time);
        gain1.gain.linearRampToValueAtTime(0.08, time + swellTime * 0.4);
        gain1.gain.setValueAtTime(0.07, time + swellTime * 0.6);
        gain1.gain.exponentialRampToValueAtTime(0.001, time + swellTime);

        osc1.connect(gain1);
        gain1.connect(this.nodes.leadGain);
        osc1.start(time);
        osc1.stop(time + swellTime + 0.1);

        const freq2 = baseFreq * Math.pow(2, intervals[nextIdx] / 12);
        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.type = 'sine';
        osc2.frequency.value = freq2;

        const offset = swellTime * 0.5;
        gain2.gain.setValueAtTime(0, time + offset);
        gain2.gain.linearRampToValueAtTime(0.06, time + offset + swellTime * 0.4);
        gain2.gain.setValueAtTime(0.05, time + offset + swellTime * 0.6);
        gain2.gain.exponentialRampToValueAtTime(0.001, time + offset + swellTime);

        osc2.connect(gain2);
        gain2.connect(this.nodes.leadGain);
        osc2.start(time + offset);
        osc2.stop(time + offset + swellTime + 0.1);
    },

    playDrums(time) {
        // Pure ambient - no percussion
    },

    tick() {
        if (!audioCtx || !this.playing) return;
        const time = audioCtx.currentTime + 0.08;

        this.playDrums(time);
        this.playDrone(time);
        this.playPad(time);
        this.playMelodicSwell(time);

        this.currentStep++;
        this.sectionStep++;
        this.updateSection();
    },

    updateSection() {
        const struct = [
            {name:'intro', length:64},
            {name:'verse', length:64},
            {name:'chorus', length:64},
            {name:'verse', length:64},
            {name:'bridge', length:32},
            {name:'chorus', length:64},
            {name:'verse', length:64},
            {name:'chorus', length:64}
        ];
        let total = 0;
        for (const p of struct) {
            total += p.length;
            if (this.currentStep < total) {
                if (this.section !== p.name) {
                    this.section = p.name;
                    this.sectionStep = 0;
                    this.melodyIndex = 0;
                    this.melodyTimer = 0;
                    this.lastMelodyNote = null;
                }
                return;
            }
        }
        this.currentStep = 64; this.section = 'verse'; this.sectionStep = 0;
        this.melodyIndex = 0; this.melodyTimer = 0; this.lastMelodyNote = null;
    },

    start() {
        if (this.playing) return;
        this.init();
        this.playing = true;
        this.currentStep = 0;
        this.sectionStep = 0;
        this.section = 'intro';
        this.intervalId = setInterval(() => this.tick(), (60 / this.bpm) * 1000 / 4);
    },

    stop() {
        this.playing = false;
        if (this.intervalId) { clearInterval(this.intervalId); this.intervalId = null; }
    },

    setVolume(v) { if (this.nodes.masterGain) this.nodes.masterGain.gain.value = Math.max(0, Math.min(1, v)); }
};
