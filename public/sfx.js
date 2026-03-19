/*
 * Made by 6ygf | Paradox
 * Support server link: https://discord.gg/xmK5AeeCCb
 */

class SoundFX {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.4;
        this.masterGain.connect(this.ctx.destination);
    }

    ensureContext() {
        if (this.ctx.state === 'suspended') this.ctx.resume();
    }

    playOscillator(freq, type, duration, vol = 0.1, slideFreq = null) {
        this.ensureContext();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        if (slideFreq) {
            osc.frequency.exponentialRampToValueAtTime(slideFreq, this.ctx.currentTime + duration);
        }

        gain.gain.setValueAtTime(vol, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    playBootSound() {
        // Cinematic Bass Swell ("THX" style attempt)
        const now = this.ctx.currentTime;
        const duration = 3.0;

        // 1. Deep Sub Bass
        this.playOscillator(40, 'sawtooth', duration, 0.4, 30);
        this.playOscillator(30, 'sine', duration, 0.5, 20);

        // 2. Mid Drone
        this.playOscillator(100, 'square', duration, 0.1, 50);

        // 3. High Pitch Riser
        const oscHi = this.ctx.createOscillator();
        const gainHi = this.ctx.createGain();
        oscHi.type = 'sawtooth';
        oscHi.frequency.setValueAtTime(200, now);
        oscHi.frequency.exponentialRampToValueAtTime(800, now + duration);
        gainHi.gain.setValueAtTime(0, now);
        gainHi.gain.linearRampToValueAtTime(0.05, now + 1.0);
        gainHi.gain.linearRampToValueAtTime(0, now + duration);
        oscHi.connect(gainHi);
        gainHi.connect(this.masterGain);
        oscHi.start();
        oscHi.stop(now + duration);
    }

    playClick() {
        // High-tech mechanic click
        this.playOscillator(800, 'square', 0.05, 0.1, 400);
        this.playOscillator(200, 'sawtooth', 0.05, 0.1);
    }

    playHover() {
        // Subtle high tick
        this.playOscillator(1200, 'sine', 0.02, 0.02);
    }

    playTyping() {
        // Fast blip
        const pitch = 800 + Math.random() * 200;
        this.playOscillator(pitch, 'sine', 0.03, 0.05);
    }

    playBeep() {
        this.playOscillator(1200, 'sine', 0.1, 0.1);
    }

    playScan() {
        // Rapid scanning sound
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(800, now);
        // Modulate frequency
        osc.frequency.linearRampToValueAtTime(1200, now + 0.1);
        osc.frequency.linearRampToValueAtTime(800, now + 0.2);

        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.2);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        osc.stop(now + 0.2);
    }

    playAccessGranted() {
        // Success Chime
        const now = this.ctx.currentTime;
        // Major chord arpeggio
        this.playOscillator(440, 'triangle', 0.5, 0.1); // A
        setTimeout(() => this.playOscillator(554, 'triangle', 0.5, 0.1), 100); // C#
        setTimeout(() => this.playOscillator(659, 'triangle', 0.8, 0.1), 200); // E
    }

    playAccessDenied() {
        // Error Buzz
        this.playOscillator(100, 'sawtooth', 0.3, 0.3, 80);
        setTimeout(() => this.playOscillator(100, 'sawtooth', 0.3, 0.3, 80), 100);
    }

    startBGM() {
        if (this.bgmStarted) return;
        this.bgmStarted = true;
        this.ensureContext();

        // Layer 1: Deep Sub Drone (Continuous)
        const sub = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        sub.type = 'sine';
        sub.frequency.value = 40; // Low E
        subGain.gain.value = 0.15;
        sub.connect(subGain);
        subGain.connect(this.masterGain);
        sub.start();

        // Layer 2: Pulse (Slow)
        const pulse = this.ctx.createOscillator();
        const pulseGain = this.ctx.createGain();
        pulse.type = 'triangle';
        pulse.frequency.value = 80;
        pulseGain.gain.value = 0.05;

        // LFO for Pulse
        const lfo = this.ctx.createOscillator();
        lfo.frequency.value = 0.2; // 0.2 Hz cycle
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.value = 50;
        lfo.connect(lfoGain);

        pulse.connect(pulseGain);
        pulseGain.connect(this.masterGain);
        pulse.start();

        // Modulate volume manually roughly
        setInterval(() => {
            const now = this.ctx.currentTime;
            pulseGain.gain.linearRampToValueAtTime(0.02, now + 2);
            pulseGain.gain.linearRampToValueAtTime(0.08, now + 4);
        }, 4000);

        // Layer 3: Occasional High Ping (Radar blip)
        setInterval(() => {
            if (Math.random() > 0.7) {
                // Random sonar ping
                const freq = Math.random() > 0.5 ? 800 : 1200;
                this.playOscillator(freq, 'sine', 0.5, 0.03);
            }
        }, 3000);
    }

    playBassDrop() {
        this.ensureContext();
        const now = this.ctx.currentTime;

        // 1. The Sub Kick (Chest hit)
        const sub = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(150, now);
        sub.frequency.exponentialRampToValueAtTime(30, now + 0.5);
        subGain.gain.setValueAtTime(1.0, now);
        subGain.gain.exponentialRampToValueAtTime(0.01, now + 2.0);

        sub.connect(subGain);
        subGain.connect(this.masterGain);
        sub.start();
        sub.stop(now + 2.0);

        // 2. The Grit (Distortion texture)
        const saw = this.ctx.createOscillator();
        const sawGain = this.ctx.createGain();
        saw.type = 'sawtooth';
        saw.frequency.setValueAtTime(80, now);
        saw.frequency.exponentialRampToValueAtTime(20, now + 1.5);
        sawGain.gain.setValueAtTime(0.3, now);
        sawGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

        saw.connect(sawGain);
        sawGain.connect(this.masterGain);
        saw.start();
        saw.stop(now + 1.5);

        // 3. Noise Filter sweep (Cinematic "Whoosh")
        // Note: Noise buffer generation is complex in raw Web Audio without helper, 
        // simplifying to FM synthesis for tonal impact.
        const fmCar = this.ctx.createOscillator();
        const fmMod = this.ctx.createOscillator();
        const fmGain = this.ctx.createGain();
        const masterFMGain = this.ctx.createGain();

        fmCar.frequency.value = 50;
        fmMod.frequency.value = 50;
        fmMod.type = 'square';
        fmGain.gain.value = 500;

        fmMod.connect(fmGain);
        fmGain.connect(fmCar.frequency);
        fmCar.connect(masterFMGain);
        masterFMGain.connect(this.masterGain);

        masterFMGain.gain.setValueAtTime(0.5, now);
        masterFMGain.gain.exponentialRampToValueAtTime(0.01, now + 1.0);

        fmCar.start();
        fmMod.start();
        fmCar.stop(now + 1.0);
        fmMod.stop(now + 1.0);
    }

    playSuspenseBGM() {
        if (this.suspenseStarted) return;
        this.suspenseStarted = true;
        this.bgmStarted = false;
        this.ensureContext();

        const now = this.ctx.currentTime;

        // 1. Deep Sub-Bass Heartbeat (Faster, irregular)
        const kick = this.ctx.createOscillator();
        const kickGain = this.ctx.createGain();
        kick.type = 'square'; // Harsher
        kick.frequency.value = 40;
        kickGain.gain.value = 0.0;
        kick.connect(kickGain);
        kickGain.connect(this.masterGain);
        kick.start();

        // Irregular heartbeat loop
        const heartbeat = () => {
            if (!this.suspenseStarted) return;
            const time = this.ctx.currentTime;
            kickGain.gain.setValueAtTime(0.8, time);
            kickGain.gain.exponentialRampToValueAtTime(0.01, time + 0.1);

            // Random interval between 0.3s and 1.0s for panic inducing rhythm
            setTimeout(heartbeat, 300 + Math.random() * 700);
        };
        heartbeat();

        // 2. Dissonant Screech (The "Horror" vibe)
        const screech1 = this.ctx.createOscillator();
        const screech2 = this.ctx.createOscillator();
        const screechGain = this.ctx.createGain();

        screech1.type = 'sawtooth';
        screech2.type = 'sawtooth';
        screech1.frequency.value = 300;
        screech2.frequency.value = 305; // 5Hz dissonance (beat frequency)

        screechGain.gain.value = 0.05;

        screech1.connect(screechGain);
        screech2.connect(screechGain);
        screechGain.connect(this.masterGain);
        screech1.start();
        screech2.start();

        // Pitch riser (Shepard tone-ish)
        screech1.frequency.linearRampToValueAtTime(800, now + 30);
        screech2.frequency.linearRampToValueAtTime(815, now + 30);
        screechGain.gain.linearRampToValueAtTime(0.3, now + 30); // Get louder

        // 3. Unsettling Metallic Noise (FM Synthesis approximation)
        const carrier = this.ctx.createOscillator();
        const modulator = this.ctx.createOscillator();
        const modGain = this.ctx.createGain();
        const masterModGain = this.ctx.createGain();

        carrier.type = 'sine';
        modulator.type = 'square';
        modulator.frequency.value = 40; // Low rumble mod
        modGain.gain.value = 500; // High modulation index

        modulator.connect(modGain);
        modGain.connect(carrier.frequency);
        carrier.connect(masterModGain);
        masterModGain.connect(this.masterGain);

        carrier.start();
        modulator.start();
        masterModGain.gain.value = 0.05;

        // Store to stop later
        this.suspenseNodes = [kick, kickGain, screech1, screech2, screechGain, carrier, modulator, modGain, masterModGain];
    }

    stopSuspense() {
        if (this.suspenseNodes) {
            this.suspenseNodes.forEach(n => {
                try { n.stop(); } catch (e) { }
                try { n.disconnect(); } catch (e) { }
            });
        }
    }
}
const sfx = new SoundFX();
