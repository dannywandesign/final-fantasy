/**
 * LUCK BOX — RNG Card Clicker Engine
 * ----------------------------------
 * 4 Themed Card Collections (48 cards, 1 in 2 → 1 in 10,000,000,000),
 * 9 Hold-to-Buy Upgrades, 10 Box Evolutions, and 10 Equippable Relics (3 Slots).
 */

import {
  COLLECTIONS,
  CARDS,
  RARITY_TIERS,
  getCollectionProgress,
  rollCard,
  formatShort,
  formatOdds,
} from './data/cards.js';
import {
  MAX_EQUIPPED_RELICS,
  UPGRADES,
  BOX_TIERS,
  RELICS,
  getUpgradeCost,
  getLuckUpgradeMult,
  getCashUpgradeMult,
  getAutoRate,
  getSurgeMult,
  getSurgeTarget,
  getCritChance,
  getPrestigeMult,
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
const elRelicSlotCount = document.getElementById('relic-slot-count');

const elColFilters = document.getElementById('collection-filters');
const elColBanner = document.getElementById('collection-banner');
const elLeftIndex = document.getElementById('left-index');
const elLeftHistory = document.getElementById('left-history');
const elShopUpgrades = document.getElementById('shop-upgrades');
const elShopBoxes = document.getElementById('shop-boxes');
const elShopRelics = document.getElementById('shop-relics');

const elRelicLoadout = document.getElementById('relic-loadout');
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
const filterButtons = new Map();
const upgRefs = new Map();
const boxRefs = new Map();
const relicRefs = new Map();

// --- Game State ---
function createFreshState() {
  return {
    cash: 0,
    totalPulls: 0,
    surgeCounter: 0,
    bestOdds: 0,
    boxTier: 0,
    autoEnabled: true,
    upgrades: {
      luck: 0,
      cash: 0,
      auto: 0,
      multi: 0,
      surge: 0,
      surgeSpeed: 0,
      crit: 0,
      autoMulti: 0,
      prestige: 0,
    },
    discovered: {}, // cardId -> count
    ownedRelics: [], // array of relic ids
    equippedRelics: [], // up to 3 relic ids
    history: [],
  };
}

let state = loadState();
let activeCollectionFilter = 'all';
let cutsceneOpen = false;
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
      boxTier: Math.min(BOX_TIERS.length - 1, Math.max(0, parsed.boxTier || 0)),
      autoEnabled: parsed.autoEnabled !== undefined ? Boolean(parsed.autoEnabled) : true,
      upgrades: { ...fresh.upgrades, ...(parsed.upgrades || {}) },
      discovered: parsed.discovered || {},
      ownedRelics: Array.isArray(parsed.ownedRelics) ? parsed.ownedRelics : [],
      equippedRelics: Array.isArray(parsed.equippedRelics)
        ? parsed.equippedRelics.slice(0, MAX_EQUIPPED_RELICS)
        : [],
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 40) : [],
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

// --- Derived Multipliers (Upgrades + Box + Equippable Relics + Collection Set Bonuses) ---

function getEquippedRelicStats() {
  const stats = {
    luckMult: 1,
    cashMult: 1,
    autoSpeedMult: 1,
    surgeMult: 1,
    bonusMulti: 0,
    bonusCrit: 0,
    minOddsFloor: 1,
  };
  for (const id of state.equippedRelics) {
    const r = RELICS.find((x) => x.id === id);
    if (!r) continue;
    const fx = r.effects;
    if (fx.luckMult) stats.luckMult *= fx.luckMult;
    if (fx.cashMult) stats.cashMult *= fx.cashMult;
    if (fx.autoSpeedMult) stats.autoSpeedMult *= fx.autoSpeedMult;
    if (fx.surgeMult) stats.surgeMult *= fx.surgeMult;
    if (fx.bonusMulti) stats.bonusMulti += fx.bonusMulti;
    if (fx.bonusCrit) stats.bonusCrit += fx.bonusCrit;
    if (fx.minOddsFloor) stats.minOddsFloor = Math.max(stats.minOddsFloor, fx.minOddsFloor);
  }
  return stats;
}

