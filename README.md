# guardian-cores-chase-maze-v2

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/ninahamdah/guardian-cores-chase-maze-v2/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/ninahamdah/guardian-cores-chase-maze-v2/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**GUARDIAN CORES CHASE — Collect 12 Cores · Outrun the Guardian · 20 Mazes · Timed Escape**

A bright parchment maze-chase game. In each of 20 named mazes you grab 12 golden
cores while a horned guardian hunts you by the shortest path — watch its red
telegraph dots, dash through its line, and fire a pulse to slow it when cornered.
At 9 cores the guardian enrages and speeds up. Hold all 12 and the Dawn Door
opens: escape before it catches you. Chain cores within 8 seconds for combo
multipliers, ink the map as you run for bonus points, and beat par time across
the campaign, a daily seeded maze, or endless mode.

- Move: WASD / arrow keys, or click a corridor to pathfind there
- Dash: Shift / Space (stamina bar) · Pulse: E / right-click (slows the guardian)
- Pause: P · Restart: R · Help: H · Level dots in the right panel jump mazes
- The map fills in as you explore; the HUD tracks timer vs par, steps, score,
  cores, combo, hearts and the guardian's distance in steps.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` through any static file server — the game is plain
static files with no build step and no network requests. `main.ts` hands the
game in: it copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library.

## Structure

- `game/src/config.js` — layout, palette, the 20-maze campaign table, tuning
- `game/src/maze.js` — maze generation, braiding, core placement, BFS/A* paths
- `game/src/world.js` — the run: pursuit, combo, dash, pulse, scoring, modes
- `game/src/render.js` — stage art: walls, torches, Dawn Door, hero, guardian
- `game/src/hud.js` — four-sided HUD, ink-filling minimap, overlays, buttons
- `game/src/input.js` — keyboard + mouse (click-to-move, HUD buttons)
- `game/src/audio.js` — WebAudio synth chimes, growls and fanfares
- `game/src/shots.js` — deterministic autopilot scenes behind `?shot=`
- `game/src/main.js` — wiring: modes, overlays, screenshot scenes

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
