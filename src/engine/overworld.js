/**
 * Overworld Exploration Engine
 * ----------------------------
 * Handles tile-based movement, smooth interpolation, camera scrolling,
 * NPC dialogue, treasure chests, Inn/Shop/Boss interactions, and random encounters.
 */

import { MAP_GRID, TILE_SIZE, TILE_INFO, NPCS, CHESTS, PLAYER_START } from '../data/world.js';
import { drawTile, drawSprite, drawChest } from './sprites.js';
import { audio } from './audio.js';

export class OverworldEngine {
  constructor(callbacks) {
    this.cb = callbacks; // { onEncounter, onDialogue, onInn, onShop, onBoss, onChest, onZoneChange }
    this.reset();
  }

  reset(savedState = null) {
    this.x = savedState?.x ?? PLAYER_START.x;
    this.y = savedState?.y ?? PLAYER_START.y;
    this.renderX = this.x;
    this.renderY = this.y;
    this.fromX = this.x;
    this.fromY = this.y;
    this.moving = false;
    this.moveTimer = 0;
    this.moveDuration = 0.14;
    this.facing = { dx: 0, dy: 1 };
    this.stepCount = 0;
    this.danger = 0; // 0..100 random encounter buildup
    this.openedChests = new Set(savedState?.openedChests || []);
    this.bossDefeated = Boolean(savedState?.bossDefeated);
    this.heldDirs = [];
    this.flashTimer = 0;
  }

  exportState() {
    return {
      x: this.x,
      y: this.y,
      openedChests: [...this.openedChests],
      bossDefeated: this.bossDefeated,
    };
  }

  getTile(tx, ty) {
    if (ty < 0 || ty >= MAP_GRID.length) return '~';
    if (tx < 0 || tx >= MAP_GRID[0].length) return '~';
    return MAP_GRID[ty][tx];
  }

  getCurrentZoneName() {
    const ch = this.getTile(this.x, this.y);
    return TILE_INFO[ch]?.name || 'Overworld';
  }

  setDirHeld(dir, isDown) {
    if (isDown) {
      if (!this.heldDirs.includes(dir)) this.heldDirs.unshift(dir);
    } else {
      this.heldDirs = this.heldDirs.filter((d) => d !== dir);
    }
  }

  clearInput() {
    this.heldDirs = [];
  }

  dirToDelta(dir) {
    switch (dir) {
      case 'up': return { dx: 0, dy: -1 };
      case 'down': return { dx: 0, dy: 1 };
      case 'left': return { dx: -1, dy: 0 };
      case 'right': return { dx: 1, dy: 0 };
      default: return { dx: 0, dy: 0 };
    }
  }

  isBlocked(tx, ty) {
    const ch = this.getTile(tx, ty);
    const info = TILE_INFO[ch];
    if (!info || !info.walkable) return true;
    if (NPCS.some((n) => n.x === tx && n.y === ty)) return true;
    if (CHESTS.some((c) => c.x === tx && c.y === ty)) return true;
    return false;
  }

  tryMove(dx, dy) {
    if (this.moving || this.flashTimer > 0) return;
    this.facing = { dx, dy };
    const nx = this.x + dx;
    const ny = this.y + dy;

    // Auto-interact if walking into an NPC or chest
    const npc = NPCS.find((n) => n.x === nx && n.y === ny);
    if (npc) {
      this.clearInput();
      audio.confirm();
      this.cb.onDialogue(npc.dialogue);
      return;
    }

    const chest = CHESTS.find((c) => c.x === nx && c.y === ny);
    if (chest) {
      this.clearInput();
      this.openChest(chest);
      return;
    }

    if (this.isBlocked(nx, ny)) return;

    this.fromX = this.x;
    this.fromY = this.y;
    this.x = nx;
    this.y = ny;
    this.moving = true;
    this.moveTimer = 0;
  }

