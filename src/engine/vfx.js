/**
 * Full-Viewport Canvas VFX Engine
 * -------------------------------
 * Renders juicy shockwaves, particle explosions, confetti bursts,
 * floating "+$X" text, and ambient rarity aura around the center box.
 */

export class VFXCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.rings = [];
    this.floaters = [];
    this.flashAlpha = 0;
    this.flashColor = '#ffffff';
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** Spawns only a clean floating +$ cash label (for duplicate pulls with no animation). */
  spawnCashOnly(x, y, cashLabel) {
    if (!cashLabel || this.floaters.length >= 14) return;
    this.floaters.push({
      x: x + (Math.random() - 0.5) * 44,
      y: y - 42,
      text: cashLabel,
      color: '#ffe082',
      scale: 0.95,
      life: 0.72,
    });
  }

  burst(x, y, color, fxLevel = 0, cashLabel = '', isAuto = false) {
    const counts = isAuto
      ? [3, 6, 12, 20, 32, 48, 70, 95, 130]
      : [7, 14, 24, 38, 60, 85, 120, 160, 220];
    const count = counts[Math.min(fxLevel, counts.length - 1)];
    const speedBase = 90 + fxLevel * 45;

    // Cap active particles so ultra-fast Auto-Opener stays at 60fps
    const room = Math.max(0, 320 - this.particles.length);
    const spawnCount = Math.min(count, room);

    for (let i = 0; i < spawnCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speedBase * (0.35 + Math.random() * 0.95);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (fxLevel >= 3 ? 60 : 20),
        gravity: fxLevel >= 3 ? 260 : 180,
        size: 2.5 + Math.random() * (2.5 + fxLevel * 0.7),
        color: i % 4 === 0 ? '#ffffff' : color,
        life: 0.45 + Math.random() * (0.35 + fxLevel * 0.14),
        maxLife: 0.8 + fxLevel * 0.14,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 10,
      });
    }

    // Shockwave ring(s) — capped to keep screen clean
    const ringCount = isAuto ? (fxLevel >= 3 ? 1 : 0) : fxLevel >= 5 ? 3 : fxLevel >= 2 ? 2 : 1;
    for (let r = 0; r < ringCount && this.rings.length < 10; r++) {
      this.rings.push({
        x,
        y,
        radius: 26 + r * 14,
        maxRadius: 95 + fxLevel * 55 + r * 45,
        color,
        width: 2 + fxLevel * 0.65,
        alpha: 0.75,
      });
    }

    // Screen flash on Epic+ (gentler on auto-pulls so it doesn't strobe)
    if (fxLevel >= 3 && (!isAuto || fxLevel >= 5)) {
      this.flashColor = color;
      const flashMax = isAuto ? 0.22 : 0.55;
      this.flashAlpha = Math.max(this.flashAlpha, Math.min(flashMax, 0.12 + (fxLevel - 2) * 0.07));
    }

    // Floating cash label (capped to avoid overlapping text clouds)
    if (cashLabel && this.floaters.length < 14) {
      this.floaters.push({
        x: x + (Math.random() - 0.5) * 56,
        y: y - 42,
        text: cashLabel,
        color: fxLevel >= 3 ? color : '#ffe082',
        scale: 1 + Math.min(0.65, fxLevel * 0.09),
        life: 0.85 + fxLevel * 0.06,
      });
    }
  }

  updateAndRender(dt) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    // Screen flash
    if (this.flashAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.restore();
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);
    }

    // Shockwave rings
    for (const r of this.rings) {
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 7);
      r.alpha -= dt * 1.45;
      if (r.alpha > 0) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, r.alpha);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.width;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    this.rings = this.rings.filter((r) => r.alpha > 0.02);

    // Particles
    for (const p of this.particles) {
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.985;
      p.rot += p.vrot * dt;
      p.life -= dt;
      if (p.life > 0) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    // Floating +$ popups
    for (const f of this.floaters) {
      f.y -= dt * 58;
      f.life -= dt;
      if (f.life > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, f.life * 1.6);
        ctx.font = `800 ${Math.round(16 * f.scale)}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
        ctx.fillText(f.text, f.x + 1.5, f.y + 1.5);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }
}
