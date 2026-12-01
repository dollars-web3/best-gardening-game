// The screenshot scenes behind ?shot=start|play|harvest|end.
// Each one grows a real garden forward from a fresh world with a scripted
// gardener (plant, water, feed, harvest), so every frame is what a real
// game looks like and the same seed always gives the same frame.
import { CROP_ORDER, DAY_SECONDS } from './config.js';
import {
  createWorld, plantSeed, waterPlot, fertilizePlot, harvestPlot, buySeeds,
  step, skipToNextDay, isRipe, seasonIndex,
} from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';

// Plant a spread of crops across the beds, water them all, and let `days`
// pass; ripe crops are picked along the way so the purse grows.
function tendGarden(world, days, plantPlan) {
  for (let d = 0; d < days; d += 1) {
    for (let i = 0; i < world.plots.length; i += 1) {
      const plot = world.plots[i];
      if (isRipe(plot)) harvestPlot(world, i);
      if (!plot.crop) {
        const key = plantPlan[i % plantPlan.length];
        if (world.seeds[key] <= 0) buySeeds(world, key);
        plantSeed(world, i, key);
      }
      waterPlot(world, i);
      if (plot.crop && world.fertilizer > 0 && d % 3 === 0) fertilizePlot(world, i);
    }
    skipToNextDay(world);
  }
  // Water once more so the beds glisten for the camera.
  for (let i = 0; i < world.plots.length; i += 1) waterPlot(world, i);
  // Staging happens in one frame, so clear the floating "+coins" texts the
  // gardener left behind — the camera wants a clean garden.
  world.floats = [];
}

const PLAN_MIXED = ['tomato', 'carrot', 'sunflower', 'lettuce', 'strawberry', 'pumpkin'];
const PLAN_SUMMER = ['tomato', 'sunflower', 'tomato', 'carrot', 'sunflower', 'lettuce'];
const PLAN_AUTUMN = ['pumpkin', 'tomato', 'pumpkin', 'carrot', 'strawberry', 'sunflower'];

export function stageShot(name, world, ui) {
  if (name === 'play') {
    tendGarden(world, 8, PLAN_SUMMER);
    ui.tool = 'water';
    ui.screen = SCREEN_PLAY;
    return;
  }
  if (name === 'harvest') {
    tendGarden(world, 18, PLAN_AUTUMN);
    // Leave the beds full of ripe crops for the camera.
    for (let i = 0; i < world.plots.length; i += 1) {
      const plot = world.plots[i];
      if (plot.crop && !isRipe(plot)) {
        plot.growth = 99;
        plot.watered = true;
      }
    }
    ui.tool = 'water';
    ui.screen = SCREEN_PLAY;
    return;
  }
  if (name === 'end') {
    tendGarden(world, 24, PLAN_AUTUMN);
    world.won = world.earned >= 500;
    world.day = 24;
    ui.screen = SCREEN_OVER;
    return;
  }
  // start (default): a lush late-Spring garden behind the title.
  tendGarden(world, 5, PLAN_MIXED);
  ui.tool = 'water';
  ui.screen = SCREEN_TITLE;
}

export function parseShot(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot') || null;
  const seed = Number(params.get('seed') || '7');
  return { shot, seed: Number.isFinite(seed) ? seed : 7 };
}
