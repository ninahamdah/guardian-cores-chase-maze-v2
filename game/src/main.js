// Guardian Cores Chase — entry point. Wires the run, input, renderer, HUD and
// sound together; handles mode switches (campaign / daily / endless), level dots,
// pause/help overlays and the ?shot= screenshot scenes.
import { STAGE, VIEW } from './config.js';
import { ensureAudio, playEvent } from './audio.js';
import { drawHud } from './hud.js';
import { createInput } from './input.js';
import { drawStage, mazeGeometry } from './render.js';
import { playShotScene } from './shots.js';
import {
  createRun, dailySeed, firePulse, loadMaze, MODE_CAMPAIGN, MODE_DAILY, MODE_ENDLESS,
  nextMaze, setClickTarget, updateRun,
} from './world.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed') ?? 1) || 1;

let run = createRun({ mode: MODE_CAMPAIGN, level: shot ? 9 : 0, seed: seedParam });
if (shot) playShotScene(run, shot);

let lastStatus = '';
function announce() {
  const text = `Maze ${run.level + 1} of 20, ${run.coresTaken} of 12 cores, guardian ${run.guardian.stepsAway} steps away, ${run.hearts} hearts.`;
  if (text !== lastStatus) { lastStatus = text; status.textContent = text; }
}

function restartMaze() {
  const keep = { mode: run.mode, level: run.level, seed: run.seed, totalScore: run.totalScore, cleared: run.cleared };
  run = createRun({ mode: keep.mode, level: keep.level, seed: keep.seed });
  run.totalScore = keep.totalScore;
  run.cleared = keep.cleared;
}

function switchMode(mode) {
  const seed = mode === MODE_DAILY ? dailySeed() : mode === MODE_ENDLESS ? (Date.now() % 1000000000) : seedParam;
  run = createRun({ mode, level: 0, seed });
}

const input = createInput(canvas, {
  onFirstInput: () => ensureAudio(),
  onPulse: () => { if (firePulse(run)) playEvent('pulse', run); },
  onPause: () => {
    if (run.screen === 'play') run.screen = 'paused';
    else if (run.screen === 'paused') run.screen = 'play';
  },
  onRestart: () => restartMaze(),
  onHelp: () => {
    if (run.screen === 'help') run.screen = 'play';
    else if (run.screen === 'play' || run.screen === 'paused') run.screen = 'help';
  },
  onConfirm: () => {
    if (run.screen === 'cleared') nextMaze(run);
    else if (run.screen === 'over' || run.screen === 'won') restartMaze();
    else if (run.screen === 'paused' || run.screen === 'help') run.screen = 'play';
  },
  onButton: (id) => {
    ensureAudio();
    if (id === 'pause') {
      if (run.screen === 'play') run.screen = 'paused';
      else if (run.screen === 'paused') run.screen = 'play';
    } else if (id === 'restart') restartMaze();
    else if (id === 'daily') switchMode(MODE_DAILY);
    else if (id === 'endless') switchMode(MODE_ENDLESS);
    else if (id === 'help') {
      run.screen = run.screen === 'help' ? 'play' : 'help';
    } else if (id === 'next') nextMaze(run);
    else if (id.startsWith('level:')) {
      const level = Number(id.slice(6));
      if (run.mode !== MODE_CAMPAIGN) run.mode = MODE_CAMPAIGN;
      loadMaze(run, level);
    }
  },
  onStageClick: (viewX, viewY) => {
    if (run.screen !== 'play') return;
    if (viewX < STAGE.x || viewY < STAGE.y) return;
    const geo = mazeGeometry(run);
    const cellX = Math.floor((viewX - geo.ox) / geo.cell);
    const cellY = Math.floor((viewY - geo.oy) / geo.cell);
    setClickTarget(run, cellX, cellY);
  },
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) updateRun(run, input, dt);
  else {
    // Screenshot scenes hold their moment; only the clock breathes for glow/bob.
    run.clock += dt;
  }
  for (const event of run.events) playEvent(event, run);
  run.events.length = 0;
  drawStage(ctx, run);
  input.buttons = drawHud(ctx, run);
  announce();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
