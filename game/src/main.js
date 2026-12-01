// Bloomfield — boot, loop, state machine and click handling.
import { CANVAS, CROP_ORDER } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  createWorld, step, skipToNextDay, plantSeed, waterPlot, fertilizePlot,
  clearPlot, harvestPlot, buySeeds, buyFertilizer, isRipe, plotRect,
  EVENT_DAY, EVENT_SEASON, EVENT_YEAR_END,
} from './world.js';
import {
  render, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER,
  seedCardRect, toolCardRect, buttonRect, inRect,
} from './render.js';
import { stageShot, parseShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS.width;
canvas.height = CANVAS.height;
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

const { shot, seed } = parseShot(window.location.search);
let world = createWorld(seed);
const ui = {
  screen: SCREEN_TITLE, tool: 'water', seed: 'tomato',
  paused: false, muted: false, time: 0,
  mouseX: -1, mouseY: -1, mouseDown: false,
  best: Number(window.localStorage.getItem('bloomfield-best') || 0),
};

if (shot) {
  stageShot(shot, world, ui);
  ui.best = Math.max(ui.best, 420);
  window.__shotReady = true;
}

function startGame() {
  world = createWorld((Math.random() * 1e9) | 0);
  ui.screen = SCREEN_PLAY;
  ui.tool = 'water';
  ui.seed = 'tomato';
  ui.paused = false;
  audio.unlock();
  audio.season();
}

function endYear() {
  ui.screen = SCREEN_OVER;
  if (world.won) audio.win();
  if (world.earned > ui.best) {
    ui.best = world.earned;
    window.localStorage.setItem('bloomfield-best', String(ui.best));
  }
}

function plotAt(p) {
  for (let i = 0; i < world.plots.length; i += 1) {
    const r = plotRect(i);
    if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return i;
  }
  return -1;
}

function handleClick(p) {
  audio.unlock();
  if (ui.screen === SCREEN_TITLE) { startGame(); return; }
  if (ui.screen === SCREEN_OVER) { startGame(); return; }
  // Toolbar: seed packets.
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (inRect(p, seedCardRect(i))) {
      const key = CROP_ORDER[i];
      if (world.seeds[key] <= 0) {
        if (buySeeds(world, key)) { audio.coin(); ui.tool = 'seed'; ui.seed = key; }
        else audio.error();
      } else {
        ui.tool = 'seed'; ui.seed = key; audio.click();
      }
      return;
    }
  }
  // Toolbar: tools.
  const toolKeys = ['water', 'fertilizer', 'trowel'];
  for (let i = 0; i < toolKeys.length; i += 1) {
    if (inRect(p, toolCardRect(i))) {
      ui.tool = toolKeys[i];
      audio.click();
      return;
    }
  }
  if (inRect(p, buttonRect('nextDay'))) {
    const ev = skipToNextDay(world);
    audio.click();
    if (ev & EVENT_YEAR_END) endYear();
    else if (ev & EVENT_SEASON) audio.season();
    return;
  }
  if (inRect(p, buttonRect('pause'))) { ui.paused = !ui.paused; audio.click(); return; }
  if (inRect(p, buttonRect('sound'))) { ui.muted = audio.toggleMute(); return; }
  if (inRect(p, buttonRect('fertilizer'))) {
    if (buyFertilizer(world)) audio.coin(); else audio.error();
    return;
  }
  // The beds.
  const index = plotAt(p);
  if (index < 0) return;
  const plot = world.plots[index];
  if (isRipe(plot)) {
    if (harvestPlot(world, index) > 0) { audio.harvest(); audio.coin(); }
    return;
  }
  if (plot.weed || plot.pest) {
    if (clearPlot(world, index)) audio.weed();
    return;
  }
  if (ui.tool === 'seed') {
    if (plantSeed(world, index, ui.seed)) audio.plant();
    else if (plot.crop) audio.error();
    else if (buySeeds(world, ui.seed)) { plantSeed(world, index, ui.seed); audio.plant(); }
    else audio.error();
    return;
  }
  if (ui.tool === 'water') {
    if (waterPlot(world, index)) audio.water();
    else if (!plot.crop) audio.error();
    return;
  }
  if (ui.tool === 'fertilizer') {
    if (fertilizePlot(world, index)) audio.click();
    else audio.error();
    return;
  }
  if (ui.tool === 'trowel') {
    if (clearPlot(world, index)) audio.weed();
    return;
  }
}

function handleKeys() {
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (input.consumeKey(String(i + 1))) { ui.tool = 'seed'; ui.seed = CROP_ORDER[i]; }
  }
  if (input.consumeKey('w')) ui.tool = 'water';
  if (input.consumeKey('f')) ui.tool = 'fertilizer';
  if (input.consumeKey('t')) ui.tool = 'trowel';
  if (input.consumeKey('n') && ui.screen === SCREEN_PLAY) {
    const ev = skipToNextDay(world);
    if (ev & EVENT_YEAR_END) endYear();
    else if (ev & EVENT_SEASON) audio.season();
  }
  if (input.consumeKey('p') && ui.screen === SCREEN_PLAY) ui.paused = !ui.paused;
  if (input.consumeKey('m')) ui.muted = audio.toggleMute();
  if (input.consumeKey('enter')) {
    if (ui.screen !== SCREEN_PLAY) startGame();
  }
}

let last = performance.now();
let birdTimer = 6;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  ui.time += dt;
  ui.mouseX = input.mouseX;
  ui.mouseY = input.mouseY;
  ui.mouseDown = input.mouseDown;
  handleKeys();
  const click = input.consumeClick();
  if (click) handleClick(click);
  const events = step(world, dt, ui.paused || ui.screen !== SCREEN_PLAY);
  if (events & EVENT_YEAR_END) endYear();
  else if (events & EVENT_SEASON) audio.season();
  else if (events & EVENT_DAY) audio.click();
  birdTimer -= dt;
  if (birdTimer <= 0) {
    birdTimer = 5 + Math.random() * 9;
    if (!ui.muted && ui.screen === SCREEN_PLAY) audio.bird();
  }
  render(ctx, world, ui, ui.time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug handle for playtests and screenshots.
window.__game = { get world() { return world; }, get ui() { return ui; }, startGame, plotAt };
