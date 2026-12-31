/**
 * LUCK BOX — RNG Card Clicker Engine
 * ----------------------------------
 * Press the center box to pull cards from 1 in 2 up to 1 in 10,000,000,000!
 * Built with in-place DOM updates and non-blocking auto-pull toasts so
 * high-speed Auto-Opener stays silky smooth and never blocks gameplay.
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
const elToastStack = document.getElementById('toast-stack');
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
const elCutBadge = document.getElementById('cutscene-badge');
const elCutIcon = document.getElementById('cutscene-icon');
const elCutName = document.getElementById('cutscene-name');
const elCutOdds = document.getElementById('cutscene-odds');
const elCutFlavor = document.getElementById('cutscene-flavor');
const elCutCash = document.getElementById('cutscene-cash');
const elCutClose = document.getElementById('btn-cutscene-close');

const elAutoToggle = document.getElementById('btn-auto-toggle');
const elSkipCutscene = document.getElementById('chk-skip-cutscene');
const elSoundBtn = document.getElementById('btn-sound');
const elResetBtn = document.getElementById('btn-reset');

// Cached DOM node references for zero-thrash in-place updates
const colRows = new Map();
const upgRefs = new Map();
const boxRefs = new Map();
const potRefs = new Map();

// --- Game State ---
function createFreshState() {
  return {
    cash: 0,
    totalPulls: 0,
    surgeCounter: 0, // 0..9; when 9 -> next pull is 10th SURGE!
    bestOdds: 0,
    boxTier: 0,
    autoEnabled: true,
    upgrades: { luck: 0, cash: 0, auto: 0, multi: 0, surge: 0 },
    discovered: {}, // cardId -> count
    history: [], // recent pulls [{ id, name, icon, odds, tier, cash, surge }]
    timedBuffs: [], // [{ id, name, luckMult, remaining, color }]
    nextPullBuff: null, // { id, name, luckMult, color }
  };
}

let state = loadState();
let cutsceneOpen = false;
let lastCutsceneClosedAt = 0;
let lastToastAt = 0;
let autoAccum = 0;
let saveAccum = 0;
let historyDirty = false;
let historyThrottle = 0;
let shopDirty = false;
let shopThrottle = 0;
let spotlightHoldUntil = 0;
let spotlightHoldOdds = 0;

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createFreshState();
    const parsed = JSON.parse(raw);
    const fresh = createFreshState();
    return {
      ...fresh,
      ...parsed,
      autoEnabled: parsed.autoEnabled !== undefined ? Boolean(parsed.autoEnabled) : true,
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

// --- One-Time DOM Builders (In-Place Updates = Zero Dropped Clicks!) ---

function buildCollectionDomOnce() {
  elLeftIndex.innerHTML = '';
  colRows.clear();

  for (const card of CARDS) {
    const tier = RARITY_TIERS[card.tier];
    const row = document.createElement('div');
    row.className = 'col-row locked';
    row.style.setProperty('--row-color', tier.color);
    row.innerHTML = `
      <span class="col-icon">❓</span>
      <div class="col-info">
        <div class="col-name">???</div>
        <div class="col-odds">${formatOdds(card.odds)} · ${tier.label}</div>
      </div>
      <span class="col-count"></span>`;
    elLeftIndex.appendChild(row);
    colRows.set(card.id, {
      row,
      icon: row.querySelector('.col-icon'),
      name: row.querySelector('.col-name'),
      count: row.querySelector('.col-count'),
      card,
    });
  }
}

function updateCollectionRow(cardId) {
  const ref = colRows.get(cardId);
  if (!ref) return;
  const count = state.discovered[cardId] || 0;
  const unlocked = count > 0;
  ref.row.classList.toggle('unlocked', unlocked);
  ref.row.classList.toggle('locked', !unlocked);
  ref.icon.textContent = unlocked ? ref.card.icon : '❓';
  ref.name.textContent = unlocked ? ref.card.name : '???';
  ref.count.textContent = unlocked ? `x${formatShort(count)}` : '';
}

function updateAllCollectionRows() {
  for (const card of CARDS) {
    updateCollectionRow(card.id);
  }
}

const state_hold = { timer: null, interval: null, activeBtn: null };

function stopHoldBuy() {
  if (state_hold.timer) {
    clearTimeout(state_hold.timer);
    state_hold.timer = null;
  }
  if (state_hold.interval) {
    clearTimeout(state_hold.interval);
    state_hold.interval = null;
  }
  if (state_hold.activeBtn) {
    state_hold.activeBtn.classList.remove('holding');
    state_hold.activeBtn = null;
  }
}

/**
 * Enables smooth hold-to-buy on upgrade buttons:
 * buys immediately on pointerdown, then repeats faster while held.
 */
