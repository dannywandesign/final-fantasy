/**
 * Active Time Battle (ATB) Engine — Wait Mode / Active Mode
 * ---------------------------------------------------------
 * Classic Final Fantasy IV–IX side-view combat:
 *  - Party stands on the right, enemies on the left.
 *  - ATB gauges fill based on each combatant's Speed stat (and Haste buffs).
 *  - In WAIT mode (default), ATB pauses whenever a hero's command menu is open.
 *  - Supports Attack, Magic, Job Skills, Limit Breaks, Items, Defend, and Flee.
 */

import { SPELLS, SKILLS, LIMITS } from '../data/spells.js';
import { ITEMS } from '../data/items.js';
import { createEncounter } from '../data/enemies.js';
import { grantExp } from '../data/party.js';
import { drawSprite } from './sprites.js';
import { audio } from './audio.js';

export class BattleEngine {
  constructor(callbacks) {
    this.cb = callbacks; // { onVictory, onDefeat, onFlee, onStateChange }
    this.active = false;
    this.waitMode = true;
    this.zone = 'meadow';
    this.party = [];
    this.enemies = [];
    this.inventory = {};
    this.readyQueue = [];
    this.activeHeroIndex = null;

    // UI submenu state
    this.menuStage = 'root'; // 'root' | 'magic' | 'skill' | 'item' | 'target'
    this.pendingAction = null;
    this.targetList = [];
    this.targetIndex = 0;

    // Visual effects & choreography
    this.animating = false;
    this.animTimer = 0;
    this.bannerText = '';
    this.bannerTimer = 0;
    this.floatingTexts = [];
    this.particles = [];
    this.heroOffsets = [];
    this.heroFlash = [];
    this.enemyOffsets = [];
    this.screenShake = 0;
    this.finished = false;
    this.bonusGil = 0;
  }

  start(party, inventory, zone = 'meadow') {
    this.active = true;
    this.finished = false;
    this.zone = zone;
    this.party = party;
    this.inventory = inventory;
    this.enemies = createEncounter(zone);
    this.readyQueue = [];
    this.activeHeroIndex = null;
    this.menuStage = 'root';
    this.pendingAction = null;
    this.floatingTexts = [];
    this.particles = [];
    this.animating = false;
    this.animTimer = 0;
    this.screenShake = 0;
    this.bonusGil = 0;

    this.heroOffsets = party.map(() => ({ x: 0, y: 0 }));
    this.heroFlash = party.map(() => 0);
    this.enemyOffsets = this.enemies.map(() => ({ x: 0, y: 0 }));

    // Seed initial ATB bars so combat begins briskly
    party.forEach((h) => {
      h.atb = h.hp > 0 ? 25 + Math.floor(Math.random() * 30) : 0;
      h.defending = false;
      h.buffs = { haste: 0, focus: 0, protect: 0 };
    });

    const isBoss = this.enemies.some((e) => e.isBoss);
    this.setBanner(
      isBoss ? 'BOSS BATTLE! Crystal Behemoth blocks your path!' : 'Enemies appeared! Ready your party!',
      2.2
    );
    this.notifyUI();
  }

  toggleWaitMode() {
    this.waitMode = !this.waitMode;
    this.notifyUI();
    return this.waitMode;
  }

  setBanner(text, duration = 2.0) {
    this.bannerText = text;
    this.bannerTimer = duration;
  }

  notifyUI() {
    this.cb.onStateChange?.();
  }

  getActiveHero() {
    return this.activeHeroIndex !== null ? this.party[this.activeHeroIndex] : null;
  }

  isPausedForMenu() {
    return this.waitMode && this.activeHeroIndex !== null;
  }

  // --- Menu Actions called from UI / Keyboard ---