  interact() {
    if (this.moving || this.flashTimer > 0) return;
    const tx = this.x + this.facing.dx;
    const ty = this.y + this.facing.dy;

    const npc = NPCS.find((n) => n.x === tx && n.y === ty);
    if (npc) {
      audio.confirm();
      this.cb.onDialogue(npc.dialogue);
      return;
    }

    const chest = CHESTS.find((c) => c.x === tx && c.y === ty);
    if (chest) {
      this.openChest(chest);
      return;
    }

    // Check current or faced tile for Inn / Shop / Boss
    for (const [cx, cy] of [[this.x, this.y], [tx, ty]]) {
      const info = TILE_INFO[this.getTile(cx, cy)];
      if (info?.action === 'inn') {
        audio.confirm();
        this.cb.onInn();
        return;
      }
      if (info?.action === 'shop') {
        audio.confirm();
        this.cb.onShop();
        return;
      }
      if (info?.action === 'boss') {
        audio.confirm();
        this.cb.onBoss(this.bossDefeated);
        return;
      }
    }
  }

  openChest(chest) {
    if (this.openedChests.has(chest.id)) {
      audio.cursor();
      this.cb.onDialogue(['The treasure chest is empty.']);
      return;
    }
    this.openedChests.add(chest.id);
    audio.chest();
    this.cb.onChest(chest);
  }

  onStepFinished() {
    this.stepCount += 1;
    const tileChar = this.getTile(this.x, this.y);
    const info = TILE_INFO[tileChar];
    this.cb.onZoneChange(info?.name || 'Overworld', this.danger);

    if (info?.action === 'inn') {
      this.clearInput();
      this.cb.onInn();
      return;
    }
    if (info?.action === 'shop') {
      this.clearInput();
      this.cb.onShop();
      return;
    }
    if (info?.action === 'boss') {
      this.clearInput();
      this.cb.onBoss(this.bossDefeated);
      return;
    }

    if (info?.encounter) {
      this.danger = Math.min(100, this.danger + info.rate + Math.floor(Math.random() * 11));
      this.cb.onZoneChange(info.name, this.danger);
      if (this.danger >= 100) {
        this.danger = 0;
        this.clearInput();
        audio.encounter();
        this.flashTimer = 0.42;
        this.pendingEncounterZone = info.encounter;
      }
    } else {
      // Safe tiles gradually calm encounter danger
      this.danger = Math.max(0, this.danger - 8);
      this.cb.onZoneChange(info?.name || 'Overworld', this.danger);
    }
  }

