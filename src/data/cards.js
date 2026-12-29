/**
 * Card Catalog — From 1 in 2 all the way to 1 in 10,000,000,000
 * -------------------------------------------------------------
 * Sorted from most common to rarest.
 * Rarity math: roll = effectiveLuck / Math.random()
 * For effectiveLuck = 1, P(roll >= odds) is EXACTLY 1 / odds!
 */

export const RARITY_TIERS = {
  common:       { label: 'COMMON',       color: '#9aa4b2', glow: 'rgba(154, 164, 178, 0.35)', fxLevel: 0 },
  uncommon:     { label: 'UNCOMMON',     color: '#5ad67d', glow: 'rgba(90, 214, 125, 0.45)',  fxLevel: 1 },
  rare:         { label: 'RARE',         color: '#4ea8ff', glow: 'rgba(78, 168, 255, 0.55)',  fxLevel: 2 },
  epic:         { label: 'EPIC',         color: '#c06cff', glow: 'rgba(192, 108, 255, 0.65)', fxLevel: 3 },
  legendary:    { label: 'LEGENDARY',    color: '#ffb830', glow: 'rgba(255, 184, 48, 0.75)',  fxLevel: 4 },
  mythic:       { label: 'MYTHIC',       color: '#ff4d7d', glow: 'rgba(255, 77, 125, 0.82)',  fxLevel: 5 },
  celestial:    { label: 'CELESTIAL',    color: '#5cf2ff', glow: 'rgba(92, 242, 255, 0.9)',   fxLevel: 6 },
  cosmic:       { label: 'COSMIC',       color: '#ffe57f', glow: 'rgba(255, 229, 127, 0.95)', fxLevel: 7 },
  singularity:  { label: 'SINGULARITY',  color: '#ffffff', glow: 'rgba(255, 110, 240, 1)',    fxLevel: 8 },
};

