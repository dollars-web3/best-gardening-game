// Bloomfield — every tunable number for the garden.
// A year in the garden: three seasons, eight days each, one purse of coins.
export const CANVAS = { width: 1280, height: 800 };

export const GRID = { cols: 6, rows: 4, x: 30, y: 96, plotW: 142, plotH: 118, gapX: 10, gapY: 12 };

export const SEASONS = [
  { name: 'Spring', short: 'SPR', color: '#7ec850', skyTop: '#aee7ff', skyBottom: '#e8f9d8', days: 8 },
  { name: 'Summer', short: 'SUM', color: '#f2a541', skyTop: '#8fd4ff', skyBottom: '#fff3c4', days: 8 },
  { name: 'Autumn', short: 'AUT', color: '#e07840', skyTop: '#ffd9a0', skyBottom: '#ffe9c9', days: 8 },
];
export const DAYS_PER_SEASON = 8;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON; // 24
export const DAY_SECONDS = 26; // real seconds per garden day
export const TARGET_COINS = 500; // coins to earn by the last day of Autumn
export const START_COINS = 40;
export const START_SEEDS = { tomato: 3, carrot: 3, sunflower: 2, pumpkin: 1, strawberry: 2, lettuce: 3 };
export const START_FERTILIZER = 2;
export const FERTILIZER_PRICE = 12;
export const FERTILIZER_PACK = 2;

// One crop: its look, its price, how long it takes, and which season loves it.
export const CROPS = {
  tomato:    { name: 'Tomato',    seedPrice: 6,  seedPack: 3, sell: 14, growDays: 3, season: 1, color: '#e84c3d', leaf: '#3f9e4d', shape: 'round' },
  carrot:    { name: 'Carrot',    seedPrice: 4,  seedPack: 3, sell: 9,  growDays: 2, season: 0, color: '#f27d1f', leaf: '#4da34d', shape: 'root' },
  sunflower: { name: 'Sunflower', seedPrice: 8,  seedPack: 2, sell: 18, growDays: 4, season: 1, color: '#ffc93c', leaf: '#3f9e4d', shape: 'tall' },
  pumpkin:   { name: 'Pumpkin',   seedPrice: 10, seedPack: 2, sell: 26, growDays: 5, season: 2, color: '#ef7d1a', leaf: '#2f7d3a', shape: 'round' },
  strawberry:{ name: 'Strawberry',seedPrice: 9,  seedPack: 2, sell: 20, growDays: 4, season: 0, color: '#e8355a', leaf: '#3f9e4d', shape: 'low' },
  lettuce:   { name: 'Lettuce',   seedPrice: 3,  seedPack: 4, sell: 7,  growDays: 2, season: 0, color: '#8fce5a', leaf: '#6db33f', shape: 'low' },
};
export const CROP_ORDER = ['tomato', 'carrot', 'sunflower', 'pumpkin', 'strawberry', 'lettuce'];
export const GROWTH_STAGES = 5; // 0 seed, 1 sprout, 2 growing, 3 budding, 4 ripe

export const TOOLS = {
  water: { name: 'Watering Can', key: 'w', hint: 'Click a bed to water it' },
  fertilizer: { name: 'Fertilizer', key: 'f', hint: 'Click a crop to feed it +1 stage' },
  trowel: { name: 'Trowel', key: 't', hint: 'Click weeds and aphids to clear them' },
};
export const WEED_CHANCE_PER_DAY = 0.16; // per empty-or-planted plot, each dawn
export const PEST_CHANCE_PER_DAY = 0.10; // per planted plot, each dawn
export const WITHER_DAYS = 3; // days a ripe crop left unpicked before it withers
export const SEED_DROP_ON_HARVEST = 0.25; // chance a harvest drops a free seed

export const HUD = { top: 0, topH: 78, toolbarY: 646, toolbarH: 140, panelX: 972, panelW: 288 };
