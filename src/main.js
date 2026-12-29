/**
 * LUCK BOX — RNG Card Clicker Engine
 * ----------------------------------
 * Press the center box to pull cards from 1 in 2 up to 1 in 10,000,000,000!
 * Earn cash on every pull, trigger 10th-pull Lucky Surges, drink luck potions,
 * evolve the box itself, and unlock every card in the collection.
 */

import { CARDS, RARITY_TIERS, rollCard, formatShort, formatOdds } from './data/cards.js';
import {
  UPGRADES,
  BOX_TIERS,
  POTIONS,
  getUpgradeCost,
  getLuckUpgradeMult,
  getCashUpgradeMult,
  getAutoRate,
  getSurgeMult,
  formatMult,
} from './data/shop.js';
import { sound } from './engine/audio.js';
import { VFXCanvas } from './engine/vfx.js';

const SAVE_KEY = 'luck_box_rng_save_v1';

// --- DOM Elements ---
const vfx = new VFXCanvas(document.getElementById('vfx-canvas'));

const elCash = document.getElementById('stat-cash');
const elLuck = document.getElementById('stat-luck');
const elBest = document.getElementById('stat-best');
const elPulls = document.getElementById('stat-pulls');
const elColCount = document.getElementById('collection-count');

const elLeftIndex = document.getElementById('left-index');
const elLeftHistory = document.getElementById('left-history');
const elShopUpgrades = document.getElementById('shop-upgrades');
const elShopBoxes = document.getElementById('shop-boxes');
const elShopPotions = document.getElementById('shop-potions');

const elBuffs = document.getElementById('active-buffs');
const elSpotlight = document.getElementById('card-spotlight');
const elCardTier = document.getElementById('card-tier');
const elCardTag = document.getElementById('card-tag');
const elCardIcon = document.getElementById('card-icon');
const elCardName = document.getElementById('card-name');
const elCardOdds = document.getElementById('card-odds');
const elCardFlavor = document.getElementById('card-flavor');
const elCardPayout = document.getElementById('card-payout');

const elBoxWrap = document.querySelector('.box-wrap');
const elBox = document.getElementById('luck-box');
const elBoxEmblem = document.getElementById('box-emblem');
const elBoxTierName = document.getElementById('box-tier-name');
const elSurgeTitle = document.getElementById('surge-title');
const elSurgeMultLabel = document.getElementById('surge-mult-label');
const elSurgePips = document.getElementById('surge-pips');

const elCutscene = document.getElementById('cutscene-overlay');
const elCutCard = document.getElementById('cutscene-card');
const elCutBadge = document.getElementById('cutscene-badge');
const elCutIcon = document.getElementById('cutscene-icon');
const elCutName = document.getElementById('cutscene-name');
const elCutOdds = document.getElementById('cutscene-odds');
const elCutFlavor = document.getElementById('cutscene-flavor');
const elCutCash = document.getElementById('cutscene-cash');
const elCutClose = document.getElementById('btn-cutscene-close');

const elSkipCutscene = document.getElementById('chk-skip-cutscene');
const elSoundBtn = document.getElementById('btn-sound');
const elResetBtn = document.getElementById('btn-reset');

// --- Game State ---
function createFreshState() {
  return {
    cash: 0,
    totalPulls: 0,
    surgeCounter: 0, // 0..9; when 9 -> next pull is 10th SURGE!
    bestOdds: 0,
    boxTier: 0,
    upgrades: { luck: 0, cash: 0, auto: 0, multi: 0, surge: 0 },
    discovered: {}, // cardId -> count
    history: [], // recent pulls [{ id, odds, cash }]
    timedBuffs: [], // [{ id, name, luckMult, remaining, color }]
    nextPullBuff: null, // { id, name, luckMult, color }
  };
}

