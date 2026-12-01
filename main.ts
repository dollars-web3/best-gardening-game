// Bloomfield's hand-in program (Node 22, standard library only): the game
// is this directory's game/ folder — plain static files a desktop browser
// loads offline — and this program hands it in. It copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library. Serve it locally with `node serve.ts`, then open
// http://localhost:8080. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path with the cap it is over, and exit 1. The
  // grader keeps a run's output from you, so a local run (above) is where you read this before you submit.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: this block is the same in every make.fun game and app kit's main.ts ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line each, where buildDossier itself stops at the
 * first: a cap (`dossier cap:`) with the path over it and what was measured, a count or bytes, or another rule a file
 * breaks (`dossier:`). `root` is the directory the kit hands in, game or app. It reads only directory listings and
 * each screenshot's first 8 bytes.
 */
function refusalReport(dir, root, caps, first) {
  const lines = [`${first.message}`];
  const gameDir = join(dir, root);
  try {
    const seen = [];
    const walk = (d) => {
      for (const name of readdirSync(d)) {
        const p = join(d, name);
        const st = lstatSync(p);
        seen.push({ path: p, size: st.isDirectory() ? -1 : st.size });
        if (st.isDirectory()) walk(p);
      }
    };
    walk(gameDir);
    const files = seen.filter((f) => f.size >= 0);
    if (files.length > caps.game_max_files) lines.push(`dossier cap: ${root}/ has ${files.length} files, over ${caps.game_max_files}`);
    const total = files.reduce((a, f) => a + f.size, 0);
    if (total > caps.game_max_bytes) lines.push(`dossier cap: ${root}/ is ${total} bytes, over ${caps.game_max_bytes}`);
    for (const f of files) {
      const rel = f.path.slice(gameDir.length + 1);
      if (Buffer.byteLength(rel) > caps.game_path_max_bytes) lines.push(`dossier cap: ${rel} path over ${caps.game_path_max_bytes} bytes`);
      if (rel === 'index.html' && f.size > INDEX_HTML_MAX_BYTES) lines.push(`dossier cap: index.html is ${f.size} bytes, over ${INDEX_HTML_MAX_BYTES}`);
    }
    const shotDir = join(dir, 'screenshots');
    if (existsSync(shotDir)) {
      const shots = readdirSync(shotDir).filter((n) => !n.startsWith('.'));
      if (shots.length > caps.screenshots.max) lines.push(`dossier cap: screenshots/ has ${shots.length} images, over ${caps.screenshots.max}`);
      for (const name of shots) {
        const p = join(shotDir, name);
        const fd = openSync(p, 'r');
        const buf = Buffer.alloc(8);
        readSync(fd, buf, 0, 8, 0);
        closeSync(fd);
        const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
        const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
        if (!isPng && !isJpeg) lines.push(`dossier: screenshots/${name} is not a whole PNG or JPEG`);
        const size = lstatSync(p).size;
        if (size > caps.screenshots.max_bytes) lines.push(`dossier cap: screenshots/${name} is ${size} bytes, over ${caps.screenshots.max_bytes}`);
      }
    }
  } catch {
    // Best effort only; the first refusal above is the one that matters.
  }
  lines.push(`(dossier text cap: ${DOSSIER_MAX_BYTES} bytes; images cap: ${DOSSIER_MAX_IMAGES})`);
  return lines.join('\n');
}