function attachHoldToBuy(btn, actionFn) {
  let handledByPointer = false;

  const scheduleNext = (delay) => {
    state_hold.interval = setTimeout(() => {
      if (btn.disabled || !actionFn()) {
        stopHoldBuy();
        return;
      }
      scheduleNext(Math.max(40, Math.round(delay * 0.82)));
    }, delay);
  };

  btn.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || btn.disabled) return;
    e.preventDefault();
    handledByPointer = true;
    stopHoldBuy();
    if (!actionFn()) return;
    btn.classList.add('holding');
    state_hold.activeBtn = btn;
    state_hold.timer = setTimeout(() => scheduleNext(125), 260);
  });

  // Preserve keyboard activation (Enter/Space) without double-firing on pointer clicks
  btn.addEventListener('click', (e) => {
    if (handledByPointer) {
      handledByPointer = false;
      return;
    }
    if (e.detail === 0 && !btn.disabled) {
      actionFn();
    }
  });

  btn.addEventListener('pointerup', stopHoldBuy);
  btn.addEventListener('pointerleave', stopHoldBuy);
  btn.addEventListener('pointercancel', stopHoldBuy);
}

window.addEventListener('pointerup', stopHoldBuy);
window.addEventListener('blur', stopHoldBuy);

function buildShopDomOnce() {
  // 1. Upgrades (supports hold-to-buy!)
  elShopUpgrades.innerHTML = '';
  upgRefs.clear();
  for (const u of UPGRADES) {
    const wrap = document.createElement('div');
    wrap.className = 'shop-item';
    wrap.innerHTML = `
      <div class="shop-head">
        <span class="shop-title">${u.icon} ${u.name}</span>
        <span class="shop-lv">Lv 0</span>
      </div>
      <div class="shop-desc">${u.desc}</div>
      <div class="shop-foot">
        <span class="shop-effect"></span>
        <button class="buy-btn" type="button" title="Click or hold to buy faster"></button>
      </div>`;
    const btn = wrap.querySelector('.buy-btn');
    attachHoldToBuy(btn, () => buyUpgrade(u.id));
    elShopUpgrades.appendChild(wrap);
    upgRefs.set(u.id, {
      wrap,
      lv: wrap.querySelector('.shop-lv'),
      effect: wrap.querySelector('.shop-effect'),
      btn,
      upg: u,
    });
  }

  // 2. Box Evolutions
  elShopBoxes.innerHTML = '';
  boxRefs.clear();
  BOX_TIERS.forEach((box, idx) => {
    const wrap = document.createElement('div');
    wrap.className = 'shop-item';
    wrap.innerHTML = `
      <div class="shop-head">
        <span class="shop-title">${box.badge} ${box.name}</span>
        <span class="shop-lv">Tier ${idx + 1}</span>
      </div>
      <div class="shop-desc">${box.subtitle}</div>
      <div class="shop-foot">
        <span class="shop-effect">${formatMult(box.luckMult)} Luck · ${formatMult(box.cashMult)} Cash</span>
        <button class="buy-btn" type="button"></button>
      </div>`;
    const btn = wrap.querySelector('.buy-btn');
    btn.addEventListener('click', () => buyBoxTier(idx));
    elShopBoxes.appendChild(wrap);
    boxRefs.set(idx, {
      wrap,
      lv: wrap.querySelector('.shop-lv'),
      btn,
      box,
    });
  });

  // 3. Potions
  elShopPotions.innerHTML = '';
  potRefs.clear();
  for (const p of POTIONS) {
    const wrap = document.createElement('div');
    wrap.className = 'shop-item';
    wrap.innerHTML = `
      <div class="shop-head">
        <span class="shop-title">${p.icon} ${p.name}</span>
        <span class="shop-lv">${p.kind === 'timed' ? `${p.duration}s` : '1 PULL'}</span>
      </div>
      <div class="shop-desc">${p.desc}</div>
      <div class="shop-foot">
        <span class="shop-effect" style="color:${p.color}">${formatMult(p.luckMult)} Luck</span>
        <button class="buy-btn" type="button">$${formatShort(p.cost)}</button>
      </div>`;
    const btn = wrap.querySelector('.buy-btn');
    btn.addEventListener('click', () => buyPotion(p.id));
    elShopPotions.appendChild(wrap);
    potRefs.set(p.id, { wrap, btn, potion: p });
  }
}

