// Stage rendering: parchment floor, raised teal wall blocks with torches, the
// golden Dawn Door, glowing cores, the hooded runner and the horned guardian,
// plus trails, particles, floaters and the danger vignette. Frame 1 is live play.
import { CORES_PER_MAZE, PALETTE, STAGE } from './config.js';
import { isFloor } from './maze.js';
import { exitOpen } from './world.js';

export function mazeGeometry(run) {
  const cell = Math.min(STAGE.width / run.maze.cols, STAGE.height / run.maze.rows);
  return {
    cell,
    ox: STAGE.x + (STAGE.width - cell * run.maze.cols) / 2,
    oy: STAGE.y + (STAGE.height - cell * run.maze.rows) / 2,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundRect };

function decorHash(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 974634211) >>> 0;
  h = Math.imul(h ^ (h >> 13), 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function drawFloorAndWalls(ctx, run, geo) {
  const { cell, ox, oy } = geo;
  ctx.fillStyle = PALETTE.parchmentDark;
  ctx.fillRect(STAGE.x, STAGE.y, STAGE.width, STAGE.height);
  for (let y = 0; y < run.maze.rows; y += 1) {
    for (let x = 0; x < run.maze.cols; x += 1) {
      const px = ox + x * cell;
      const py = oy + y * cell;
      if (isFloor(run.maze, x, y)) {
        ctx.fillStyle = (x + y) % 2 ? PALETTE.floorA : PALETTE.floorB;
        ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
        const seen = run.explored.has(`${x},${y}`);
        if (seen) {
          ctx.fillStyle = 'rgba(46,125,116,0.16)';
          ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
        }
        const r = decorHash(x, y, run.maze.seed);
        if (r > 0.93) { // floor crack / pebbles
          ctx.strokeStyle = 'rgba(23,63,58,0.35)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(px + cell * 0.2, py + cell * 0.75);
          ctx.lineTo(px + cell * 0.45, py + cell * 0.5);
          ctx.lineTo(px + cell * 0.72, py + cell * 0.62);
          ctx.stroke();
        } else if (r < 0.045) { // tuft of grass in a corner
          ctx.strokeStyle = '#4d9078';
          ctx.lineWidth = 2;
          for (let blade = -1; blade <= 1; blade += 1) {
            ctx.beginPath();
            ctx.moveTo(px + cell * 0.78 + blade * 3, py + cell * 0.92);
            ctx.quadraticCurveTo(px + cell * 0.78 + blade * 5, py + cell * 0.7, px + cell * 0.78 + blade * 7, py + cell * 0.58);
            ctx.stroke();
          }
        }
      }
    }
  }
  // Raised wall blocks: shadow, face, bevelled top, occasional torch or banner.
  for (let y = 0; y < run.maze.rows; y += 1) {
    for (let x = 0; x < run.maze.cols; x += 1) {
      if (isFloor(run.maze, x, y)) continue;
      const px = ox + x * cell;
      const py = oy + y * cell;
      const southOpen = isFloor(run.maze, x, y + 1);
      ctx.fillStyle = 'rgba(23,63,58,0.28)';
      ctx.fillRect(px + 2, py + cell * 0.24, cell, cell * 0.82);
      ctx.fillStyle = PALETTE.wallFace;
      ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
      const shade = decorHash(x, y, run.maze.seed ^ 0x77c1);
      ctx.fillStyle = shade > 0.66 ? '#359084' : shade > 0.33 ? PALETTE.wallTop : '#276e64';
      const topH = southOpen ? cell * 0.72 : cell * 0.9;
      ctx.fillRect(px + 1.5, py + 1.5, cell - 3, topH);
      ctx.fillStyle = 'rgba(255,247,230,0.20)';
      ctx.fillRect(px + 1.5, py + 1.5, cell - 3, 3);
      ctx.strokeStyle = 'rgba(18,63,58,0.55)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
      const r = decorHash(x, y, run.maze.seed ^ 0x51ab);
      if (southOpen && r > 0.90) drawTorch(ctx, px + cell / 2, py + cell * 0.86, cell, run.clock + x);
      else if (southOpen && r < 0.05) drawBanner(ctx, px + cell / 2, py + cell * 0.78, cell);
    }
  }
}

function drawTorch(ctx, x, y, cell, time) {
  const flicker = Math.sin(time * 11) * 0.12 + Math.sin(time * 23) * 0.06;
  const glow = ctx.createRadialGradient(x, y - cell * 0.22, 1, x, y - cell * 0.22, cell * 0.95);
  glow.addColorStop(0, 'rgba(255,190,80,0.5)');
  glow.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y - cell * 0.22, cell * 0.95, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6b4226';
  ctx.lineWidth = Math.max(2, cell * 0.09);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - cell * 0.3); ctx.stroke();
  ctx.fillStyle = '#f4842c';
  ctx.beginPath();
  ctx.ellipse(x, y - cell * (0.42 + flicker * 0.1), cell * 0.11, cell * (0.2 + flicker * 0.12), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.ellipse(x, y - cell * 0.4, cell * 0.055, cell * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBanner(ctx, x, y, cell) {
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(x - cell * 0.2, y - cell * 0.34);
  ctx.lineTo(x + cell * 0.2, y - cell * 0.34);
  ctx.lineTo(x + cell * 0.2, y + cell * 0.12);
  ctx.lineTo(x, y);
  ctx.lineTo(x - cell * 0.2, y + cell * 0.12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.goldBright;
  ctx.beginPath(); ctx.arc(x, y - cell * 0.16, cell * 0.07, 0, Math.PI * 2); ctx.fill();
}

function drawExit(ctx, run, geo) {
  const { cell, ox, oy } = geo;
  const x = ox + run.exit.x * cell;
  const y = oy + run.exit.y * cell;
  const open = exitOpen(run);
  const pulse = 0.5 + Math.sin(run.clock * 4) * 0.5;
  if (open) {
    const glow = ctx.createRadialGradient(x + cell / 2, y + cell / 2, 2, x + cell / 2, y + cell / 2, cell * 1.7);
    glow.addColorStop(0, `rgba(127,216,190,${0.55 + pulse * 0.25})`);
    glow.addColorStop(1, 'rgba(127,216,190,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x + cell / 2, y + cell / 2, cell * 1.7, 0, Math.PI * 2); ctx.fill();
  }
  // Golden arch door, taller than one cell so the goal reads at thumbnail size.
  const dw = cell * 1.22;
  const dh = cell * 1.72;
  const dx = x + cell / 2 - dw / 2;
  const dy = y + cell - dh;
  ctx.fillStyle = 'rgba(23,63,58,0.3)';
  roundRect(ctx, dx + 3, dy + 5, dw, dh, dw / 2); ctx.fill();
  ctx.fillStyle = open ? '#2e9e7b' : '#8a6d3b';
  roundRect(ctx, dx, dy, dw, dh, dw / 2); ctx.fill();
  ctx.fillStyle = open ? '#b8f1dc' : '#5d4a26';
  roundRect(ctx, dx + dw * 0.16, dy + dh * 0.14, dw * 0.68, dh * 0.86, dw * 0.34); ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = Math.max(2.5, cell * 0.09);
  roundRect(ctx, dx + 2, dy + 2, dw - 4, dh - 2, dw / 2); ctx.stroke();
  // Sun disc + rays over the arch.
  ctx.fillStyle = PALETTE.goldBright;
  ctx.beginPath(); ctx.arc(x + cell / 2, dy + dh * 0.3, cell * 0.17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = Math.max(2, cell * 0.06);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + run.clock * (open ? 0.8 : 0.1);
    ctx.beginPath();
    ctx.moveTo(x + cell / 2 + Math.cos(a) * cell * 0.22, dy + dh * 0.3 + Math.sin(a) * cell * 0.22);
    ctx.lineTo(x + cell / 2 + Math.cos(a) * cell * 0.3, dy + dh * 0.3 + Math.sin(a) * cell * 0.3);
    ctx.stroke();
  }
  if (!open) { // chains + core counter lock
    ctx.strokeStyle = '#3c3c46';
    ctx.lineWidth = Math.max(2.5, cell * 0.08);
    ctx.beginPath();
    ctx.moveTo(dx + 3, dy + dh * 0.45); ctx.lineTo(dx + dw - 3, dy + dh * 0.72);
    ctx.moveTo(dx + dw - 3, dy + dh * 0.45); ctx.lineTo(dx + 3, dy + dh * 0.72);
    ctx.stroke();
  }
  // Sign plate: DAWN DOOR / EXIT, big enough to read shrunk.
  const label = open ? 'EXIT →' : 'DAWN DOOR';
  ctx.font = `900 ${Math.max(11, cell * 0.34)}px system-ui, sans-serif`;
  const tw = ctx.measureText(label).width + 14;
  ctx.fillStyle = open ? '#177a5b' : PALETTE.ink;
  roundRect(ctx, x + cell / 2 - tw / 2, dy - cell * 0.52, tw, cell * 0.46, 6); ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  roundRect(ctx, x + cell / 2 - tw / 2, dy - cell * 0.52, tw, cell * 0.46, 6); ctx.stroke();
  ctx.fillStyle = PALETTE.cream;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + cell / 2, dy - cell * 0.52 + cell * 0.24);
  if (!open) {
    ctx.font = `800 ${Math.max(10, cell * 0.3)}px system-ui, sans-serif`;
    ctx.fillStyle = PALETTE.cream;
    ctx.strokeStyle = 'rgba(23,63,58,0.8)';
    ctx.lineWidth = 3;
    const lockText = `${run.coresTaken}/${CORES_PER_MAZE}`;
    ctx.strokeText(lockText, x + cell / 2, y + cell * 0.82);
    ctx.fillText(lockText, x + cell / 2, y + cell * 0.82);
  }
}

function drawCore(ctx, run, geo, core) {
  const { cell, ox, oy } = geo;
  const x = ox + (core.x + 0.5) * cell;
  const bob = Math.sin(run.clock * 3.4 + core.phase) * cell * 0.07;
  const y = oy + (core.y + 0.5) * cell + bob;
  const glow = ctx.createRadialGradient(x, y, 1, x, y, cell * 0.85);
  glow.addColorStop(0, 'rgba(255,200,80,0.65)');
  glow.addColorStop(1, 'rgba(255,200,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, cell * 0.85, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(23,63,58,0.25)';
  ctx.beginPath(); ctx.ellipse(x, oy + (core.y + 0.86) * cell, cell * 0.24, cell * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  // Beacon beam so remaining cores read across the whole maze
  const beam = ctx.createLinearGradient(x, y - cell * 1.5, x, y);
  beam.addColorStop(0, 'rgba(255,200,80,0)');
  beam.addColorStop(1, 'rgba(255,200,80,0.4)');
  ctx.fillStyle = beam;
  ctx.fillRect(x - cell * 0.09, y - cell * 1.5, cell * 0.18, cell * 1.5);
  ctx.strokeStyle = 'rgba(255,247,230,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, cell * 0.44, 0, Math.PI * 2); ctx.stroke();
  const r = cell * 0.36;
  const spin = Math.sin(run.clock * 2.6 + core.phase) * 0.25;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(0, -r); ctx.lineTo(r * 0.72, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.72, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.goldBright;
  ctx.beginPath();
  ctx.moveTo(0, -r); ctx.lineTo(r * 0.72, 0); ctx.lineTo(0, 0); ctx.lineTo(-r * 0.72, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(0, -r * 0.18, r * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, run, geo) {
  const { cell, ox, oy } = geo;
  const p = run.player;
  const x = ox + p.x * cell;
  const bob = p.moving ? Math.abs(Math.sin(run.clock * 13)) * cell * 0.07 : Math.sin(run.clock * 2.4) * cell * 0.02;
  const y = oy + p.y * cell - bob;
  for (const t of p.trail) {
    ctx.fillStyle = `rgba(46,125,116,${Math.max(0, t.life) * 0.9})`;
    ctx.beginPath(); ctx.arc(ox + t.x * cell, oy + t.y * cell, cell * 0.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(23,63,58,0.3)';
  ctx.beginPath(); ctx.ellipse(x, oy + p.y * cell + cell * 0.34, cell * 0.3, cell * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  if (p.invulnerable > 0 && Math.floor(run.clock * 10) % 2 === 0) ctx.globalAlpha = 0.45;
  const s = cell * 2.2; // hero reads at thumbnail size
  const flip = p.faceX < -0.15 ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  // Cloak body
  ctx.fillStyle = '#1d7a6f';
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, s * 0.38);
  ctx.quadraticCurveTo(-s * 0.42, -s * 0.05, -s * 0.2, -s * 0.3);
  ctx.quadraticCurveTo(0, -s * 0.52, s * 0.24, -s * 0.3);
  ctx.quadraticCurveTo(s * 0.4, s * 0.02, s * 0.3, s * 0.38);
  ctx.quadraticCurveTo(0, s * 0.26, -s * 0.3, s * 0.38);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#155e55';
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, s * 0.38);
  ctx.quadraticCurveTo(-s * 0.1, s * 0.1, s * 0.05, s * 0.34);
  ctx.quadraticCurveTo(-s * 0.12, s * 0.28, -s * 0.3, s * 0.38);
  ctx.fill();
  // Coral scarf streaming behind
  ctx.fillStyle = PALETTE.coral;
  const wave = Math.sin(run.clock * (p.dashing ? 18 : 9)) * s * 0.06;
  ctx.beginPath();
  ctx.moveTo(-s * 0.08, -s * 0.26);
  ctx.quadraticCurveTo(-s * 0.55, -s * 0.3 + wave, -s * (p.dashing ? 0.85 : 0.62), -s * 0.08 + wave);
  ctx.quadraticCurveTo(-s * 0.5, -s * 0.02 + wave, -s * 0.1, -s * 0.12);
  ctx.closePath(); ctx.fill();
  // Hood + face
  ctx.fillStyle = '#24907f';
  ctx.beginPath(); ctx.arc(s * 0.04, -s * 0.34, s * 0.27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(s * 0.1, -s * 0.31, s * 0.18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath(); ctx.arc(s * 0.17, -s * 0.34, s * 0.035, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = Math.max(1.6, s * 0.045);
  ctx.beginPath(); ctx.arc(s * 0.15, -s * 0.26, s * 0.07, 0.15, Math.PI * 0.75); ctx.stroke();
  // Gold core satchel with count glow
  ctx.fillStyle = '#8a5a2b';
  roundRect(ctx, s * 0.14, s * 0.02, s * 0.26, s * 0.3, s * 0.07); ctx.fill();
  ctx.fillStyle = PALETTE.goldBright;
  ctx.beginPath(); ctx.arc(s * 0.27, s * 0.16, s * 0.07, 0, Math.PI * 2); ctx.fill();
  // Boots
  ctx.fillStyle = '#5d3a1a';
  const step = p.moving ? Math.sin(run.clock * 13) * s * 0.12 : 0;
  roundRect(ctx, -s * 0.22 + step, s * 0.36, s * 0.2, s * 0.11, s * 0.05); ctx.fill();
  roundRect(ctx, s * 0.04 - step, s * 0.36, s * 0.2, s * 0.11, s * 0.05); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  // Name plate so the hero reads instantly
  ctx.font = `900 ${Math.max(14, cell * 0.5)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(23,63,58,0.85)';
  ctx.strokeText('YOU', x, y - cell * 1.28);
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('YOU', x, y - cell * 1.28);
}

function drawGuardian(ctx, run, geo) {
  const { cell, ox, oy } = geo;
  const g = run.guardian;
  const x = ox + g.x * cell;
  const enraged = run.coresTaken >= 9 && g.stun <= 0;
  const bob = Math.abs(Math.sin(run.clock * (enraged ? 11 : 8))) * cell * 0.06;
  const y = oy + g.y * cell - bob;
  ctx.fillStyle = 'rgba(23,63,58,0.35)';
  ctx.beginPath(); ctx.ellipse(x, oy + g.y * cell + cell * 0.42, cell * 0.46, cell * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  const s = cell * 2.8; // deliberately bigger than the hero, thumbnail-readable
  const flip = g.faceX < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  if (g.stun > 0) ctx.rotate(Math.sin(run.clock * 6) * 0.08);
  // Spiked plum body
  ctx.fillStyle = PALETTE.plum;
  ctx.beginPath();
  ctx.moveTo(-s * 0.42, s * 0.34);
  ctx.quadraticCurveTo(-s * 0.52, -s * 0.18, -s * 0.26, -s * 0.4);
  ctx.quadraticCurveTo(0, -s * 0.58, s * 0.3, -s * 0.42);
  ctx.quadraticCurveTo(s * 0.52, -s * 0.1, s * 0.42, s * 0.34);
  ctx.quadraticCurveTo(0, s * 0.2, -s * 0.42, s * 0.34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.plumDark;
  for (let i = 0; i < 5; i += 1) {
    const sx = -s * 0.34 + i * s * 0.17;
    ctx.beginPath();
    ctx.moveTo(sx, -s * 0.34 - Math.sin((i / 4) * Math.PI) * s * 0.14);
    ctx.lineTo(sx + s * 0.08, -s * (0.52 + Math.sin((i / 4) * Math.PI) * 0.16));
    ctx.lineTo(sx + s * 0.16, -s * 0.32 - Math.sin((i / 4) * Math.PI) * s * 0.14);
    ctx.closePath(); ctx.fill();
  }
  // Horns
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = s * 0.09;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, -s * 0.42);
  ctx.quadraticCurveTo(-s * 0.58, -s * 0.55, -s * 0.55, -s * 0.82);
  ctx.moveTo(s * 0.34, -s * 0.44);
  ctx.quadraticCurveTo(s * 0.6, -s * 0.56, s * 0.57, -s * 0.84);
  ctx.stroke();
  // Belly plate + core gem it guards
  ctx.fillStyle = '#6b3a63';
  ctx.beginPath(); ctx.ellipse(s * 0.02, s * 0.12, s * 0.26, s * 0.24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(s * 0.02, -s * 0.02); ctx.lineTo(s * 0.13, s * 0.12); ctx.lineTo(s * 0.02, s * 0.26); ctx.lineTo(-s * 0.09, s * 0.12);
  ctx.closePath(); ctx.fill();
  // Glowing eyes + fanged jaw
  const eyeColor = g.stun > 0 ? '#9aa5a1' : enraged ? '#ff2e4d' : '#ffb703';
  ctx.fillStyle = eyeColor;
  ctx.beginPath(); ctx.arc(s * 0.1, -s * 0.3, s * 0.065, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.32, -s * 0.3, s * 0.065, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.plumDark;
  ctx.lineWidth = s * 0.05;
  ctx.beginPath();
  ctx.moveTo(s * 0.02, -s * 0.42); ctx.lineTo(s * 0.18, -s * 0.36);
  ctx.moveTo(s * 0.42, -s * 0.42); ctx.lineTo(s * 0.26, -s * 0.36);
  ctx.stroke();
  ctx.fillStyle = '#2a0f26';
  ctx.beginPath(); ctx.ellipse(s * 0.22, -s * 0.12, s * 0.17, s * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff7e6';
  for (const fx of [0.1, 0.2, 0.3]) {
    ctx.beginPath();
    ctx.moveTo(s * fx, -s * 0.18);
    ctx.lineTo(s * (fx + 0.045), -s * 0.18);
    ctx.lineTo(s * (fx + 0.022), -s * 0.08);
    ctx.closePath(); ctx.fill();
  }
  // Claws
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = s * 0.055;
  for (const side of [-1, 1]) {
    for (let claw = 0; claw < 3; claw += 1) {
      ctx.beginPath();
      ctx.moveTo(side * s * 0.42, s * (0.18 + claw * 0.09));
      ctx.lineTo(side * s * 0.56, s * (0.24 + claw * 0.09));
      ctx.stroke();
    }
  }
  ctx.restore();
  if (g.stun > 0) {
    ctx.font = `900 ${Math.max(12, cell * 0.42)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.sky;
    ctx.fillText('✦ ✦ ✦', x, y - cell * 0.95);
  }
  ctx.font = `900 ${Math.max(14, cell * 0.5)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(51,24,47,0.9)';
  const label = enraged ? 'GUARDIAN — ENRAGED!' : 'GUARDIAN';
  ctx.strokeText(label, x, y - cell * 2.15);
  ctx.fillStyle = enraged ? '#ff8fa3' : '#ffd9a0';
  ctx.fillText(label, x, y - cell * 2.15);
}

export function drawStage(ctx, run) {
  const geo = mazeGeometry(run);
  drawFloorAndWalls(ctx, run, geo);
  const { cell, ox, oy } = geo;
  // Click-to-move route ribbon + target flag
  if (run.clickPath.length) {
    ctx.strokeStyle = 'rgba(228,87,46,0.75)';
    ctx.lineWidth = Math.max(2.5, cell * 0.11);
    ctx.setLineDash([cell * 0.22, cell * 0.16]);
    ctx.beginPath();
    ctx.moveTo(ox + run.player.x * cell, oy + run.player.y * cell);
    for (const [cx, cy] of run.clickPath) ctx.lineTo(ox + (cx + 0.5) * cell, oy + (cy + 0.5) * cell);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (run.clickTarget) {
    const tx = ox + (run.clickTarget.x + 0.5) * cell;
    const ty = oy + (run.clickTarget.y + 0.5) * cell;
    ctx.strokeStyle = PALETTE.coral;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(tx, ty, cell * 0.34, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = PALETTE.coral;
    ctx.beginPath();
    ctx.moveTo(tx, ty - cell * 0.55); ctx.lineTo(tx + cell * 0.34, ty - cell * 0.4); ctx.lineTo(tx, ty - cell * 0.25);
    ctx.closePath(); ctx.fill();
  }
  drawExit(ctx, run, geo);
  for (const core of run.cores) if (!core.taken) drawCore(ctx, run, geo, core);
  if (run.pulseWave) {
    ctx.strokeStyle = `rgba(142,202,230,${Math.max(0, run.pulseWave.life)})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(ox + run.pulseWave.x * cell, oy + run.pulseWave.y * cell, run.pulseWave.radius * cell, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawGuardian(ctx, run, geo);
  drawPlayer(ctx, run, geo);
  // Chase trail: dashed red line along its real BFS hunt path, guardian -> hero,
  // so the pursuit reads without reading any small text.
  if (run.guardian.stun <= 0 && run.guardian.path.length) {
    ctx.strokeStyle = 'rgba(215,38,61,0.85)';
    ctx.lineWidth = Math.max(3, cell * 0.16);
    ctx.lineCap = 'round';
    ctx.setLineDash([cell * 0.34, cell * 0.24]);
    ctx.beginPath();
    ctx.moveTo(ox + run.guardian.x * cell, oy + run.guardian.y * cell);
    for (const [cx, cy] of run.guardian.path) ctx.lineTo(ox + (cx + 0.5) * cell, oy + (cy + 0.5) * cell);
    ctx.lineTo(ox + run.player.x * cell, oy + run.player.y * cell);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const p of run.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(ox + p.x * cell, oy + p.y * cell, p.size * cell, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const f of run.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.font = `900 ${Math.max(13, cell * 0.42)}px system-ui, sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,247,230,0.9)';
    ctx.strokeText(f.text, ox + f.x * cell, oy + f.y * cell);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, ox + f.x * cell, oy + f.y * cell);
  }
  ctx.globalAlpha = 1;
  // Danger vignette when the guardian is close: the chase you can feel.
  const danger = run.guardian.stepsAway <= 6 && run.guardian.stun <= 0 && run.screen === 'play';
  if (danger) {
    const strength = (7 - run.guardian.stepsAway) / 7;
    const vignette = ctx.createRadialGradient(
      STAGE.x + STAGE.width / 2, STAGE.y + STAGE.height / 2, STAGE.height * 0.32,
      STAGE.x + STAGE.width / 2, STAGE.y + STAGE.height / 2, STAGE.height * 0.78,
    );
    vignette.addColorStop(0, 'rgba(215,38,61,0)');
    vignette.addColorStop(1, `rgba(215,38,61,${0.16 + strength * 0.22 + Math.sin(run.clock * 6) * 0.04})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(STAGE.x, STAGE.y, STAGE.width, STAGE.height);
  }
  // Crisis callout: guardian within 4 steps — big numeric jeopardy + the real
  // caught consequence (world.js caught(): -1 heart, combo reset).
  if (run.screen === 'play' && run.guardian.stun <= 0 && run.guardian.stepsAway <= 4) {
    const left = Math.max(0, 12 - run.coresTaken);
    const main = left > 0
      ? `GUARDIAN ${run.guardian.stepsAway} STEPS BEHIND — ${left} CORES TO OPEN THE DAWN DOOR!`
      : `GUARDIAN ${run.guardian.stepsAway} STEPS BEHIND — DAWN DOOR OPEN, RUN!`;
    ctx.font = '900 29px system-ui, sans-serif';
    const tw = Math.min(STAGE.width - 24, ctx.measureText(main).width + 48);
    const bx = STAGE.x + (STAGE.width - tw) / 2;
    const by = STAGE.y + STAGE.height - 86;
    ctx.fillStyle = 'rgba(164,19,42,0.94)';
    roundRect(ctx, bx, by, tw, 74, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 3;
    roundRect(ctx, bx, by, tw, 74, 12); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff7e6';
    ctx.fillText(main, STAGE.x + STAGE.width / 2, by + 25, tw - 28);
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('CAUGHT = \u22121 HEART \u00b7 COMBO LOST', STAGE.x + STAGE.width / 2, by + 55, tw - 28);
  }
  // Banner ribbon across the top of the stage
  if (run.clock < run.bannerUntil && run.banner) {
    ctx.font = '900 21px system-ui, sans-serif';
    const tw = Math.min(STAGE.width - 32, ctx.measureText(run.banner).width + 44);
    const bx = STAGE.x + (STAGE.width - tw) / 2;
    const by = STAGE.y + 10;
    ctx.fillStyle = 'rgba(23,63,58,0.92)';
    roundRect(ctx, bx, by, tw, 38, 10); ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    roundRect(ctx, bx, by, tw, 38, 10); ctx.stroke();
    ctx.fillStyle = PALETTE.cream;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(run.banner, STAGE.x + STAGE.width / 2, by + 20, tw - 24);
  }
  return geo;
}