let state = loadState();
let cutsceneOpen = false;
let autoAccum = 0;
let saveAccum = 0;

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createFreshState();
    const parsed = JSON.parse(raw);
    const fresh = createFreshState();
    return {
      ...fresh,
      ...parsed,
      upgrades: { ...fresh.upgrades, ...(parsed.upgrades || {}) },
      discovered: parsed.discovered || {},
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 40) : [],
      timedBuffs: Array.isArray(parsed.timedBuffs) ? parsed.timedBuffs : [],
      nextPullBuff: parsed.nextPullBuff || null,
    };
  } catch {
    return createFreshState();
  }
}

function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

// --- Derived Multipliers ---

function getBaseLuck() {
  const box = BOX_TIERS[state.boxTier] || BOX_TIERS[0];
  let mult = getLuckUpgradeMult(state.upgrades.luck) * box.luckMult;
  for (const b of state.timedBuffs) {
    mult *= b.luckMult;
  }
  return mult;
}

function getEffectiveLuckPreview() {
  let luck = getBaseLuck();
  if (state.surgeCounter >= 9) {
    luck *= getSurgeMult(state.upgrades.surge);
  }
  if (state.nextPullBuff) {
    luck *= state.nextPullBuff.luckMult;
  }
  return luck;
}

function getCashMultiplier() {
  const box = BOX_TIERS[state.boxTier] || BOX_TIERS[0];
  return getCashUpgradeMult(state.upgrades.cash) * box.cashMult;
}

// --- Core Pull Logic ---

