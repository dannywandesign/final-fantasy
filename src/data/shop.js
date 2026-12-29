/**
 * Upgrades, Box Evolutions & Luck Potions
 * ---------------------------------------
 * Cookie Clicker-style progression tuned for escalating luck & huge pulls!
 */

export const UPGRADES = [
  {
    id: 'luck',
    name: 'Clover Charm',
    icon: '🍀',
    desc: 'Multiplies your pull Luck on every box press.',
    baseCost: 15,
    costScale: 2.35,
    maxLevel: 60,
    effectText: (lv) => `${formatMult(getLuckUpgradeMult(lv))} Luck`,
  },
  {
    id: 'cash',
    name: 'Midas Touch',
    icon: '💰',
    desc: 'Multiplies the cash earned from every card pull.',
    baseCost: 20,
    costScale: 2.15,
    maxLevel: 60,
    effectText: (lv) => `${formatMult(getCashUpgradeMult(lv))} Cash`,
  },
  {
    id: 'auto',
    name: 'Auto-Opener',
    icon: '🤖',
    desc: 'Automatically opens the box while you watch (or click!).',
    baseCost: 65,
    costScale: 2.25,
    maxLevel: 25,
    effectText: (lv) => (lv === 0 ? 'Off' : `${getAutoRate(lv).toFixed(1)}/sec`),
  },
  {
    id: 'multi',
    name: 'Multi-Pull',
    icon: '🃏',
    desc: 'Pull multiple cards per click & spotlight the rarest one!',
    baseCost: 250,
    costScale: 3.6,
    maxLevel: 12,
    effectText: (lv) => `${1 + lv}x Cards / Click`,
  },
  {
    id: 'surge',
    name: 'Lucky Surge',
    icon: '⚡',
    desc: 'Boosts the guaranteed bonus Luck on every 10th pull.',
    baseCost: 120,
    costScale: 2.65,
    maxLevel: 25,
    effectText: (lv) => `${formatMult(getSurgeMult(lv))} on 10th`,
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
    cost: 400,
    luckMult: 3,
    cashMult: 2,
    color: '#8f562b',
    accent: '#e3b25d',
    badge: '🧰',
  },
  {
    id: 'gilded',
    name: 'Gilded Vault',
    subtitle: 'Pure gold filigree & emerald lock',
    cost: 6500,
    luckMult: 15,
    cashMult: 5,
    color: '#d9a42e',
    accent: '#fff0a8',
    badge: '👑',
  },
  {
    id: 'obsidian',
    name: 'Obsidian Reliquary',
    subtitle: 'Forged in volcanic starlight',
    cost: 120000,
    luckMult: 120,
    cashMult: 18,
    color: '#6b3fa0',
    accent: '#e09eff',
    badge: '🔮',
  },
  {
    id: 'astral',
    name: 'Astral Prism',
    subtitle: 'Hums with celestial probability',
    cost: 4500000,
    luckMult: 1800,
    cashMult: 80,
    color: '#25b8d9',
    accent: '#b8f7ff',
    badge: '💎',
  },
  {
    id: 'singularity',
    name: 'Singularity Cube',
    subtitle: 'Bends reality toward 1 in 10 Billion',
    cost: 180000000,
    luckMult: 45000,
    cashMult: 500,
    color: '#ff4dd2',
    accent: '#ffffff',
    badge: '🌀',
  },
];

export const POTIONS = [
  {
    id: 'clover_brew',
    name: 'Clover Brew',
    icon: '🧪',
    desc: '5x Luck for 30 seconds.',
    cost: 150,
    kind: 'timed',
    luckMult: 5,
    duration: 30,
    color: '#5ad67d',
  },
  {
    id: 'starlight_elixir',
    name: 'Starlight Elixir',
    icon: '✨',
    desc: '50x Luck for 25 seconds.',
    cost: 4500,
    kind: 'timed',
    luckMult: 50,
    duration: 25,
    color: '#5cf2ff',
  },
  {
    id: 'heavenly_potion',
    name: 'Heavenly Potion',
    icon: '🌟',
    desc: '5,000x Luck on your NEXT pull!',
    cost: 85000,
    kind: 'next_pull',
    luckMult: 5000,
    color: '#ffb830',
  },
  {
    id: 'singularity_vial',
    name: 'Singularity Vial',
    icon: '🌀',
    desc: '250,000x Luck on your NEXT pull!',
    cost: 25000000,
    kind: 'next_pull',
    luckMult: 250000,
    color: '#ff5ce1',
  },
];

export function getUpgradeCost(upg, level) {
  return Math.floor(upg.baseCost * Math.pow(upg.costScale, level));
}

export function getLuckUpgradeMult(level) {
  // Smooth exponential luck climb so late-game can reach multi-million luck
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

export function formatMult(n) {
  if (n < 10) return `${n.toFixed(1)}x`;
  if (n < 1000) return `${Math.round(n).toLocaleString()}x`;
  if (n < 1e6) return `${(n / 1e3).toFixed(1)}Kx`;
  if (n < 1e9) return `${(n / 1e6).toFixed(1)}Mx`;
  return `${(n / 1e9).toFixed(2)}Bx`;
}
