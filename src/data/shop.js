/**
 * Upgrades (9), Box Evolutions (10) & Equippable Relics (10, 3 Active Slots)
 * --------------------------------------------------------------------------
 * Relics replace temporary potions with permanent, mix-and-match charms
 * that let you customize your Luck / Cash / Speed / Floor build!
 */

export const MAX_EQUIPPED_RELICS = 3;

export const UPGRADES = [
  {
    id: 'luck',
    name: 'Clover Charm',
    icon: '🍀',
    desc: 'Multiplies your pull Luck on every box press.',
    baseCost: 15,
    costScale: 2.3,
    maxLevel: 65,
    effectText: (lv) => `${formatMult(getLuckUpgradeMult(lv))} Luck`,
  },
  {
    id: 'cash',
    name: 'Midas Touch',
    icon: '💰',
    desc: 'Multiplies the cash earned from every card pull.',
    baseCost: 20,
    costScale: 2.15,
    maxLevel: 65,
    effectText: (lv) => `${formatMult(getCashUpgradeMult(lv))} Cash`,
  },
  {
    id: 'auto',
    name: 'Auto-Opener',
    icon: '🤖',
    desc: 'Automatically opens the box while you watch or click.',
    baseCost: 65,
    costScale: 2.25,
    maxLevel: 25,
    effectText: (lv) => (lv === 0 ? 'Off' : `${getAutoRate(lv).toFixed(1)}/sec`),
  },
  {
    id: 'multi',
    name: 'Multi-Pull',
    icon: '🃏',
    desc: 'Pull multiple cards per manual click & keep all cash.',
    baseCost: 220,
    costScale: 3.4,
    maxLevel: 14,
    effectText: (lv) => `${1 + lv}x Cards / Click`,
  },
  {
    id: 'surge',
    name: 'Lucky Surge',
    icon: '⚡',
    desc: 'Boosts the guaranteed bonus Luck on every Surge pull.',
    baseCost: 120,
    costScale: 2.55,
    maxLevel: 25,
    effectText: (lv) => `${formatMult(getSurgeMult(lv))} Surge`,
  },
  {
    id: 'surgeSpeed',
    name: 'Surge Accelerator',
    icon: '🔥',
    desc: 'Reduces how many pulls are needed to trigger Lucky Surge.',
    baseCost: 500,
    costScale: 4.5,
    maxLevel: 5,
    effectText: (lv) => `Every ${getSurgeTarget(lv)} pulls`,
  },
  {
    id: 'crit',
    name: 'Golden Crit',
    icon: '🌟',
    desc: 'Chance on every pull to hit a 4x Cash Jackpot Crit!',
    baseCost: 300,
    costScale: 2.6,
    maxLevel: 12,
    effectText: (lv) => `${Math.round(getCritChance(lv) * 100)}% (4x Cash)`,
  },
  {
    id: 'autoMulti',
    name: 'Auto Multi-Pull',
    icon: '⚙️',
    desc: 'Lets Auto-Opener pull multiple cards on every tick.',
    baseCost: 1800,
    costScale: 3.8,
    maxLevel: 8,
    effectText: (lv) => `${1 + lv}x Cards / Auto`,
  },
  {
    id: 'prestige',
    name: "Collector's Mastery",
    icon: '👑',
    desc: 'Boosts both Luck & Cash for EVERY unique card discovered!',
    baseCost: 900,
    costScale: 3.1,
    maxLevel: 15,
    effectText: (lv) => `+${lv * 8}% / card`,
  },
];

export const BOX_TIERS = [
  {
    id: 'cardboard',
    name: 'Mystery Box',
    subtitle: 'Worn cardboard, oddly vibrating',
    cost: 0,
    luckMult: 1,
    cashMult: 1,
    color: '#c49660',
    accent: '#f0cfa0',
    badge: '📦',
  },
  {
    id: 'oak',
    name: 'Oak Relic Chest',
    subtitle: 'Iron-banded tavern treasure chest',
    cost: 350,
    luckMult: 3,
    cashMult: 2,
    color: '#8f562b',
    accent: '#e3b25d',
    badge: '🧰',
  },
  {
    id: 'iron',
    name: 'Iron Lockbox',
    subtitle: 'Riveted steel vault with brass tumblers',
    cost: 2200,
    luckMult: 8,
    cashMult: 4,
    color: '#5a6b82',
    accent: '#c7d8ed',
    badge: '🛡️',
  },
  {
    id: 'gilded',
    name: 'Gilded Vault',
    subtitle: 'Pure gold filigree & emerald clasp',
    cost: 12000,
    luckMult: 22,
    cashMult: 9,
    color: '#d9a42e',
    accent: '#fff0a8',
    badge: '👑',
  },
  {
    id: 'dragon',
    name: 'Dragonhide Coffer',
    subtitle: 'Warm to the touch with glowing embers',
    cost: 75000,
    luckMult: 70,
    cashMult: 22,
    color: '#b83232',
    accent: '#ffad70',
    badge: '🐉',
  },
  {
    id: 'obsidian',
    name: 'Obsidian Reliquary',
    subtitle: 'Forged in volcanic starlight',
    cost: 450000,
    luckMult: 240,
    cashMult: 55,
    color: '#6b3fa0',
    accent: '#e09eff',
    badge: '🔮',
  },
  {
    id: 'astral',
    name: 'Astral Prism',
    subtitle: 'Hums with celestial probability',
    cost: 4500000,
    luckMult: 1200,
    cashMult: 150,
    color: '#25b8d9',
    accent: '#b8f7ff',
    badge: '💎',
  },
  {
    id: 'solar',
    name: 'Solar Monolith',
    subtitle: 'Radiates blinding golden fortune',
    cost: 45000000,
    luckMult: 7500,
    cashMult: 450,
    color: '#f28c18',
    accent: '#fff4bd',
    badge: '☀️',
  },
  {
    id: 'nebula',
    name: 'Nebula Tesseract',
    subtitle: 'Folds four dimensions around rare pulls',
    cost: 500000000,
    luckMult: 50000,
    cashMult: 1500,
    color: '#3c4be0',
    accent: '#9cf6ff',
    badge: '🌌',
  },
  {
    id: 'singularity',
    name: 'Singularity Cube',
    subtitle: 'Bends reality toward 1 in 10 Billion',
    cost: 6000000000,
    luckMult: 400000,
    cashMult: 6000,
    color: '#ff4dd2',
    accent: '#ffffff',
    badge: '🌀',
  },
];

