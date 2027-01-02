/**
 * Cookie Clicker-Inspired Interactive Systems
 * -------------------------------------------
 * 1. Floating Golden Card events (Frenzy, Click Frenzy, Cash Rain, Jackpot, Mega Pull)
 * 2. Achievements ("Trophies") — each grants +5% permanent Luck & Cash (like Milk!)
 * 3. Ascension / Star Shards & permanent Heavenly Perks
 * 4. Dynamic News Ticker headlines
 */

export const GOLDEN_EVENTS = [
  {
    id: 'luck_frenzy',
    name: 'LUCK FRENZY!',
    icon: '🍀',
    desc: '7x Luck for 20 seconds!',
    kind: 'buff',
    luckMult: 7,
    cashMult: 1,
    bonusMulti: 0,
    duration: 20,
    color: '#5ad67d',
  },
  {
    id: 'cash_rain',
    name: 'CASH RAIN!',
    icon: '💸',
    desc: '7x Cash on every pull for 20 seconds!',
    kind: 'buff',
    luckMult: 1,
    cashMult: 7,
    bonusMulti: 0,
    duration: 20,
    color: '#ffca4b',
  },
  {
    id: 'click_frenzy',
    name: 'CLICK FRENZY!',
    icon: '⚡',
    desc: '+5 Bonus Cards & 3x Cash per click for 15s!',
    kind: 'buff',
    luckMult: 2,
    cashMult: 3,
    bonusMulti: 5,
    duration: 15,
    color: '#5cf2ff',
  },
  {
    id: 'jackpot_drop',
    name: 'GOLDEN JACKPOT!',
    icon: '💰',
    desc: 'Instant giant Cash windfall!',
    kind: 'jackpot',
    color: '#ffe57f',
  },
  {
    id: 'mega_pull',
    name: 'STARBURST PULL!',
    icon: '🌟',
    desc: 'Instant 100x Luck bonus pull!',
    kind: 'mega_pull',
    luckMult: 100,
    color: '#ff5ce1',
  },
];

export const ACHIEVEMENTS = [
  { id: 'pull_1',       icon: '📦', name: 'First Crack',        desc: 'Open your very first box.',                  check: (s) => s.totalPulls >= 1 },
  { id: 'pull_50',      icon: '👆', name: 'Warming Up',         desc: 'Reach 50 total pulls.',                      check: (s) => s.totalPulls >= 50 },
  { id: 'pull_500',     icon: '🔥', name: 'Click Addict',       desc: 'Reach 500 total pulls.',                     check: (s) => s.totalPulls >= 500 },
  { id: 'pull_5000',    icon: '⚡', name: 'Box Whisperer',      desc: 'Reach 5,000 total pulls.',                   check: (s) => s.totalPulls >= 5000 },
  { id: 'cash_1k',      icon: '💵', name: 'Pocket Change',      desc: 'Earn $1,000 lifetime Cash.',                 check: (s) => s.lifetimeCash >= 1000 },
  { id: 'cash_100k',    icon: '💰', name: 'High Roller',        desc: 'Earn $100,000 lifetime Cash.',               check: (s) => s.lifetimeCash >= 100000 },
  { id: 'cash_10m',     icon: '🏦', name: 'Vault Tycoon',       desc: 'Earn $10,000,000 lifetime Cash.',            check: (s) => s.lifetimeCash >= 10000000 },
  { id: 'cash_1b',      icon: '👑', name: 'Billionaire',        desc: 'Earn $1,000,000,000 lifetime Cash.',         check: (s) => s.lifetimeCash >= 1000000000 },
  { id: 'col_10',       icon: '📖', name: 'Curious Collector',  desc: 'Discover 10 unique cards.',                  check: (s, m) => m.discoveredCount >= 10 },
  { id: 'col_25',       icon: '📚', name: 'Master Archivist',   desc: 'Discover 25 unique cards.',                  check: (s, m) => m.discoveredCount >= 25 },
  { id: 'col_40',       icon: '🏛️', name: 'Living Museum',      desc: 'Discover 40 unique cards.',                  check: (s, m) => m.discoveredCount >= 40 },
  { id: 'col_all',      icon: '🌟', name: 'Fate Completed',     desc: 'Discover all 48 cards!',                     check: (s, m) => m.discoveredCount >= m.totalCards },
  { id: 'rare_1k',      icon: '💎', name: 'One in a Thousand',  desc: 'Pull a 1 in 1,000+ card.',                   check: (s) => s.bestOdds >= 1000 },
  { id: 'rare_50k',     icon: '🏆', name: 'Legend Born',        desc: 'Pull a 1 in 50,000+ Legendary card.',        check: (s) => s.bestOdds >= 50000 },
  { id: 'rare_1m',      icon: '💥', name: 'One in a Million',   desc: 'Pull a 1 in 1,000,000+ Mythic card.',        check: (s) => s.bestOdds >= 1000000 },
  { id: 'rare_1b',      icon: '🌌', name: 'Cosmic Anomaly',     desc: 'Pull a 1 in 1,000,000,000+ Cosmic card.',    check: (s) => s.bestOdds >= 1000000000 },
  { id: 'golden_1',     icon: '✨', name: 'Golden Reflexes',    desc: 'Catch your first floating Golden Card.',     check: (s) => s.goldenClicked >= 1 },
  { id: 'golden_10',    icon: '🌠', name: 'Fortune Hunter',     desc: 'Catch 10 floating Golden Cards.',            check: (s) => s.goldenClicked >= 10 },
  { id: 'fever_max',    icon: '🥵', name: 'MAXIMUM FEVER',      desc: 'Reach 5.0x Click Fever combo!',              check: (s) => s.maxFeverReached >= 5 },
  { id: 'relic_3',      icon: '🧿', name: 'Full Loadout',       desc: 'Equip 3 Relics at the same time.',           check: (s) => s.equippedRelics.length >= 3 },
  { id: 'box_5',        icon: '🐉', name: 'Vault Evolver',      desc: 'Upgrade to Dragonhide Coffer or higher.',    check: (s) => s.boxTier >= 4 },
  { id: 'ascend_1',     icon: '♻️', name: 'Shattered Fate',     desc: 'Ascend for the first time.',                 check: (s) => s.ascensions >= 1 },
];

