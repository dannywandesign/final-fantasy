/**
 * Dopamine Web Audio Synthesizer
 * ------------------------------
 * Escalating sound design so common pulls feel snappy and
 * rare / mythic / 1-in-10B pulls feel unforgettable!
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastAutoSound = 0;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', gainVal = 0.08, delay = 0, slideTo = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  buy() {
    this.tone(587, 0.06, 'triangle', 0.07, 0);
    this.tone(880, 0.1, 'triangle', 0.07, 0.05);
  }

  potion() {
    [440, 554, 659, 880, 1108].forEach((f, i) => {
      this.tone(f, 0.12, 'sine', 0.065, i * 0.045);
    });
  }

  evolve() {
    [261, 329, 392, 523, 659, 784, 1046].forEach((f, i) => {
      this.tone(f, 0.22, 'triangle', 0.08, i * 0.06);
    });
  }

  /** Plays rarity-scaled audio feedback based on fxLevel (0..8). */
  pull(fxLevel, isSurge = false, isAuto = false) {
    if (isAuto && fxLevel < 3) {
      const now = performance.now();
      if (now - this.lastAutoSound < 110) return;
      this.lastAutoSound = now;
    }
    if (fxLevel <= 0) {
      // Snappy tactile pop
      this.tone(isSurge ? 440 : 320, 0.055, 'triangle', 0.065, 0, isSurge ? 660 : 480);
      return;
    }
    if (fxLevel === 1) {
      // Uncommon crisp sparkle
      this.tone(440, 0.07, 'triangle', 0.07, 0);
      this.tone(660, 0.1, 'sine', 0.07, 0.045);
      return;
    }
    if (fxLevel === 2) {
      // Rare chime arpeggio
      [523, 659, 784].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.075, i * 0.05));
      return;
    }
    if (fxLevel === 3) {
      // Epic chord + shimmer
      this.tone(196, 0.25, 'sawtooth', 0.05, 0, 98);
      [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.08, i * 0.055));
      return;
    }
    if (fxLevel === 4) {
      // Legendary fanfare + bass impact
      this.tone(140, 0.35, 'sawtooth', 0.08, 0, 55);
      [523, 659, 784, 988, 1318].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.085, i * 0.065));
      return;
    }
    if (fxLevel === 5) {
      // Mythic boom + radiant swell
      this.tone(110, 0.45, 'sawtooth', 0.1, 0, 42);
      [440, 554, 659, 880, 1108, 1318].forEach((f, i) => this.tone(f, 0.36, 'triangle', 0.09, i * 0.07));
      return;
    }
    // Celestial / Cosmic / Singularity cinematic cascade
    this.tone(90, 0.7, 'sawtooth', 0.11, 0, 32);
    const notes = [392, 494, 587, 784, 988, 1175, 1568, 1976];
    notes.forEach((f, i) => {
      this.tone(f, 0.5, 'sine', 0.09, i * 0.075);
      this.tone(f * 0.5, 0.5, 'triangle', 0.05, i * 0.075);
    });
  }
}

export const sound = new SoundEngine();
