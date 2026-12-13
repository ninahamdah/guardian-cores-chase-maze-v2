// The run itself: player, guardian pursuit, cores, combo, dash, pulse, explored
// map ink, scoring and level flow for campaign (20 mazes), daily and endless modes.
import { CORES_PER_MAZE, MAZES, TUNING } from './config.js';
import { distanceField, findPath, floorCells, generateMaze, isFloor, placeActors } from './maze.js';
import { seedFromString } from './random.js';

export const MODE_CAMPAIGN = 'campaign';
export const MODE_DAILY = 'daily';
export const MODE_ENDLESS = 'endless';

export function dailySeed(date = new Date()) {
  return seedFromString(`guardian-cores-${date.toISOString().slice(0, 10)}`);
}

export function createRun({ mode = MODE_CAMPAIGN, level = 0, seed = 1 } = {}) {
  const run = {
    mode,
    level,
    seed,
    totalScore: 0,
    bestScore: Number(globalThis.localStorage?.getItem('guardian-cores-best') ?? 0) || 0,
    cleared: 0,
    screen: 'play', // play | paused | cleared | over | won | help
    banner: '',
    bannerUntil: 0,
    clock: 0,
    events: [],
  };
  loadMaze(run, level, seed);
  return run;
}

export function mazeSeed(run, level) {
  if (run.mode === MODE_DAILY) return run.seed + level * 7919;
  if (run.mode === MODE_ENDLESS) return run.seed + level * 104729;
  return 20261213 + level * 31337;
}

export function loadMaze(run, level, seed = mazeSeed(run, level)) {
  const spec = MAZES[Math.min(level, MAZES.length - 1)];
  const maze = generateMaze(spec, seed);
  const placed = placeActors(maze, CORES_PER_MAZE, seed);
  run.level = level;
  run.spec = spec;
  run.maze = maze;
  run.exit = { x: placed.exit[0], y: placed.exit[1] };
  run.cores = placed.cores.map(([x, y], i) => ({ x, y, taken: false, phase: i * 0.7 }));
  run.player = {
    x: placed.start[0] + 0.5, y: placed.start[1] + 0.5,
    faceX: 1, faceY: 0, moving: false, dashing: false,
    stamina: 1, invulnerable: 0, trail: [],
  };
  run.guardian = {
    x: placed.guardian[0] + 0.5, y: placed.guardian[1] + 0.5,
    path: [], replan: 0, stun: 0, slowed: 0, faceX: -1, stepsAway: 99,
  };
  run.hearts = TUNING.hearts;
  run.coresTaken = 0;
  run.combo = 0;
  run.comboTimer = 0;
  run.bestCombo = 0;
  run.steps = 0;
  run.lastCell = `${placed.start[0]},${placed.start[1]}`;
  run.time = 0;
  run.score = 0;
  run.pulseCooldown = 0;
  run.pulseWave = null;
  run.clickPath = [];
  run.clickTarget = null;
  run.particles = [];
  run.floaters = [];
  run.explored = new Set();
  run.floorTotal = floorCells(maze).length;
  markExplored(run);
  run.banner = `MAZE ${level + 1} — ${spec.name.toUpperCase()}: GRAB ${CORES_PER_MAZE} CORES!`;
  run.bannerUntil = run.clock + 3.2;
  run.screen = 'play';
  return run;
}

function markExplored(run) {
  const px = Math.floor(run.player.x);
  const py = Math.floor(run.player.y);
  for (let y = py - 2; y <= py + 2; y += 1) {
    for (let x = px - 2; x <= px + 2; x += 1) {
      if (isFloor(run.maze, x, y) && Math.abs(x - px) + Math.abs(y - py) <= 3) run.explored.add(`${x},${y}`);
    }
  }
}

export function exploredPercent(run) {
  return Math.min(100, Math.round((run.explored.size / run.floorTotal) * 100));
}

export function exitOpen(run) {
  return run.coresTaken >= CORES_PER_MAZE;
}

function burst(run, x, y, color, count = 14) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + run.clock;
    run.particles.push({
      x, y, vx: Math.cos(angle) * (1.4 + (i % 3) * 0.7), vy: Math.sin(angle) * (1.4 + (i % 3) * 0.7),
      life: 0.55, maxLife: 0.55, color, size: 0.07 + (i % 3) * 0.03,
    });
  }
}

function floater(run, x, y, text, color) {
  run.floaters.push({ x, y, text, color, life: 1.15 });
}

function collides(run, x, y, radius) {
  const minX = Math.floor(x - radius); const maxX = Math.floor(x + radius);
  const minY = Math.floor(y - radius); const maxY = Math.floor(y + radius);
  for (let cy = minY; cy <= maxY; cy += 1) {
    for (let cx = minX; cx <= maxX; cx += 1) {
      if (isFloor(run.maze, cx, cy)) continue;
      const nearX = Math.max(cx, Math.min(x, cx + 1));
      const nearY = Math.max(cy, Math.min(y, cy + 1));
      if ((x - nearX) ** 2 + (y - nearY) ** 2 < radius * radius) return true;
    }
  }
  return false;
}