function updateShopInPlace() {
  for (const [, ref] of upgRefs) {
    const lv = state.upgrades[ref.upg.id] || 0;
    const maxed = lv >= ref.upg.maxLevel;
    const cost = getUpgradeCost(ref.upg, lv);
    const canBuy = !maxed && state.cash >= cost;

    ref.wrap.classList.toggle('affordable', canBuy);
    ref.lv.textContent = `Lv ${lv}${maxed ? ' MAX' : ''}`;
    ref.effect.textContent = ref.upg.effectText(lv);
    ref.btn.textContent = maxed ? 'MAXED' : `$${formatShort(cost)}`;
    ref.btn.classList.toggle('can-buy', canBuy);
    ref.btn.disabled = !canBuy;
  }

  for (const [idx, ref] of boxRefs) {
    const owned = idx <= state.boxTier;
    const isNext = idx === state.boxTier + 1;
    const canBuy = isNext && state.cash >= ref.box.cost;

    ref.wrap.classList.toggle('owned-box', owned);
    ref.wrap.classList.toggle('affordable', !owned && canBuy);
    ref.lv.textContent = owned ? 'OWNED' : `Tier ${idx + 1}`;
    ref.btn.textContent = owned
      ? idx === state.boxTier
        ? 'ACTIVE'
        : 'UNLOCKED'
      : isNext
        ? `$${formatShort(ref.box.cost)}`
        : 'LOCKED';
    ref.btn.classList.toggle('can-buy', canBuy);
    ref.btn.disabled = !canBuy;
  }

  for (const [, ref] of potRefs) {
    const blockedByNext = ref.potion.kind === 'next_pull' && Boolean(state.nextPullBuff);
    const canBuy = state.cash >= ref.potion.cost && !blockedByNext;
    ref.wrap.classList.toggle('affordable', canBuy);
    ref.btn.classList.toggle('can-buy', canBuy);
    ref.btn.disabled = !canBuy;
    ref.btn.textContent = blockedByNext ? 'ARMED' : `$${formatShort(ref.potion.cost)}`;
  }
}

// --- Shop Purchase Actions ---

function buyUpgrade(id) {
  const upg = UPGRADES.find((u) => u.id === id);
  const lv = state.upgrades[id] || 0;
  const cost = getUpgradeCost(upg, lv);
  if (!upg || lv >= upg.maxLevel || state.cash < cost) return false;

  state.cash -= cost;
  state.upgrades[id] = lv + 1;
  if (id === 'auto' && lv === 0) state.autoEnabled = true;

  sound.buy();
  renderTopStats();
  renderAutoToggle();
  renderSurgeMeter();
  updateShopInPlace();
  saveState();
  return true;
}

function buyBoxTier(idx) {
  const box = BOX_TIERS[idx];
  if (!box || idx !== state.boxTier + 1 || state.cash < box.cost) return;

  state.cash -= box.cost;
  state.boxTier = idx;
  sound.evolve();
  const center = getBoxCenter();
  vfx.burst(center.x, center.y, box.accent, 5, `${box.name.toUpperCase()}!`);
  renderBoxAppearance();
  renderTopStats();
  updateShopInPlace();
  saveState();
}

