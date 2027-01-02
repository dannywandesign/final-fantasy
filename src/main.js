/**
 * LUCK BOX — RNG Card Clicker Engine
 * ----------------------------------
 * 4 Themed Collections (48 cards, 1 in 2 → 1 in 10B), 9 Hold-to-Buy Upgrades,
 * 10 Box Evolutions, 10 Equippable Relics, plus Cookie Clicker-style:
 *  - Floating clickable Golden Cards (Frenzies, Click Frenzy, Jackpots, Mega Pulls)
 *  - Click Fever combo gauge
 *  - Clickable dynamic News Ticker (with Golden Headlines)
 *  - 22 Achievements (Trophies) granting permanent Luck & Cash
 *  - Ascension / Star Shards & permanent Heavenly Perks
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
import {
  GOLDEN_EVENTS,
  ACHIEVEMENTS,
  ASCENSION_PERKS,
  calcTotalStarShards,
  getNewsHeadlines,
} from './data/events.js';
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
const elTrophyCount = document.getElementById('trophy-count');
const elRelicSlotCount = document.getElementById('relic-slot-count');

const elGoldenLayer = document.getElementById('golden-layer');
const elToastStack = document.getElementById('toast-stack');
const elNewsTicker = document.getElementById('news-ticker');
const elNewsText = document.getElementById('news-text');
const elFrenzyStrip = document.getElementById('frenzy-strip');

const elColFilters = document.getElementById('collection-filters');
const elColBanner = document.getElementById('collection-banner');
const elTrophyBanner = document.getElementById('trophy-banner');
const elLeftIndex = document.getElementById('left-index');
const elLeftTrophies = document.getElementById('left-trophies');
const elLeftHistory = document.getElementById('left-history');

const elShopUpgrades = document.getElementById('shop-upgrades');
const elShopBoxes = document.getElementById('shop-boxes');
const elShopRelics = document.getElementById('shop-relics');

const elRelicLoadout = document.getElementById('relic-loadout');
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
const elFeverTitle = document.getElementById('fever-title');
const elFeverVal = document.getElementById('fever-val');
const elFeverFill = document.getElementById('fever-fill');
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

const elBtnAscend = document.getElementById('btn-ascend');
const elAscendBadge = document.getElementById('ascend-badge');
const elAscendModal = document.getElementById('ascend-modal');
const elBtnAscendClose = document.getElementById('btn-ascend-close');
const elAscOwned = document.getElementById('asc-owned');
const elAscPending = document.getElementById('asc-pending');
const elAscBonus = document.getElementById('asc-bonus');
const elAscReq = document.getElementById('ascend-req');
const elBtnDoAscend = document.getElementById('btn-do-ascend');
const elAscPerks = document.getElementById('ascend-perks');

const elAutoToggle = document.getElementById('btn-auto-toggle');
const elSkipCutscene = document.getElementById('chk-skip-cutscene');
const elSoundBtn = document.getElementById('btn-sound');
const elResetBtn = document.getElementById('btn-reset');

// Cached DOM references for zero-thrash in-place updates
const colRows = new Map();
const trophyRows = new Map();
const filterButtons = new Map();
const upgRefs = new Map();
const boxRefs = new Map();
const relicRefs = new Map();

// --- Game State ---
function createFreshState() {
  return {
    cash: 0,
    lifetimeCash: 0,
    totalPulls: 0,
    surgeCounter: 0,
    bestOdds: 0,
    boxTier: 0,
    autoEnabled: true,
    goldenClicked: 0,
    maxFeverReached: 1,
    ascensions: 0,
    starShards: 0,
    totalStarShardsEarned: 0,
    ascensionPerks: [],
    achievements: [],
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
    discovered: {},
    ownedRelics: [],
    equippedRelics: [],
    history: [],
  };
}

let state = loadState();
let activeCollectionFilter = 'all';
let cutsceneOpen = false;
let ascendOpen = false;
let activeFrenzies = []; // [{ id, name, icon, luckMult, cashMult, bonusMulti, remaining, color }]
let feverEnergy = 0; // 0..100 -> maps to 1.0x..5.0x Click Fever!
let goldenSpawnTimer = 14 + Math.random() * 8;
let newsTimer = 9;
let goldenHeadlineReady = false;

let autoAccum = 0;
let saveAccum = 0;
let historyDirty = false;
let historyThrottle = 0;
let shopDirty = false;
let shopThrottle = 0;
let frenzyUiThrottle = 0;
let spotlightHoldUntil = 0;
let spotlightHoldOdds = 0;

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createFreshState();
    const parsed = JSON.parse(raw);
    const fresh = createFreshState();
    const maxSlots = Array.isArray(parsed.ascensionPerks) && parsed.ascensionPerks.includes('extra_relic_slot')
      ? MAX_EQUIPPED_RELICS + 1
      : MAX_EQUIPPED_RELICS;
    return {
      ...fresh,
      ...parsed,
      lifetimeCash: Math.max(parsed.lifetimeCash || 0, parsed.cash || 0),
      boxTier: Math.min(BOX_TIERS.length - 1, Math.max(0, parsed.boxTier || 0)),
      autoEnabled: parsed.autoEnabled !== undefined ? Boolean(parsed.autoEnabled) : true,
      upgrades: { ...fresh.upgrades, ...(parsed.upgrades || {}) },
      discovered: parsed.discovered || {},
      ownedRelics: Array.isArray(parsed.ownedRelics) ? parsed.ownedRelics : [],
      equippedRelics: Array.isArray(parsed.equippedRelics) ? parsed.equippedRelics.slice(0, maxSlots) : [],
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      ascensionPerks: Array.isArray(parsed.ascensionPerks) ? parsed.ascensionPerks : [],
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

// --- Derived Multipliers ---

function hasPerk(id) {
  return state.ascensionPerks.includes(id);
}

function getMaxRelicSlots() {
  return hasPerk('extra_relic_slot') ? MAX_EQUIPPED_RELICS + 1 : MAX_EQUIPPED_RELICS;
}

function getFeverLevel() {
  return 1 + (feverEnergy / 100) * 4; // 1.0x .. 5.0x
}

function getFeverBonuses() {
  const frac = feverEnergy / 100;
  return {
    cashMult: 1 + frac * 1.5, // up to 2.5x Cash at max Fever
    luckMult: 1 + frac * 0.5, // up to 1.5x Luck at max Fever
  };
}

function getFrenzyBonuses() {
  let luckMult = 1;
  let cashMult = 1;
  let bonusMulti = 0;
  for (const f of activeFrenzies) {
    luckMult *= f.luckMult || 1;
    cashMult *= f.cashMult || 1;
    bonusMulti += f.bonusMulti || 0;
  }
  return { luckMult, cashMult, bonusMulti };
}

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

function getTrophyBonusMult() {
  return 1 + state.achievements.length * 0.05; // +5% per Trophy (Cookie Clicker Milk style!)
}

function getAscensionBonusMult() {
  const shardMult = 1 + (state.totalStarShardsEarned || 0) * 0.25;
  const perkMult = hasPerk('cosmic_blessing') ? 3 : 1;
  return shardMult * perkMult;
}

function getDiscoveredCount() {
  let count = 0;
  for (const c of CARDS) {
    if ((state.discovered[c.id] || 0) > 0) count++;
  }
  return count;
}

function getBaseLuck(includeFever = false) {
  const box = BOX_TIERS[state.boxTier] || BOX_TIERS[0];
  const relics = getEquippedRelicStats();
  const sets = getSetBonuses();
  const frenzy = getFrenzyBonuses();
  const fever = includeFever ? getFeverBonuses().luckMult : 1;
  const prestige = getPrestigeMult(state.upgrades.prestige, getDiscoveredCount());
  return (
    getLuckUpgradeMult(state.upgrades.luck) *
    box.luckMult *
    relics.luckMult *
    sets.luckMult *
    frenzy.luckMult *
    fever *
    prestige *
    getTrophyBonusMult() *
    getAscensionBonusMult()
  );
}

function getEffectiveSurgeMult() {
  const relics = getEquippedRelicStats();
  return getSurgeMult(state.upgrades.surge) * relics.surgeMult;
}

function getEffectiveLuckPreview() {
  const target = getSurgeTarget(state.upgrades.surgeSpeed);
  let luck = getBaseLuck(true);
  if (state.surgeCounter >= target - 1) {
    luck *= getEffectiveSurgeMult();
  }
  return luck;
}

function getCashMultiplier(includeFever = false) {
  const box = BOX_TIERS[state.boxTier] || BOX_TIERS[0];
  const relics = getEquippedRelicStats();
  const sets = getSetBonuses();
  const frenzy = getFrenzyBonuses();
  const fever = includeFever ? getFeverBonuses().cashMult : 1;
  const prestige = getPrestigeMult(state.upgrades.prestige, getDiscoveredCount());
  return (
    getCashUpgradeMult(state.upgrades.cash) *
    box.cashMult *
    relics.cashMult *
    sets.cashMult *
    frenzy.cashMult *
    fever *
    prestige *
    getTrophyBonusMult() *
    getAscensionBonusMult()
  );
}

function getPendingStarShards() {
  return Math.max(0, calcTotalStarShards(state.lifetimeCash) - (state.totalStarShardsEarned || 0));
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

// --- Floating Golden Cards (Cookie Clicker Golden Cookies!) ---

function spawnGoldenCard() {
  if (elGoldenLayer.children.length >= 2) return;

  const orb = document.createElement('button');
  orb.type = 'button';
  orb.className = 'golden-orb';
  orb.setAttribute('aria-label', 'Catch Golden Card');
  orb.innerHTML = `
    <span class="golden-orb-icon">✨</span>
    <span class="golden-orb-label">LUCKY!</span>`;

  const leftPct = 10 + Math.random() * 78;
  const topPct = 16 + Math.random() * 62;
  orb.style.left = `${leftPct}%`;
  orb.style.top = `${topPct}%`;

  const lifespan = hasPerk('golden_magnet') ? 16000 : 11000;
  let caught = false;

  const expireTimer = setTimeout(() => {
    if (caught) return;
    orb.classList.add('fading');
    setTimeout(() => orb.remove(), 360);
  }, lifespan);

  orb.addEventListener('click', (e) => {
    if (caught) return;
    caught = true;
    clearTimeout(expireTimer);
    const rect = orb.getBoundingClientRect();
    const cx = e.clientX || rect.left + rect.width / 2;
    const cy = e.clientY || rect.top + rect.height / 2;
    orb.remove();
    activateGoldenCard(cx, cy);
  });

  elGoldenLayer.appendChild(orb);
  sound.potion();
}

function activateGoldenCard(x, y) {
  state.goldenClicked += 1;
  const ev = GOLDEN_EVENTS[Math.floor(Math.random() * GOLDEN_EVENTS.length)];
  sound.evolve();

  if (ev.kind === 'buff') {
    const existing = activeFrenzies.find((f) => f.id === ev.id);
    if (existing) {
      existing.remaining += ev.duration;
    } else {
      activeFrenzies.push({
        id: ev.id,
        name: ev.name,
        icon: ev.icon,
        luckMult: ev.luckMult,
        cashMult: ev.cashMult,
        bonusMulti: ev.bonusMulti,
        remaining: ev.duration,
        color: ev.color,
      });
    }
    vfx.burst(x, y, ev.color, 5, ev.name);
    showToast(ev.icon, ev.name, ev.desc, `${ev.duration}s`, ev.color);
    renderFrenzyStrip();
  } else if (ev.kind === 'jackpot') {
    const bonus = Math.max(150, Math.round(state.cash * 0.22 + getCashMultiplier(false) * 65));
    state.cash += bonus;
    state.lifetimeCash += bonus;
    vfx.burst(x, y, ev.color, 5, `+$${formatShort(bonus)}!`);
    showToast(ev.icon, ev.name, 'Instant golden windfall!', `+$${formatShort(bonus)}`, ev.color);
  } else if (ev.kind === 'mega_pull') {
    vfx.burst(x, y, ev.color, 6, '100x MEGA PULL!');
    showToast(ev.icon, ev.name, 'Firing a 100x Luck bonus pull!', '100x LUCK', ev.color);
    triggerPull(false, { x, y }, 100);
  }

  checkAchievements();
  renderTopStats();
  updateShopInPlace();
  saveState();
}

function renderFrenzyStrip() {
  if (!activeFrenzies.length) {
    elFrenzyStrip.innerHTML = '';
    return;
  }
  elFrenzyStrip.innerHTML = activeFrenzies
    .map(
      (f) => `
      <span class="frenzy-pill" style="--frenzy-color:${f.color}">
        ${f.icon} ${f.name} · ${Math.ceil(f.remaining)}s
      </span>`
    )
    .join('');
}

// --- News Ticker (Clickable + Secret Golden Headlines!) ---

function rotateNews(fromClick = false) {
  if (fromClick && goldenHeadlineReady) {
    goldenHeadlineReady = false;
    elNewsTicker.classList.remove('golden-news');
    const bonus = Math.max(40, Math.round(getCashMultiplier(false) * 25));
    state.cash += bonus;
    state.lifetimeCash += bonus;
    sound.buy();
    const rect = elNewsTicker.getBoundingClientRect();
    vfx.burst(rect.left + rect.width / 2, rect.bottom, '#ffca4b', 3, `+$${formatShort(bonus)} NEWS!`);
    renderTopStats();
    updateShopInPlace();
  }

  // 14% chance of a secret clickable Golden Headline
  if (Math.random() < 0.14) {
    goldenHeadlineReady = true;
    elNewsTicker.classList.add('golden-news');
    elNewsText.textContent = '✨ BREAKING GOLDEN HEADLINE: Click this news bar right now to claim a hidden cash stash!';
    return;
  }

  goldenHeadlineReady = false;
  elNewsTicker.classList.remove('golden-news');
  const box = BOX_TIERS[state.boxTier] || BOX_TIERS[0];
  const headlines = getNewsHeadlines(state, getDiscoveredCount(), CARDS.length, box.name);
  elNewsText.textContent = headlines[Math.floor(Math.random() * headlines.length)];
}

// --- Achievements ("Trophies") ---

function buildTrophiesDomOnce() {
  elLeftTrophies.innerHTML = '';
  trophyRows.clear();
  for (const a of ACHIEVEMENTS) {
    const row = document.createElement('div');
    row.className = 'col-row locked';
    row.style.setProperty('--row-color', '#ffca4b');
    row.innerHTML = `
      <span class="col-icon">🔒</span>
      <div class="col-info">
        <div class="col-name">${a.name}</div>
        <div class="col-odds">${a.desc}</div>
      </div>
      <span class="col-count"></span>`;
    elLeftTrophies.appendChild(row);
    trophyRows.set(a.id, {
      row,
      icon: row.querySelector('.col-icon'),
      count: row.querySelector('.col-count'),
      ach: a,
    });
  }
}

function updateTrophiesUi() {
  const unlockedSet = new Set(state.achievements);
  for (const [id, ref] of trophyRows) {
    const unlocked = unlockedSet.has(id);
    ref.row.classList.toggle('unlocked', unlocked);
    ref.row.classList.toggle('locked', !unlocked);
    ref.icon.textContent = unlocked ? ref.ach.icon : '🔒';
    ref.count.textContent = unlocked ? '✓' : '';
  }
  elTrophyCount.textContent = `${state.achievements.length}/${ACHIEVEMENTS.length}`;
  const bonusPct = state.achievements.length * 5;
  elTrophyBanner.innerHTML = `
    <span><strong>🏆 Fortune Trophies</strong> (${state.achievements.length}/${ACHIEVEMENTS.length})</span>
    <span class="set-bonus-badge ${bonusPct > 0 ? 'active' : ''}">+${bonusPct}% Luck &amp; Cash</span>`;
}

function checkAchievements() {
  const meta = {
    discoveredCount: getDiscoveredCount(),
    totalCards: CARDS.length,
  };
  let unlockedAny = false;
  for (const a of ACHIEVEMENTS) {
    if (state.achievements.includes(a.id)) continue;
    if (a.check(state, meta)) {
      state.achievements.push(a.id);
      unlockedAny = true;
      showToast(a.icon, 'TROPHY UNLOCKED!', a.name, '+5% ALL', '#ffca4b');
    }
  }
  if (unlockedAny) {
    sound.potion();
    updateTrophiesUi();
    renderTopStats();
  }
}

// --- Ascension / Rebirth Modal ---

function openAscendModal() {
  ascendOpen = true;
  renderAscendModal();
  elAscendModal.classList.remove('hidden');
}

function closeAscendModal() {
  ascendOpen = false;
  elAscendModal.classList.add('hidden');
}

function renderAscendModal() {
  const pending = getPendingStarShards();
  elAscOwned.textContent = `${formatShort(state.starShards)} ⭐`;
  elAscPending.textContent = `+${formatShort(pending)} ⭐`;
  elAscBonus.textContent = formatMult(getAscensionBonusMult());

  if (pending > 0) {
    elAscReq.textContent = `Ascending now awards +${formatShort(pending)} Star Shards (permanent +${pending * 25}% Luck & Cash!).`;
    elBtnDoAscend.disabled = false;
    elBtnDoAscend.textContent = `ASCEND FOR +${formatShort(pending)} ⭐ STAR SHARDS`;
  } else {
    const nextTotal = (state.totalStarShardsEarned || 0) + 1;
    const neededCash = Math.ceil(25000 * Math.pow(nextTotal, 1 / 0.42));
    elAscReq.textContent = `Earn $${formatShort(neededCash)} lifetime Cash to unlock your next Star Shard (Current: $${formatShort(state.lifetimeCash)}).`;
    elBtnDoAscend.disabled = true;
    elBtnDoAscend.textContent = 'NOT ENOUGH LIFETIME CASH YET';
  }

  elAscPerks.innerHTML = '';
  for (const perk of ASCENSION_PERKS) {
    const owned = hasPerk(perk.id);
    const canBuy = !owned && state.starShards >= perk.cost;
    const item = document.createElement('div');
    item.className = `shop-item ${owned ? 'owned-box' : canBuy ? 'affordable' : ''}`;
    item.innerHTML = `
      <div class="shop-head">
        <span class="shop-title">${perk.icon} ${perk.name}</span>
        <span class="shop-lv">${owned ? 'OWNED' : `${perk.cost} ⭐`}</span>
      </div>
      <div class="shop-desc">${perk.desc}</div>
      <div class="shop-foot">
        <span class="shop-effect">Permanent Perk</span>
        <button class="buy-btn ${canBuy ? 'can-buy' : ''}" type="button" ${canBuy ? '' : 'disabled'}>
          ${owned ? 'ACTIVE' : `Buy (${perk.cost} ⭐)`}
        </button>
      </div>`;
    const btn = item.querySelector('.buy-btn');
    btn.addEventListener('click', () => buyAscensionPerk(perk.id));
    elAscPerks.appendChild(item);
  }
}

function buyAscensionPerk(id) {
  const perk = ASCENSION_PERKS.find((p) => p.id === id);
  if (!perk || hasPerk(id) || state.starShards < perk.cost) return;
  state.starShards -= perk.cost;
  state.ascensionPerks.push(id);
  sound.evolve();
  renderRelicLoadout();
  renderTopStats();
  renderAscendModal();
  updateShopInPlace();
  saveState();
}

function performAscension() {
  const pending = getPendingStarShards();
  if (pending <= 0) return;

  state.ascensions += 1;
  state.starShards += pending;
  state.totalStarShardsEarned += pending;

  // Reset run progress, KEEP Collections, Trophies, Star Shards & Heavenly Perks!
  state.cash = hasPerk('seed_capital') ? 5000 : 0;
  state.surgeCounter = 0;
  state.boxTier = 0;
  state.ownedRelics = [];
  state.equippedRelics = [];
  state.upgrades = {
    luck: 0,
    cash: 0,
    auto: hasPerk('seed_capital') ? 2 : 0,
    multi: 0,
    surge: 0,
    surgeSpeed: 0,
    crit: 0,
    autoMulti: 0,
    prestige: 0,
  };
  activeFrenzies = [];
  feverEnergy = 0;

  sound.evolve();
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  vfx.burst(cx, cy, '#d896ff', 7, `+${formatShort(pending)} ⭐ ASCENDED!`);
  showToast('✨', 'VAULT SHATTERED!', `Gained +${formatShort(pending)} Star Shards!`, formatMult(getAscensionBonusMult()), '#d896ff');

  checkAchievements();
  renderAll();
  renderAscendModal();
  saveState();
}

// --- One-Time DOM Builders (Collections & Shop) ---

function buildCollectionDomOnce() {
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
  for (const card of CARDS) updateCollectionRow(card.id);
  renderCollectionFiltersAndBanner();
}

function buildShopDomOnce() {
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
    boxRefs.set(idx, { wrap, lv: wrap.querySelector('.shop-lv'), btn, box });
  });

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
    relicRefs.set(r.id, { wrap, lv: wrap.querySelector('.shop-lv'), btn, relic: r });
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

  const maxSlots = getMaxRelicSlots();
  const slotsFull = state.equippedRelics.length >= maxSlots;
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
      ref.btn.textContent = slotsFull ? `Slots ${maxSlots}/${maxSlots}` : 'Equip';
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
  checkAchievements();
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
  const maxSlots = getMaxRelicSlots();

  if (equipped) {
    state.equippedRelics = state.equippedRelics.filter((x) => x !== id);
    sound.buy();
  } else if (owned) {
    if (state.equippedRelics.length >= maxSlots) return;
    state.equippedRelics.push(id);
    sound.potion();
  } else {
    if (state.cash < relic.cost) return;
    state.cash -= relic.cost;
    state.ownedRelics.push(id);
    if (state.equippedRelics.length < maxSlots) {
      state.equippedRelics.push(id);
    }
    sound.evolve();
    const center = getBoxCenter();
    vfx.burst(center.x, center.y, relic.color, 4, `${relic.icon} ${relic.name.toUpperCase()}!`);
  }

  checkAchievements();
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

function triggerPull(isAuto = false, clickCoords = null, bonusLuckOverride = 1) {
  if (cutsceneOpen || ascendOpen) return;

  // Manual clicks charge Click Fever!
  if (!isAuto && bonusLuckOverride === 1) {
    const gain = hasPerk('heavenly_fever') ? 24 : 14;
    feverEnergy = Math.min(100, feverEnergy + gain);
    const lv = getFeverLevel();
    if (lv > state.maxFeverReached) state.maxFeverReached = lv;
    renderFeverMeter();
  }

  const surgeTarget = getSurgeTarget(state.upgrades.surgeSpeed);
  const isSurge = state.surgeCounter >= surgeTarget - 1;
  const surgeMult = isSurge ? getEffectiveSurgeMult() : 1;

  const relics = getEquippedRelicStats();
  const sets = getSetBonuses();
  const frenzy = getFrenzyBonuses();
  const effectiveLuck = getBaseLuck(!isAuto) * surgeMult * bonusLuckOverride;

  state.surgeCounter = isSurge ? 0 : state.surgeCounter + 1;

  const pullCount = isAuto
    ? 1 + (state.upgrades.autoMulti || 0)
    : 1 + (state.upgrades.multi || 0) + relics.bonusMulti + sets.bonusMulti + frenzy.bonusMulti;

  const cashMult = getCashMultiplier(!isAuto);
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
  state.lifetimeCash += totalCash;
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

  if (!isAuto) {
    elBox.classList.remove('pressed');
    void elBox.offsetWidth;
    elBox.classList.add('pressed');
    setTimeout(() => elBox.classList.remove('pressed'), 90);
  }

  // Discovery-only reveal animations; duplicates show cleanly!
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

  if (hadNewDiscovery) {
    const nextProgress = getCollectionProgress(state.discovered);
    for (const col of COLLECTIONS) {
      if (!prevProgress[col.id]?.completed && nextProgress[col.id]?.completed) {
        showToast(col.icon, 'COLLECTION COMPLETE!', col.fullName, col.bonusText, col.color);
      }
    }
  }

  if (hadNewDiscovery && !elSkipCutscene.checked) {
    openCutscene(
      displayCard,
      tierInfo,
      totalCash,
      hadNewBest ? 'NEW BEST DISCOVERY!' : 'NEW DISCOVERY!'
    );
  }

  checkAchievements();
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

function showToast(icon, head, name, rightText, color) {
  const toast = document.createElement('div');
  toast.className = 'lucky-toast';
  toast.style.setProperty('--toast-color', color);
  toast.style.setProperty('--toast-glow', `${color}77`);
  toast.innerHTML = `
    <span class="toast-icon">${icon}</span>
    <div class="toast-body">
      <div class="toast-head">${head}</div>
      <div class="toast-name">${name}</div>
    </div>
    <span class="toast-cash">${rightText}</span>`;
  elToastStack.prepend(toast);
  while (elToastStack.children.length > 3) {
    elToastStack.lastElementChild.remove();
  }
  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 260);
  }, 3000);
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

// --- Rendering Helpers ---

function renderTopStats() {
  elCash.textContent = `$${formatShort(state.cash)}`;
  elLuck.textContent = formatMult(getEffectiveLuckPreview());
  elBest.textContent = state.bestOdds > 0 ? `1 in ${formatShort(state.bestOdds)}` : '—';
  elPulls.textContent = formatShort(state.totalPulls);
  elColCount.textContent = `${getDiscoveredCount()}/${CARDS.length}`;
  elRelicSlotCount.textContent = `${state.equippedRelics.length}/${getMaxRelicSlots()}`;

  const pending = getPendingStarShards();
  elBtnAscend.classList.toggle('ready', pending > 0);
  elAscendBadge.classList.toggle('hidden', pending <= 0);
  if (pending > 0) elAscendBadge.textContent = `+${formatShort(pending)}⭐`;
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
  const maxSlots = getMaxRelicSlots();
  elRelicLoadout.innerHTML = '';
  for (let i = 0; i < maxSlots; i++) {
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

function renderFeverMeter() {
  const lv = getFeverLevel();
  const maxed = feverEnergy >= 98;
  elFeverFill.style.width = `${Math.round(feverEnergy)}%`;
  elFeverVal.classList.toggle('maxed', maxed);
  elBoxWrap.classList.toggle('fever-hot', feverEnergy >= 60);
  if (feverEnergy < 2) {
    elFeverTitle.textContent = '🔥 CLICK FEVER';
    elFeverVal.textContent = '1.0x (Click fast!)';
  } else if (maxed) {
    elFeverTitle.textContent = '🔥 MAX FEVER!';
    elFeverVal.textContent = '5.0x (+150% Cash · +50% Luck)';
  } else {
    const b = getFeverBonuses();
    elFeverTitle.textContent = '🔥 CLICK FEVER';
    elFeverVal.textContent = `${lv.toFixed(1)}x (+${Math.round((b.cashMult - 1) * 100)}% Cash)`;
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

elNewsTicker.addEventListener('click', () => {
  newsTimer = 9;
  rotateNews(true);
});

elBtnAscend.addEventListener('click', openAscendModal);
elBtnAscendClose.addEventListener('click', closeAscendModal);
elAscendModal.addEventListener('click', (e) => {
  if (e.target === elAscendModal) closeAscendModal();
});
elBtnDoAscend.addEventListener('click', performAscension);

let spaceHeld = false;

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (e.repeat || spaceHeld) return;
    spaceHeld = true;
    if (cutsceneOpen) closeCutscene();
    else if (!ascendOpen) triggerPull(false);
  } else if (e.key === 'Escape') {
    if (cutsceneOpen) closeCutscene();
    else if (ascendOpen) closeAscendModal();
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

// Left Panel Tabs (Cards / Trophies / Recent)
document.querySelectorAll('[data-left-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.leftTab;
    document.querySelectorAll('[data-left-tab]').forEach((b) => b.classList.toggle('active', b === btn));
    const showIndex = tab === 'index';
    const showTrophies = tab === 'trophies';
    const showHistory = tab === 'history';

    elColFilters.classList.toggle('hidden', !showIndex);
    elLeftIndex.classList.toggle('hidden', !showIndex);
    elLeftTrophies.classList.toggle('hidden', !showTrophies);
    elTrophyBanner.classList.toggle('hidden', !showTrophies);
    elLeftHistory.classList.toggle('hidden', !showHistory);

    renderCollectionBanner();
    if (showTrophies) updateTrophiesUi();
    if (showHistory) renderHistory();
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
  if (!confirm('Reset ALL Luck Box progress including Collections, Trophies & Star Shards?')) return;
  localStorage.removeItem(SAVE_KEY);
  state = createFreshState();
  activeFrenzies = [];
  feverEnergy = 0;
  autoAccum = 0;
  spotlightHoldUntil = 0;
  spotlightHoldOdds = 0;
  elToastStack.innerHTML = '';
  elGoldenLayer.innerHTML = '';
  closeCutscene();
  closeAscendModal();
  elSpotlight.classList.add('empty');
  elCardTier.textContent = 'READY';
  elCardTag.classList.add('hidden');
  elCardIcon.textContent = '✨';
  elCardName.textContent = 'Press the Box!';
  elCardOdds.textContent = 'Odds from 1 in 2 to 1 in 10,000,000,000';
  elCardFlavor.textContent = 'Catch Golden Cards · Ignite Click Fever · Ascend!';
  elCardPayout.textContent = '';
  renderAll();
});

// --- Main Loop ---

let lastTime = performance.now();

function tick(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  vfx.updateAndRender(dt);

  const paused = cutsceneOpen || ascendOpen;

  if (!paused) {
    // 1. Click Fever smooth decay
    if (feverEnergy > 0) {
      const decay = hasPerk('heavenly_fever') ? 9 : 18;
      feverEnergy = Math.max(0, feverEnergy - decay * dt);
      renderFeverMeter();
      if (feverEnergy === 0) renderTopStats();
    }

    // 2. Floating Golden Card spawner
    goldenSpawnTimer -= dt;
    if (goldenSpawnTimer <= 0) {
      const baseWait = hasPerk('golden_magnet') ? 11 : 22;
      goldenSpawnTimer = baseWait + Math.random() * (hasPerk('golden_magnet') ? 8 : 16);
      spawnGoldenCard();
    }

    // 3. Active Golden Frenzies countdown
    if (activeFrenzies.length > 0) {
      let expired = false;
      for (const f of activeFrenzies) {
        f.remaining -= dt;
        if (f.remaining <= 0) expired = true;
      }
      if (expired) {
        activeFrenzies = activeFrenzies.filter((f) => f.remaining > 0);
        renderFrenzyStrip();
        renderTopStats();
      } else {
        frenzyUiThrottle += dt;
        if (frenzyUiThrottle >= 0.35) {
          frenzyUiThrottle = 0;
          renderFrenzyStrip();
        }
      }
    }

    // 4. News Ticker auto-rotation
    newsTimer -= dt;
    if (newsTimer <= 0) {
      newsTimer = 9;
      rotateNews(false);
    }

    // 5. Auto-Opener
    const relics = getEquippedRelicStats();
    const autoRate = state.autoEnabled ? getAutoRate(state.upgrades.auto) * relics.autoSpeedMult : 0;
    if (autoRate > 0) {
      autoAccum = Math.min(1.5, autoAccum + dt * autoRate);
      if (autoAccum >= 1) {
        autoAccum -= 1;
        triggerPull(true);
      }
    }
  }

  // Throttled in-place Shop & History updates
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
  renderFrenzyStrip();
  renderFeverMeter();
  renderTopStats();
  renderAutoToggle();
  renderSurgeMeter();
  updateAllCollectionRows();
  updateTrophiesUi();
  renderHistory();
  updateShopInPlace();
}

buildCollectionDomOnce();
buildTrophiesDomOnce();
buildShopDomOnce();
rotateNews(false);
renderAll();
requestAnimationFrame(tick);
