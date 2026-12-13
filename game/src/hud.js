// Dense four-sided HUD: top run bar (maze, timer vs par, score, cores, combo,
// hearts), left rail, right panel with the ink-filling map + objective + guardian
// tracker + 20-maze campaign dots, and a bottom tools bar with clickable buttons.
import {
  BOTTOM_BAR, CORES_PER_MAZE, LEFT_RAIL, MAZES, PALETTE, RIGHT_PANEL, STAGE, TOP_BAR, VIEW,
} from './config.js';
import { isFloor } from './maze.js';
import { roundRect } from './render.js';
import { exitOpen, exploredPercent, MODE_CAMPAIGN } from './world.js';

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function panel(ctx, x, y, w, h, fill = PALETTE.ink) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(244,185,66,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function label(ctx, text, x, y, size, color = PALETTE.cream, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.fillStyle = filled ? '#ff4d6d' : 'rgba(255,247,230,0.25)';
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.85);
  ctx.bezierCurveTo(x - size, y + size * 0.1, x - size * 0.45, y - size * 0.75, x, y - size * 0.2);
  ctx.bezierCurveTo(x + size * 0.45, y - size * 0.75, x + size, y + size * 0.1, x, y + size * 0.85);
  ctx.fill();
}

function drawCoreIcon(ctx, x, y, r, filled) {
  ctx.fillStyle = filled ? PALETTE.gold : 'rgba(255,247,230,0.22)';
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.72, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.72, y);
  ctx.closePath(); ctx.fill();
  if (filled) {
    ctx.fillStyle = PALETTE.goldBright;
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.72, y); ctx.lineTo(x, y); ctx.lineTo(x - r * 0.72, y);
    ctx.closePath(); ctx.fill();
  }
}

function drawTopBar(ctx, run) {
  panel(ctx, 0, 0, VIEW.width, TOP_BAR);
  label(ctx, 'GUARDIAN CORES CHASE', 66, 22, 19, PALETTE.goldBright, 'left', 900);
  label(ctx, `MAZE ${run.level + 1}/20 · ${run.spec.name.toUpperCase()}`, 66, 47, 13, PALETTE.mint);
  const overPar = run.time > run.spec.parSeconds;
  label(ctx, `⏱ ${formatTime(run.time)}`, 470, 24, 24, overPar ? '#ff8fa3' : PALETTE.cream, 'center', 900);
  label(ctx, `PAR ${formatTime(run.spec.parSeconds)}`, 470, 48, 12, PALETTE.mint, 'center');
  label(ctx, `SCORE ${run.score.toLocaleString('en-US')}`, 640, 24, 22, PALETTE.cream, 'center', 900);
  label(ctx, `STEPS ${run.steps} · BEST ${Math.max(run.bestScore, run.screen === 'cleared' || run.screen === 'won' ? run.totalScore : run.totalScore + run.score).toLocaleString('en-US')}`, 640, 48, 12, PALETTE.mint, 'center');
  label(ctx, `CORES ${run.coresTaken}/${CORES_PER_MAZE}`, 792, 18, 15, PALETTE.goldBright, 'center', 900);
  for (let i = 0; i < CORES_PER_MAZE; i += 1) {
    drawCoreIcon(ctx, 730 + i * 11.5, 42, 7.5, i < run.coresTaken);
  }
  if (run.combo > 1) {
    label(ctx, `COMBO ×${run.combo}`, 928, 20, 17, '#ffb703', 'center', 900);
    ctx.fillStyle = 'rgba(255,247,230,0.25)';
    roundRect(ctx, 878, 36, 100, 9, 4); ctx.fill();
    ctx.fillStyle = '#ffb703';
    roundRect(ctx, 878, 36, 100 * Math.max(0, run.comboTimer / 8), 9, 4); ctx.fill();
  } else {
    label(ctx, 'CHAIN CORES', 928, 20, 13, PALETTE.mint, 'center');
    label(ctx, 'FOR COMBO POINTS', 928, 42, 12, PALETTE.mint, 'center');
  }
  for (let i = 0; i < 3; i += 1) drawHeart(ctx, 1024 + i * 34, 30, 13, i < run.hearts);
  label(ctx, exitOpen(run) ? 'DOOR OPEN!' : `DOOR ${run.coresTaken}/${CORES_PER_MAZE}`, 1178, 24, 17,
    exitOpen(run) ? '#7fd8be' : PALETTE.cream, 'center', 900);
  label(ctx, run.mode.toUpperCase(), 1178, 47, 12, PALETTE.mint, 'center');
}

