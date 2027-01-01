/**
 * Card Catalog — 4 Themed Collections (48 Cards, 1 in 2 → 1 in 10,000,000,000)
 * ----------------------------------------------------------------------------
 * Collections:
 *  - 'relics' : Relics & Curios  (Complete -> 2x Cash)
 *  - 'beasts' : Mythic Beasts    (Complete -> 2.5x Luck)
 *  - 'arcane' : Arcane Artifacts (Complete -> +3 Multi-Pull)
 *  - 'cosmic' : Cosmic Anomalies (Complete -> 5x Luck & Cash)
 */

export const COLLECTIONS = [
  {
    id: 'relics',
    name: 'Relics',
    fullName: 'Relics & Curios',
    icon: '🏺',
    color: '#ffca4b',
    bonusText: '2x Cash',
  },
  {
    id: 'beasts',
    name: 'Beasts',
    fullName: 'Mythic Beasts',
    icon: '🐉',
    color: '#5ad67d',
    bonusText: '2.5x Luck',
  },
  {
    id: 'arcane',
    name: 'Arcane',
    fullName: 'Arcane Artifacts',
    icon: '🔮',
    color: '#c06cff',
    bonusText: '+3 Multi-Pull',
  },
  {
    id: 'cosmic',
    name: 'Cosmic',
    fullName: 'Cosmic Anomalies',
    icon: '🌌',
    color: '#5cf2ff',
    bonusText: '5x Luck & Cash',
  },
];

export const RARITY_TIERS = {
  common:      { label: 'COMMON',      color: '#9aa4b2', glow: 'rgba(154, 164, 178, 0.35)', fxLevel: 0 },
  uncommon:    { label: 'UNCOMMON',    color: '#5ad67d', glow: 'rgba(90, 214, 125, 0.45)',  fxLevel: 1 },
  rare:        { label: 'RARE',        color: '#4ea8ff', glow: 'rgba(78, 168, 255, 0.55)',  fxLevel: 2 },
  epic:        { label: 'EPIC',        color: '#c06cff', glow: 'rgba(192, 108, 255, 0.65)', fxLevel: 3 },
  legendary:   { label: 'LEGENDARY',   color: '#ffb830', glow: 'rgba(255, 184, 48, 0.75)',  fxLevel: 4 },
  mythic:      { label: 'MYTHIC',      color: '#ff4d7d', glow: 'rgba(255, 77, 125, 0.82)',  fxLevel: 5 },
  celestial:   { label: 'CELESTIAL',   color: '#5cf2ff', glow: 'rgba(92, 242, 255, 0.9)',   fxLevel: 6 },
  cosmic:      { label: 'COSMIC',      color: '#ffe57f', glow: 'rgba(255, 229, 127, 0.95)', fxLevel: 7 },
  singularity: { label: 'SINGULARITY', color: '#ffffff', glow: 'rgba(255, 110, 240, 1)',    fxLevel: 8 },
};

