// Maze generation and pathfinding: recursive-backtracker carving, braiding for
// chase loops, greedy far-apart core placement, BFS distance fields and A* routes
// for the guardian, click-to-move and the screenshot autopilot.
import { makeRandom, shuffle } from './random.js';

export const WALL = 1;
export const FLOOR = 0;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function generateMaze({ cols, rows, braid }, seed) {
  const random = makeRandom(seed);
  const grid = new Uint8Array(cols * rows).fill(WALL);
  const at = (x, y) => y * cols + x;
  const stack = [[1, 1]];
  grid[at(1, 1)] = FLOOR;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const options = DIRS
      .map(([dx, dy]) => [x + dx * 2, y + dy * 2, x + dx, y + dy])
      .filter(([nx, ny]) => nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && grid[at(nx, ny)] === WALL);
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny, wx, wy] = options[Math.floor(random() * options.length)];
    grid[at(wx, wy)] = FLOOR;
    grid[at(nx, ny)] = FLOOR;
    stack.push([nx, ny]);
  }
  // Braid: knock through some dead walls so the chase has escape loops.
  const knockable = [];
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (grid[at(x, y)] !== WALL) continue;
      const horizontal = grid[at(x - 1, y)] === FLOOR && grid[at(x + 1, y)] === FLOOR;
      const vertical = grid[at(x, y - 1)] === FLOOR && grid[at(x, y + 1)] === FLOOR;
      if (horizontal !== vertical) knockable.push([x, y]);
    }
  }
  shuffle(knockable, random);
  const knockCount = Math.floor(knockable.length * braid);
  for (let i = 0; i < knockCount; i += 1) grid[at(knockable[i][0], knockable[i][1])] = FLOOR;
  return { cols, rows, grid, seed };
}

export function isFloor(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows && maze.grid[y * maze.cols + x] === FLOOR;
}

export function floorCells(maze) {
  const cells = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) if (isFloor(maze, x, y)) cells.push([x, y]);
  }
  return cells;
}

// BFS distance (in steps) from one cell to every reachable floor cell.
export function distanceField(maze, startX, startY) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [[startX, startY]];
  dist[startY * maze.cols + startX] = 0;
  for (let head = 0; head < queue.length; head += 1) {
    const [x, y] = queue[head];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx; const ny = y + dy;
      if (!isFloor(maze, nx, ny) || dist[ny * maze.cols + nx] !== -1) continue;
      dist[ny * maze.cols + nx] = dist[y * maze.cols + x] + 1;
      queue.push([nx, ny]);
    }
  }
  return dist;
}

// A* route as a list of cells from start (exclusive) to goal (inclusive).
export function findPath(maze, startX, startY, goalX, goalY) {
  if (!isFloor(maze, goalX, goalY)) return [];
  const key = (x, y) => y * maze.cols + x;
  const cameFrom = new Map();
  const cost = new Map([[key(startX, startY), 0]]);
  const open = [[Math.abs(goalX - startX) + Math.abs(goalY - startY), startX, startY]];
  while (open.length) {
    let bestIndex = 0;
    for (let i = 1; i < open.length; i += 1) if (open[i][0] < open[bestIndex][0]) bestIndex = i;
    const [, x, y] = open.splice(bestIndex, 1)[0];
    if (x === goalX && y === goalY) {
      const path = [];
      let node = [x, y];
      while (!(node[0] === startX && node[1] === startY)) {
        path.push(node);
        node = cameFrom.get(key(node[0], node[1]));
      }
      return path.reverse();
    }
    for (const [dx, dy] of DIRS) {
      const nx = x + dx; const ny = y + dy;
      if (!isFloor(maze, nx, ny)) continue;
      const nextCost = cost.get(key(x, y)) + 1;
      if (nextCost >= (cost.get(key(nx, ny)) ?? Infinity)) continue;
      cost.set(key(nx, ny), nextCost);
      cameFrom.set(key(nx, ny), [x, y]);
      open.push([nextCost + Math.abs(goalX - nx) + Math.abs(goalY - ny), nx, ny]);
    }
  }
  return [];
}

// Place the Dawn Door on the farthest cell from the start, the guardian on a far
// cell of its own, and 12 cores spread greedily far from start, door and each other,
// so collecting them all is a real route-planning problem under pursuit.
export function placeActors(maze, coreCount, seed) {
  const random = makeRandom(seed ^ 0x9e3779b9);
  const start = [1, 1];
  const fromStart = distanceField(maze, start[0], start[1]);
  const cells = floorCells(maze).filter(([x, y]) => fromStart[y * maze.cols + x] > 6);
  let exit = cells[0];
  for (const cell of cells) {
    if (fromStart[cell[1] * maze.cols + cell[0]] > fromStart[exit[1] * maze.cols + exit[0]]) exit = cell;
  }
  const anchors = [start, exit];
  const cores = [];
  const pool = shuffle(cells.filter(([x, y]) => !(x === exit[0] && y === exit[1])), random);
  while (cores.length < coreCount && pool.length) {
    let best = null; let bestScore = -1;
    for (const cell of pool) {
      let nearest = Infinity;
      for (const [ax, ay] of anchors) nearest = Math.min(nearest, Math.abs(cell[0] - ax) + Math.abs(cell[1] - ay));
      const score = nearest + random() * 2.5;
      if (score > bestScore) { bestScore = score; best = cell; }
    }
    cores.push(best);
    anchors.push(best);
    pool.splice(pool.indexOf(best), 1);
  }
  let guardian = exit;
  let guardianScore = -1;
  for (const cell of cells) {
    const score = Math.abs(cell[0] - start[0]) + Math.abs(cell[1] - start[1])
      + Math.abs(cell[0] - exit[0]) + Math.abs(cell[1] - exit[1]);
    if (score > guardianScore && !cores.some(([x, y]) => x === cell[0] && y === cell[1])) {
      guardianScore = score; guardian = cell;
    }
  }
  return { start, exit, cores, guardian };
}