  chooseRootCommand(cmd) {
    const hero = this.getActiveHero();
    if (!hero || this.animating || this.finished) return;

    if (cmd === 'attack') {
      audio.confirm();
      this.beginTargetSelection({ kind: 'attack', target: 'enemy', name: 'Attack' });
    } else if (cmd === 'magic') {
      if (!hero.spells.length) {
        audio.error();
        return;
      }
      audio.confirm();
      this.menuStage = 'magic';
      this.notifyUI();
    } else if (cmd === 'skill') {
      audio.confirm();
      this.menuStage = 'skill';
      this.notifyUI();
    } else if (cmd === 'limit') {
      if (hero.limitGauge < 100) {
        audio.error();
        return;
      }
      const lim = LIMITS[hero.limit];
      audio.confirm();
      this.selectAbility(lim, true);
    } else if (cmd === 'item') {
      audio.confirm();
      this.menuStage = 'item';
      this.notifyUI();
    } else if (cmd === 'defend') {
      audio.confirm();
      this.executeHeroDefend(hero, this.activeHeroIndex);
    } else if (cmd === 'flee') {
      this.executeFlee(hero, this.activeHeroIndex);
    }
  }

  selectAbility(ability, isLimit = false) {
    const hero = this.getActiveHero();
    if (!hero) return;
    if (!isLimit && hero.mp < ability.mp) {
      audio.error();
      this.setBanner(`Not enough MP for ${ability.name}!`, 1.4);
      return;
    }

    const action = { ...ability, isLimit };
    if (action.target === 'all_enemies' || action.target === 'all_allies' || action.target === 'self') {
      audio.confirm();
      this.executeHeroAction(hero, this.activeHeroIndex, action, null);
    } else {
      audio.confirm();
      this.beginTargetSelection(action);
    }
  }

  selectItem(itemId) {
    const qty = this.inventory[itemId] || 0;
    const item = ITEMS[itemId];
    if (!item || qty <= 0) {
      audio.error();
      return;
    }
    audio.confirm();
    this.beginTargetSelection({ kind: 'item', item, target: item.target, name: item.name });
  }

  beginTargetSelection(action) {
    this.pendingAction = action;
    if (action.target === 'enemy') {
      this.targetList = this.enemies
        .map((e, idx) => ({ type: 'enemy', idx, unit: e }))
        .filter((t) => t.unit.hp > 0);
    } else if (action.target === 'ally') {
      this.targetList = this.party
        .map((h, idx) => ({ type: 'hero', idx, unit: h }))
        .filter((t) => t.unit.hp > 0);
    } else if (action.target === 'ko_ally') {
      this.targetList = this.party
        .map((h, idx) => ({ type: 'hero', idx, unit: h }))
        .filter((t) => t.unit.hp <= 0);
      if (this.targetList.length === 0) {
        audio.error();
        this.setBanner('No fallen allies need reviving!', 1.5);
        this.pendingAction = null;
        return;
      }
    }
    this.targetIndex = 0;
    this.menuStage = 'target';
    this.notifyUI();
  }

  confirmTarget(idx = this.targetIndex) {
    if (this.menuStage !== 'target' || !this.pendingAction) return;
    const target = this.targetList[idx];
    if (!target) return;
    audio.confirm();
    const hero = this.getActiveHero();
    const heroIdx = this.activeHeroIndex;
    const action = this.pendingAction;
    this.executeHeroAction(hero, heroIdx, action, target);
  }

  cancelSubmenu() {
    if (this.menuStage === 'target') {
      audio.cancel();
      this.pendingAction = null;
      this.menuStage = 'root';
      this.notifyUI();
    } else if (this.menuStage !== 'root') {
      audio.cancel();
      this.menuStage = 'root';
      this.notifyUI();
    }
  }

  /** Allows clicking directly on a sprite on the battle canvas when choosing a target. */
  handleCanvasClick(mx, my) {
    if (this.menuStage !== 'target' || !this.targetList.length) return;
    for (let i = 0; i < this.targetList.length; i++) {
      const t = this.targetList[i];
      const pos = t.type === 'enemy' ? this.getEnemyPos(t.idx) : this.getHeroPos(t.idx);
      const boxW = t.type === 'enemy' && t.unit.isBoss ? 115 : 64;
      const boxH = t.type === 'enemy' && t.unit.isBoss ? 90 : 60;
      if (mx >= pos.x - 10 && mx <= pos.x + boxW && my >= pos.y - 10 && my <= pos.y + boxH) {
        this.confirmTarget(i);
        return;
      }
    }
  }

