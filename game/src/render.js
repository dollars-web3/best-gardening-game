// Bloomfield's art: every pixel is drawn in code on one canvas.
// Layout: top bar (calendar, coins, target), garden beds, right panel
// (seed & harvest inventory + garden log), bottom toolbar (seeds, tools).
import {
  CANVAS, GRID, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, TARGET_COINS,
  CROPS, CROP_ORDER, TOOLS, FERTILIZER_PRICE, HUD,
} from './config.js';
import { cropStage, isRipe, seasonIndex, seasonOf, dayInSeason, plotRect } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// --- crops, one drawing per shape and stage ---

function drawCrop(ctx, key, stage, cx, baseY, s, t, ripe) {
  const crop = CROPS[key];
  const sway = Math.sin(t * 1.6 + cx * 0.05) * 2;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  ctx.scale(s, s);
  if (stage === 0) {
    // Seeds tucked in a little mound.
    ctx.fillStyle = '#6b4a2b';
    ctx.beginPath(); ctx.ellipse(0, -3, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
    circle(ctx, -6, -6, 2.5, '#e8d9a8');
    circle(ctx, 3, -7, 2.5, '#e8d9a8');
    circle(ctx, 8, -5, 2.5, '#e8d9a8');
  } else if (stage === 1) {
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -12); ctx.stroke();
    leaf(ctx, 0, -12, 12, -0.7, crop.leaf);
    leaf(ctx, 0, -12, 12, 0.7, crop.leaf);
  } else if (stage === 2) {
    const h = crop.shape === 'tall' ? 34 : 24;
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
    leaf(ctx, 0, -h * 0.5, 16, -0.8, crop.leaf);
    leaf(ctx, 0, -h * 0.7, 16, 0.8, crop.leaf);
    leaf(ctx, 0, -h, 14, -0.3, crop.leaf);
    leaf(ctx, 0, -h, 14, 0.3, crop.leaf);
  } else if (stage === 3) {
    const h = crop.shape === 'tall' ? 44 : 28;
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
    leaf(ctx, 0, -h * 0.45, 18, -0.8, crop.leaf);
    leaf(ctx, 0, -h * 0.65, 18, 0.8, crop.leaf);
    leaf(ctx, 0, -h * 0.85, 15, -0.3, crop.leaf);
    leaf(ctx, 0, -h * 0.85, 15, 0.3, crop.leaf);
    if (crop.shape === 'tall') {
      circle(ctx, 0, -h - 8, 9, '#ffd23c');
      circle(ctx, 0, -h - 8, 5, '#8a5a1d');
    } else {
      circle(ctx, -8, -h - 2, 4, '#fff');
      circle(ctx, 8, -h - 4, 4, '#fff');
      circle(ctx, 0, -h - 8, 4, '#ffe9f2');
    }
  } else {
    // Ripe: the harvest itself, drawn big and bright.
    if (crop.shape === 'tall') {
      ctx.strokeStyle = '#3f7d2e'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -52); ctx.stroke();
      leaf(ctx, 0, -24, 20, -0.8, crop.leaf);
      leaf(ctx, 0, -34, 20, 0.8, crop.leaf);
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        ctx.fillStyle = '#ffcf3d';
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 15, -58 + Math.sin(a) * 15, 7, 4, a, 0, Math.PI * 2); ctx.fill();
      }
      circle(ctx, 0, -58, 11, '#7a4a12');
      circle(ctx, -3, -60, 2, '#a06a20'); circle(ctx, 4, -56, 2, '#a06a20'); circle(ctx, 1, -61, 2, '#a06a20');
    } else if (crop.shape === 'root') {
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4;
      for (const dx of [-8, 0, 8]) {
        ctx.beginPath(); ctx.moveTo(dx * 0.5, -2); ctx.quadraticCurveTo(dx, -18, dx * 1.4, -30); ctx.stroke();
      }
      leaf(ctx, -8, -26, 14, -0.6, crop.leaf);
      leaf(ctx, 8, -26, 14, 0.6, crop.leaf);
      ctx.fillStyle = crop.color;
      ctx.beginPath(); ctx.moveTo(-7, -4); ctx.lineTo(7, -4); ctx.lineTo(2, 12); ctx.lineTo(-2, 12); ctx.closePath(); ctx.fill();
    } else if (crop.shape === 'low') {
      if (key === 'lettuce') {
        circle(ctx, 0, -12, 17, '#8fce5a');
        circle(ctx, -9, -9, 12, '#a5d97a');
        circle(ctx, 9, -9, 12, '#9ed06e');
        circle(ctx, 0, -16, 10, '#7cbf4e');
      } else {
        leaf(ctx, -10, -8, 18, -0.9, crop.leaf);
        leaf(ctx, 10, -8, 18, 0.9, crop.leaf);
        leaf(ctx, 0, -12, 18, 0, crop.leaf);
        circle(ctx, -9, -6, 6, crop.color);
        circle(ctx, 8, -8, 6, crop.color);
        circle(ctx, 0, -3, 6, crop.color);
        circle(ctx, -9, -6, 1.5, '#ffd23c'); circle(ctx, 8, -8, 1.5, '#ffd23c'); circle(ctx, 0, -3, 1.5, '#ffd23c');
      }
    } else {
      // round: tomato bush / pumpkin patch
      const big = key === 'pumpkin';
      leaf(ctx, -12, -8, 20, -0.9, crop.leaf);
      leaf(ctx, 12, -8, 20, 0.9, crop.leaf);
      leaf(ctx, 0, -14, 20, 0, crop.leaf);
      leaf(ctx, -6, -18, 16, -0.4, crop.leaf);
      leaf(ctx, 6, -18, 16, 0.4, crop.leaf);
      if (big) {
        circle(ctx, 0, -6, 17, crop.color);
        ctx.strokeStyle = '#c85a10'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, -6, 11, -1.2, 1.2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -6, 6, -1.2, 1.2); ctx.stroke();
        ctx.strokeStyle = '#3f7d2e'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, -22); ctx.quadraticCurveTo(4, -28, 8, -26); ctx.stroke();
      } else {
        circle(ctx, -11, -6, 8, crop.color);
        circle(ctx, 10, -9, 8, crop.color);
        circle(ctx, 0, -2, 8, crop.color);
        circle(ctx, -11, -8, 2, '#ff9a8a'); circle(ctx, 10, -11, 2, '#ff9a8a'); circle(ctx, 0, -4, 2, '#ff9a8a');
      }
    }
  }
  if (ripe) {
    // A golden shimmer says "pick me".
    const pulse = 0.5 + 0.5 * Math.sin(t * 4 + cx);
    ctx.strokeStyle = `rgba(255, 210, 60, ${0.35 + 0.45 * pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -24, 30 + pulse * 4, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawWeed(ctx, x, y, t) {
  ctx.strokeStyle = '#5d8a3c'; ctx.lineWidth = 2.5;
  for (const dx of [-6, 0, 6]) {
    ctx.beginPath(); ctx.moveTo(x + dx * 0.4, y);
    ctx.quadraticCurveTo(x + dx, y - 12, x + dx * 1.5 + Math.sin(t * 2 + dx) * 2, y - 20);
    ctx.stroke();
  }
}

function drawPest(ctx, x, y, t) {
  const bob = Math.sin(t * 6 + x) * 2;
  circle(ctx, x, y + bob, 5, '#3a3a3a');
  circle(ctx, x - 6, y + bob - 3, 3, '#3a3a3a');
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(x + 3, y + bob - 6, 5, 2.5, -0.5, 0, Math.PI * 2); ctx.stroke();
}

function drawWaterCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(scale, scale); ctx.rotate(tilt);
  ctx.fillStyle = '#3f8fd2';
  rr(ctx, -16, -12, 32, 22, 6); ctx.fill();
  ctx.fillStyle = '#2f6fb0';
  ctx.fillRect(-16, -12, 32, 6);
  ctx.strokeStyle = '#2f6fb0'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(-28, -18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, -8); ctx.arc(16, 2, 10, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.fillStyle = '#ffd23c';
  circle(ctx, -28, -19, 3, '#ffd23c');
  ctx.restore();
}

// --- hit regions, shared with main.js ---

export function seedCardRect(i) {
  return { x: 30 + i * 108, y: HUD.toolbarY + 12, w: 98, h: 112 };
}
export function toolCardRect(i) {
  return { x: 700 + i * 82, y: HUD.toolbarY + 12, w: 72, h: 112 };
}
export function buttonRect(name) {
  const map = {
    nextDay: { x: 972, y: HUD.toolbarY + 12, w: 128, h: 52 },
    pause: { x: 972, y: HUD.toolbarY + 72, w: 62, h: 52 },
    sound: { x: 1038, y: HUD.toolbarY + 72, w: 62, h: 52 },
    fertilizer: { x: 1112, y: HUD.toolbarY + 12, w: 138, h: 112 },
  };
  return map[name];
}
export function inRect(p, r) {
  return p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

// --- the frame ---

export function render(ctx, world, ui, t) {
  const season = seasonOf(world.day);
  drawSky(ctx, world, season, t);
  drawGarden(ctx, world, t);
  drawTopBar(ctx, world, season);
  drawPanel(ctx, world);
  drawToolbar(ctx, world, ui);
  drawFloats(ctx, world);
  if (ui.screen === SCREEN_TITLE) drawTitle(ctx, world, ui);
  if (ui.screen === SCREEN_OVER) drawOver(ctx, world, ui);
  drawCursor(ctx, world, ui);
}

function drawSky(ctx, world, season, t) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS.height);
  g.addColorStop(0, season.skyTop);
  g.addColorStop(0.55, season.skyBottom);
  g.addColorStop(1, '#d8ecc0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  // Sun rides the day across the sky.
  const sunX = 90 + world.dayTime * 760;
  const sunY = 150 - Math.sin(world.dayTime * Math.PI) * 70;
  ctx.fillStyle = 'rgba(255, 236, 150, 0.55)';
  circle(ctx, sunX, sunY, 42, 'rgba(255, 236, 150, 0.55)');
  circle(ctx, sunX, sunY, 28, '#ffdf5e');
  for (const c of world.clouds) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    circle(ctx, c.x, c.y, 22 * c.s, 'rgba(255,255,255,0.9)');
    circle(ctx, c.x + 22 * c.s, c.y + 4, 16 * c.s, 'rgba(255,255,255,0.9)');
    circle(ctx, c.x - 22 * c.s, c.y + 5, 15 * c.s, 'rgba(255,255,255,0.9)');
  }
  // Rolling hills, a fence and a hedgerow behind the beds.
  ctx.fillStyle = '#8fbf6a';
  ctx.beginPath(); ctx.moveTo(0, 620); ctx.quadraticCurveTo(320, 560, 640, 610);
  ctx.quadraticCurveTo(960, 655, 1280, 600); ctx.lineTo(1280, 800); ctx.lineTo(0, 800); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7aa858';
  ctx.beginPath(); ctx.moveTo(0, 640); ctx.quadraticCurveTo(400, 600, 800, 640);
  ctx.quadraticCurveTo(1080, 668, 1280, 630); ctx.lineTo(1280, 800); ctx.lineTo(0, 800); ctx.closePath(); ctx.fill();
  // Butterflies.
  for (const b of world.butterflies) {
    const flap = Math.sin(b.t * 14) * 0.5;
    ctx.fillStyle = b.hue;
    ctx.beginPath(); ctx.ellipse(b.x - 5, b.y, 6, 4 + flap * 3, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(b.x + 5, b.y, 6, 4 - flap * 3, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#333';
    ctx.fillRect(b.x - 1, b.y - 4, 2, 8);
  }
}

function drawGarden(ctx, world, t) {
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    const r = plotRect(i);
    // Wooden bed frame.
    ctx.fillStyle = '#a4713d';
    rr(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 8); ctx.fill();
    ctx.fillStyle = plot.watered ? '#5a3d24' : '#7a5230';
    rr(ctx, r.x, r.y, r.w, r.h, 6); ctx.fill();
    // Soil texture.
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let d = 0; d < 8; d += 1) {
      const sx = r.x + 12 + ((i * 37 + d * 53) % (r.w - 24));
      const sy = r.y + 12 + ((i * 29 + d * 41) % (r.h - 24));
      circle(ctx, sx, sy, 2.5, 'rgba(0,0,0,0.12)');
    }
    if (plot.watered) {
      ctx.fillStyle = 'rgba(90,160,255,0.18)';
      rr(ctx, r.x + 4, r.y + r.h - 22, r.w - 8, 16, 8); ctx.fill();
    }
    if (plot.crop) {
      const stage = cropStage(plot);
      drawCrop(ctx, plot.crop, stage, r.x + r.w / 2, r.y + r.h - 14, 1.05, t, isRipe(plot));
      if (plot.sparkle > 0) {
        ctx.fillStyle = `rgba(160,210,255,${plot.sparkle * 0.8})`;
        for (let d = 0; d < 5; d += 1) {
          circle(ctx, r.x + 20 + d * 24, r.y + 20 + ((d * 17) % 30), 3, `rgba(160,210,255,${plot.sparkle * 0.8})`);
        }
      }
      // Growth dots under the crop.
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let s = 0; s < 5; s += 1) {
        circle(ctx, r.x + 18 + s * 12, r.y + r.h - 8, 3.5, s <= stage ? '#ffd23c' : 'rgba(255,255,255,0.55)');
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = 'italic 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty bed', r.x + r.w / 2, r.y + r.h / 2 + 5);
    }
    if (plot.weed) drawWeed(ctx, r.x + 18, r.y + r.h - 18, t);
    if (plot.pest) drawPest(ctx, r.x + r.w - 22, r.y + 22, t);
    if (isRipe(plot)) {
      ctx.fillStyle = '#2e7d32';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('READY!', r.x + r.w / 2, r.y + 16);
    }
  }
}

function drawTopBar(ctx, world, season) {
  ctx.fillStyle = 'rgba(255, 251, 240, 0.94)';
  rr(ctx, 10, 8, 1260, 64, 12); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2;
  rr(ctx, 10, 8, 1260, 64, 12); ctx.stroke();
  // Title.
  ctx.fillStyle = '#2e5d23';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌻 Bloomfield', 26, 42);
  ctx.fillStyle = '#6b7a5a';
  ctx.font = '13px sans-serif';
  ctx.fillText('A year in the garden', 26, 62);
  // Season calendar: three seasons, eight day dots each.
  let cx = 330;
  ctx.textAlign = 'left';
  for (let s = 0; s < SEASONS.length; s += 1) {
    const se = SEASONS[s];
    const active = seasonIndex(world.day) === s;
    ctx.fillStyle = active ? se.color : '#d8d2c2';
    rr(ctx, cx, 18, 128, 44, 8); ctx.fill();
    ctx.fillStyle = active ? '#fff' : '#6b6a5a';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(se.name, cx + 8, 34);
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const dayNum = s * DAYS_PER_SEASON + d + 1;
      const dx = cx + 10 + d * 14;
      const done = dayNum < world.day;
      const now = dayNum === world.day;
      circle(ctx, dx, 50, now ? 6 : 4.5, now ? '#fff' : done ? '#fff' : 'rgba(255,255,255,0.45)');
      if (now) { ctx.strokeStyle = '#2e5d23'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(dx, 50, 6, 0, Math.PI * 2); ctx.stroke(); }
    }
    cx += 140;
  }
  // Coins and target.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8a6d00';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`🪙 ${world.coins} coins`, 1252, 36);
  const pw = 220;
  ctx.fillStyle = '#e5ddc8';
  rr(ctx, 1252 - pw, 46, pw, 12, 6); ctx.fill();
  ctx.fillStyle = '#e8a800';
  rr(ctx, 1252 - pw, 46, pw * Math.min(1, world.earned / TARGET_COINS), 12, 6); ctx.fill();
  ctx.fillStyle = '#6b7a5a';
  ctx.font = '12px sans-serif';
  ctx.fillText(`Goal ${world.earned} / ${TARGET_COINS} earned`, 1252, 70);
  ctx.textAlign = 'left';
}

function drawPanel(ctx, world) {
  const x = HUD.panelX;
  ctx.fillStyle = 'rgba(255, 251, 240, 0.94)';
  rr(ctx, x, 84, HUD.panelW, 520, 12); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2;
  rr(ctx, x, 84, HUD.panelW, 520, 12); ctx.stroke();
  ctx.fillStyle = '#2e5d23';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('Seed & Harvest', x + 16, 110);
  let y = 138;
  ctx.font = '13px sans-serif';
  for (const key of CROP_ORDER) {
    const crop = CROPS[key];
    circle(ctx, x + 24, y - 4, 8, crop.color);
    ctx.fillStyle = '#333';
    ctx.fillText(crop.name, x + 40, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#2e5d23';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`seeds ×${world.seeds[key]}   picked ×${world.harvest[key]}`, x + HUD.panelW - 16, y);
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    y += 26;
  }
  ctx.strokeStyle = '#e0d6bd'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 16, y + 2); ctx.lineTo(x + HUD.panelW - 16, y + 2); ctx.stroke();
  y += 24;
  ctx.fillStyle = '#2e5d23';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('Garden shed', x + 16, y);
  y += 26;
  ctx.fillStyle = '#333';
  ctx.font = '13px sans-serif';
  ctx.fillText(`Fertilizer bags ×${world.fertilizer}  ($${FERTILIZER_PRICE} for 2 — click below)`, x + 16, y);
  y += 26;
  ctx.fillText(`Harvested: ${world.harvestedTotal} crops · Planted: ${world.plantedTotal}`, x + 16, y);
  y += 26;
  ctx.fillText(`Watered: ${world.wateredTotal} times`, x + 16, y);
  y += 34;
  ctx.fillStyle = '#2e5d23';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('Garden log', x + 16, y);
  y += 22;
  ctx.font = '12.5px sans-serif';
  ctx.fillStyle = '#5a5344';
  for (const line of world.log) {
    wrapText(ctx, line, x + 16, y, HUD.panelW - 32, 16);
    y += 32;
  }
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = w;
      yy += lh;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

function drawToolbar(ctx, world, ui) {
  ctx.fillStyle = 'rgba(255, 251, 240, 0.94)';
  rr(ctx, 10, HUD.toolbarY, 1260, HUD.toolbarH, 12); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2;
  rr(ctx, 10, HUD.toolbarY, 1260, HUD.toolbarH, 12); ctx.stroke();
  // Seed packets.
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const key = CROP_ORDER[i];
    const crop = CROPS[key];
    const r = seedCardRect(i);
    const selected = ui.tool === 'seed' && ui.seed === key;
    ctx.fillStyle = selected ? '#fff6d8' : '#fff';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    ctx.strokeStyle = selected ? '#e8a800' : '#d8d2c2';
    ctx.lineWidth = selected ? 3 : 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke();
    circle(ctx, r.x + r.w / 2, r.y + 26, 13, crop.color);
    ctx.fillStyle = '#2e5d23';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(crop.name, r.x + r.w / 2, r.y + 54);
    ctx.fillStyle = '#6b7a5a';
    ctx.font = '11px sans-serif';
    ctx.fillText(`×${world.seeds[key]} seeds`, r.x + r.w / 2, r.y + 70);
    ctx.fillText(`$${crop.seedPrice} / ${crop.seedPack}`, r.x + r.w / 2, r.y + 84);
    ctx.fillStyle = '#8a6d00';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(`sells $${crop.sell}`, r.x + r.w / 2, r.y + 100);
    ctx.fillStyle = '#999';
    ctx.font = '10px sans-serif';
    ctx.fillText(`key ${i + 1}`, r.x + r.w / 2, r.y + 12);
    ctx.textAlign = 'left';
  }
  // Tools.
  const toolKeys = ['water', 'fertilizer', 'trowel'];
  for (let i = 0; i < toolKeys.length; i += 1) {
    const key = toolKeys[i];
    const r = toolCardRect(i);
    const selected = ui.tool === key;
    ctx.fillStyle = selected ? '#e3f1ff' : '#fff';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    ctx.strokeStyle = selected ? '#3f8fd2' : '#d8d2c2';
    ctx.lineWidth = selected ? 3 : 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke();
    if (key === 'water') drawWaterCan(ctx, r.x + r.w / 2, r.y + 34, 0.9, -0.3);
    if (key === 'fertilizer') {
      ctx.fillStyle = '#b06fd6';
      rr(ctx, r.x + 22, r.y + 16, 28, 34, 4); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('N-P-K', r.x + r.w / 2, r.y + 36);
      ctx.textAlign = 'left';
    }
    if (key === 'trowel') {
      ctx.strokeStyle = '#7a7a7a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(r.x + 26, r.y + 48); ctx.lineTo(r.x + 40, r.y + 24); ctx.stroke();
      ctx.fillStyle = '#9a9a9a';
      ctx.beginPath(); ctx.moveTo(r.x + 40, r.y + 24); ctx.lineTo(r.x + 52, r.y + 16); ctx.lineTo(r.x + 54, r.y + 30); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#2e5d23';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(TOOLS[key].name, r.x + r.w / 2, r.y + 66);
    ctx.fillStyle = '#6b7a5a';
    ctx.font = '11px sans-serif';
    if (key === 'fertilizer') ctx.fillText(`×${world.fertilizer} bags`, r.x + r.w / 2, r.y + 82);
    if (key === 'water') ctx.fillText('in hand ✋', r.x + r.w / 2, r.y + 82);
    if (key === 'trowel') ctx.fillText('weeds & aphids', r.x + r.w / 2, r.y + 82);
    ctx.fillStyle = '#999';
    ctx.font = '10px sans-serif';
    ctx.fillText(`key ${TOOLS[key].key.toUpperCase()}`, r.x + r.w / 2, r.y + 100);
    ctx.textAlign = 'left';
  }
  // Buttons.
  const nb = buttonRect('nextDay');
  ctx.fillStyle = '#3f9e4d';
  rr(ctx, nb.x, nb.y, nb.w, nb.h, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('☀ Next Day (N)', nb.x + nb.w / 2, nb.y + 32);
  const pb = buttonRect('pause');
  ctx.fillStyle = ui.paused ? '#e8a800' : '#e8e2d2';
  rr(ctx, pb.x, pb.y, pb.w, pb.h, 8); ctx.fill();
  ctx.fillStyle = ui.paused ? '#fff' : '#5a5344';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(ui.paused ? '▶ Play' : '⏸ Pause', pb.x + pb.w / 2, pb.y + 32);
  const sb = buttonRect('sound');
  ctx.fillStyle = '#e8e2d2';
  rr(ctx, sb.x, sb.y, sb.w, sb.h, 8); ctx.fill();
  ctx.fillStyle = '#5a5344';
  ctx.fillText(ui.muted ? '🔇 Mute' : '🔊 Sound', sb.x + sb.w / 2, sb.y + 32);
  const fb = buttonRect('fertilizer');
  ctx.fillStyle = '#f3e8fb';
  rr(ctx, fb.x, fb.y, fb.w, fb.h, 8); ctx.fill();
  ctx.strokeStyle = '#b06fd6'; ctx.lineWidth = 1.5;
  rr(ctx, fb.x, fb.y, fb.w, fb.h, 8); ctx.stroke();
  ctx.fillStyle = '#6a3d8a';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('Buy fertilizer', fb.x + fb.w / 2, fb.y + 30);
  ctx.font = '12px sans-serif';
  ctx.fillText(`$${FERTILIZER_PRICE} for 2 bags`, fb.x + fb.w / 2, fb.y + 52);
  ctx.fillText(`You have ×${world.fertilizer}`, fb.x + fb.w / 2, fb.y + 70);
  ctx.fillStyle = '#999';
  ctx.font = '11px sans-serif';
  ctx.fillText('Click a crop with F selected to feed it', fb.x + fb.w / 2, fb.y + 92);
  ctx.textAlign = 'left';
  // Hint line.
  ctx.fillStyle = '#6b7a5a';
  ctx.font = '12px sans-serif';
  const hint = ui.tool === 'seed' ? `Planting ${CROPS[ui.seed].name} — click an empty bed` : TOOLS[ui.tool].hint;
  ctx.fillText(`Tip: ${hint} · Ripe crops are picked with a click · 1–6 seeds · W water · F feed · T trowel · N next day`, 30, HUD.toolbarY + HUD.toolbarH - 6);
}

function drawFloats(ctx, world) {
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawTitle(ctx, world, ui) {
  ctx.fillStyle = 'rgba(30, 60, 25, 0.45)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.fillStyle = 'rgba(255, 251, 240, 0.97)';
  rr(ctx, 290, 150, 700, 470, 18); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3;
  rr(ctx, 290, 150, 700, 470, 18); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e5d23';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('🌻 Bloomfield', 640, 240);
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillStyle = '#6b7a5a';
  ctx.fillText('A year in the garden', 640, 280);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#333';
  ctx.fillText('Plant seeds, water them with your can, feed them, pull the weeds,', 640, 330);
  ctx.fillText('and pick every crop ripe before Autumn ends.', 640, 354);
  ctx.fillText(`Earn ${TARGET_COINS} coins in ${TOTAL_DAYS} days to win the Harvest Festival.`, 640, 378);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#2e5d23';
  ctx.fillText('Click a seed packet, then a bed · W watering can · F fertilizer · T trowel', 640, 420);
  ctx.fillText('1–6 choose seeds · N next day · P pause · M sound', 640, 444);
  const pulse = 0.6 + 0.4 * Math.sin(ui.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#e8a800';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('— Press ENTER or click to start —', 640, 500);
  ctx.globalAlpha = 1;
  if (ui.best > 0) {
    ctx.fillStyle = '#6b7a5a';
    ctx.font = '14px sans-serif';
    ctx.fillText(`Best year so far: ${ui.best} coins`, 640, 540);
  }
  ctx.fillStyle = '#8a6d00';
  ctx.font = '13px sans-serif';
  ctx.fillText('Seasons change the garden — tomatoes love Summer, pumpkins love Autumn.', 640, 580);
  ctx.textAlign = 'left';
}

function drawOver(ctx, world, ui) {
  ctx.fillStyle = 'rgba(30, 60, 25, 0.5)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.fillStyle = 'rgba(255, 251, 240, 0.97)';
  rr(ctx, 340, 160, 600, 440, 18); ctx.fill();
  ctx.strokeStyle = world.won ? '#e8a800' : '#c9a86a'; ctx.lineWidth = 3;
  rr(ctx, 340, 160, 600, 440, 18); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = world.won ? '#b8860b' : '#7a4a2b';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(world.won ? '🎃 Harvest Festival!' : 'The year is over', 640, 240);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#333';
  ctx.fillText(world.won
    ? `You earned ${world.earned} coins — the festival is yours!`
    : `You earned ${world.earned} of ${TARGET_COINS} coins — so close!`, 640, 290);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#5a5344';
  ctx.fillText(`Crops picked: ${world.harvestedTotal} · Planted: ${world.plantedTotal} · Watered: ${world.wateredTotal} times`, 640, 340);
  const best = CROP_ORDER.reduce((a, b) => (world.harvest[b] > world.harvest[a] ? b : a), CROP_ORDER[0]);
  ctx.fillText(`Your best crop: ${CROPS[best].name} ×${world.harvest[best]}`, 640, 368);
  ctx.fillStyle = '#2e5d23';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Best year so far: ${Math.max(ui.best, world.earned)} coins`, 640, 410);
  const pulse = 0.6 + 0.4 * Math.sin(ui.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#e8a800';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('— Press ENTER to plant a new year —', 640, 480);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#8a6d00';
  ctx.font = '13px sans-serif';
  ctx.fillText('Tip: water every morning — dry beds do not grow.', 640, 540);
  ctx.textAlign = 'left';
}