function getBoxCenter() {
  const rect = elBox.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

function triggerPull(isAuto = false, clickCoords = null) {
  if (cutsceneOpen) return;

  const isSurge = state.surgeCounter >= 9;
  const surgeMult = isSurge ? getSurgeMult(state.upgrades.surge) : 1;
  const oneShot = state.nextPullBuff;

  let effectiveLuck = getBaseLuck() * surgeMult;
  if (oneShot) {
    effectiveLuck *= oneShot.luckMult;
    state.nextPullBuff = null;
  }

  // Advance surge meter
  state.surgeCounter = isSurge ? 0 : state.surgeCounter + 1;

  // Multi-pull: roll N cards per click, pay out all, spotlight the rarest!
  const pullCount = isAuto ? 1 : 1 + state.upgrades.multi;
  const cashMult = getCashMultiplier();

  let bestCard = null;
  let totalCash = 0;
  let hadNewDiscovery = false;
  let hadNewBest = false;

  for (let i = 0; i < pullCount; i++) {
    const card = rollCard(effectiveLuck);
    const earned = Math.max(1, Math.round(card.value * cashMult));
    totalCash += earned;
    state.totalPulls += 1;

    const prevCount = state.discovered[card.id] || 0;
    state.discovered[card.id] = prevCount + 1;
    const isNew = prevCount === 0;

    if (!bestCard || card.odds > bestCard.odds) {
      bestCard = card;
      hadNewDiscovery = isNew;
    } else if (card.id === bestCard.id && isNew) {
      hadNewDiscovery = true;
    }

    if (card.odds > state.bestOdds) {
      state.bestOdds = card.odds;
      hadNewBest = true;
    }
  }

  state.cash += totalCash;
  state.history.unshift({
    id: bestCard.id,
    name: bestCard.name,
    icon: bestCard.icon,
    odds: bestCard.odds,
    tier: bestCard.tier,
    cash: totalCash,
    surge: isSurge,
  });
  if (state.history.length > 40) state.history.pop();

  // Tactile box bounce
  elBox.classList.remove('pressed');
  void elBox.offsetWidth;
  if (!isAuto) {
    elBox.classList.add('pressed');
    setTimeout(() => elBox.classList.remove('pressed'), 90);
  }

  // Visual & Audio Juice!
  const tierInfo = RARITY_TIERS[bestCard.tier];
  const origin = clickCoords || getBoxCenter();
  sound.pull(tierInfo.fxLevel, isSurge);
  vfx.burst(
    origin.x,
    origin.y,
    tierInfo.color,
    tierInfo.fxLevel,
    `+$${formatShort(totalCash)}${pullCount > 1 ? ` (${pullCount}x)` : ''}`
  );

  // Update Spotlight Card
  renderCardSpotlight(bestCard, tierInfo, totalCash, pullCount, hadNewBest, hadNewDiscovery, isSurge);

  // Dramatic Cutscene for thrilling rare pulls!
  const shouldCutscene =
    !elSkipCutscene.checked &&
    (tierInfo.fxLevel >= 5 || (hadNewDiscovery && tierInfo.fxLevel >= 2) || (hadNewBest && tierInfo.fxLevel >= 3));

  if (shouldCutscene) {
    openCutscene(bestCard, tierInfo, totalCash, hadNewBest ? 'NEW BEST PULL!' : `${tierInfo.label} DISCOVERY!`);
  }

  renderTopStats();
  renderSurgeMeter();
  renderBuffs();
  renderCollection();
  renderHistory();
  refreshShopAffordability();
}

function renderCardSpotlight(card, tier, totalCash, pullCount, isBest, isNew, isSurge) {
  elSpotlight.classList.remove('empty', 'pop', 'shake');
  void elSpotlight.offsetWidth;

  elSpotlight.style.setProperty('--card-color', tier.color);
  elSpotlight.style.setProperty('--card-glow', tier.glow);

  elCardTier.textContent = isSurge ? `${tier.label} · ⚡ SURGE` : tier.label;
  elCardIcon.textContent = card.icon;
  elCardName.textContent = card.name;
  elCardOdds.textContent = formatOdds(card.odds);
  elCardFlavor.textContent = card.flavor;
  elCardPayout.textContent = `+$${formatShort(totalCash)}${pullCount > 1 ? ` across ${pullCount} cards` : ''}`;

  if (isBest) {
    elCardTag.textContent = 'NEW BEST!';
    elCardTag.classList.remove('hidden');
  } else if (isNew) {
    elCardTag.textContent = 'NEW!';
    elCardTag.classList.remove('hidden');
  } else {
    elCardTag.classList.add('hidden');
  }

  elSpotlight.classList.add(tier.fxLevel >= 3 ? 'shake' : 'pop');
}

function openCutscene(card, tier, totalCash, headline) {
  cutsceneOpen = true;
  elCutscene.style.setProperty('--cut-color', tier.color);
  elCutscene.style.setProperty('--cut-glow', tier.glow);
  elCutBadge.textContent = headline;
  elCutIcon.textContent = card.icon;
  elCutName.textContent = card.name;
  elCutOdds.textContent = formatOdds(card.odds);
  elCutFlavor.textContent = card.flavor;
  elCutCash.textContent = `+$${formatShort(totalCash)}`;
  elCutscene.classList.remove('hidden');

  // Extra celebratory fireworks around the cutscene card
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  vfx.burst(cx, cy, tier.color, Math.min(8, tier.fxLevel + 2));
}

function closeCutscene() {
  cutsceneOpen = false;
  elCutscene.classList.add('hidden');
}

// --- Rendering Functions ---

function renderTopStats() {
  elCash.textContent = `$${formatShort(state.cash)}`;
  elLuck.textContent = formatMult(getEffectiveLuckPreview());
  elBest.textContent = state.bestOdds > 0 ? `1 in ${formatShort(state.bestOdds)}` : '—';
  elPulls.textContent = formatShort(state.totalPulls);
  elColCount.textContent = `${Object.keys(state.discovered).length}/${CARDS.length}`;
}

function renderBoxAppearance() {
  const box = BOX_TIERS[state.boxTier] || BOX_TIERS[0];
  elBox.style.setProperty('--box-color', box.color);
  elBox.style.setProperty('--box-accent', box.accent);
  elBox.style.setProperty('--box-glow', `${box.color}66`);
  elBoxEmblem.textContent = box.badge;
  elBoxTierName.textContent = `${box.name} (${formatMult(box.luckMult)} Luck)`;
  elBoxTierName.style.setProperty('--box-accent', box.accent);
}

function renderSurgeMeter() {
  const mult = getSurgeMult(state.upgrades.surge);
  const ready = state.surgeCounter >= 9;
  elSurgeTitle.textContent = ready ? '⚡ LUCKY SURGE READY!' : 'LUCKY SURGE';
  elSurgeMultLabel.textContent = ready ? `NEXT PULL: ${formatMult(mult)}!` : `${formatMult(mult)} on 10th pull`;
  elBoxWrap.classList.toggle('surge-ready', ready);

  if (elSurgePips.children.length !== 10) {
    elSurgePips.innerHTML = '';
    for (let i = 0; i < 10; i++) {
      const pip = document.createElement('div');
      pip.className = `surge-pip ${i === 9 ? 'final' : ''}`;
      elSurgePips.appendChild(pip);
    }
  }
  for (let i = 0; i < 10; i++) {
    const filled = ready ? true : i < state.surgeCounter;
    elSurgePips.children[i].classList.toggle('filled', filled);
  }
}

function renderBuffs() {
  const pills = [];
  if (state.nextPullBuff) {
    pills.push(
      `<span class="buff-pill" style="border-color:${state.nextPullBuff.color}">⚡ NEXT PULL: ${formatMult(
        state.nextPullBuff.luckMult
      )} (${state.nextPullBuff.name})</span>`
    );
  }
  for (const b of state.timedBuffs) {
    pills.push(
      `<span class="buff-pill" style="border-color:${b.color}">🧪 ${b.name} ${formatMult(
        b.luckMult
      )} · ${Math.ceil(b.remaining)}s</span>`
    );
  }
  elBuffs.innerHTML = pills.join('');
}

function renderCollection() {
  elLeftIndex.innerHTML = CARDS.map((card) => {
    const count = state.discovered[card.id] || 0;
    const tier = RARITY_TIERS[card.tier];
    const unlocked = count > 0;
    return `
      <div class="col-row ${unlocked ? 'unlocked' : 'locked'}" style="--row-color:${tier.color}">
        <span class="col-icon">${unlocked ? card.icon : '❓'}</span>
        <div class="col-info">
          <div class="col-name">${unlocked ? card.name : '???'}</div>
          <div class="col-odds">${formatOdds(card.odds)} · ${tier.label}</div>
        </div>
        <span class="col-count">${unlocked ? `x${formatShort(count)}` : ''}</span>
      </div>`;
  }).join('');
}

function renderHistory() {
  if (!state.history.length) {
    elLeftHistory.innerHTML = '<div class="shop-desc" style="padding:10px;text-align:center;">No pulls yet — click the box!</div>';
    return;
  }
  elLeftHistory.innerHTML = state.history
    .map((h) => {
      const tier = RARITY_TIERS[h.tier];
      return `
        <div class="hist-row" style="--row-color:${tier.color}">
          <div>
            <strong>${h.icon} ${h.name}</strong>${h.surge ? ' ⚡' : ''}
            <div class="hist-odds">${formatOdds(h.odds)}</div>
          </div>
          <span style="color:#4ce38a;font-family:monospace;font-weight:700;">+$${formatShort(h.cash)}</span>
        </div>`;
    })
    .join('');
}

function renderShop() {
  // 1. Upgrades
  elShopUpgrades.innerHTML = UPGRADES.map((u) => {
    const lv = state.upgrades[u.id] || 0;
    const maxed = lv >= u.maxLevel;
    const cost = getUpgradeCost(u, lv);
    const canBuy = !maxed && state.cash >= cost;
    return `
      <div class="shop-item ${canBuy ? 'affordable' : ''}" data-upg-card="${u.id}">
        <div class="shop-head">
          <span class="shop-title">${u.icon} ${u.name}</span>
          <span class="shop-lv">Lv ${lv}${maxed ? ' MAX' : ''}</span>
        </div>
        <div class="shop-desc">${u.desc}</div>
        <div class="shop-foot">
          <span class="shop-effect">${u.effectText(lv)}</span>
          <button class="buy-btn ${canBuy ? 'can-buy' : ''}" data-buy-upg="${u.id}" ${canBuy ? '' : 'disabled'}>
            ${maxed ? 'MAXED' : `$${formatShort(cost)}`}
          </button>
        </div>
      </div>`;
  }).join('');

  // 2. Box Evolutions
  elShopBoxes.innerHTML = BOX_TIERS.map((box, idx) => {
    const owned = idx <= state.boxTier;
    const isNext = idx === state.boxTier + 1;
    const canBuy = isNext && state.cash >= box.cost;
    return `
      <div class="shop-item ${owned ? 'owned-box' : canBuy ? 'affordable' : ''}">
        <div class="shop-head">
          <span class="shop-title">${box.badge} ${box.name}</span>
          <span class="shop-lv">${owned ? 'OWNED' : `Tier ${idx + 1}`}</span>
        </div>
        <div class="shop-desc">${box.subtitle}</div>
        <div class="shop-foot">
          <span class="shop-effect">${formatMult(box.luckMult)} Luck · ${formatMult(box.cashMult)} Cash</span>
          <button class="buy-btn ${canBuy ? 'can-buy' : ''}" data-buy-box="${idx}" ${canBuy ? '' : 'disabled'}>
            ${owned ? (idx === state.boxTier ? 'ACTIVE' : 'UNLOCKED') : isNext ? `$${formatShort(box.cost)}` : 'LOCKED'}
          </button>
        </div>
      </div>`;
  }).join('');

  // 3. Potions
  elShopPotions.innerHTML = POTIONS.map((p) => {
    const canBuy = state.cash >= p.cost && !(p.kind === 'next_pull' && state.nextPullBuff);
    return `
      <div class="shop-item ${canBuy ? 'affordable' : ''}">
        <div class="shop-head">
          <span class="shop-title">${p.icon} ${p.name}</span>
          <span class="shop-lv">${p.kind === 'timed' ? `${p.duration}s` : '1 PULL'}</span>
        </div>
        <div class="shop-desc">${p.desc}</div>
        <div class="shop-foot">
          <span class="shop-effect" style="color:${p.color}">${formatMult(p.luckMult)} Luck</span>
          <button class="buy-btn ${canBuy ? 'can-buy' : ''}" data-buy-potion="${p.id}" ${canBuy ? '' : 'disabled'}>
            $${formatShort(p.cost)}
          </button>
        </div>
      </div>`;
  }).join('');

  bindShopButtons();
}

function refreshShopAffordability() {
  renderShop();
}

function bindShopButtons() {
  elShopUpgrades.querySelectorAll('[data-buy-upg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.buyUpg;
      const upg = UPGRADES.find((u) => u.id === id);
      const lv = state.upgrades[id] || 0;
      const cost = getUpgradeCost(upg, lv);
      if (lv >= upg.maxLevel || state.cash < cost) return;
      state.cash -= cost;
      state.upgrades[id] = lv + 1;
      sound.buy();
      renderTopStats();
      renderSurgeMeter();
      renderShop();
      saveState();
    });
  });

  elShopBoxes.querySelectorAll('[data-buy-box]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.buyBox);
      const box = BOX_TIERS[idx];
      if (idx !== state.boxTier + 1 || state.cash < box.cost) return;
      state.cash -= box.cost;
      state.boxTier = idx;
      sound.evolve();
      const center = getBoxCenter();
      vfx.burst(center.x, center.y, box.accent, 5, `${box.name.toUpperCase()}!`);
      renderBoxAppearance();
      renderTopStats();
      renderShop();
      saveState();
    });
  });

  elShopPotions.querySelectorAll('[data-buy-potion]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = POTIONS.find((x) => x.id === btn.dataset.buyPotion);
      if (!p || state.cash < p.cost) return;
      if (p.kind === 'next_pull' && state.nextPullBuff) return;
      state.cash -= p.cost;

      if (p.kind === 'timed') {
        const existing = state.timedBuffs.find((b) => b.id === p.id);
        if (existing) existing.remaining += p.duration;
        else state.timedBuffs.push({ id: p.id, name: p.name, luckMult: p.luckMult, remaining: p.duration, color: p.color });
      } else {
        state.nextPullBuff = { id: p.id, name: p.name, luckMult: p.luckMult, color: p.color };
      }

      sound.potion();
      const center = getBoxCenter();
      vfx.burst(center.x, center.y, p.color, 3, `${formatMult(p.luckMult)} LUCK!`);
      renderBuffs();
      renderTopStats();
      renderShop();
      saveState();
    });
  });
}

