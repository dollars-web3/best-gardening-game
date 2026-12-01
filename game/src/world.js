// Bloomfield's simulation: the garden, the seasons, the purse, the year.
// A plot holds at most one crop; growth advances overnight only when watered.
import {
  CROPS, CROP_ORDER, DAYS_PER_SEASON, TOTAL_DAYS, DAY_SECONDS, TARGET_COINS,
  START_COINS, START_SEEDS, START_FERTILIZER, FERTILIZER_PRICE, FERTILIZER_PACK,
  GRID, GROWTH_STAGES, WEED_CHANCE_PER_DAY, PEST_CHANCE_PER_DAY, WITHER_DAYS,
  SEED_DROP_ON_HARVEST, SEASONS,
} from './config.js';
import { mulberry32, chance } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_DAY = 1;
export const EVENT_SEASON = 2;
export const EVENT_YEAR_END = 4;

export function plotRect(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: GRID.x + col * (GRID.plotW + GRID.gapX),
    y: GRID.y + row * (GRID.plotH + GRID.gapY),
    w: GRID.plotW, h: GRID.plotH,
  };
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const plots = [];
  for (let i = 0; i < GRID.cols * GRID.rows; i += 1) {
    plots.push({ crop: null, growth: 0, watered: false, weed: false, pest: false, ripeDays: 0, sparkle: 0 });
  }
  return {
    rng,
    plots,
    day: 1, // 1..TOTAL_DAYS
    dayTime: 0, // 0..1 within the current day
    coins: START_COINS,
    earned: 0,
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROP_ORDER.map((c) => [c, 0])),
    fertilizer: START_FERTILIZER,
    harvestedTotal: 0,
    plantedTotal: 0,
    wateredTotal: 0,
    won: null, // null while the year runs, true/false at the end
    log: ['Welcome to Bloomfield! Plant seeds, water them, harvest before Autumn ends.'],
    floats: [], // floating +coins / messages over the garden
    butterflies: [
      { x: 200, y: 200, t: 0, hue: '#ff9ecf' },
      { x: 700, y: 160, t: 2, hue: '#ffd23c' },
      { x: 500, y: 300, t: 4, hue: '#9ecfff' },
    ],
    clouds: [
      { x: 120, y: 90, s: 1.0, v: 6 }, { x: 600, y: 70, s: 0.7, v: 9 }, { x: 980, y: 110, s: 1.2, v: 5 },
    ],
  };
}

export function seasonIndex(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function seasonOf(day) {
  return SEASONS[seasonIndex(day)];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function cropStage(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop];
  return Math.min(GROWTH_STAGES - 1, Math.floor((plot.growth / crop.growDays) * GROWTH_STAGES));
}

export function isRipe(plot) {
  return plot.crop !== null && cropStage(plot) >= GROWTH_STAGES - 1;
}

export function growthRate(plot, day) {
  if (!plot.crop || !plot.watered) return 0;
  const crop = CROPS[plot.crop];
  let rate = 1;
  if (crop.season === seasonIndex(day)) rate += 0.5; // in-season crops grow half again as fast
  if (plot.weed) rate *= 0.4;
  if (plot.pest) rate *= 0.5;
  return rate;
}

export function addLog(world, text) {
  world.log.unshift(text);
  if (world.log.length > 5) world.log.length = 5;
}

export function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, color, life: 1 });
}

// --- player actions: each returns true when it did something ---

export function plantSeed(world, index, cropKey) {
  const plot = world.plots[index];
  if (!plot || plot.crop || world.seeds[cropKey] <= 0) return false;
  plot.crop = cropKey;
  plot.growth = 0;
  plot.watered = false;
  plot.weed = false;
  plot.pest = false;
  plot.ripeDays = 0;
  world.seeds[cropKey] -= 1;
  world.plantedTotal += 1;
  const r = plotRect(index);
  addFloat(world, r.x + r.w / 2, r.y + 14, 'planted!', '#3f9e4d');
  return true;
}

export function waterPlot(world, index) {
  const plot = world.plots[index];
  if (!plot || !plot.crop || plot.watered) return false;
  plot.watered = true;
  plot.sparkle = 1;
  world.wateredTotal += 1;
  return true;
}

export function fertilizePlot(world, index) {
  const plot = world.plots[index];
  if (!plot || !plot.crop || world.fertilizer <= 0) return false;
  const crop = CROPS[plot.crop];
  plot.growth = Math.min(crop.growDays, plot.growth + 1);
  world.fertilizer -= 1;
  plot.sparkle = 1;
  const r = plotRect(index);
  addFloat(world, r.x + r.w / 2, r.y + 14, '+1 growth', '#b06fd6');
  return true;
}