  update(dt, paused) {
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0 && this.pendingEncounterZone) {
        const zone = this.pendingEncounterZone;
        this.pendingEncounterZone = null;
        this.cb.onEncounter(zone);
      }
      return;
    }

    if (paused) return;

    if (this.moving) {
      this.moveTimer += dt;
      const t = Math.min(1, this.moveTimer / this.moveDuration);
      this.renderX = this.fromX + (this.x - this.fromX) * t;
      this.renderY = this.fromY + (this.y - this.fromY) * t;
      if (t >= 1) {
        this.moving = false;
        this.renderX = this.x;
        this.renderY = this.y;
        this.onStepFinished();
      }
    }

    if (!this.moving && this.heldDirs.length > 0 && this.flashTimer <= 0) {
      const { dx, dy } = this.dirToDelta(this.heldDirs[0]);
      this.tryMove(dx, dy);
    }
  }

  render(ctx, width, height, time) {
    const mapW = MAP_GRID[0].length * TILE_SIZE;
    const mapH = MAP_GRID.length * TILE_SIZE;

    let camX = this.renderX * TILE_SIZE + TILE_SIZE / 2 - width / 2;
    let camY = this.renderY * TILE_SIZE + TILE_SIZE / 2 - height / 2;
    camX = Math.max(0, Math.min(Math.max(0, mapW - width), camX));
    camY = Math.max(0, Math.min(Math.max(0, mapH - height), camY));

    ctx.fillStyle = '#0d1b2a';
    ctx.fillRect(0, 0, width, height);

    const startCol = Math.max(0, Math.floor(camX / TILE_SIZE));
    const endCol = Math.min(MAP_GRID[0].length - 1, Math.ceil((camX + width) / TILE_SIZE));
    const startRow = Math.max(0, Math.floor(camY / TILE_SIZE));
    const endRow = Math.min(MAP_GRID.length - 1, Math.ceil((camY + height) / TILE_SIZE));

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const px = Math.round(c * TILE_SIZE - camX);
        const py = Math.round(r * TILE_SIZE - camY);
        const neighbors = {
          n: this.getTile(c, r - 1),
          s: this.getTile(c, r + 1),
          e: this.getTile(c + 1, r),
          w: this.getTile(c - 1, r),
        };
        drawTile(ctx, MAP_GRID[r][c], px, py, TILE_SIZE, time, c, r, neighbors);
      }
    }

    // Draw chests
    for (const chest of CHESTS) {
      const px = Math.round(chest.x * TILE_SIZE - camX);
      const py = Math.round(chest.y * TILE_SIZE - camY);
      drawChest(ctx, px, py, this.openedChests.has(chest.id));
    }

    // Draw NPCs
    for (const npc of NPCS) {
      const px = Math.round(npc.x * TILE_SIZE - camX);
      const py = Math.round(npc.y * TILE_SIZE - camY);
      const bob = Math.sin(time * 0.004 + npc.x) * 1.5;
      drawSprite(ctx, npc.sprite, px + 4, py + 4 + bob, 2);
    }

    // Draw Boss hover aura if undefeated
    if (!this.bossDefeated) {
      const bx = Math.round(14 * TILE_SIZE - camX);
      const by = Math.round(2 * TILE_SIZE - camY);
      const floatY = Math.sin(time * 0.005) * 3;
      drawSprite(ctx, 'behemoth', bx - 2, by - 4 + floatY, 2.2);
    }

    // Draw Lead Hero (Knight)
    const heroPx = Math.round(this.renderX * TILE_SIZE - camX);
    const heroPy = Math.round(this.renderY * TILE_SIZE - camY);
    const walkBob = this.moving ? Math.abs(Math.sin(this.moveTimer * 28)) * -3 : 0;
    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(heroPx + 16, heroPy + 27, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    drawSprite(ctx, 'knight', heroPx + 3, heroPy + 2 + walkBob, 2.2, {
      flipX: this.facing.dx < 0,
    });

    // Rustic wooden signpost plaque beside the Northern Bridge
    ctx.save();
    const signX = Math.round(13 * TILE_SIZE - camX + 6);
    const signY = Math.round(10 * TILE_SIZE - camY - 12);
    ctx.fillStyle = 'rgba(26, 20, 15, 0.86)';
    ctx.fillRect(signX - 54, signY - 11, 108, 15);
    ctx.strokeStyle = '#c49f5e';
    ctx.lineWidth = 1;
    ctx.strokeRect(signX - 53.5, signY - 10.5, 107, 14);
    ctx.font = 'bold 9px monospace';
    ctx.fillStyle = '#efe3c8';
    ctx.textAlign = 'center';
    ctx.fillText('▲ NORTHERN RUINS', signX, signY);
    ctx.restore();

    // Subtle warm sunlit vignette & floating dust motes for rustic atmosphere
    ctx.save();
    for (let i = 0; i < 14; i++) {
      const mx = ((i * 97 + time * 0.012 * ((i % 2) + 1)) % (width + 20)) - 10;
      const my = ((i * 59 + Math.sin(time * 0.0015 + i) * 14) % height + height) % height;
      const alpha = 0.16 + 0.18 * Math.abs(Math.sin(time * 0.002 + i));
      ctx.fillStyle = `rgba(247, 232, 188, ${alpha})`;
      ctx.fillRect(mx, my, 2, 2);
    }
    const vig = ctx.createRadialGradient(
      width / 2,
      height / 2,
      height * 0.36,
      width / 2,
      height / 2,
      width * 0.65
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(18, 12, 8, 0.32)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    // Classic battle encounter flash transition
    if (this.flashTimer > 0) {
      const alpha = Math.abs(Math.sin(this.flashTimer * 28)) * 0.85;
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.fillRect(0, 0, width, height);
    }
  }
}