  // --- Action Execution & Combat Math ---

  consumeHeroTurn(hero, heroIdx, nextAtb = 0) {
    hero.atb = nextAtb;
    // Tick down buffs on turn end
    if (hero.buffs.haste > 0) hero.buffs.haste -= 1;
    if (hero.buffs.protect > 0) hero.buffs.protect -= 1;
    if (hero.buffs.focus > 0) hero.buffs.focus -= 1;

    this.readyQueue = this.readyQueue.filter((i) => i !== heroIdx);
    this.activeHeroIndex = null;
    this.menuStage = 'root';
    this.pendingAction = null;
    this.advanceReadyQueue();
    this.notifyUI();
  }

  advanceReadyQueue() {
    this.readyQueue = this.readyQueue.filter((i) => this.party[i] && this.party[i].hp > 0);
    if (this.activeHeroIndex === null && this.readyQueue.length > 0 && !this.finished) {
      this.activeHeroIndex = this.readyQueue[0];
      this.menuStage = 'root';
      this.party[this.activeHeroIndex].defending = false;
      audio.atbReady();
    }
  }

  executeHeroDefend(hero, heroIdx) {
    hero.defending = true;
    const mpGain = Math.min(hero.maxMp - hero.mp, 3);
    hero.mp += mpGain;
    const pos = this.getHeroPos(heroIdx);
    this.spawnFloatingText(pos.x + 18, pos.y - 6, mpGain > 0 ? `DEF +${mpGain}MP` : 'DEFEND', '#90e0ef');
    this.setBanner(`${hero.name} braces for impact!`, 1.4);
    this.consumeHeroTurn(hero, heroIdx, 30);
  }

  executeFlee(hero, heroIdx) {
    if (this.enemies.some((e) => e.isBoss)) {
      audio.error();
      this.setBanner("Can't escape from a Boss Battle!", 1.8);
      return;
    }
    if (Math.random() < 0.78) {
      audio.cancel();
      this.finished = true;
      this.active = false;
      this.cb.onFlee();
    } else {
      audio.error();
      this.setBanner(`${hero.name} couldn't find an opening to flee!`, 1.5);
      this.consumeHeroTurn(hero, heroIdx, 20);
    }
  }