// --- Event Listeners ---

elBox.addEventListener('click', (e) => {
  const coords = e.clientX && e.clientY ? { x: e.clientX, y: e.clientY } : null;
  triggerPull(false, coords);
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (cutsceneOpen) closeCutscene();
    else triggerPull(false);
  } else if (e.key === 'Escape' && cutsceneOpen) {
    closeCutscene();
  }
});

elCutClose.addEventListener('click', closeCutscene);
elCutscene.addEventListener('click', (e) => {
  if (e.target === elCutscene) closeCutscene();
});

// Tab Switching
document.querySelectorAll('[data-left-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.leftTab;
    document.querySelectorAll('[data-left-tab]').forEach((b) => b.classList.toggle('active', b === btn));
    elLeftIndex.classList.toggle('hidden', tab !== 'index');
    elLeftHistory.classList.toggle('hidden', tab !== 'history');
  });
});

document.querySelectorAll('[data-shop-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.shopTab;
    document.querySelectorAll('[data-shop-tab]').forEach((b) => b.classList.toggle('active', b === btn));
    elShopUpgrades.classList.toggle('hidden', tab !== 'upgrades');
    elShopBoxes.classList.toggle('hidden', tab !== 'boxes');
    elShopPotions.classList.toggle('hidden', tab !== 'potions');
  });
});