export const ASCENSION_PERKS = [
  {
    id: 'extra_relic_slot',
    name: 'Fourth Relic Slot',
    icon: '🧿',
    desc: 'Permanently unlocks a 4th active Relic slot!',
    cost: 3,
  },
  {
    id: 'golden_magnet',
    name: 'Golden Magnet',
    icon: '✨',
    desc: 'Floating Golden Cards appear twice as often & last longer.',
    cost: 2,
  },
  {
    id: 'heavenly_fever',
    name: 'Eternal Fever',
    icon: '🔥',
    desc: 'Click Fever charges twice as fast and decays half as fast.',
    cost: 2,
  },
  {
    id: 'seed_capital',
    name: 'Royal Inheritance',
    icon: '👑',
    desc: 'Start every Ascension with $5,000 Cash & Auto-Opener Lv 2.',
    cost: 4,
  },
  {
    id: 'cosmic_blessing',
    name: 'Cosmic Blessing',
    icon: '🌌',
    desc: 'Permanently triples both Luck and Cash across all runs.',
    cost: 8,
  },
];

/** Star Shards earned if ascending now, based on lifetime cash. */
export function calcTotalStarShards(lifetimeCash) {
  if (lifetimeCash < 25000) return 0;
  return Math.floor(Math.pow(lifetimeCash / 25000, 0.42));
}

export function getNewsHeadlines(state, discoveredCount, totalCards, boxName) {
  const pool = [
    `Local clicker refuses to stop opening their ${boxName}; neighbors hear triumphant chimes at 3 AM.`,
    `Scientists confirm: the next click is statistically "definitely the 1 in 10,000,000,000 one."`,
    `Tip: Click floating ✨ Golden Cards when they drift across the screen for 7x Frenzies!`,
    `Tip: Spam-click the box to ignite 🔥 Click Fever for up to +150% bonus Cash & +50% Luck!`,
    `Museum curators baffled as ${discoveredCount}/${totalCards} impossible artifacts emerge from a single box.`,
    `Probability Department issues warning: "Luck multipliers are getting out of hand."`,
    `Every 🏆 Trophy you unlock permanently boosts your Luck & Cash by +5%!`,
    `Rumor has it THE SINGULARITY (1 in 10,000,000,000) hums softly inside the Singularity Cube.`,
    `Tip: Hold down any Upgrade button to rapid-buy levels without hurting your finger!`,
  ];
  if (state.totalPulls > 100) {
    pool.push(`Breaking: Box lid hinges reinforced after ${state.totalPulls.toLocaleString()} openings.`);
  }
  if (state.bestOdds >= 1000) {
    pool.push(`Collector spotted flexing a 1 in ${state.bestOdds.toLocaleString()} pull on the leaderboard.`);
  }
  if (state.ascensions > 0) {
    pool.push(`Reality has been shattered ${state.ascensions} time(s). Star Shards hum with ancient fortune.`);
  }
  return pool;
}