function buyPotion(id) {
  const p = POTIONS.find((x) => x.id === id);
  if (!p || state.cash < p.cost) return;
  if (p.kind === 'next_pull' && state.nextPullBuff) return;

  state.cash -= p.cost;
  if (p.kind === 'timed') {
    const existing = state.timedBuffs.find((b) => b.id === p.id);
    if (existing) existing.remaining += p.duration;
    else {
      state.timedBuffs.push({
        id: p.id,
        name: p.name,
        luckMult: p.luckMult,
        remaining: p.duration,
        color: p.color,
      });
    }
  } else {
    state.nextPullBuff = { id: p.id, name: p.name, luckMult: p.luckMult, color: p.color };
  }

  sound.potion();
  const center = getBoxCenter();
  vfx.burst(center.x, center.y, p.color, 3, `${formatMult(p.luckMult)} LUCK!`);
  renderBuffs();
  renderTopStats();
  updateShopInPlace();
  saveState();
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

  state.surgeCounter = isSurge ? 0 : state.surgeCounter + 1;

  const pullCount = isAuto ? 1 : 1 + state.upgrades.multi;
  const cashMult = getCashMultiplier();

  let bestCard = null;
  let rarestNewCard = null;
  let totalCash = 0;
  let hadNewBest = false;
  const touchedCards = new Set();

  for (let i = 0; i < pullCount; i++) {
    const card = rollCard(effectiveLuck);
    const earned = Math.max(1, Math.round(card.value * cashMult));
    totalCash += earned;
    state.totalPulls += 1;

    const prevCount = state.discovered[card.id] || 0;
    state.discovered[card.id] = prevCount + 1;
    touchedCards.add(card.id);
    const isNew = prevCount === 0;

    if (!bestCard || card.odds > bestCard.odds) {
      bestCard = card;
    }
    if (isNew && (!rarestNewCard || card.odds > rarestNewCard.odds)) {
      rarestNewCard = card;
    }
    if (card.odds > state.bestOdds) {
      state.bestOdds = card.odds;
      hadNewBest = true;
    }
  }

  // Always spotlight a newly discovered card if one appeared in this pull!
  const displayCard = rarestNewCard || bestCard;
  const hadNewDiscovery = Boolean(rarestNewCard);

  state.cash += totalCash;
  state.history.unshift({
    id: displayCard.id,
    name: displayCard.name,
    icon: displayCard.icon,
    odds: displayCard.odds,
    tier: displayCard.tier,
    cash: totalCash,
    surge: isSurge,
  });
  if (state.history.length > 40) state.history.pop();

  // Tactile box bounce on manual clicks
  if (!isAuto) {
    elBox.classList.remove('pressed');
    void elBox.offsetWidth;
    elBox.classList.add('pressed');
    setTimeout(() => elBox.classList.remove('pressed'), 90);
  }

  // Animations & SFX ONLY play on NEW discoveries; duplicates just show up cleanly!
  const tierInfo = RARITY_TIERS[displayCard.tier];
  const origin = clickCoords || getBoxCenter();
  const cashPopup = `+$${formatShort(totalCash)}${pullCount > 1 ? ` (${pullCount}x)` : ''}`;

  if (hadNewDiscovery) {
    sound.pull(Math.max(1, tierInfo.fxLevel), isSurge, false);
    vfx.burst(origin.x, origin.y, tierInfo.color, Math.max(2, tierInfo.fxLevel), cashPopup, false);
  } else {
    // Duplicate: clean subtle click & cash popup, no discovery animation!
    sound.pull(0, isSurge, isAuto);
    vfx.spawnCashOnly(origin.x, origin.y, cashPopup);
  }

  // Update Spotlight Card — play animation ONLY on new discoveries
  const now = performance.now();
  const canUpdateSpotlight =
    hadNewDiscovery ||
    !isAuto ||
    now >= spotlightHoldUntil ||
    displayCard.odds >= spotlightHoldOdds;

  if (canUpdateSpotlight) {
    renderCardSpotlight(displayCard, tierInfo, totalCash, pullCount, hadNewBest, hadNewDiscovery, isSurge);
    if (hadNewDiscovery) {
      spotlightHoldUntil = now + 1500;
      spotlightHoldOdds = displayCard.odds;
    } else if (!isAuto) {
      spotlightHoldUntil = 0;
      spotlightHoldOdds = 0;
    }
  }

  // Full-screen Discovery Cutscene ONLY on NEW discoveries (never repeats for duplicates!)
  if (hadNewDiscovery && !elSkipCutscene.checked) {
    openCutscene(
      displayCard,
      tierInfo,
      totalCash,
      hadNewBest ? 'NEW BEST DISCOVERY!' : 'NEW DISCOVERY!'
    );
  }

  // In-place updates (zero innerHTML replacement on Shop or Collection!)
  renderTopStats();
  renderSurgeMeter();
  if (oneShot) renderBuffs();
  for (const id of touchedCards) {
    updateCollectionRow(id);
  }

  if (isAuto) {
    historyDirty = true;
    shopDirty = true;
  } else {
    renderHistory();
    updateShopInPlace();
  }
}