export function clearPlot(world, index) {
  const plot = world.plots[index];
  if (!plot) return false;
  if (plot.weed) {
    plot.weed = false;
    const r = plotRect(index);
    addFloat(world, r.x + r.w / 2, r.y + 14, 'weed pulled', '#7a9a4d');
    return true;
  }
  if (plot.pest) {
    plot.pest = false;
    const r = plotRect(index);
    addFloat(world, r.x + r.w / 2, r.y + 14, 'aphids shooed', '#7a9a4d');
    return true;
  }
  return false;
}

export function harvestPlot(world, index) {
  const plot = world.plots[index];
  if (!plot || !isRipe(plot)) return 0;
  const crop = CROPS[plot.crop];
  const key = plot.crop;
  world.coins += crop.sell;
  world.earned += crop.sell;
  world.harvest[key] += 1;
  world.harvestedTotal += 1;
  const r = plotRect(index);
  addFloat(world, r.x + r.w / 2, r.y + 10, `+${crop.sell} coins`, '#e8a800');
  if (chance(world.rng, SEED_DROP_ON_HARVEST)) {
    world.seeds[key] += 1;
    addFloat(world, r.x + r.w / 2, r.y + 30, '+1 seed', '#3f9e4d');
  }
  plot.crop = null;
  plot.growth = 0;
  plot.watered = false;
  plot.ripeDays = 0;
  return crop.sell;
}

export function buySeeds(world, cropKey) {
  const crop = CROPS[cropKey];
  if (world.coins < crop.seedPrice) return false;
  world.coins -= crop.seedPrice;
  world.seeds[cropKey] += crop.seedPack;
  addLog(world, `Bought ${crop.seedPack} ${crop.name} seeds for ${crop.seedPrice} coins.`);
  return true;
}

export function buyFertilizer(world) {
  if (world.coins < FERTILIZER_PRICE) return false;
  world.coins -= FERTILIZER_PRICE;
  world.fertilizer += FERTILIZER_PACK;
  addLog(world, `Bought ${FERTILIZER_PACK} fertilizer for ${FERTILIZER_PRICE} coins.`);
  return true;
}

// --- the day cycle ---

function nextDay(world) {
  const events = EVENT_DAY;
  // Overnight growth for watered crops.
  for (const plot of world.plots) {
    if (plot.crop) {
      plot.growth += growthRate(plot, world.day);
      plot.watered = false; // the sun dries the beds by morning
      if (isRipe(plot)) {
        plot.ripeDays += 1;
        if (plot.ripeDays > WITHER_DAYS) {
          addLog(world, `A ${CROPS[plot.crop].name} withered — pick ripe crops in time!`);
          plot.crop = null; plot.growth = 0; plot.ripeDays = 0;
        }
      } else {
        plot.ripeDays = 0;
      }
    }
  }
  // Dawn brings weeds and aphids.
  for (const plot of world.plots) {
    if (!plot.weed && chance(world.rng, WEED_CHANCE_PER_DAY)) plot.weed = true;
    if (plot.crop && !plot.pest && chance(world.rng, PEST_CHANCE_PER_DAY)) plot.pest = true;
  }
  world.day += 1;
  world.dayTime = 0;
  if (world.day > TOTAL_DAYS) {
    world.won = world.earned >= TARGET_COINS;
    return events | EVENT_YEAR_END;
  }
  if (seasonIndex(world.day) !== seasonIndex(world.day - 1)) {
    addLog(world, `${seasonOf(world.day).name} has arrived — ${seasonOf(world.day).name === 'Summer' ? 'tomatoes and sunflowers love the heat.' : 'pumpkins love the cool.'}`);
    return events | EVENT_SEASON;
  }
  return events;
}

export function step(world, dt, paused) {
  let events = EVENT_NONE;
  if (!paused && world.won === null) {
    world.dayTime += dt / DAY_SECONDS;
    if (world.dayTime >= 1) events |= nextDay(world);
  }
  // Ambient motion never pauses.
  for (const b of world.butterflies) {
    b.t += dt;
    b.x += Math.sin(b.t * 0.9) * 22 * dt;
    b.y += Math.cos(b.t * 1.3) * 14 * dt;
    if (b.x < 40) b.x = 40; if (b.x > 940) b.x = 940;
    if (b.y < 100) b.y = 100; if (b.y > 600) b.y = 600;
  }
  for (const c of world.clouds) {
    c.x += c.v * dt;
    if (c.x > 1300) c.x = -160;
  }
  for (const plot of world.plots) {
    if (plot.sparkle > 0) plot.sparkle = Math.max(0, plot.sparkle - dt * 1.5);
  }
  for (const f of world.floats) {
    f.y -= 22 * dt;
    f.life -= dt * 0.8;
  }
  world.floats = world.floats.filter((f) => f.life > 0);
  return events;
}

export function skipToNextDay(world) {
  if (world.won !== null) return EVENT_NONE;
  world.dayTime = 1;
  return nextDay(world);
}