function moveActor(run, actor, dx, dy, radius) {
  if (!collides(run, actor.x + dx, actor.y, radius)) actor.x += dx;
  if (!collides(run, actor.x, actor.y + dy, radius)) actor.y += dy;
}

export function setClickTarget(run, cellX, cellY) {
  if (!isFloor(run.maze, cellX, cellY)) return false;
  const path = findPath(run.maze, Math.floor(run.player.x), Math.floor(run.player.y), cellX, cellY);
  run.clickPath = path;
  run.clickTarget = { x: cellX, y: cellY };
  return path.length > 0;
}

export function firePulse(run) {
  if (run.pulseCooldown > 0 || run.screen !== 'play') return false;
  run.pulseCooldown = TUNING.pulseCooldownSeconds;
  run.guardian.slowed = TUNING.pulseSlowSeconds;
  run.pulseWave = { x: run.player.x, y: run.player.y, radius: 0.4, life: 0.8 };
  run.events.push('pulse');
  floater(run, run.player.x, run.player.y - 0.8, 'PULSE! GUARDIAN SLOWED', '#8ecae6');
  return true;
}

function collectCore(run, core) {
  core.taken = true;
  run.coresTaken += 1;
  run.combo = run.comboTimer > 0 ? run.combo + 1 : 1;
  run.bestCombo = Math.max(run.bestCombo, run.combo);
  run.comboTimer = TUNING.comboWindowSeconds;
  const points = 250 + (run.combo - 1) * 75;
  run.score += points;
  burst(run, core.x + 0.5, core.y + 0.5, '#ffd97a', 16);
  floater(run, core.x + 0.5, core.y, `+${points} CORE ${run.coresTaken}/${CORES_PER_MAZE}`, '#b83a1c');
  run.events.push('core');
  if (run.coresTaken === TUNING.enrageAtCores) {
    run.banner = 'THE GUARDIAN IS ENRAGED — IT SMELLS THE LAST CORES!';
    run.bannerUntil = run.clock + 2.6;
    run.events.push('enrage');
  }
  if (exitOpen(run)) {
    run.banner = 'ALL 12 CORES! THE DAWN DOOR IS OPEN — RUN!';
    run.bannerUntil = run.clock + 3.2;
    run.events.push('door');
  }
}

function caught(run) {
  run.hearts -= 1;
  run.combo = 0;
  run.comboTimer = 0;
  run.score = Math.max(0, run.score - 150);
  run.player.invulnerable = TUNING.invulnerableSeconds;
  run.guardian.stun = TUNING.catchStunSeconds;
  run.guardian.path = [];
  burst(run, run.player.x, run.player.y, '#d7263d', 22);
  floater(run, run.player.x, run.player.y - 0.9, 'CAUGHT! -150', '#d7263d');
  run.events.push('caught');
  if (run.hearts <= 0) {
    run.screen = 'over';
    run.banner = 'THE GUARDIAN KEEPS ITS CORES';
    run.bannerUntil = run.clock + 99;
  } else {
    run.banner = `CAUGHT! ${run.hearts} ${run.hearts === 1 ? 'HEART' : 'HEARTS'} LEFT — IT IS STUNNED, RUN!`;
    run.bannerUntil = run.clock + 2.4;
  }
}

function clearMaze(run) {
  const parBonus = Math.max(0, Math.round((run.spec.parSeconds - run.time) * 10));
  const heartBonus = run.hearts * 200;
  const inkBonus = exploredPercent(run) * 2;
  run.clearBreakdown = { parBonus, heartBonus, inkBonus };
  run.score += parBonus + heartBonus + inkBonus;
  run.totalScore += run.score;
  run.cleared += 1;
  if (run.totalScore > run.bestScore) {
    run.bestScore = run.totalScore;
    globalThis.localStorage?.setItem('guardian-cores-best', String(run.bestScore));
  }
  burst(run, run.exit.x + 0.5, run.exit.y + 0.5, '#7fd8be', 30);
  run.events.push('clear');
  run.screen = run.mode === MODE_CAMPAIGN && run.level >= MAZES.length - 1 ? 'won' : 'cleared';
}

export function nextMaze(run) {
  loadMaze(run, run.level + 1);
}