function drawCursor(ctx, world, ui) {
  if (ui.screen !== SCREEN_PLAY) return;
  const { mouseX, mouseY } = ui;
  if (mouseX < 0 || mouseY < 0) return;
  // A small floating tool beside the pointer so the "hand" is always visible.
  ctx.save();
  ctx.globalAlpha = 0.95;
  if (ui.tool === 'water') {
    drawWaterCan(ctx, mouseX + 26, mouseY + 10, 0.62, -0.5);
    if (ui.mouseDown) {
      ctx.fillStyle = 'rgba(120,180,255,0.8)';
      for (let i = 0; i < 5; i += 1) {
        circle(ctx, mouseX + 6 + i * 5, mouseY + 30 + i * 6, 2.5, 'rgba(120,180,255,0.8)');
      }
    }
  } else if (ui.tool === 'fertilizer') {
    ctx.fillStyle = '#b06fd6';
    rr(ctx, mouseX + 14, mouseY + 4, 20, 24, 3); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('NPK', mouseX + 24, mouseY + 19);
    ctx.textAlign = 'left';
  } else if (ui.tool === 'trowel') {
    ctx.strokeStyle = '#666'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(mouseX + 12, mouseY + 28); ctx.lineTo(mouseX + 24, mouseY + 8); ctx.stroke();
    ctx.fillStyle = '#999';
    ctx.beginPath(); ctx.moveTo(mouseX + 24, mouseY + 8); ctx.lineTo(mouseX + 34, mouseY + 2); ctx.lineTo(mouseX + 36, mouseY + 14); ctx.closePath(); ctx.fill();
  } else {
    const crop = CROPS[ui.seed];
    circle(ctx, mouseX + 22, mouseY + 12, 9, crop.color);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('✿', mouseX + 22, mouseY + 15);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}