elSoundBtn.addEventListener('click', () => {
  const muted = sound.toggleMute();
  elSoundBtn.textContent = muted ? '🔇 Muted' : '🔊 SFX';
});

elResetBtn.addEventListener('click', () => {
  if (!confirm('Reset all Luck Box progress, cash, upgrades, and discovered cards?')) return;
  localStorage.removeItem(SAVE_KEY);
  state = createFreshState();
  closeCutscene();
  elSpotlight.classList.add('empty');
  elCardTier.textContent = 'READY';
  elCardTag.classList.add('hidden');
  elCardIcon.textContent = '✨';
  elCardName.textContent = 'Press the Box!';
  elCardOdds.textContent = 'Odds from 1 in 2 to 1 in 10,000,000,000';
  elCardFlavor.textContent = 'Every pull earns Cash & chases mythic cards.';
  elCardPayout.textContent = '';
  renderAll();
});

// --- Main Animation & Auto-Opener Loop ---

let lastTime = performance.now();
let buffUiAccum = 0;

function tick(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  // VFX Canvas
  vfx.updateAndRender(dt);

  // Timed Luck Potions
  if (state.timedBuffs.length > 0 && !cutsceneOpen) {
    let expired = false;
    for (const b of state.timedBuffs) {
      b.remaining -= dt;
      if (b.remaining <= 0) expired = true;
    }
    if (expired) {
      state.timedBuffs = state.timedBuffs.filter((b) => b.remaining > 0);
      renderTopStats();
      renderBuffs();
    } else {
      buffUiAccum += dt;
      if (buffUiAccum >= 0.4) {
        buffUiAccum = 0;
        renderBuffs();
      }
    }
  }

  // Auto-Opener
  const autoRate = getAutoRate(state.upgrades.auto);
  if (autoRate > 0 && !cutsceneOpen) {
    autoAccum += dt * autoRate;
    if (autoAccum >= 1) {
      autoAccum -= 1;
      triggerPull(true);
    }
  }

  // Periodic Auto-Save
  saveAccum += dt;
  if (saveAccum >= 5) {
    saveAccum = 0;
    saveState();
  }

  requestAnimationFrame(tick);
}

function renderAll() {
  renderBoxAppearance();
  renderTopStats();
  renderSurgeMeter();
  renderBuffs();
  renderCollection();
  renderHistory();
  renderShop();
}

renderAll();
requestAnimationFrame(tick);