function getSetBonuses() {
  const prog = getCollectionProgress(state.discovered);
  return {
    progress: prog,
    cashMult: (prog.relics?.completed ? 2 : 1) * (prog.cosmic?.completed ? 5 : 1),
    luckMult: (prog.beasts?.completed ? 2.5 : 1) * (prog.cosmic?.completed ? 5 : 1),
    bonusMulti: prog.arcane?.completed ? 3 : 0,
  };
}

function getDiscoveredCount() {
  let count = 0;
  for (const c of CARDS) {
    if ((state.discovered[c.id] || 0) > 0) count++;
  }
  return count;
}

function getBaseLuck() {
  const box = BOX_TIERS[state.boxTier] || BOX_TIERS[0];
  const relics = getEquippedRelicStats();
  const sets = getSetBonuses();
  const prestige = getPrestigeMult(state.upgrades.prestige, getDiscoveredCount());
  return getLuckUpgradeMult(state.upgrades.luck) * box.luckMult * relics.luckMult * sets.luckMult * prestige;
}

function getEffectiveSurgeMult() {
  const relics = getEquippedRelicStats();
  return getSurgeMult(state.upgrades.surge) * relics.surgeMult;
}

function getEffectiveLuckPreview() {
  const target = getSurgeTarget(state.upgrades.surgeSpeed);
  let luck = getBaseLuck();
  if (state.surgeCounter >= target - 1) {
    luck *= getEffectiveSurgeMult();
  }
  return luck;
}

function getCashMultiplier() {
  const box = BOX_TIERS[state.boxTier] || BOX_TIERS[0];
  const relics = getEquippedRelicStats();
  const sets = getSetBonuses();
  const prestige = getPrestigeMult(state.upgrades.prestige, getDiscoveredCount());
  return getCashUpgradeMult(state.upgrades.cash) * box.cashMult * relics.cashMult * sets.cashMult * prestige;
}

// --- Hold-to-Buy Helper ---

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

// --- One-Time DOM Builders (In-Place Updates = Zero Dropped Clicks!) ---

