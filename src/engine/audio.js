/**
 * Retro Web Audio Synthesizer
 * ---------------------------
 * Generates classic 16-bit JRPG menu chirps, sword slashes, magic chimes,
 * healing sparkles, and victory fanfare with zero external audio files.
 */

class RetroAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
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

  tone(freq, duration = 0.08, type = 'square', gainVal = 0.08, delay = 0, slideTo = null) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  cursor() {
    this.tone(760, 0.045, 'square', 0.05);
  }

  confirm() {
    this.tone(880, 0.05, 'square', 0.06, 0);
    this.tone(1174, 0.07, 'square', 0.06, 0.045);
  }

  cancel() {
    this.tone(420, 0.06, 'triangle', 0.07, 0, 260);
  }

  error() {
    this.tone(180, 0.12, 'sawtooth', 0.06, 0, 130);
  }

  atbReady() {
    this.tone(660, 0.06, 'triangle', 0.06, 0);
    this.tone(990, 0.09, 'triangle', 0.06, 0.055);
  }

  hit() {
    this.tone(240, 0.09, 'sawtooth', 0.09, 0, 75);
    this.tone(150, 0.11, 'square', 0.07, 0.03, 55);
  }

  magic() {
    [523, 659, 784, 1046].forEach((f, i) => {
      this.tone(f, 0.1, 'triangle', 0.065, i * 0.045);
    });
  }

  heal() {
    [587, 740, 880, 1175].forEach((f, i) => {
      this.tone(f, 0.13, 'sine', 0.07, i * 0.055);
    });
  }

  encounter() {
    [330, 392, 494, 659, 494, 659, 784].forEach((f, i) => {
      this.tone(f, 0.06, 'sawtooth', 0.06, i * 0.045);
    });
  }

  victory() {
    // Classic upbeat JRPG fanfare cadence (original melody)
    const notes = [
      [523, 0.11, 0.0],
      [523, 0.11, 0.12],
      [523, 0.11, 0.24],
      [659, 0.26, 0.36],
      [587, 0.18, 0.64],
      [659, 0.18, 0.84],
      [784, 0.42, 1.04],
    ];
    notes.forEach(([f, dur, delay]) => this.tone(f, dur, 'square', 0.06, delay));
  }

  chest() {
    [523, 659, 784, 1046].forEach((f, i) => {
      this.tone(f, 0.12, 'square', 0.055, i * 0.07);
    });
  }
}

export const audio = new RetroAudio();
