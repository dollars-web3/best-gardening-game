# Bloomfield — A Year in the Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/dollars-web3/best-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/dollars-web3/best-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A complete, original gardening game for the make.fun
**best-gardening-game-20261201-2200** bounty. You inherit a sunny patch of
earth and one year — three seasons, eight days each — to turn it into the
valley's best garden. Plant six crops across twenty-four beds, water them
with your can, feed them, pull the weeds, shoo the aphids, and pick every
crop ripe before Autumn ends. Earn 500 coins by the last day to win the
Harvest Festival. Everything is drawn in code on a canvas — no image files,
no libraries, no network requests — and every sound is synthesised with
WebAudio.

## How to play

Open the game by serving this folder (`node serve.ts`, then
http://localhost:8080) — ES modules need an http origin, they do not load
from file:// — or drop `game/` on any static host.

- **Click a seed packet, then a bed** — plant. Empty packet? Clicking it
  buys a fresh pack if you can afford it.
- **W (or click the can)** — watering can in hand; click a bed to water it.
  Only watered beds grow overnight.
- **F** — fertilizer; click a crop to feed it one whole growth stage.
- **T** — trowel; click weeds and aphids to clear them.
- **Click a ripe crop** — pick it and sell it at once. A golden shimmer and
  a READY! tag say it is time.
- **1–6** — choose seeds. **N** — skip to the next day. **P** — pause.
  **M** — sound on/off. **ENTER** — start / plant a new year.

## The game

- **Three seasons, one calendar.** The top bar shows Spring, Summer and
  Autumn as eight day-dots each, with today ringed in gold. Tomatoes and
  sunflowers grow half again as fast in Summer; pumpkins love Autumn.
- **Beds with crops at every stage.** Seeds, sprouts, growing plants,
  buds and ripe harvests all show at once across the twenty-four beds —
  tomatoes, carrots, sunflowers, pumpkins, strawberries and lettuce, each
  drawn differently.
- **A watering can in hand.** The can follows your pointer, drips as you
  water, and the toolbar shows it as your current tool.
- **A seed and harvest inventory.** The right panel tracks every seed and
  every crop picked, your fertilizer bags, and a garden log that narrates
  the year; the toolbar shows each packet's price and sell value.
- **A living garden.** Weeds sprout at dawn, aphids land on fine crops,
  ripe crops wither if left three days, a lucky harvest drops a free seed,
  butterflies drift and birds chirp while the sun rides the day across
  the sky.
- **A year that ends.** After day 24 the Harvest Festival judges your
  purse: 500 coins or more takes the prize; anything less is a lesson in
  watering. Your best year is remembered.

## Layout of this repository

- `game/index.html` + `game/style.css` — the page.
- `game/src/` — the game, one job per file:
  `config.js` (every tunable number: crops, seasons, prices, targets),
  `random.js` (the seedable RNG that grows the same garden from a seed),
  `input.js` (keyboard/mouse intents), `audio.js` (WebAudio synth:
  planting, watering, harvest chimes, coin dings, birdsong),
  `world.js` (the simulation: days, growth, weeds, pests, the purse),
  `render.js` (all canvas art, the HUD, the season calendar, the
  inventory panel, the toolbar and the screens), `shots.js` (the
  reproducible `?shot=start|play|harvest|end` staging used for the
  screenshots), `main.js` (boot, loop, state machine, clicks).
- `screenshots/` — renders of the game itself, staged by `shots.js`
  (see `shots.json`): the title over a late-Spring garden, a Summer
  morning with the can in hand, an Autumn harvest with full baskets,
  and the Harvest Festival results.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with
  `vendor/makefun-game.ts` (vendored unchanged).
- `serve.ts` — the little local server above.

## License

MIT — see `LICENSE`.
