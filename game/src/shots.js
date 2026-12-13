// Screenshot scenes (?shot=cover|play|door|clear): each one plays the real rules
// forward with a pathfinding autopilot — nearest core first, and when the guardian
// closes in it picks the reachable cell that maximises guardian distance, dashes
// on straights and pulses when cornered — so every frame is a moment a real run
// passes through, identical for the same seed.
import { distanceField, findPath, isFloor } from './maze.js';
import { exitOpen, firePulse, updateRun } from './world.js';

function nearestCorePath(run) {
  let best = null;
  for (const core of run.cores) {
    if (core.taken) continue;
    const path = findPath(run.maze, Math.floor(run.player.x), Math.floor(run.player.y), core.x, core.y);
    if (path.length && (!best || path.length < best.length)) best = path;
  }
  return best;
}

// Best escape cell within a short BFS radius: far from the guardian, cheap to reach,
// and not a dead end (degree >= 2 where possible).
function escapeWaypoint(run) {
  const px = Math.floor(run.player.x);
  const py = Math.floor(run.player.y);
  const fromPlayer = distanceField(run.maze, px, py);
  const fromGuardian = distanceField(run.maze, Math.floor(run.guardian.x), Math.floor(run.guardian.y));
  let best = null;
  let bestScore = -Infinity;
  for (let y = 1; y < run.maze.rows - 1; y += 1) {
    for (let x = 1; x < run.maze.cols - 1; x += 1) {
      if (!isFloor(run.maze, x, y)) continue;
      const travel = fromPlayer[y * run.maze.cols + x];
      if (travel < 2 || travel > 7) continue;
      const guardianDist = fromGuardian[y * run.maze.cols + x];
      let degree = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isFloor(run.maze, x + dx, y + dy)) degree += 1;
      const score = guardianDist * 1.6 - travel + (degree >= 3 ? 3 : degree === 1 ? -6 : 0);
      if (score > bestScore) { bestScore = score; best = [x, y]; }
    }
  }
  if (!best) return null;
  const path = findPath(run.maze, px, py, best[0], best[1]);
  return path[Math.min(1, path.length - 1)] ?? null;
}

function autopilotInput(run, scene) {
  // Cover crisis beat: at 8/12 cores the runner heads for the Dawn Door instead
  // of collecting more, so the guardian closes to 3-4 steps at exactly 8/12.
  const coverCrisis = scene === 'cover' && run.coresTaken >= 8;
  const targetPath = exitOpen(run) || coverCrisis
    ? findPath(run.maze, Math.floor(run.player.x), Math.floor(run.player.y), run.exit.x, run.exit.y)
    : nearestCorePath(run);
  if (!targetPath?.length) return { x: 0, y: 0, dash: false };
  const guardianDistance = Math.hypot(run.player.x - run.guardian.x, run.player.y - run.guardian.y);
  let waypoint = targetPath[Math.min(1, targetPath.length - 1)];
  let dash = guardianDistance < 5;
  if (!coverCrisis && run.guardian.stepsAway <= 5 && run.guardian.stun <= 0) {
    if (run.guardian.stepsAway <= 3 && run.pulseCooldown <= 0) firePulse(run);
    const escape = escapeWaypoint(run);
    if (escape) { waypoint = escape; dash = true; }
  }
  const dx = waypoint[0] + 0.5 - run.player.x;
  const dy = waypoint[1] + 0.5 - run.player.y;
  return { x: dx, y: dy, dash };
}

export function playShotScene(run, scene) {
  const step = 1 / 60;
  const limits = { cover: 150, play: 240, door: 420, clear: 900 };
  const coreTargets = { cover: 8, play: 10, door: 12, clear: 12 };
  let guard = 0;
  while (guard < (limits[scene] ?? 150) * 60) {
    guard += 1;
    updateRun(run, autopilotInput(run, scene), step);
    run.events.length = 0;
    if (run.screen !== 'play') break;
    if (scene === 'cover' && run.coresTaken >= coreTargets.cover
      && run.guardian.stepsAway >= 3 && run.guardian.stepsAway <= 4
      && run.player.x >= 4 && run.player.x <= run.maze.cols - 5
      && run.player.y >= 3 && run.player.y <= run.maze.rows - 4) break;
    if (scene === 'play' && run.coresTaken >= coreTargets.play) break;
    if (scene === 'door' && exitOpen(run)) {
      for (let i = 0; i < 60 * 3 && run.screen === 'play'; i += 1) {
        updateRun(run, autopilotInput(run, scene), step);
        run.events.length = 0;
      }
      break;
    }
  }
  run.floaters.length = 0;
  run.particles.length = 0;
  return run;
}