export const CARDS = [
  // Common (1/2 – 1/10)
  { id: 'pebble',         set: 'relics', name: 'Smooth Pebble',      odds: 2,           tier: 'common',      value: 2,           icon: '🪨', flavor: 'A humble river stone. Everyone starts somewhere.' },
  { id: 'copper_coin',    set: 'relics', name: 'Bent Copper',        odds: 3,           tier: 'common',      value: 3,           icon: '🪙', flavor: 'Slightly tarnished, still spends.' },
  { id: 'dew_slime',      set: 'beasts', name: 'Dewdrop Slime',      odds: 4,           tier: 'common',      value: 4,           icon: '🫧', flavor: 'Bounces happily out of the box.' },
  { id: 'paper_star',     set: 'cosmic', name: 'Origami Star',       odds: 5,           tier: 'common',      value: 5,           icon: '⭐', flavor: 'Folded with tiny hopes.' },
  { id: 'field_beetle',   set: 'beasts', name: 'Gilded Beetle',      odds: 6,           tier: 'common',      value: 6,           icon: '🪲', flavor: 'Its shell glints like brass.' },
  { id: 'wooden_die',     set: 'arcane', name: 'Carved Die',         odds: 8,           tier: 'common',      value: 8,           icon: '🎲', flavor: 'Feels faintly weighted toward luck.' },
  { id: 'stardust_vial',  set: 'cosmic', name: 'Pinch of Stardust',  odds: 10,          tier: 'common',      value: 10,          icon: '✨', flavor: 'Glitters softly when shaken.' },

  // Uncommon (1/15 – 1/90)
  { id: 'clover',         set: 'relics', name: 'Four-Leaf Clover',   odds: 15,          tier: 'uncommon',    value: 16,          icon: '🍀', flavor: 'Pressed between pages of an old almanac.' },
  { id: 'spark_rune',     set: 'arcane', name: 'Ember Rune',         odds: 20,          tier: 'uncommon',    value: 22,          icon: '🪨', flavor: 'Warm to the touch with faint sigils.' },
  { id: 'jade_shard',     set: 'relics', name: 'Jade Splinter',      odds: 30,          tier: 'uncommon',    value: 34,          icon: '💚', flavor: 'Cool to the touch and softly glowing.' },
  { id: 'amber_moth',     set: 'beasts', name: 'Amber Moth',         odds: 45,          tier: 'uncommon',    value: 52,          icon: '🦋', flavor: 'Frozen mid-flight in golden resin.' },
  { id: 'comet_pebble',   set: 'cosmic', name: 'Meteorite Chip',     odds: 60,          tier: 'uncommon',    value: 70,          icon: '☄️', flavor: 'Still faintly smells of the upper sky.' },
  { id: 'silver_key',     set: 'relics', name: 'Tarnished Key',      odds: 75,          tier: 'uncommon',    value: 88,          icon: '🗝️', flavor: 'Nobody remembers which vault it opens.' },
  { id: 'moss_fox',       set: 'beasts', name: 'Lantern Fox',        odds: 90,          tier: 'uncommon',    value: 105,         icon: '🦊', flavor: 'Guides lost travelers toward hidden caches.' },

  // Rare (1/125 – 1/1,500)
  { id: 'sapphire',       set: 'relics', name: 'Tide Sapphire',      odds: 125,         tier: 'rare',        value: 150,         icon: '💎', flavor: 'Hums with the rhythm of deep ocean waves.' },
  { id: 'moon_owl',       set: 'beasts', name: 'Silverwing Owl',     odds: 180,         tier: 'rare',        value: 215,         icon: '🦉', flavor: 'Watches probability unfold from above.' },
  { id: 'frost_blade',    set: 'arcane', name: 'Rime Dagger',        odds: 250,         tier: 'rare',        value: 300,         icon: '🗡️', flavor: 'Leaves frost trails in warm air.' },
  { id: 'lunar_shard',    set: 'cosmic', name: 'Crescent Fragment',  odds: 380,         tier: 'rare',        value: 460,         icon: '🌙', flavor: 'Pulls tiny metallic objects toward itself.' },
  { id: 'storm_bottle',   set: 'arcane', name: 'Bottled Squall',     odds: 500,         tier: 'rare',        value: 620,         icon: '⚡', flavor: 'Crackles whenever you shake the glass.' },
  { id: 'coral_kraken',   set: 'beasts', name: 'Tideborn Hatchling', odds: 750,         tier: 'rare',        value: 920,         icon: '🐙', flavor: 'Guards sunken chests at the sea floor.' },
  { id: 'moon_compass',   set: 'relics', name: 'Lunar Compass',      odds: 1000,        tier: 'rare',        value: 1250,        icon: '🧭', flavor: 'Points toward fortune instead of north.' },
  { id: 'aurora_prism',   set: 'cosmic', name: 'Aurora Prism',       odds: 1500,        tier: 'rare',        value: 1900,        icon: '🌈', flavor: 'Splits starlight into seven lucky hues.' },

  // Epic (1/2,500 – 1/35,000)
  { id: 'amethyst_eye',   set: 'arcane', name: 'Oracle Lens',        odds: 2500,        tier: 'epic',        value: 3100,        icon: '🔮', flavor: 'Shows glimpses of your next jackpot.' },
  { id: 'void_feather',   set: 'beasts', name: 'Nightwing Plume',    odds: 5000,        tier: 'epic',        value: 6400,        icon: '🪶', flavor: 'Drinks the surrounding light.' },
  { id: 'mirror_goblet',  set: 'relics', name: 'Mirage Goblet',      odds: 7500,        tier: 'epic',        value: 9600,        icon: '🍷', flavor: 'Refills itself with liquid luck.' },
  { id: 'runic_crown',    set: 'relics', name: 'Runic Circlet',      odds: 10000,       tier: 'epic',        value: 13000,       icon: '👑', flavor: 'Worn by monarchs who gambled kingdoms.' },
  { id: 'solar_flare',    set: 'cosmic', name: 'Solar Flare Core',   odds: 16000,       tier: 'epic',        value: 21000,       icon: '☀️', flavor: 'Radiates miniature coronal loops.' },
  { id: 'phantom_bell',   set: 'arcane', name: 'Echobell',           odds: 25000,       tier: 'epic',        value: 33000,       icon: '🔔', flavor: 'Its chime bends probability itself.' },
  { id: 'frost_stag',     set: 'beasts', name: 'Glacier Stag',       odds: 35000,       tier: 'epic',        value: 47000,       icon: '🦌', flavor: 'Antlers forged of living diamond.' },

  // Legendary (1/50,000 – 1/750,000)
  { id: 'sun_chalice',    set: 'relics', name: 'Solar Chalice',      odds: 50000,       tier: 'legendary',   value: 68000,       icon: '🏆', flavor: 'Brimming with liquid dawn.' },
  { id: 'phoenix_ash',    set: 'beasts', name: 'Phoenix Heart',      odds: 100000,      tier: 'legendary',   value: 140000,      icon: '🔥', flavor: 'Reborn brighter every time you click.' },
  { id: 'grimoire_zero',  set: 'arcane', name: 'Codex of Odds',      odds: 175000,      tier: 'legendary',   value: 250000,      icon: '📖', flavor: 'Pages rewrite themselves with winning rolls.' },
  { id: 'dragon_scale',   set: 'beasts', name: 'Aurelia Scale',      odds: 250000,      tier: 'legendary',   value: 360000,      icon: '🐉', flavor: 'Shed by an elder dragon of gold.' },
  { id: 'chrono_glass',   set: 'arcane', name: 'Chrono Hourglass',   odds: 500000,      tier: 'legendary',   value: 760000,      icon: '⏳', flavor: 'Sand falls upward when luck peaks.' },
  { id: 'pulsar_ring',    set: 'cosmic', name: 'Pulsar Halo',        odds: 750000,      tier: 'legendary',   value: 1150000,     icon: '💫', flavor: 'Spins a thousand times a second.' },

  // Mythic (1/1,000,000 – 1/40,000,000)
  { id: 'crimson_star',   set: 'cosmic', name: 'Crimson Supernova',  odds: 1000000,     tier: 'mythic',      value: 1650000,     icon: '💥', flavor: 'A dying star captured inside a card frame.' },
  { id: 'emperor_vault',  set: 'relics', name: 'Sovereign Signet',   odds: 2500000,     tier: 'mythic',      value: 4200000,     icon: '💍', flavor: 'Seals treaties between empires of fortune.' },
  { id: 'fate_weaver',    set: 'arcane', name: 'Loom of Fate',       odds: 5000000,     tier: 'mythic',      value: 8500000,     icon: '🕸️', flavor: 'Every thread leads straight to treasure.' },
  { id: 'void_leviathan', set: 'beasts', name: 'Void Leviathan',     odds: 12000000,    tier: 'mythic',      value: 21000000,    icon: '🐋', flavor: 'Swims effortlessly between galaxies.' },
  { id: 'blood_eclipse',  set: 'cosmic', name: 'Eclipse Sovereign',  odds: 25000000,    tier: 'mythic',      value: 45000000,    icon: '🌑', flavor: 'Sky and earth bow when this card appears.' },
  { id: 'aether_scepter', set: 'arcane', name: 'Aether Scepter',     odds: 40000000,    tier: 'mythic',      value: 74000000,    icon: '🪄', flavor: 'Turns near-misses into miracles.' },

  // Celestial (1/100,000,000 – 1/500,000,000)
  { id: 'astral_seraph',  set: 'beasts', name: 'Astral Seraph',      odds: 100000000,   tier: 'celestial',   value: 190000000,   icon: '🪽', flavor: 'Six wings woven from pure starlight.' },
  { id: 'genesis_crown',  set: 'relics', name: 'Crown of Genesis',   odds: 250000000,   tier: 'celestial',   value: 480000000,   icon: '⚜️', flavor: 'Forged before the first coin was minted.' },
  { id: 'prism_nebula',   set: 'cosmic', name: 'Prism Nebula',       odds: 500000000,   tier: 'celestial',   value: 980000000,   icon: '🌌', flavor: 'An entire nursery of galaxies in your palm.' },

  // Cosmic (1/1,000,000,000 – 1/5,000,000,000)
  { id: 'eternity_key',   set: 'relics', name: 'Key of Eternity',    odds: 1000000000,  tier: 'cosmic',      value: 2200000000,  icon: '🔑', flavor: 'One in a BILLION. Unlocks the fabric of reality.' },
  { id: 'world_serpent',  set: 'beasts', name: 'Ouroboros Prime',    odds: 2500000000,  tier: 'cosmic',      value: 5800000000,  icon: '🐍', flavor: 'Coils around the edge of infinite luck.' },
  { id: 'quasar_throne',  set: 'arcane', name: 'Quasar Throne',      odds: 5000000000,  tier: 'cosmic',      value: 12000000000, icon: '⚡', flavor: 'Outshines ten thousand galaxies at once.' },

  // Singularity — 1 IN 10,000,000,000 (10 BILLION!)
  { id: 'singularity',    set: 'cosmic', name: 'THE SINGULARITY',    odds: 10000000000, tier: 'singularity', value: 50000000000, icon: '🌀', flavor: '1 IN 10,000,000,000 — You broke fate itself.' },
];

// Double check: 12 cards per collection? Let's make sure the count per set is balanced and exact!
export function getCollectionProgress(discovered) {
  const progress = {};
  for (const col of COLLECTIONS) {
    const cardsInSet = CARDS.filter((c) => c.set === col.id);
    const found = cardsInSet.filter((c) => (discovered[c.id] || 0) > 0).length;
    progress[col.id] = {
      found,
      total: cardsInSet.length,
      completed: found === cardsInSet.length && cardsInSet.length > 0,
    };
  }
  return progress;
}

/**
 * Rolls a single card using exact inverse-CDF probability:
 *   score = Math.max(minOddsFloor, effectiveLuck / Math.random())
 * With effectiveLuck = 1 and minOddsFloor = 1, P(score >= N) = 1 / N!
 */
export function rollCard(effectiveLuck = 1, minOddsFloor = 1) {
  const u = Math.max(1e-15, Math.random());
  const score = Math.max(minOddsFloor, effectiveLuck / u);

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
