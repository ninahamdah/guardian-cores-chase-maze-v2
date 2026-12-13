// Guardian Cores Chase — layout, palette, campaign table and tuning in one place.
// The whole game is drawn on one 1280x720 canvas: top HUD bar, left rail, the maze
// stage, a right map/objective panel and a bottom tools bar, so frame 1 already
// shows the full run: timer, cores, map inked %, guardian distance and the exit.

export const VIEW = { width: 1280, height: 720 };
export const TOP_BAR = 66;
export const BOTTOM_BAR = 56;
export const LEFT_RAIL = 54;
export const RIGHT_PANEL = 272;
export const STAGE = {
  x: LEFT_RAIL,
  y: TOP_BAR,
  width: VIEW.width - LEFT_RAIL - RIGHT_PANEL,
  height: VIEW.height - TOP_BAR - BOTTOM_BAR,
};

export const CORES_PER_MAZE = 12;
export const MAZE_COUNT = 20;

// Bright parchment + deep teal walls + coral guardian: the opposite of the dark
// lantern herd, and the golden Dawn Door stays findable at thumbnail size.
export const PALETTE = {
  ink: '#173f3a',
  inkSoft: '#2b5a52',
  parchment: '#f6ead2',
  parchmentDark: '#ecd9b4',
  floorA: '#f3e3c2',
  floorB: '#e9d3a8',
  wallTop: '#2e7d74',
  wallFace: '#1d5c55',
  wallEdge: '#123f3a',
  gold: '#f4b942',
  goldBright: '#ffd97a',
  coral: '#e4572e',
  coralDark: '#b83a1c',
  plum: '#4a2545',
  plumDark: '#33182f',
  cream: '#fff7e6',
  mint: '#7fd8be',
  sky: '#8ecae6',
  danger: '#d7263d',
};

// Twenty named mazes. Size, guardian speed and par time all climb; braid (extra
// loops carved into the maze) grows too, so late mazes are chase arenas, not corridors.
export const MAZES = [
  'Gatehouse Yard', 'Sunken Steps', 'Tidepool Turns', 'Copper Court', 'Thorn Arcade',
  'Ember Vault', 'Clockwork Hollow', 'Saltmarsh Maze', 'Banner Hall', 'Ironwood Ring',
  'Mirror Gallery', 'Floodgate Deep', 'Ashen Cloister', 'Serpent Stair', 'Storm Bastion',
  'Gilded Warren', 'Night Market', 'Obsidian Spiral', 'Throne of Teeth', 'Dawn Door Keep',
].map((name, i) => ({
  name,
  cols: 23 + Math.min(12, Math.floor(i / 2) * 2),
  rows: 15 + Math.min(6, Math.floor(i / 3) * 2),
  braid: 0.06 + i * 0.012,
  guardianSpeed: 2.45 + i * 0.062,
  parSeconds: 95 + i * 7,
}));

export const TUNING = {
  playerSpeed: 4.35, // cells per second
  dashMultiplier: 1.85,
  dashDrain: 0.55, // stamina per second while dashing
  dashRegen: 0.30,
  guardianReplanSeconds: 0.22,
  enrageAtCores: 9,
  enrageMultiplier: 1.16,
  pulseCooldownSeconds: 11,
  pulseSlowSeconds: 3.2,
  pulseSlowFactor: 0.55,
  comboWindowSeconds: 8,
  catchStunSeconds: 2.4,
  invulnerableSeconds: 2.2,
  hearts: 3,
};