export function updateRun(run, input, dt) {
  run.clock += dt;
  run.particles = run.particles.filter((p) => {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92;
    return p.life > 0;
  });
  run.floaters = run.floaters.filter((f) => { f.life -= dt; f.y -= dt * 0.55; return f.life > 0; });
  if (run.pulseWave) {
    run.pulseWave.radius += dt * 9;
    run.pulseWave.life -= dt;
    if (run.pulseWave.life <= 0) run.pulseWave = null;
  }
  if (run.screen !== 'play') return;
  run.time += dt;
  run.pulseCooldown = Math.max(0, run.pulseCooldown - dt);
  run.player.invulnerable = Math.max(0, run.player.invulnerable - dt);
  if (run.comboTimer > 0) {
    run.comboTimer -= dt;
    if (run.comboTimer <= 0) run.combo = 0;
  }

  // --- player movement: keyboard vector wins, else follow the click path ---
  let vx = input.x; let vy = input.y;
  if (vx !== 0 || vy !== 0) {
    run.clickPath = [];
    run.clickTarget = null;
  } else if (run.clickPath.length) {
    const [cx, cy] = run.clickPath[0];
    const dx = cx + 0.5 - run.player.x;
    const dy = cy + 0.5 - run.player.y;
    if (Math.hypot(dx, dy) < 0.09) run.clickPath.shift();
    else { vx = dx; vy = dy; }
    if (!run.clickPath.length) run.clickTarget = null;
  }
  const magnitude = Math.hypot(vx, vy);
  run.player.moving = magnitude > 0.01;
  const wantsDash = input.dash && run.player.moving && run.player.stamina > 0.02;
  run.player.dashing = wantsDash;
  if (wantsDash) run.player.stamina = Math.max(0, run.player.stamina - TUNING.dashDrain * dt);
  else run.player.stamina = Math.min(1, run.player.stamina + TUNING.dashRegen * dt);
  if (run.player.moving) {
    const speed = TUNING.playerSpeed * (wantsDash ? TUNING.dashMultiplier : 1);
    const stepX = (vx / magnitude) * speed * dt;
    const stepY = (vy / magnitude) * speed * dt;
    run.player.faceX = vx / magnitude;
    run.player.faceY = vy / magnitude;
    moveActor(run, run.player, stepX, stepY, 0.30);
    run.player.trail.push({ x: run.player.x, y: run.player.y, life: wantsDash ? 0.34 : 0.18 });
    if (run.player.trail.length > 26) run.player.trail.shift();
  }
  run.player.trail = run.player.trail.filter((t) => { t.life -= dt; return t.life > 0; });

  const cellKey = `${Math.floor(run.player.x)},${Math.floor(run.player.y)}`;
  if (cellKey !== run.lastCell) { run.steps += 1; run.lastCell = cellKey; }
  markExplored(run);

  for (const core of run.cores) {
    if (!core.taken && Math.hypot(run.player.x - (core.x + 0.5), run.player.y - (core.y + 0.5)) < 0.52) {
      collectCore(run, core);
    }
  }
  if (exitOpen(run) && Math.floor(run.player.x) === run.exit.x && Math.floor(run.player.y) === run.exit.y) {
    clearMaze(run);
    return;
  }

  // --- guardian pursuit: BFS/A* replan, enrage, pulse slow, stun ---
  const guardian = run.guardian;
  guardian.stun = Math.max(0, guardian.stun - dt);
  guardian.slowed = Math.max(0, guardian.slowed - dt);
  guardian.replan -= dt;
  if (guardian.replan <= 0) {
    guardian.replan = TUNING.guardianReplanSeconds;
    guardian.path = findPath(
      run.maze,
      Math.floor(guardian.x), Math.floor(guardian.y),
      Math.floor(run.player.x), Math.floor(run.player.y),
    );
    const field = distanceField(run.maze, Math.floor(run.player.x), Math.floor(run.player.y));
    const d = field[Math.floor(guardian.y) * run.maze.cols + Math.floor(guardian.x)];
    guardian.stepsAway = d < 0 ? 99 : d;
  }
  if (guardian.stun <= 0 && guardian.path.length) {
    let speed = run.spec.guardianSpeed;
    if (run.coresTaken >= TUNING.enrageAtCores) speed *= TUNING.enrageMultiplier;
    if (guardian.slowed > 0) speed *= TUNING.pulseSlowFactor;
    let remaining = speed * dt;
    while (remaining > 0 && guardian.path.length) {
      const [cx, cy] = guardian.path[0];
      const dx = cx + 0.5 - guardian.x;
      const dy = cy + 0.5 - guardian.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 0.05) { guardian.path.shift(); continue; }
      const step = Math.min(remaining, distance);
      guardian.x += (dx / distance) * step;
      guardian.y += (dy / distance) * step;
      guardian.faceX = dx / distance;
      remaining -= step;
      if (step >= distance) guardian.path.shift();
    }
  }
  if (run.player.invulnerable <= 0
    && Math.hypot(run.player.x - guardian.x, run.player.y - guardian.y) < 0.58) {
    caught(run);
  }
}
