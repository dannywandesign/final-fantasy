/**
 * Party Definitions & Leveling Curves
 * -----------------------------------
 * Edit this file to add, remove, or rebalance playable heroes.
 * Each hero starts with base stats, growth-per-level stats, spells, skills, and a Limit Break.
 */

export const INITIAL_PARTY = [
  {
    id: 'kain',
    name: 'Auron',
    job: 'Knight',
    sprite: 'knight',
    level: 1,
    exp: 0,
    maxHp: 120,
    hp: 120,
    maxMp: 24,
    mp: 24,
    atk: 19,
    def: 15,
    mag: 9,
    mdef: 10,
    speed: 11,
    growth: { maxHp: 22, maxMp: 4, atk: 4, def: 3, mag: 1, mdef: 2, speed: 1 },
    spells: ['cure'],
    skills: ['power_slash', 'iron_guard'],
    limit: 'cross_slash',
  },
  {
    id: 'vivi',
    name: 'Lumina',
    job: 'Black Mage',
    sprite: 'black_mage',
    level: 1,
    exp: 0,
    maxHp: 78,
    hp: 78,
    maxMp: 56,
    mp: 56,
    atk: 9,
    def: 8,
    mag: 22,
    mdef: 16,
    speed: 12,
    growth: { maxHp: 12, maxMp: 10, atk: 1, def: 1, mag: 5, mdef: 3, speed: 2 },
    spells: ['fire', 'blizzard', 'thunder', 'flare'],
    skills: ['focus'],
    limit: 'meteor_rain',
  },
  {
    id: 'aeris',
    name: 'Seraph',
    job: 'White Mage',
    sprite: 'white_mage',
    level: 1,
    exp: 0,
    maxHp: 88,
    hp: 88,
    maxMp: 52,
    mp: 52,
    atk: 10,
    def: 10,
    mag: 18,
    mdef: 19,
    speed: 13,
    growth: { maxHp: 14, maxMp: 9, atk: 2, def: 2, mag: 4, mdef: 4, speed: 2 },
    spells: ['cure', 'cura', 'haste', 'holy'],
    skills: ['pray'],
    limit: 'celestial_light',
  },
  {
    id: 'zidane',
    name: 'Kael',
    job: 'Rogue',
    sprite: 'rogue',
    level: 1,
    exp: 0,
    maxHp: 96,
    hp: 96,
    maxMp: 28,
    mp: 28,
    atk: 17,
    def: 11,
    mag: 11,
    mdef: 11,
    speed: 17,
    growth: { maxHp: 16, maxMp: 5, atk: 4, def: 2, mag: 2, mdef: 2, speed: 3 },
    spells: ['thunder'],
    skills: ['twin_strike', 'mug'],
    limit: 'phantom_rush',
  },
];

/** EXP required to advance from `level` to `level + 1`. */
export function expForNextLevel(level) {
  return Math.floor(45 * Math.pow(level, 1.55));
}

/** Creates a fresh deep copy of the initial party with runtime battle state. */
export function createParty() {
  return INITIAL_PARTY.map((member) => ({
    ...member,
    spells: [...member.spells],
    skills: [...member.skills],
    growth: { ...member.growth },
    limitGauge: 0,
    atb: 0,
    defending: false,
    buffs: { haste: 0, focus: 0, protect: 0 },
  }));
}

/** Applies EXP and returns an array of level-up summary objects. */
export function grantExp(hero, amount) {
  if (hero.hp <= 0) return [];
  hero.exp += amount;
  const levelUps = [];
  while (hero.exp >= expForNextLevel(hero.level)) {
    hero.exp -= expForNextLevel(hero.level);
    hero.level += 1;
    hero.maxHp += hero.growth.maxHp;
    hero.hp = Math.min(hero.maxHp, hero.hp + hero.growth.maxHp);
    hero.maxMp += hero.growth.maxMp;
    hero.mp = Math.min(hero.maxMp, hero.mp + hero.growth.maxMp);
    hero.atk += hero.growth.atk;
    hero.def += hero.growth.def;
    hero.mag += hero.growth.mag;
    hero.mdef += hero.growth.mdef;
    hero.speed += hero.growth.speed;
    levelUps.push({ heroName: hero.name, newLevel: hero.level });
  }
  return levelUps;
}
