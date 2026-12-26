/**
 * Consumable Items & Shop Catalog
 * -------------------------------
 * Edit this file to add new potions, ethers, or revival items.
 */

export const ITEMS = {
  potion: {
    id: 'potion',
    name: 'Potion',
    price: 25,
    effect: 'heal_hp',
    amount: 55,
    target: 'ally',
    color: '#6dff9b',
    desc: 'Restores 55 HP to one ally.',
  },
  hi_potion: {
    id: 'hi_potion',
    name: 'Hi-Potion',
    price: 75,
    effect: 'heal_hp',
    amount: 140,
    target: 'ally',
    color: '#38ef7d',
    desc: 'Restores 140 HP to one ally.',
  },
  ether: {
    id: 'ether',
    name: 'Ether',
    price: 60,
    effect: 'heal_mp',
    amount: 25,
    target: 'ally',
    color: '#6ecbff',
    desc: 'Restores 25 MP to one ally.',
  },
  phoenix_down: {
    id: 'phoenix_down',
    name: 'Phoenix Down',
    price: 110,
    effect: 'revive',
    amount: 0.5, // revives with 50% max HP
    target: 'ko_ally',
    color: '#ffd166',
    desc: 'Revives a fallen ally with 50% HP.',
  },
};

export function createInitialInventory() {
  return {
    potion: 5,
    hi_potion: 1,
    ether: 2,
    phoenix_down: 2,
  };
}