/**
 * Equippable Relics (Permanent unlocks — equip up to 3 at once!)
 * Replaces temporary potions with build-crafting charms.
 */
export const RELICS = [
  {
    id: 'rabbits_foot',
    name: "Rabbit's Foot",
    icon: '🐇',
    desc: 'Classic lucky charm. Doubles your Luck while equipped.',
    cost: 180,
    color: '#5ad67d',
    statLabel: '2x Luck',
    effects: { luckMult: 2 },
  },
  {
    id: 'merchant_seal',
    name: "Merchant's Seal",
    icon: '🪙',
    desc: 'Golden wax crest that boosts all card payouts.',
    cost: 320,
    color: '#ffca4b',
    statLabel: '2.5x Cash',
    effects: { cashMult: 2.5 },
  },
  {
    id: 'clockwork_gear',
    name: 'Clockwork Gear',
    icon: '⚙️',
    desc: 'Overclocks your Auto-Opener to double speed.',
    cost: 1500,
    color: '#7cc4ff',
    statLabel: '2x Auto Speed',
    effects: { autoSpeedMult: 2 },
  },
  {
    id: 'loaded_dice',
    name: 'Loaded Dice',
    icon: '🎲',
    desc: 'Guarantees at least Uncommon (1 in 15+) on every pull.',
    cost: 6500,
    color: '#5ad67d',
    statLabel: 'Min 1/15 Floor',
    effects: { minOddsFloor: 15 },
  },
  {
    id: 'magnet_core',
    name: 'Magnet Core',
    icon: '🧲',
    desc: 'Pulls +3 extra cards on every manual box click.',
    cost: 28000,
    color: '#ff708d',
    statLabel: '+3 Multi-Pull',
    effects: { bonusMulti: 3 },
  },
  {
    id: 'storm_capacitor',
    name: 'Storm Capacitor',
    icon: '⚡',
    desc: 'Supercharges every Lucky Surge by 5x.',
    cost: 120000,
    color: '#ffe57f',
    statLabel: '5x Surge Power',
    effects: { surgeMult: 5 },
  },
  {
    id: 'diamond_horseshoe',
    name: 'Diamond Horseshoe',
    icon: '💎',
    desc: 'Massive Luck boost plus +15% Jackpot Crit chance.',
    cost: 800000,
    color: '#5cf2ff',
    statLabel: '15x Luck · +15% Crit',
    effects: { luckMult: 15, bonusCrit: 0.15 },
  },
  {
    id: 'wishing_star',
    name: 'Wishing Star',
    icon: '🌠',
    desc: 'Grants a huge celestial multiplier to Luck & Cash.',
    cost: 12000000,
    color: '#c06cff',
    statLabel: '150x Luck · 5x Cash',
    effects: { luckMult: 150, cashMult: 5 },
  },
  {
    id: 'fate_anchor',
    name: 'Fate Anchor',
    icon: '⚓',
    desc: 'Locks every pull at Rare (1 in 1,000+) or higher with 2,500x Luck!',
    cost: 250000000,
    color: '#4ea8ff',
    statLabel: '2.5Kx Luck · Min 1/1K',
    effects: { luckMult: 2500, minOddsFloor: 1000 },
  },
  {
    id: 'infinity_eye',
    name: 'Eye of Infinity',
    icon: '👁️',
    desc: 'The ultimate Relic built to hunt THE SINGULARITY (1 in 10B).',
    cost: 4000000000,
    color: '#ff5ce1',
    statLabel: '50Kx Luck · 25x Cash',
    effects: { luckMult: 50000, cashMult: 25 },
  },
];

export function getUpgradeCost(upg, level) {
  return Math.floor(upg.baseCost * Math.pow(upg.costScale, level));
}

export function getLuckUpgradeMult(level) {
  return Math.pow(1.48, level);
}

export function getCashUpgradeMult(level) {
  return Math.pow(1.42, level);
}

export function getAutoRate(level) {
  if (level <= 0) return 0;
  return 0.8 + (level - 1) * 0.65;
}

export function getSurgeMult(level) {
  return Math.round(5 * Math.pow(1.45, level));
}

export function getSurgeTarget(level) {
  return Math.max(5, 10 - level);
}

export function getCritChance(level) {
  return Math.min(0.6, level * 0.045);
}

export function getPrestigeMult(level, discoveredCount) {
  if (level <= 0 || discoveredCount <= 0) return 1;
  return 1 + level * 0.08 * discoveredCount;
}

export function formatMult(n) {
  if (n < 10) return `${n.toFixed(1)}x`;
  if (n < 1000) return `${Math.round(n).toLocaleString()}x`;
  if (n < 1e6) return `${(n / 1e3).toFixed(1)}Kx`;
  if (n < 1e9) return `${(n / 1e6).toFixed(1)}Mx`;
  return `${(n / 1e9).toFixed(2)}Bx`;
}