function drawLeftRail(ctx, run) {
  panel(ctx, 0, TOP_BAR, LEFT_RAIL, STAGE.height);
  ctx.save();
  ctx.translate(20, STAGE.y + STAGE.height / 2);
  ctx.rotate(-Math.PI / 2);
  label(ctx, 'OUTRUN THE GUARDIAN · 12 CORES · 20 MAZES', 0, 0, 14, PALETTE.goldBright, 'center', 900);
  ctx.restore();
  for (let i = 0; i < 3; i += 1) drawHeart(ctx, 38, STAGE.y + 44 + i * 40, 11, i < run.hearts);
  drawCoreIcon(ctx, 38, STAGE.y + STAGE.height - 44, 13, run.coresTaken > 0);
  label(ctx, `${run.coresTaken}`, 38, STAGE.y + STAGE.height - 16, 14, PALETTE.goldBright, 'center', 900);
}

function drawMinimap(ctx, run, x, y, w, h) {
  const cell = Math.min(w / run.maze.cols, h / run.maze.rows);
  const ox = x + (w - cell * run.maze.cols) / 2;
  const oy = y + (h - cell * run.maze.rows) / 2;
  ctx.fillStyle = '#0f2f2b';
  roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 10); ctx.fill();
  for (let cy = 0; cy < run.maze.rows; cy += 1) {
    for (let cx = 0; cx < run.maze.cols; cx += 1) {
      if (!isFloor(run.maze, cx, cy)) continue;
      const seen = run.explored.has(`${cx},${cy}`);
      ctx.fillStyle = seen ? '#f3e3c2' : 'rgba(233,211,168,0.13)';
      ctx.fillRect(ox + cx * cell, oy + cy * cell, cell - 0.6, cell - 0.6);
    }
  }
  // Exit, cores, guardian, player markers
  ctx.fillStyle = exitOpen(run) ? '#2ee6a8' : PALETTE.gold;
  ctx.fillRect(ox + run.exit.x * cell - 1.5, oy + run.exit.y * cell - 1.5, cell + 3, cell + 3);
  for (const core of run.cores) {
    if (core.taken) continue;
    drawCoreIcon(ctx, ox + (core.x + 0.5) * cell, oy + (core.y + 0.5) * cell, Math.max(3.4, cell * 0.42), true);
  }
  ctx.fillStyle = '#ff2e4d';
  ctx.beginPath();
  ctx.arc(ox + run.guardian.x * cell, oy + run.guardian.y * cell, Math.max(4.5, cell * 0.55), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#19c2a6';
  ctx.beginPath();
  ctx.arc(ox + run.player.x * cell, oy + run.player.y * cell, Math.max(4.5, cell * 0.55), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();
}

function drawRightPanel(ctx, run, buttons) {
  const x = VIEW.width - RIGHT_PANEL;
  panel(ctx, x, TOP_BAR, RIGHT_PANEL, STAGE.height);
  const px = x + 18;
  const pw = RIGHT_PANEL - 36;
  label(ctx, `MAP ${exploredPercent(run)}% INKED`, px, TOP_BAR + 26, 19, PALETTE.goldBright, 'left', 900);
  drawMinimap(ctx, run, px, TOP_BAR + 44, pw, 196);

  let y = TOP_BAR + 268;
  label(ctx, 'OBJECTIVE', px, y, 14, PALETTE.mint, 'left', 900);
  y += 24;
  const objective = exitOpen(run)
    ? 'All 12 cores held — escape through the Dawn Door!'
    : `Collect ${CORES_PER_MAZE - run.coresTaken} more cores, then reach the Dawn Door.`;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.cream;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const words = objective.split(' ');
  let line = '';
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > pw && line) {
      ctx.fillText(line, px, y); y += 20; line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) { ctx.fillText(line, px, y); y += 20; }

  y += 8;
  const g = run.guardian;
  const mood = g.stun > 0 ? 'STUNNED' : g.slowed > 0 ? 'SLOWED' : run.coresTaken >= 9 ? 'ENRAGED' : 'HUNTING';
  const moodColor = mood === 'ENRAGED' ? '#ff8fa3' : mood === 'HUNTING' ? '#ffb703' : PALETTE.sky;
  ctx.fillStyle = 'rgba(215,38,61,0.20)';
  roundRect(ctx, px, y, pw, 52, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,143,163,0.7)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, px, y, pw, 52, 10); ctx.stroke();
  label(ctx, `GUARDIAN ${g.stepsAway >= 99 ? '—' : g.stepsAway} STEPS`, px + 12, y + 17, 13.5, PALETTE.cream, 'left', 900);
  label(ctx, mood, px + pw - 12, y + 17, 13.5, moodColor, 'right', 900);
  const closeness = Math.max(0, Math.min(1, 1 - g.stepsAway / 26));
  ctx.fillStyle = 'rgba(255,247,230,0.22)';
  roundRect(ctx, px + 12, y + 34, pw - 24, 9, 4); ctx.fill();
  ctx.fillStyle = closeness > 0.72 ? '#ff2e4d' : '#ffb703';
  roundRect(ctx, px + 12, y + 34, (pw - 24) * closeness, 9, 4); ctx.fill();
  y += 68;

  label(ctx, 'LEGEND', px, y, 13, PALETTE.mint, 'left', 900);
  y += 22;
  const legend = [
    ['#19c2a6', 'You'], ['#ff2e4d', 'Guardian'], [PALETTE.gold, 'Core'],
    [exitOpen(run) ? '#2ee6a8' : '#8a6d3b', 'Dawn Door'],
  ];
  legend.forEach(([color, text], i) => {
    const lx = px + (i % 2) * (pw / 2);
    const ly = y + Math.floor(i / 2) * 22;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(lx + 7, ly, 6, 0, Math.PI * 2); ctx.fill();
    label(ctx, text, lx + 20, ly, 13.5, PALETTE.cream);
  });
  y += 54;

  label(ctx, 'CAMPAIGN — 20 MAZES', px, y, 13, PALETTE.mint, 'left', 900);
  y += 20;
  for (let i = 0; i < MAZES.length; i += 1) {
    const cx = px + 12 + (i % 10) * ((pw - 16) / 9);
    const cy = y + Math.floor(i / 10) * 26;
    const done = run.mode === MODE_CAMPAIGN && i < run.level;
    const current = i === run.level;
    ctx.fillStyle = current ? PALETTE.coral : done ? '#2ee6a8' : 'rgba(255,247,230,0.22)';
    ctx.beginPath(); ctx.arc(cx, cy, current ? 10.5 : 8.5, 0, Math.PI * 2); ctx.fill();
    label(ctx, `${i + 1}`, cx, cy + 0.5, 10.5, current || done ? PALETTE.ink : PALETTE.cream, 'center', 900);
    buttons.push({ id: `level:${i}`, x: cx - 12, y: cy - 12, w: 24, h: 24 });
  }
}