function buildCollectionDomOnce() {
  // Set Filter Pills
  elColFilters.innerHTML = '';
  filterButtons.clear();

  const allBtn = document.createElement('button');
  allBtn.className = 'filter-pill active';
  allBtn.type = 'button';
  allBtn.textContent = 'All';
  allBtn.addEventListener('click', () => setCollectionFilter('all'));
  elColFilters.appendChild(allBtn);
  filterButtons.set('all', allBtn);

  for (const col of COLLECTIONS) {
    const b = document.createElement('button');
    b.className = 'filter-pill';
    b.type = 'button';
    b.addEventListener('click', () => setCollectionFilter(col.id));
    elColFilters.appendChild(b);
    filterButtons.set(col.id, b);
  }

  // Card Rows
  elLeftIndex.innerHTML = '';
  colRows.clear();

  const setMap = Object.fromEntries(COLLECTIONS.map((c) => [c.id, c]));

  for (const card of CARDS) {
    const tier = RARITY_TIERS[card.tier];
    const setInfo = setMap[card.set];
    const row = document.createElement('div');
    row.className = 'col-row locked';
    row.style.setProperty('--row-color', tier.color);
    row.innerHTML = `
      <span class="col-icon">❓</span>
      <div class="col-info">
        <div class="col-name">???</div>
        <div class="col-odds">${formatOdds(card.odds)} · ${setInfo.icon} ${tier.label}</div>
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

function setCollectionFilter(filterId) {
  activeCollectionFilter = filterId;
  for (const [id, btn] of filterButtons) {
    btn.classList.toggle('active', id === filterId);
  }
  for (const [, ref] of colRows) {
    const visible = filterId === 'all' || ref.card.set === filterId;
    ref.row.classList.toggle('hidden', !visible);
  }
  renderCollectionBanner();
}

function renderCollectionFiltersAndBanner() {
  const prog = getCollectionProgress(state.discovered);
  const allBtn = filterButtons.get('all');
  if (allBtn) allBtn.textContent = `All (${getDiscoveredCount()}/${CARDS.length})`;

  for (const col of COLLECTIONS) {
    const b = filterButtons.get(col.id);
    const p = prog[col.id];
    if (b && p) {
      b.textContent = `${col.icon} ${col.name} ${p.found}/${p.total}`;
      b.classList.toggle('completed', p.completed);
    }
  }
  renderCollectionBanner(prog);
}

function renderCollectionBanner(prog = null) {
  if (activeCollectionFilter === 'all' || elLeftIndex.classList.contains('hidden')) {
    elColBanner.classList.add('hidden');
    return;
  }
  const p = (prog || getCollectionProgress(state.discovered))[activeCollectionFilter];
  const col = COLLECTIONS.find((c) => c.id === activeCollectionFilter);
  if (!col || !p) return;

  elColBanner.classList.remove('hidden');
  elColBanner.innerHTML = `
    <span><strong>${col.icon} ${col.fullName}</strong> (${p.found}/${p.total})</span>
    <span class="set-bonus-badge ${p.completed ? 'active' : ''}">
      ${p.completed ? `✓ ${col.bonusText}` : `Set Bonus: ${col.bonusText}`}
    </span>`;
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
  renderCollectionFiltersAndBanner();
}

function buildShopDomOnce() {
  // 1. Upgrades (Hold-to-Buy!)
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

  // 2. Box Evolutions (10 Tiers)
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

  // 3. Equippable Relics (Replaces Potions!)
  elShopRelics.innerHTML = '';
  relicRefs.clear();
  for (const r of RELICS) {
    const wrap = document.createElement('div');
    wrap.className = 'shop-item';
    wrap.innerHTML = `
      <div class="shop-head">
        <span class="shop-title">${r.icon} ${r.name}</span>
        <span class="shop-lv">RELIC</span>
      </div>
      <div class="shop-desc">${r.desc}</div>
      <div class="shop-foot">
        <span class="shop-effect" style="color:${r.color}">${r.statLabel}</span>
        <button class="buy-btn" type="button">$${formatShort(r.cost)}</button>
      </div>`;
    const btn = wrap.querySelector('.buy-btn');
    btn.addEventListener('click', () => handleRelicAction(r.id));
    elShopRelics.appendChild(wrap);
    relicRefs.set(r.id, {
      wrap,
      lv: wrap.querySelector('.shop-lv'),
      btn,
      relic: r,
    });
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

  const slotsFull = state.equippedRelics.length >= MAX_EQUIPPED_RELICS;
  for (const [id, ref] of relicRefs) {
    const owned = state.ownedRelics.includes(id);
    const equipped = state.equippedRelics.includes(id);
    const canBuy = !owned && state.cash >= ref.relic.cost;

    ref.wrap.classList.toggle('owned-box', equipped);
    ref.wrap.classList.toggle('affordable', !owned && canBuy);
    ref.lv.textContent = equipped ? 'EQUIPPED' : owned ? 'OWNED' : 'RELIC';

    ref.btn.classList.remove('can-buy', 'equip-btn', 'equipped-btn');
    if (equipped) {
      ref.btn.textContent = 'Unequip';
      ref.btn.classList.add('equipped-btn');
      ref.btn.disabled = false;
    } else if (owned) {
      ref.btn.textContent = slotsFull ? 'Slots 3/3' : 'Equip';
      if (!slotsFull) ref.btn.classList.add('equip-btn');
      ref.btn.disabled = slotsFull;
    } else {
      ref.btn.textContent = `$${formatShort(ref.relic.cost)}`;
      if (canBuy) ref.btn.classList.add('can-buy');
      ref.btn.disabled = !canBuy;
    }
  }
}

// --- Shop Actions ---

function buyUpgrade(id) {
  const upg = UPGRADES.find((u) => u.id === id);
  const lv = state.upgrades[id] || 0;
  const cost = getUpgradeCost(upg, lv);
  if (!upg || lv >= upg.maxLevel || state.cash < cost) return false;

  state.cash -= cost;
  state.upgrades[id] = lv + 1;
  if (id === 'auto' && lv === 0) state.autoEnabled = true;
  if (id === 'surgeSpeed') {
    const target = getSurgeTarget(state.upgrades.surgeSpeed);
    state.surgeCounter = Math.min(state.surgeCounter, target - 1);
  }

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

function handleRelicAction(id) {
  const relic = RELICS.find((r) => r.id === id);
  if (!relic) return;

  const owned = state.ownedRelics.includes(id);
  const equipped = state.equippedRelics.includes(id);

  if (equipped) {
    state.equippedRelics = state.equippedRelics.filter((x) => x !== id);
    sound.buy();
  } else if (owned) {
    if (state.equippedRelics.length >= MAX_EQUIPPED_RELICS) return;
    state.equippedRelics.push(id);
    sound.potion();
  } else {
    if (state.cash < relic.cost) return;
    state.cash -= relic.cost;
    state.ownedRelics.push(id);
    if (state.equippedRelics.length < MAX_EQUIPPED_RELICS) {
      state.equippedRelics.push(id);
    }
    sound.evolve();
    const center = getBoxCenter();
    vfx.burst(center.x, center.y, relic.color, 4, `${relic.icon} ${relic.name.toUpperCase()}!`);
  }

  renderRelicLoadout();
  renderTopStats();
  renderSurgeMeter();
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

  const surgeTarget = getSurgeTarget(state.upgrades.surgeSpeed);
  const isSurge = state.surgeCounter >= surgeTarget - 1;
  const surgeMult = isSurge ? getEffectiveSurgeMult() : 1;

  const relics = getEquippedRelicStats();
  const sets = getSetBonuses();
  const effectiveLuck = getBaseLuck() * surgeMult;

  state.surgeCounter = isSurge ? 0 : state.surgeCounter + 1;

  const pullCount = isAuto
    ? 1 + (state.upgrades.autoMulti || 0)
    : 1 + (state.upgrades.multi || 0) + relics.bonusMulti + sets.bonusMulti;

  const cashMult = getCashMultiplier();
  const critChance = Math.min(0.8, getCritChance(state.upgrades.crit) + relics.bonusCrit);

  let bestCard = null;
  let rarestNewCard = null;
  let totalCash = 0;
  let hadNewBest = false;
  let hadCrit = false;
  const touchedCards = new Set();
  const prevProgress = sets.progress;

  for (let i = 0; i < pullCount; i++) {
    const card = rollCard(effectiveLuck, relics.minOddsFloor);
    const isCrit = critChance > 0 && Math.random() < critChance;
    if (isCrit) hadCrit = true;

    const earned = Math.max(1, Math.round(card.value * cashMult * (isCrit ? 4 : 1)));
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
    crit: hadCrit,
  });
  if (state.history.length > 40) state.history.pop();

  // Tactile box bounce on manual clicks
  if (!isAuto) {
    elBox.classList.remove('pressed');
    void elBox.offsetWidth;
    elBox.classList.add('pressed');
    setTimeout(() => elBox.classList.remove('pressed'), 90);
  }

  // Animations ONLY play on NEW discoveries; duplicates appear cleanly without replaying animations!
  const tierInfo = RARITY_TIERS[displayCard.tier];
  const origin = clickCoords || getBoxCenter();
  const cashPopup = `+$${formatShort(totalCash)}${hadCrit ? ' CRIT!' : ''}${pullCount > 1 ? ` (${pullCount}x)` : ''}`;

  if (hadNewDiscovery) {
    sound.pull(Math.max(1, tierInfo.fxLevel), isSurge, false);
    vfx.burst(origin.x, origin.y, tierInfo.color, Math.max(2, tierInfo.fxLevel), cashPopup, false);
  } else {
    sound.pull(0, isSurge, isAuto);
    vfx.spawnCashOnly(origin.x, origin.y, cashPopup);
  }

  // Update Spotlight Card
  const now = performance.now();
  const canUpdateSpotlight =
    hadNewDiscovery ||
    !isAuto ||
    now >= spotlightHoldUntil ||
    displayCard.odds >= spotlightHoldOdds;

  if (canUpdateSpotlight) {
    renderCardSpotlight(displayCard, tierInfo, totalCash, pullCount, hadNewBest, hadNewDiscovery, isSurge, hadCrit);
    if (hadNewDiscovery) {
      spotlightHoldUntil = now + 1500;
      spotlightHoldOdds = displayCard.odds;
    } else if (!isAuto) {
      spotlightHoldUntil = 0;
      spotlightHoldOdds = 0;
    }
  }

  // Check if a Collection Set was JUST completed!
  if (hadNewDiscovery) {
    const nextProgress = getCollectionProgress(state.discovered);
    for (const col of COLLECTIONS) {
      if (!prevProgress[col.id]?.completed && nextProgress[col.id]?.completed) {
        showSetCompleteToast(col);
      }
    }
  }

  // Full-screen Discovery Cutscene ONLY on NEW discoveries!
  if (hadNewDiscovery && !elSkipCutscene.checked) {
    openCutscene(
      displayCard,
      tierInfo,
      totalCash,
      hadNewBest ? 'NEW BEST DISCOVERY!' : 'NEW DISCOVERY!'
    );
  }

  // In-place updates (zero dropped clicks!)
  renderTopStats();
  renderSurgeMeter();
  for (const id of touchedCards) {
    updateCollectionRow(id);
  }
  if (hadNewDiscovery) {
    renderCollectionFiltersAndBanner();
  }

  if (isAuto) {
    historyDirty = true;
    shopDirty = true;
  } else {
    renderHistory();
    updateShopInPlace();
  }
}

function showSetCompleteToast(col) {
  const toast = document.createElement('div');
  toast.className = 'lucky-toast';
  toast.style.setProperty('--toast-color', col.color);
  toast.style.setProperty('--toast-glow', `${col.color}88`);
  toast.innerHTML = `
    <span class="toast-icon">${col.icon}</span>
    <div class="toast-body">
      <div class="toast-head">COLLECTION COMPLETE!</div>
      <div class="toast-name">${col.fullName}</div>
    </div>
    <span class="toast-cash">${col.bonusText}</span>`;
  elToastStack.prepend(toast);
  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 260);
  }, 3600);
}

function renderCardSpotlight(card, tier, totalCash, pullCount, isBest, isNew, isSurge, isCrit) {
  elSpotlight.classList.remove('empty', 'pop', 'shake');
  void elSpotlight.offsetWidth;

  elSpotlight.style.setProperty('--card-color', tier.color);
  elSpotlight.style.setProperty('--card-glow', tier.glow);

  const col = COLLECTIONS.find((c) => c.id === card.set);
  const setBadge = col ? `${col.icon} ` : '';
  elCardTier.textContent = `${setBadge}${tier.label}${isSurge ? ' · ⚡ SURGE' : ''}`;
  elCardIcon.textContent = card.icon;
  elCardName.textContent = card.name;
  elCardOdds.textContent = formatOdds(card.odds);
  elCardFlavor.textContent = card.flavor;
  elCardPayout.textContent = `+$${formatShort(totalCash)}${isCrit ? ' · 🌟 4x CRIT!' : ''}${
    pullCount > 1 ? ` (${pullCount}x)` : ''
  }`;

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
  elCutscene.classList.add('hidden');
}

// --- Rendering Functions ---

function renderTopStats() {
  elCash.textContent = `$${formatShort(state.cash)}`;
  elLuck.textContent = formatMult(getEffectiveLuckPreview());
  elBest.textContent = state.bestOdds > 0 ? `1 in ${formatShort(state.bestOdds)}` : '—';
  elPulls.textContent = formatShort(state.totalPulls);
  elColCount.textContent = `${getDiscoveredCount()}/${CARDS.length}`;
  elRelicSlotCount.textContent = `${state.equippedRelics.length}/${MAX_EQUIPPED_RELICS}`;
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

function renderRelicLoadout() {
  elRelicLoadout.innerHTML = '';
  for (let i = 0; i < MAX_EQUIPPED_RELICS; i++) {
    const id = state.equippedRelics[i];
    const relic = id ? RELICS.find((r) => r.id === id) : null;
    const slot = document.createElement('button');
    slot.type = 'button';
    slot.className = `relic-slot ${relic ? 'filled' : ''}`;
    if (relic) {
      slot.style.setProperty('--relic-color', relic.color);
      slot.title = `${relic.name}: ${relic.statLabel} (Click to unequip)`;
      slot.innerHTML = `<span>${relic.icon}</span><span class="relic-slot-name">${relic.name}</span>`;
      slot.addEventListener('click', () => handleRelicAction(relic.id));
    } else {
      slot.title = 'Open Relics shop to equip a charm';
      slot.innerHTML = `<span>＋</span><span class="relic-slot-name">Relic Slot</span>`;
      slot.addEventListener('click', () => switchShopTab('relics'));
    }
    elRelicLoadout.appendChild(slot);
  }
}

function renderSurgeMeter() {
  const target = getSurgeTarget(state.upgrades.surgeSpeed);
  const mult = getEffectiveSurgeMult();
  const ready = state.surgeCounter >= target - 1;
  elSurgeTitle.textContent = ready ? '⚡ LUCKY SURGE READY!' : 'LUCKY SURGE';
  elSurgeMultLabel.textContent = ready ? `NEXT PULL: ${formatMult(mult)}!` : `${formatMult(mult)} on #${target} pull`;
  elBoxWrap.classList.toggle('surge-ready', ready);

  if (elSurgePips.children.length !== target) {
    elSurgePips.style.setProperty('--pip-count', target);
    elSurgePips.innerHTML = '';
    for (let i = 0; i < target; i++) {
      const pip = document.createElement('div');
      pip.className = `surge-pip ${i === target - 1 ? 'final' : ''}`;
      elSurgePips.appendChild(pip);
    }
  }
  for (let i = 0; i < target; i++) {
    const filled = ready ? true : i < state.surgeCounter;
    elSurgePips.children[i].classList.toggle('filled', filled);
  }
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
            <strong>${h.icon} ${h.name}</strong>${h.surge ? ' ⚡' : ''}${h.crit ? ' 🌟' : ''}
            <div class="hist-odds">${formatOdds(h.odds)}</div>
          </div>
          <span style="color:#4ce38a;font-family:monospace;font-weight:700;">+$${formatShort(h.cash)}</span>
        </div>`;
    })
    .join('');
}

function switchShopTab(tab) {
  document.querySelectorAll('[data-shop-tab]').forEach((b) => {
    b.classList.toggle('active', b.dataset.shopTab === tab);
  });
  elShopUpgrades.classList.toggle('hidden', tab !== 'upgrades');
  elShopBoxes.classList.toggle('hidden', tab !== 'boxes');
  elShopRelics.classList.toggle('hidden', tab !== 'relics');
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
  if (e.code === 'Space') spaceHeld = false;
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
    const showIndex = tab === 'index';
    elColFilters.classList.toggle('hidden', !showIndex);
    elLeftIndex.classList.toggle('hidden', !showIndex);
    elLeftHistory.classList.toggle('hidden', showIndex);
    renderCollectionBanner();
    if (!showIndex) renderHistory();
  });
});

document.querySelectorAll('[data-shop-tab]').forEach((btn) => {
  btn.addEventListener('click', () => switchShopTab(btn.dataset.shopTab));
});

elSoundBtn.addEventListener('click', () => {
  const muted = sound.toggleMute();
  elSoundBtn.textContent = muted ? '🔇 Muted' : '🔊 SFX';
});

elResetBtn.addEventListener('click', () => {
  if (!confirm('Reset all Luck Box progress, cash, upgrades, relics, and discovered cards?')) return;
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
  elCardFlavor.textContent = '4 Collections · 48 Cards · Equippable Relics';
  elCardPayout.textContent = '';
  renderAll();
});

// --- Main Animation & Auto-Opener Loop ---

let lastTime = performance.now();

function tick(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  vfx.updateAndRender(dt);

  // Auto-Opener (boosted by Clockwork Gear Relic!)
  const relics = getEquippedRelicStats();
  const autoRate = state.autoEnabled ? getAutoRate(state.upgrades.auto) * relics.autoSpeedMult : 0;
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

  saveAccum += dt;
  if (saveAccum >= 5) {
    saveAccum = 0;
    saveState();
  }

  requestAnimationFrame(tick);
}

function renderAll() {
  renderBoxAppearance();
  renderRelicLoadout();
  renderTopStats();
  renderAutoToggle();
  renderSurgeMeter();
  updateAllCollectionRows();
  renderHistory();
  updateShopInPlace();
}

buildCollectionDomOnce();
buildShopDomOnce();
renderAll();
requestAnimationFrame(tick);
