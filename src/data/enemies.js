/**
 * Enemies & Encounter Tables
 * --------------------------
 * Add new monsters or boss fights here.
 * Elements: 'fire', 'ice', 'lightning', 'holy', 'none'
 */

export const ENEMIES = {
  goblin: {
    id: 'goblin',
    name: 'Goblin',
    sprite: 'goblin',
    maxHp: 56,
    atk: 14,
    def: 7,
    mag: 6,
    mdef: 6,
    speed: 11,
    exp: 18,
    gil: 16,
    weaknesses: ['fire'],
    resistances: [],
    drop: { itemId: 'potion', chance: 0.3 },
    moves: [
      { name: 'Rusty Shiv', kind: 'physical', power: 1.0, weight: 70 },
      { name: 'Goblin Punch', kind: 'physical', power: 1.35, weight: 30 },
    ],
  },
  flan: {
    id: 'flan',
    name: 'Azure Flan',
    sprite: 'flan',
    maxHp: 68,
    atk: 11,
    def: 15, // High physical defense — encourages Magic!
    mag: 15,
    mdef: 7,
    speed: 9,
    exp: 24,
    gil: 22,
    weaknesses: ['fire', 'lightning'],
    resistances: ['ice'],
    drop: { itemId: 'ether', chance: 0.25 },
    moves: [
      { name: 'Slime Tackle', kind: 'physical', power: 0.9, weight: 45 },
      { name: 'Water Pulse', kind: 'magic', element: 'ice', power: 1.25, color: '#5ce1ff', weight: 55 },
    ],
  },
  bomb: {
    id: 'bomb',
    name: 'Cinder Bomb',
    sprite: 'bomb',
    maxHp: 82,
    atk: 15,
    def: 9,
    mag: 18,
    mdef: 10,
    speed: 12,
    exp: 32,
    gil: 28,
    weaknesses: ['ice'],
    resistances: ['fire'],
    drop: { itemId: 'hi_potion', chance: 0.25 },
    moves: [
      { name: 'Ember Headbutt', kind: 'physical', power: 1.0, weight: 45 },
      { name: 'Blaze', kind: 'magic', element: 'fire', power: 1.35, color: '#ff6b35', weight: 40 },
      { name: 'Heat Wave', kind: 'magic_all', element: 'fire', power: 0.9, color: '#ff8c42', weight: 15 },
    ],
  },
  iron_knight: {
    id: 'iron_knight',
    name: 'Iron Sentinel',
    sprite: 'iron_knight',
    maxHp: 112,
    atk: 21,
    def: 16,
    mag: 10,
    mdef: 9,
    speed: 10,
    exp: 46,
    gil: 42,
    weaknesses: ['lightning'],
    resistances: [],
    drop: { itemId: 'hi_potion', chance: 0.35 },
    moves: [
      { name: 'Halberd Cleave', kind: 'physical', power: 1.15, weight: 65 },
      { name: 'Shockwave', kind: 'physical_all', power: 0.85, weight: 35 },
    ],
  },
  crystal_behemoth: {
    id: 'crystal_behemoth',
    name: 'Crystal Behemoth',
    sprite: 'behemoth',
    isBoss: true,
    maxHp: 390,
    atk: 25,
    def: 14,
    mag: 23,
    mdef: 13,
    speed: 13,
    exp: 160,
    gil: 250,
    weaknesses: ['holy', 'fire'],
    resistances: ['ice'],
    drop: { itemId: 'phoenix_down', chance: 1.0 },
    moves: [
      { name: 'Crystal Claw', kind: 'physical', power: 1.15, weight: 45 },
      { name: 'Prismatic Beam', kind: 'magic', element: 'lightning', power: 1.4, color: '#c77dff', weight: 35 },
      { name: 'Charge Nova', kind: 'charge', nextMove: 'crystal_nova', weight: 20 },
    ],
    specialMoves: {
      crystal_nova: {
        name: 'Crystal Nova',
        kind: 'magic_all',
        element: 'none',
        power: 1.35,
        color: '#ff4dff',
      },
    },
  },
};

/** Random encounter groups by overworld zone */
export const ENCOUNTER_TABLES = {
  meadow: [
    ['goblin', 'goblin'],
    ['goblin', 'flan'],
    ['flan', 'flan'],
  ],
  forest: [
    ['bomb', 'goblin'],
    ['flan', 'bomb'],
    ['iron_knight', 'goblin'],
    ['bomb', 'bomb'],
  ],
  ruins: [
    ['iron_knight', 'flan'],
    ['iron_knight', 'bomb'],
  ],
  boss: [
    ['crystal_behemoth'],
  ],
};

/** Instantiates a fresh encounter array of enemies with unique IDs and runtime ATB. */
export function createEncounter(zone = 'meadow') {
  const table = ENCOUNTER_TABLES[zone] || ENCOUNTER_TABLES.meadow;
  const pick = table[Math.floor(Math.random() * table.length)];
  const counts = {};
  return pick.map((key, idx) => {
    const base = ENEMIES[key];
    counts[key] = (counts[key] || 0) + 1;
    const duplicate = pick.filter((k) => k === key).length > 1;
    const suffix = duplicate ? ` ${String.fromCharCode(64 + counts[key])}` : '';
    return {
      ...base,
      uid: `${key}_${idx}_${Date.now()}`,
      displayName: `${base.name}${suffix}`,
      hp: base.maxHp,
      atb: Math.floor(Math.random() * 35),
      chargedMove: null,
      flashTimer: 0,
      shakeTimer: 0,
    };
  });
}