function showLuckyToast(card, tier, totalCash, badge) {
  lastToastAt = performance.now();
  const toast = document.createElement('div');
  toast.className = 'lucky-toast';
  toast.style.setProperty('--toast-color', tier.color);
  toast.style.setProperty('--toast-glow', tier.glow);
  toast.innerHTML = `
    <span class="toast-icon">${card.icon}</span>
    <div class="toast-body">
      <div class="toast-head">${badge} · ${formatOdds(card.odds)}</div>
      <div class="toast-name">${card.name}</div>
    </div>
    <span class="toast-cash">+$${formatShort(totalCash)}</span>`;

  elToastStack.prepend(toast);
  while (elToastStack.children.length > 3) {
    elToastStack.lastElementChild.remove();
  }

  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 260);
  }, 2400);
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

  if (isNew) {
    elCardTag.textContent = isBest ? 'NEW BEST!' : 'NEW!';
    elCardTag.classList.remove('hidden');
    elSpotlight.classList.add(tier.fxLevel >= 3 ? 'shake' : 'pop');
  } else {
    elCardTag.classList.add('hidden');
  }
}

function openCutscene(card, tier, totalCash, headline) {
  stopHoldBuy();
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

  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  vfx.burst(cx, cy, tier.color, Math.min(8, tier.fxLevel + 2));
}

function closeCutscene() {
  if (!cutsceneOpen) return;
  cutsceneOpen = false;
  lastCutsceneClosedAt = performance.now();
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

function renderAutoToggle() {
  const hasAuto = (state.upgrades.auto || 0) > 0;
  elAutoToggle.classList.toggle('hidden', !hasAuto);
  elAutoToggle.classList.toggle('paused', !state.autoEnabled);
  elAutoToggle.textContent = state.autoEnabled ? '🤖 Auto: ON' : '⏸ Auto: OFF';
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

function renderHistory() {
  if (elLeftHistory.classList.contains('hidden')) return;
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

// --- Event Listeners ---

elBox.addEventListener('click', (e) => {
  const coords = e.clientX && e.clientY ? { x: e.clientX, y: e.clientY } : null;
  triggerPull(false, coords);
});

let spaceHeld = false;

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (e.repeat || spaceHeld) return;
    spaceHeld = true;
    if (cutsceneOpen) closeCutscene();
    else triggerPull(false);
  } else if (e.key === 'Escape' && cutsceneOpen) {
    closeCutscene();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    spaceHeld = false;
  }
});

window.addEventListener('blur', () => {
  spaceHeld = false;
});

elCutClose.addEventListener('click', closeCutscene);
elCutscene.addEventListener('click', (e) => {
  if (e.target === elCutscene) closeCutscene();
});

elAutoToggle.addEventListener('click', () => {
  state.autoEnabled = !state.autoEnabled;
  autoAccum = 0;
  renderAutoToggle();
  saveState();
});

// Tab Switching
document.querySelectorAll('[data-left-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.leftTab;
    document.querySelectorAll('[data-left-tab]').forEach((b) => b.classList.toggle('active', b === btn));
    elLeftIndex.classList.toggle('hidden', tab !== 'index');
    elLeftHistory.classList.toggle('hidden', tab !== 'history');
    if (tab === 'history') renderHistory();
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
  autoAccum = 0;
  spotlightHoldUntil = 0;
  spotlightHoldOdds = 0;
  elToastStack.innerHTML = '';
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

  // Auto-Opener (respects pause toggle & caps per-frame burst)
  const autoRate = state.autoEnabled ? getAutoRate(state.upgrades.auto) : 0;
  if (autoRate > 0 && !cutsceneOpen) {
    autoAccum = Math.min(1.5, autoAccum + dt * autoRate);
    if (autoAccum >= 1) {
      autoAccum -= 1;
      triggerPull(true);
    }
  }

  // Throttled in-place Shop & History updates during rapid Auto-Opener
  if (shopDirty) {
    shopThrottle += dt;
    if (shopThrottle >= 0.12) {
      shopThrottle = 0;
      shopDirty = false;
      updateShopInPlace();
    }
  }
  if (historyDirty) {
    historyThrottle += dt;
    if (historyThrottle >= 0.2) {
      historyThrottle = 0;
      historyDirty = false;
      renderHistory();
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
  renderAutoToggle();
  renderSurgeMeter();
  renderBuffs();
  updateAllCollectionRows();
  renderHistory();
  updateShopInPlace();
}

buildCollectionDomOnce();
buildShopDomOnce();
renderAll();
requestAnimationFrame(tick);