  executeHeroAction(hero, heroIdx, action, target) {
    this.animating = true;
    this.animTimer = 0.55;
    hero.defending = false;

    if (action.isLimit) {
      hero.limitGauge = 0;
    } else if (action.mp) {
      hero.mp = Math.max(0, hero.mp - action.mp);
    }

    // Step forward animation
    this.heroOffsets[heroIdx].x = -26;

    if (action.kind === 'attack' || action.kind === 'physical_damage') {
      const hits = action.hits || 1;
      const enemy = target.unit;
      const ePos = this.getEnemyPos(target.idx);
      let totalDmg = 0;
      let anyCrit = false;

      for (let h = 0; h < hits; h++) {
        const power = action.power || 1.0;
        const crit = Math.random() < (hero.job === 'Rogue' ? 0.2 : 0.1);
        if (crit) anyCrit = true;
        const raw = (hero.atk * 2.15 * power - enemy.def * 0.85) * (0.9 + Math.random() * 0.2);
        const dmg = Math.max(4, Math.round(raw * (crit ? 1.55 : 1)));
        enemy.hp = Math.max(0, enemy.hp - dmg);
        totalDmg += dmg;
        this.spawnFloatingText(
          ePos.x + 22 + h * 14,
          ePos.y - h * 14,
          crit ? `${dmg}!` : `${dmg}`,
          crit ? '#ffd166' : '#ffffff'
        );
      }

      audio.hit();
      enemy.flashTimer = 0.28;
      enemy.shakeTimer = 0.28;
      this.spawnParticles(ePos.x + 28, ePos.y + 24, action.color || '#ffffff', 12);
      this.screenShake = action.isLimit ? 8 : 4;

      // Build Limit gauge slightly on dealing damage
      if (!action.isLimit) hero.limitGauge = Math.min(100, hero.limitGauge + 12);

      let extra = '';
      if (action.stealGil) {
        const stolen = 12 + Math.floor(Math.random() * 18);
        this.bonusGil += stolen;
        extra = ` Stole ${stolen} Gil!`;
      }
      this.setBanner(
        `${hero.name} uses ${action.name} on ${enemy.displayName} for ${totalDmg} dmg!${anyCrit ? ' CRIT!' : ''}${extra}`,
        1.8
      );
    } else if (action.kind === 'magic_damage') {
      audio.magic();
      const targets =
        action.target === 'all_enemies'
          ? this.enemies.map((u, idx) => ({ unit: u, idx })).filter((t) => t.unit.hp > 0)
          : [target];

      const focusMult = hero.buffs.focus > 0 ? 1.45 : 1.0;
      let total = 0;
      let tag = '';

      for (const t of targets) {
        const enemy = t.unit;
        const ePos = this.getEnemyPos(t.idx);
        let elemMult = 1.0;
        let color = '#ffffff';
        if (action.element && enemy.weaknesses?.includes(action.element)) {
          elemMult = 1.65;
          color = '#5ce1ff';
          tag = ' WEAK!';
        } else if (action.element && enemy.resistances?.includes(action.element)) {
          elemMult = 0.55;
          color = '#94a3b8';
          tag = ' RESIST';
        }
        const raw = (hero.mag * 2.35 * action.power * focusMult - enemy.mdef * 0.7) * (0.92 + Math.random() * 0.16);
        const dmg = Math.max(5, Math.round(raw * elemMult));
        enemy.hp = Math.max(0, enemy.hp - dmg);
        enemy.flashTimer = 0.3;
        enemy.shakeTimer = 0.25;
        total += dmg;
        this.spawnParticles(ePos.x + 28, ePos.y + 24, action.color || '#5ce1ff', 16);
        this.spawnFloatingText(ePos.x + 20, ePos.y, `${dmg}${elemMult > 1 ? '★' : ''}`, color);
      }

      if (!action.isLimit) hero.limitGauge = Math.min(100, hero.limitGauge + 10);
      this.screenShake = action.isLimit ? 9 : 4;
      this.setBanner(
        `${hero.name} casts ${action.name}! ${total} damage!${tag}`,
        1.9
      );
    } else if (action.kind === 'heal') {
      audio.heal();
      const targets =
        action.target === 'all_allies'
          ? this.party.map((u, idx) => ({ unit: u, idx })).filter((t) => action.revive || t.unit.hp > 0)
          : [target];

      for (const t of targets) {
        const ally = t.unit;
        const hPos = this.getHeroPos(t.idx);
        const healAmt = Math.max(15, Math.round(hero.mag * 2.2 * action.power * (0.95 + Math.random() * 0.1)));
        if (ally.hp <= 0 && action.revive) {
          ally.hp = Math.min(ally.maxHp, healAmt);
        } else if (ally.hp > 0) {
          ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
        }
        this.spawnParticles(hPos.x + 20, hPos.y + 20, action.color || '#6dff9b', 12);
        this.spawnFloatingText(hPos.x + 14, hPos.y - 4, `+${healAmt}`, '#6dff9b');
      }
      this.setBanner(`${hero.name} casts ${action.name}!`, 1.7);
    } else if (action.kind === 'buff') {
      audio.heal();
      const targets =
        action.target === 'all_allies'
          ? this.party.map((u, idx) => ({ unit: u, idx })).filter((t) => t.unit.hp > 0)
          : action.target === 'self'
            ? [{ unit: hero, idx: heroIdx }]
            : [target];

      for (const t of targets) {
        t.unit.buffs[action.buff] = action.duration;
        if (action.mpRestore) {
          t.unit.mp = Math.min(t.unit.maxMp, t.unit.mp + action.mpRestore);
        }
        const hPos = this.getHeroPos(t.idx);
        this.spawnParticles(hPos.x + 20, hPos.y + 20, action.color || '#c77dff', 12);
        const label = action.mpRestore ? `FOCUS +${action.mpRestore}MP` : action.buff.toUpperCase();
        this.spawnFloatingText(hPos.x + 6, hPos.y - 4, label, action.color || '#c77dff');
      }
      this.setBanner(`${hero.name} uses ${action.name}!`, 1.7);
    } else if (action.kind === 'item') {
      const item = action.item;
      this.inventory[item.id] = Math.max(0, (this.inventory[item.id] || 0) - 1);
      const ally = target.unit;
      const hPos = this.getHeroPos(target.idx);
      audio.heal();
      this.spawnParticles(hPos.x + 20, hPos.y + 20, item.color, 12);

      if (item.effect === 'heal_hp') {
        ally.hp = Math.min(ally.maxHp, ally.hp + item.amount);
        this.spawnFloatingText(hPos.x + 14, hPos.y - 4, `+${item.amount}`, '#6dff9b');
      } else if (item.effect === 'heal_mp') {
        ally.mp = Math.min(ally.maxMp, ally.mp + item.amount);
        this.spawnFloatingText(hPos.x + 14, hPos.y - 4, `+${item.amount} MP`, '#6ecbff');
      } else if (item.effect === 'revive') {
        ally.hp = Math.max(1, Math.round(ally.maxHp * item.amount));
        ally.atb = 20;
        this.spawnFloatingText(hPos.x + 8, hPos.y - 4, 'REVIVED!', '#ffd166');
      }
      this.setBanner(`${hero.name} used ${item.name} on ${ally.name}!`, 1.7);
    }

    this.consumeHeroTurn(hero, heroIdx, 0);
    this.checkBattleEnd();
  }