function drawBottomBar(ctx, run, buttons) {
  const y = VIEW.height - BOTTOM_BAR;
  panel(ctx, 0, y, VIEW.width, BOTTOM_BAR);
  label(ctx, 'WASD / CLICK — RUN', 66, y + 18, 13, PALETTE.cream, 'left', 900);
  label(ctx, 'SHIFT — DASH', 66, y + 39, 13, PALETTE.mint, 'left', 900);
  // Dash stamina
  label(ctx, 'DASH', 252, y + 16, 12, PALETTE.mint, 'left', 900);
  ctx.fillStyle = 'rgba(255,247,230,0.22)';
  roundRect(ctx, 252, y + 28, 150, 12, 6); ctx.fill();
  ctx.fillStyle = run.player.stamina > 0.25 ? '#7fd8be' : '#ffb703';
  roundRect(ctx, 252, y + 28, 150 * run.player.stamina, 12, 6); ctx.fill();
  // Pulse cooldown
  const ready = run.pulseCooldown <= 0;
  label(ctx, ready ? 'E — PULSE READY!' : `E — PULSE ${Math.ceil(run.pulseCooldown)}s`, 432, y + 16, 13,
    ready ? PALETTE.sky : PALETTE.mint, 'left', 900);
  ctx.fillStyle = 'rgba(255,247,230,0.22)';
  roundRect(ctx, 432, y + 28, 150, 12, 6); ctx.fill();
  ctx.fillStyle = PALETTE.sky;
  roundRect(ctx, 432, y + 28, 150 * (1 - run.pulseCooldown / 11), 12, 6); ctx.fill();
  label(ctx, 'slows the guardian', 596, y + 34, 12, PALETTE.mint);

  const defs = [
    ['pause', run.screen === 'paused' ? '▶ RESUME' : '❚❚ PAUSE'],
    ['restart', '↻ RESTART'],
    ['daily', '☀ DAILY'],
    ['endless', '∞ ENDLESS'],
    ['help', '? HELP'],
  ];
  let bx = 716;
  for (const [id, text] of defs) {
    ctx.font = '900 14px system-ui, sans-serif';
    const bw = ctx.measureText(text).width + 30;
    ctx.fillStyle = 'rgba(255,247,230,0.12)';
    roundRect(ctx, bx, y + 10, bw, 36, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(244,185,66,0.65)';
    ctx.lineWidth = 1.6;
    roundRect(ctx, bx, y + 10, bw, 36, 9); ctx.stroke();
    label(ctx, text, bx + bw / 2, y + 29, 14, PALETTE.cream, 'center', 900);
    buttons.push({ id, x: bx, y: y + 10, w: bw, h: 36 });
    bx += bw + 10;
  }
}

function drawOverlay(ctx, run, buttons) {
  if (run.screen === 'play') return;
  ctx.fillStyle = 'rgba(15,47,43,0.66)';
  ctx.fillRect(STAGE.x, STAGE.y, STAGE.width, STAGE.height);
  const cx = STAGE.x + STAGE.width / 2;
  const cy = STAGE.y + STAGE.height / 2;
  const w = 560; const h = run.screen === 'help' ? 430 : 330;
  ctx.fillStyle = PALETTE.parchment;
  roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 18); ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 4;
  roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 18); ctx.stroke();
  const title = {
    paused: 'PAUSED', cleared: `MAZE ${run.level + 1} CLEARED!`, over: 'CAUGHT FOR GOOD',
    won: 'DAWN DOOR KEEP FALLS!', help: 'HOW TO OUTRUN THE GUARDIAN',
  }[run.screen];
  label(ctx, title, cx, cy - h / 2 + 46, 30, PALETTE.ink, 'center', 900);
  const lines = [];
  if (run.screen === 'cleared' || run.screen === 'won') {
    const b = run.clearBreakdown ?? { parBonus: 0, heartBonus: 0, inkBonus: 0 };
    lines.push(
      `Time ${formatTime(run.time)} vs par ${formatTime(run.spec.parSeconds)} — par bonus +${b.parBonus}`,
      `Hearts kept ${run.hearts}/3 — bonus +${b.heartBonus} · Map ${exploredPercent(run)}% inked — bonus +${b.inkBonus}`,
      `Steps ${run.steps} · Best combo ×${run.bestCombo} · Maze score ${run.score.toLocaleString('en-US')}`,
      `Campaign total ${run.totalScore.toLocaleString('en-US')} · Best ${run.bestScore.toLocaleString('en-US')}`,
      run.screen === 'won' ? 'All 20 mazes cleared. The guardian bows to you.' : `Next: Maze ${run.level + 2} — ${MAZES[Math.min(19, run.level + 1)].name}`,
    );
  } else if (run.screen === 'over') {
    lines.push(
      `The guardian kept ${CORES_PER_MAZE - run.coresTaken} of its 12 cores in ${run.spec.name}.`,
      `Score ${run.score.toLocaleString('en-US')} · Steps ${run.steps} · Map ${exploredPercent(run)}% inked`,
      'Tip: dash through its telegraphed path, pulse (E) when it corners you,',
      'and chain cores within 8 seconds for combo points.',
    );
  } else if (run.screen === 'help') {
    lines.push(
      'Collect all 12 golden cores, then escape through the Dawn Door.',
      'The guardian hunts by the shortest path — watch its red telegraph dots.',
      'At 9 cores it enrages and speeds up. A catch costs a heart and 150 points.',
      '',
      'WASD / arrows — run        Click a corridor — pathfind there',
      'Shift / Space — dash (stamina)    E / right-click — pulse slows guardian',
      'P — pause    R — restart maze    H — this help    Enter — continue',
      '',
      '20 campaign mazes, a daily seeded maze, and endless mode below.',
      'Chain cores within 8s for combo ×2…×8. Ink the map for bonus points.',
    );
  } else {
    lines.push('The guardian waits. So do the cores.', `Maze ${run.level + 1}/20 · Cores ${run.coresTaken}/12 · ${formatTime(run.time)}`);
  }
  lines.forEach((text, i) => label(ctx, text, cx, cy - h / 2 + 96 + i * 27, 16.5, PALETTE.inkSoft, 'center', 700));
  const action = { paused: ['pause', '▶ RESUME'], cleared: ['next', '▶ NEXT MAZE'], over: ['restart', '↻ TRY AGAIN'], won: ['restart', '↻ PLAY AGAIN'], help: ['help', '✕ CLOSE'] }[run.screen];
  const bw = 230; const bh = 48;
  const bx = cx - bw / 2; const by = cy + h / 2 - bh - 26;
  ctx.fillStyle = PALETTE.coral;
  roundRect(ctx, bx, by, bw, bh, 12); ctx.fill();
  label(ctx, action[1], cx, by + bh / 2 + 1, 19, PALETTE.cream, 'center', 900);
  buttons.push({ id: action[0], x: bx, y: by, w: bw, h: bh });
}

export function drawHud(ctx, run) {
  const buttons = [];
  drawTopBar(ctx, run);
  drawLeftRail(ctx, run);
  drawRightPanel(ctx, run, buttons);
  drawBottomBar(ctx, run, buttons);
  drawOverlay(ctx, run, buttons);
  return buttons;
}
