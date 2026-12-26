/**
 * Overworld Map, NPCs & Interactive Locations
 * -------------------------------------------
 * Edit MAP_GRID to reshape the world!
 *
 * Tile Legend:
 *  '~' = Deep Water (blocked)
 *  '^' = Mountain (blocked)
 *  '.' = Safe Grass (walkable, no encounters)
 *  ',' = Wild Tall Grass (walkable, meadow encounters)
 *  'f' = Whispering Forest (walkable, forest encounters)
 *  '=' = Cobblestone Path / Bridge (walkable, safe)
 *  'r' = Ancient Ruins Floor (walkable, ruins encounters)
 *  'I' = Town Inn (interact / step on to rest & restore HP/MP)
 *  'S' = Item Shop (interact / step on to buy supplies)
 *  'B' = Boss Shrine (Crystal Behemoth!)
 */

export const TILE_SIZE = 32;

export const MAP_GRID = [
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
  '~^^^^^^rrrrrrrrrrrrrr^^^^^^~',
  '~^^^^rrrrrr===B===rrrrr^^^^~',
  '~^^^rrrrrr====r====rrrrr^^^~',
  '~^^ffffrrrr===r===rrrrfff^^~',
  '~^fffffff~~~~~=====ffffff^^~',
  '~^fffffff~~~~~===fffffffff^~',
  '~^ff,,,ff~~~~~~=~~~fff,,,,^~',
  '~^f,,,,,,~~~~~~=~~~,,,,,,f^~',
  '~^,,,,,,,~~~~~~=~~~,,,,,,,^~',
  '~^,,,....======+======,,,,^~',
  '~^,,.....=....===....=,,,,^~',
  '~^,,..I..=....===..S.=,,,,^~',
  '~^,,.....======+======,,,,^~',
  '~^,,,..........=......,,,,^~',
  '~^,,,,,,.......=....,,,,,,^~',
  '~^ff,,,,,,,,...=..,,,,,,ff^~',
  '~^^ffff,,,,,,,,,,,,,,,,ff^^~',
  '~^^^^fffff,,,,,,,,,,ffff^^^~',
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
].map((row) => row.replace(/\+/g, '='));

export const PLAYER_START = { x: 14, y: 12 };

export const TILE_INFO = {
  '~': { walkable: false, encounter: null, name: 'Ocean' },
  '^': { walkable: false, encounter: null, name: 'Mountain' },
  '.': { walkable: true, encounter: null, name: 'Alden Village' },
  '=': { walkable: true, encounter: null, name: 'Stone Road' },
  ',': { walkable: true, encounter: 'meadow', rate: 13, name: 'Emerald Meadow' },
  'f': { walkable: true, encounter: 'forest', rate: 17, name: 'Whispering Woods' },
  'r': { walkable: true, encounter: 'ruins', rate: 16, name: 'Crystal Ruins' },
  'I': { walkable: true, encounter: null, name: 'Alden Inn', action: 'inn' },
  'S': { walkable: true, encounter: null, name: 'Item Shop', action: 'shop' },
  'B': { walkable: true, encounter: null, name: 'Crystal Shrine', action: 'boss' },
};

export const NPCS = [
  {
    id: 'elder',
    name: 'Elder Cid',
    x: 11,
    y: 11,
    sprite: 'elder',
    dialogue: [
      'Elder Cid: Welcome to Alden, warriors of the Crystal!',
      'A Crystal Behemoth has awakened in the Northern Ruins across the bridge.',
      'Train in the meadows & woods to level up, stock up at the Shop (East), and rest at the Inn (West) whenever you need!',
    ],
  },
  {
    id: 'scholar',
    name: 'Scholar Tara',
    x: 17,
    y: 11,
    sprite: 'scholar',
    dialogue: [
      'Scholar Tara: Remember elemental weaknesses in battle!',
      'Flans resist physical hits — blast them with Fire or Thunder. Cinder Bombs are weak to Blizzard, and Iron Sentinels fear Thunder!',
      'When your Limit gauge hits 100%, unleash a devastating Limit Break!',
    ],
  },
];

export const CHESTS = [
  { id: 'chest_meadow', x: 5, y: 15, itemId: 'hi_potion', qty: 2, gil: 35 },
  { id: 'chest_forest', x: 4, y: 5, itemId: 'ether', qty: 2, gil: 50 },
  { id: 'chest_ruins', x: 22, y: 8, itemId: 'phoenix_down', qty: 2, gil: 80 },
];