  executeEnemyTurn(enemy, enemyIdx) {
    const livingHeroes = this.party
      .map((h, idx) => ({ unit: h, idx }))
      .filter((t) => t.unit.hp > 0);
    if (!livingHeroes.length) return;

    enemy.atb = 0;
    this.animating = true;
    this.animTimer = 0.65;
    this.enemyOffsets[enemyIdx].x = 22;

    let move;
    if (enemy.chargedMove && enemy.specialMoves?.[enemy.chargedMove]) {
      move = enemy.specialMoves[enemy.chargedMove];
      enemy.chargedMove = null;
    } else {
      const totalWeight = enemy.moves.reduce((s, m) => s + m.weight, 0);
      let roll = Math.random() * totalWeight;
      move = enemy.moves[0];
      for (const m of enemy.moves) {
        roll -= m.weight;
        if (roll <= 0) {
          move = m;
          break;
        }
      }
    }

    if (move.kind === 'charge') {
      enemy.chargedMove = move.nextMove;
      const ePos = this.getEnemyPos(enemyIdx);
      audio.magic();
      this.spawnParticles(ePos.x + 48, ePos.y + 36, '#ff4dff', 20);
      this.spawnFloatingText(ePos.x + 12, ePos.y - 6, 'CHARGING!', '#ff4dff');
      this.setBanner(`${enemy.displayName} gathers blinding crystal energy! (Defend!)`, 2.4);
      this.notifyUI();
      return;
    }

    const targets =
      move.kind === 'physical_all' || move.kind === 'magic_all'
        ? livingHeroes
        : [livingHeroes[Math.floor(Math.random() * livingHeroes.length)]];

    const isMagic = move.kind === 'magic' || move.kind === 'magic_all';
    if (isMagic) audio.magic();
    else audio.hit();

    for (const t of targets) {
      const hero = t.unit;
      const hPos = this.getHeroPos(t.idx);
      const stat = isMagic ? enemy.mag : enemy.atk;
      const def = isMagic ? hero.mdef : hero.def;
      let raw = (stat * 1.95 * move.power - def * 0.85) * (0.9 + Math.random() * 0.2);
      if (hero.defending) raw *= 0.5;
      if (hero.buffs.protect > 0) raw *= 0.72;
      const dmg = Math.max(3, Math.round(raw));

      hero.hp = Math.max(0, hero.hp - dmg);
      hero.limitGauge = Math.min(100, hero.limitGauge + Math.round((dmg / hero.maxHp) * 65) + 12);
      this.heroFlash[t.idx] = 0.3;
      this.spawnParticles(hPos.x + 20, hPos.y + 20, move.color || '#ff595e', 10);
      this.spawnFloatingText(hPos.x + 16, hPos.y - 4, `${dmg}`, '#ff6b6b');

      if (hero.hp <= 0) {
        hero.atb = 0;
        this.readyQueue = this.readyQueue.filter((i) => i !== t.idx);
        if (this.activeHeroIndex === t.idx) {
          this.activeHeroIndex = null;
          this.menuStage = 'root';
          this.pendingAction = null;
        }
      }
    }

    this.screenShake = move.kind.endsWith('_all') ? 8 : 4;
    this.setBanner(`${enemy.displayName} uses ${move.name}!`, 1.7);
    this.advanceReadyQueue();
    this.checkBattleEnd();
    this.notifyUI();
  }