export const CARDS = [
  // Common (1/2 – 1/8)
  { id: 'pebble',       name: 'Smooth Pebble',      odds: 2,              tier: 'common',      value: 2,             icon: '🪨', flavor: 'A humble river stone. Everyone starts somewhere.' },
  { id: 'copper_coin',  name: 'Bent Copper',        odds: 3,              tier: 'common',      value: 3,             icon: '🪙', flavor: 'Slightly tarnished, still spends.' },
  { id: 'paper_star',   name: 'Origami Star',       odds: 5,              tier: 'common',      value: 5,             icon: '⭐', flavor: 'Folded with tiny hopes.' },
  { id: 'wooden_die',   name: 'Carved Die',         odds: 8,              tier: 'common',      value: 8,             icon: '🎲', flavor: 'Feels faintly weighted toward luck.' },

  // Uncommon (1/15 – 1/75)
  { id: 'clover',       name: 'Four-Leaf Clover',   odds: 15,             tier: 'uncommon',    value: 16,            icon: '🍀', flavor: 'Pressed between pages of an old almanac.' },
  { id: 'jade_shard',   name: 'Jade Splinter',      odds: 30,             tier: 'uncommon',    value: 32,            icon: '💚', flavor: 'Cool to the touch and softly glowing.' },
  { id: 'amber_moth',   name: 'Amber Moth',         odds: 50,             tier: 'uncommon',    value: 55,            icon: '🦋', flavor: 'Frozen mid-flight in golden resin.' },
  { id: 'silver_key',   name: 'Tarnished Key',      odds: 75,             tier: 'uncommon',    value: 85,            icon: '🗝️', flavor: 'Nobody remembers which vault it opens.' },

  // Rare (1/125 – 1/1,000)
  { id: 'sapphire',     name: 'Tide Sapphire',      odds: 125,            tier: 'rare',        value: 145,           icon: '💎', flavor: 'Hums with the rhythm of deep ocean waves.' },
  { id: 'frost_blade',  name: 'Rime Dagger',        odds: 250,            tier: 'rare',        value: 280,           icon: '🗡️', flavor: 'Leaves frost trails in warm air.' },
  { id: 'storm_bottle', name: 'Bottled Squall',     odds: 500,            tier: 'rare',        value: 580,           icon: '⚡', flavor: 'Crackles whenever you shake the glass.' },
  { id: 'moon_compass', name: 'Lunar Compass',      odds: 1000,           tier: 'rare',        value: 1200,          icon: '🧭', flavor: 'Points toward fortune instead of north.' },

  // Epic (1/2,500 – 1/25,000)
  { id: 'amethyst_eye', name: 'Oracle Lens',        odds: 2500,           tier: 'epic',        value: 2800,          icon: '🔮', flavor: 'Shows glimpses of your next jackpot.' },
  { id: 'void_feather', name: 'Nightwing Plume',    odds: 5000,           tier: 'epic',        value: 5800,          icon: '🪶', flavor: 'Drinks the surrounding light.' },
  { id: 'runic_crown',  name: 'Runic Circlet',      odds: 10000,          tier: 'epic',        value: 12000,         icon: '👑', flavor: 'Worn by monarchs who gambled kingdoms.' },
  { id: 'phantom_bell', name: 'Echobell',           odds: 25000,          tier: 'epic',        value: 30000,         icon: '🔔', flavor: 'Its chime bends probability itself.' },

  // Legendary (1/50,000 – 1/500,000)
  { id: 'sun_chalice',  name: 'Solar Chalice',      odds: 50000,          tier: 'legendary',   value: 65000,         icon: '🏆', flavor: 'Brimming with liquid dawn.' },
  { id: 'phoenix_ash',  name: 'Phoenix Heart',      odds: 100000,         tier: 'legendary',   value: 135000,        icon: '🔥', flavor: 'Reborn brighter every time you click.' },
  { id: 'dragon_scale', name: 'Aurelia Scale',      odds: 250000,         tier: 'legendary',   value: 350000,        icon: '🐉', flavor: 'Shed by an elder dragon of gold.' },
  { id: 'chrono_glass', name: 'Chrono Hourglass',   odds: 500000,         tier: 'legendary',   value: 750000,        icon: '⏳', flavor: 'Sand falls upward when luck peaks.' },

  // Mythic (1/1,000,000 – 1/25,000,000)
  { id: 'crimson_star', name: 'Crimson Supernova',  odds: 1000000,        tier: 'mythic',      value: 1600000,       icon: '💥', flavor: 'A dying star captured inside a card frame.' },
  { id: 'fate_weaver',  name: 'Loom of Fate',       odds: 5000000,        tier: 'mythic',      value: 8000000,       icon: '🕸️', flavor: 'Every thread leads straight to treasure.' },
  { id: 'blood_eclipse',name: 'Eclipse Sovereign',  odds: 25000000,       tier: 'mythic',      value: 42000000,      icon: '🌑', flavor: 'Sky and earth bow when this card appears.' },

  // Celestial (1/100,000,000 – 1/500,000,000)
  { id: 'astral_seraph',name: 'Astral Seraph',      odds: 100000000,      tier: 'celestial',   value: 180000000,     icon: '🪽', flavor: 'Six wings woven from pure starlight.' },
  { id: 'prism_nebula', name: 'Prism Nebula',       odds: 500000000,      tier: 'celestial',   value: 950000000,     icon: '🌌', flavor: 'An entire nursery of galaxies in your palm.' },

  // Cosmic (1/1,000,000,000 – 1/5,000,000,000)
  { id: 'eternity_key', name: 'Key of Eternity',    odds: 1000000000,     tier: 'cosmic',      value: 2200000000,    icon: '✨', flavor: 'One in a BILLION. Unlocks the fabric of reality.' },
  { id: 'quasar_throne',name: 'Quasar Throne',      odds: 5000000000,     tier: 'cosmic',      value: 12000000000,   icon: '☄️', flavor: 'Outshines ten thousand galaxies at once.' },

  // Singularity — 1 IN 10,000,000,000 (10 BILLION!)
  { id: 'singularity',  name: 'THE SINGULARITY',    odds: 10000000000,    tier: 'singularity', value: 50000000000,   icon: '🌀', flavor: '1 IN 10,000,000,000 — You broke fate itself.' },
];

/**
 * Rolls a single card using exact inverse-CDF probability:
 *   score = effectiveLuck / Math.random()
 * With effectiveLuck = 1, P(score >= N) = 1 / N for every card!
 */
export function rollCard(effectiveLuck = 1) {
  const u = Math.max(1e-15, Math.random());
  const score = effectiveLuck / u;

  for (let i = CARDS.length - 1; i >= 0; i--) {
    if (score >= CARDS[i].odds) {
      return CARDS[i];
    }
  }
  return CARDS[0];
}

/** Formats huge numbers cleanly (e.g. 12,400 -> 12.4K, 10,000,000,000 -> 10B). */
export function formatShort(n) {
  if (n < 1000) return Math.floor(n).toLocaleString();
  const units = [
    [1e15, 'Qa'],
    [1e12, 'T'],
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'K'],
  ];
  for (const [val, suffix] of units) {
    if (n >= val) {
      const scaled = n / val;
      return `${scaled >= 100 ? scaled.toFixed(0) : scaled >= 10 ? scaled.toFixed(1) : scaled.toFixed(2)}${suffix}`;
    }
  }
  return Math.floor(n).toLocaleString();
}

/** Formats card rarity odds prominently (e.g. "1 in 10,000,000,000"). */
export function formatOdds(odds) {
  return `1 in ${odds.toLocaleString()}`;
}