  checkBattleEnd() {
    if (this.finished) return;

    const enemiesAlive = this.enemies.some((e) => e.hp > 0);
    if (!enemiesAlive) {
      this.finished = true;
      audio.victory();

      const totalExp = this.enemies.reduce((s, e) => s + e.exp, 0);
      const totalGil = this.enemies.reduce((s, e) => s + e.gil, 0) + this.bonusGil;
      const drops = [];
      for (const e of this.enemies) {
        if (e.drop && Math.random() <= e.drop.chance) {
          drops.push(e.drop.itemId);
        }
      }

      const levelUps = [];
      for (const h of this.party) {
        levelUps.push(...grantExp(h, totalExp));
      }

      const isBoss = this.enemies.some((e) => e.isBoss);
      setTimeout(() => {
        if (!this.active) return;
        this.active = false;
        this.cb.onVictory({ exp: totalExp, gil: totalGil, drops, levelUps, isBoss });
      }, 900);
      return;
    }

    const partyAlive = this.party.some((h) => h.hp > 0);
    if (!partyAlive) {
      this.finished = true;
      audio.error();
      setTimeout(() => {
        if (!this.active) return;
        this.active = false;
        this.cb.onDefeat();
      }, 950);
    }
  }

  // --- Update & Render Loop ---

  update(dt) {
    if (!this.active) return;

    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 28);

    // Smoothly return lunge offsets
    for (const o of this.heroOffsets) {
      o.x *= Math.pow(0.002, dt);
    }
    for (const o of this.enemyOffsets) {
      o.x *= Math.pow(0.002, dt);
    }
    for (let i = 0; i < this.heroFlash.length; i++) {
      this.heroFlash[i] = Math.max(0, this.heroFlash[i] - dt);
    }
    for (const e of this.enemies) {
      e.flashTimer = Math.max(0, (e.flashTimer || 0) - dt);
      e.shakeTimer = Math.max(0, (e.shakeTimer || 0) - dt);
    }

    // Update floating combat text
    for (const ft of this.floatingTexts) {
      ft.y -= dt * 28;
      ft.life -= dt;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);

    // Update particles
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    if (this.animating) {
      this.animTimer -= dt;
      if (this.animTimer <= 0) {
        this.animating = false;
        this.advanceReadyQueue();
        this.notifyUI();
      }
      return;
    }

    if (this.finished) return;

    // Advance ATB gauges unless Wait Mode paused on command menu
    if (!this.isPausedForMenu()) {
      let uiDirty = false;
      this.party.forEach((hero, idx) => {
        if (hero.hp <= 0 || hero.atb >= 100) return;
        const hasteMult = hero.buffs.haste > 0 ? 1.55 : 1.0;
        hero.atb = Math.min(100, hero.atb + dt * (11 + hero.speed * 1.15) * hasteMult);
        if (hero.atb >= 100 && !this.readyQueue.includes(idx)) {
          this.readyQueue.push(idx);
          uiDirty = true;
        }
      });

      if (this.activeHeroIndex === null && this.readyQueue.length > 0) {
        this.advanceReadyQueue();
        uiDirty = true;
      }

      // Enemies tick ATB if not paused
      if (!this.isPausedForMenu()) {
        for (let i = 0; i < this.enemies.length; i++) {
          const enemy = this.enemies[i];
          if (enemy.hp <= 0) continue;
          enemy.atb = Math.min(100, enemy.atb + dt * (9.5 + enemy.speed * 1.05));
          if (enemy.atb >= 100) {
            this.executeEnemyTurn(enemy, i);
            break;
          }
        }
      }

      if (uiDirty) this.notifyUI();
    }
  }

  getHeroPos(idx) {
    return {
      x: 472 + (idx % 2) * 26,
      y: 112 + idx * 54,
    };
  }

  getEnemyPos(idx) {
    const enemy = this.enemies[idx];
    if (enemy?.isBoss) {
      return { x: 96, y: 126 };
    }
    const count = this.enemies.length;
    const baseY = count === 1 ? 155 : 118;
    const spacing = count === 2 ? 96 : 68;
    return {
      x: 116 + (idx % 2) * 34,
      y: baseY + idx * spacing,
    };
  }

  spawnFloatingText(x, y, text, color) {
    this.floatingTexts.push({ x, y, text, color, life: 1.05 });
  }

  spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 45 + Math.random() * 95;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        size: 3 + Math.random() * 3,
        life: 0.45 + Math.random() * 0.2,
      });
    }
  }

  renderBackdrop(ctx, width, height, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, height * 0.48);
    if (this.zone === 'boss' || this.zone === 'ruins') {
      sky.addColorStop(0, '#161124');
      sky.addColorStop(1, '#342647');
    } else if (this.zone === 'forest') {
      sky.addColorStop(0, '#182620');
      sky.addColorStop(1, '#365442');
    } else {
      sky.addColorStop(0, '#2a3d52');
      sky.addColorStop(1, '#788f8e');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height * 0.48);

    // Distant mountains / silhouettes
    ctx.fillStyle = this.zone === 'boss' || this.zone === 'ruins' ? '#241b36' : '#354542';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.48);
    ctx.lineTo(95, height * 0.25);
    ctx.lineTo(190, height * 0.48);
    ctx.lineTo(310, height * 0.2);
    ctx.lineTo(445, height * 0.48);
    ctx.lineTo(560, height * 0.26);
    ctx.lineTo(width, height * 0.48);
    ctx.closePath();
    ctx.fill();

    // Twinkling stars in ruins/boss
    if (this.zone === 'boss' || this.zone === 'ruins') {
      ctx.fillStyle = 'rgba(235, 224, 196, 0.65)';
      for (let i = 0; i < 24; i++) {
        const sx = (i * 97) % width;
        const sy = (i * 53) % (height * 0.35);
        const tw = 1 + Math.sin(time * 0.004 + i) * 1;
        ctx.fillRect(sx, sy, tw, tw);
      }
    }

    // Ground plane
    const ground = ctx.createLinearGradient(0, height * 0.46, 0, height);
    if (this.zone === 'boss' || this.zone === 'ruins') {
      ground.addColorStop(0, '#443c4d');
      ground.addColorStop(1, '#27222e');
    } else if (this.zone === 'forest') {
      ground.addColorStop(0, '#3a5738');
      ground.addColorStop(1, '#233622');
    } else {
      ground.addColorStop(0, '#5e7a48');
      ground.addColorStop(1, '#3b522f');
    }
    ctx.fillStyle = ground;
    ctx.fillRect(0, height * 0.46, width, height * 0.54);

    // Subtle warm horizon mist
    ctx.fillStyle = 'rgba(232, 214, 178, 0.16)';
    ctx.fillRect(0, height * 0.46, width, 2);
  }

  render(ctx, width, height, time) {
    ctx.save();
    if (this.screenShake > 0) {
      const sx = (Math.random() - 0.5) * this.screenShake * 2;
      const sy = (Math.random() - 0.5) * this.screenShake * 2;
      ctx.translate(sx, sy);
    }

    this.renderBackdrop(ctx, width, height, time);

    const selectedTarget =
      this.menuStage === 'target' ? this.targetList[this.targetIndex] : null;

    // Render enemies (left side)
    this.enemies.forEach((enemy, idx) => {
      if (enemy.hp <= 0) return;
      const base = this.getEnemyPos(idx);
      const off = this.enemyOffsets[idx] || { x: 0, y: 0 };
      const shake = enemy.shakeTimer > 0 ? Math.sin(time * 0.09) * 5 : 0;
      const bob = Math.sin(time * 0.004 + idx * 1.6) * 2.5;
      const scale = enemy.isBoss ? 6.2 : 4.2;
      const x = base.x + off.x + shake;
      const y = base.y + bob;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(x + (enemy.isBoss ? 48 : 26), y + (enemy.isBoss ? 72 : 42), enemy.isBoss ? 40 : 22, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      drawSprite(ctx, enemy.sprite, x, y, scale, {
        tint: enemy.flashTimer > 0 ? 'rgba(255, 255, 255, 0.7)' : null,
      });

      // Enemy name & HP bar
      const barW = enemy.isBoss ? 110 : 62;
      const hpRatio = Math.max(0, enemy.hp / enemy.maxHp);
      ctx.fillStyle = 'rgba(10, 16, 40, 0.8)';
      ctx.fillRect(x - 2, y - 16, barW + 4, 10);
      ctx.fillStyle = enemy.chargedMove ? '#ff4dff' : '#e63946';
      ctx.fillRect(x, y - 14, barW * hpRatio, 6);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(enemy.displayName, x, y - 20);

      // Target arrow
      if (selectedTarget?.type === 'enemy' && selectedTarget.idx === idx) {
        const pulse = Math.sin(time * 0.012) * 5;
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 18px monospace';
        ctx.fillText('▶', x - 22 + pulse, y + 28);
      }
    });

    // Render heroes (right side, facing left)
    this.party.forEach((hero, idx) => {
      const base = this.getHeroPos(idx);
      const off = this.heroOffsets[idx] || { x: 0, y: 0 };
      const isActive = this.activeHeroIndex === idx && hero.hp > 0;
      const stepForward = isActive ? -18 : 0;
      const bob = hero.hp > 0 ? Math.sin(time * 0.005 + idx) * 1.5 : 0;
      const x = base.x + off.x + stepForward;
      const y = base.y + bob;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(x + 22, y + 40, 16, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Active hero highlight ring
      if (isActive) {
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x + 22, y + 40, 21, 7, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      drawSprite(ctx, hero.sprite, x, y, 3.6, {
        flipX: true,
        ko: hero.hp <= 0,
        tint: this.heroFlash[idx] > 0 ? 'rgba(255, 80, 80, 0.65)' : null,
      });

      // Buff tags
      const badges = [];
      if (hero.defending) badges.push('DEF');
      if (hero.buffs.haste > 0) badges.push('HST');
      if (hero.buffs.protect > 0) badges.push('PRT');
      if (hero.buffs.focus > 0) badges.push('FOC');
      if (badges.length && hero.hp > 0) {
        ctx.fillStyle = '#9bf6ff';
        ctx.font = 'bold 9px monospace';
        ctx.fillText(badges.join(' '), x + 4, y - 4);
      }

      // Target cursor on ally
      if (selectedTarget?.type === 'hero' && selectedTarget.idx === idx) {
        const pulse = Math.sin(time * 0.012) * 5;
        ctx.fillStyle = '#6dff9b';
        ctx.font = 'bold 18px monospace';
        ctx.fillText('▶', x - 20 + pulse, y + 26);
      }
    });

    // Particles
    for (const p of this.particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life * 2);
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Floating damage/heal text
    ctx.font = 'bold 16px monospace';
    for (const ft of this.floatingTexts) {
      ctx.fillStyle = '#090d1f';
      ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }

    // Top Battle Message Banner
    if (this.bannerText && this.bannerTimer > 0) {
      ctx.fillStyle = 'rgba(26, 20, 15, 0.92)';
      ctx.fillRect(28, 12, width - 56, 28);
      ctx.strokeStyle = '#c49f5e';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(28, 12, width - 56, 28);
      ctx.fillStyle = '#f2e6cf';
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.bannerText, width / 2, 30);
      ctx.textAlign = 'left';
    }

    ctx.restore();
  }
}
