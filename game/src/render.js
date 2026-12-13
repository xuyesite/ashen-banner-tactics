// Ashen Banner Tactics — painting the battlefield: textured terrain, readable
// range overlays that never hide the board, units with HP bars and team rings,
// path previews, and combat effects (slashes, sparks, floating numbers).
import { COLS, ROWS, TILE, PALETTE } from './config.js';
import { drawUnitSprite } from './sprites.js';
import { key } from './board.js';

// Deterministic per-tile variation so the map is stable frame to frame.
function tileHash(x, y, salt = 0) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function drawBoard(ctx, state, time) {
  ctx.clearRect(0, 0, COLS * TILE, ROWS * TILE);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) drawTerrainTile(ctx, state.grid[y][x], x, y, time);
  }
  drawGridLines(ctx);
  drawOverlays(ctx, state, time);
  drawPathPreview(ctx, state);
  // Units sorted by row so lower ones overlap upper ones naturally.
  const units = state.units.filter((u) => u.alive || u.deathFade > 0)
    .sort((a, b) => a.py - b.py);
  for (const unit of units) drawUnit(ctx, unit, state, time);
  drawEffects(ctx, state);
  drawCursor(ctx, state, time);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - 0.06);
}

function drawTerrainTile(ctx, kind, x, y, time) {
  const px = x * TILE, py = y * TILE;
  const h1 = tileHash(x, y, 1), h2 = tileHash(x, y, 2), h3 = tileHash(x, y, 3);
  // base grass with a checker mow pattern
  ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
  ctx.fillRect(px, py, TILE, TILE);

  if (kind === 'plain' || kind === 'road' || kind === 'bridge') {
    // grass tufts
    ctx.strokeStyle = PALETTE.grassDark;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const gx = px + 8 + tileHash(x, y, 10 + i) * 48;
      const gy = py + 12 + tileHash(x, y, 20 + i) * 44;
      ctx.beginPath();
      ctx.moveTo(gx, gy); ctx.lineTo(gx - 2.5, gy - 6);
      ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 4, gy - 7);
      ctx.stroke();
    }
    if (h3 > 0.82) { // wildflowers
      ctx.fillStyle = h1 > 0.5 ? '#f2d16b' : '#e8e3f2';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(px + 10 + tileHash(x, y, 30 + i) * 44, py + 10 + tileHash(x, y, 40 + i) * 44, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  switch (kind) {
    case 'road': {
      ctx.fillStyle = PALETTE.road;
      ctx.fillRect(px, py + 10, TILE, TILE - 20);
      ctx.fillStyle = PALETTE.roadEdge;
      ctx.fillRect(px, py + 10, TILE, 3);
      ctx.fillRect(px, py + TILE - 13, TILE, 3);
      ctx.fillStyle = 'rgba(120, 90, 50, 0.35)';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(px + 6 + tileHash(x, y, 50 + i) * 52, py + 18 + tileHash(x, y, 60 + i) * 28, 3.4, 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'forest': {
      ctx.fillStyle = PALETTE.forestFloor;
      ctx.fillRect(px, py, TILE, TILE);
      drawTree(ctx, px + 18 + h1 * 8, py + 46, 1.05, h2 > 0.72);
      drawTree(ctx, px + 44 - h2 * 6, py + 40, 0.85, h3 > 0.8);
      drawTree(ctx, px + 31, py + 54, 0.7, false);
      break;
    }
    case 'hill': {
      ctx.fillStyle = PALETTE.hill;
      ctx.beginPath();
      ctx.moveTo(px + 2, py + TILE - 4);
      ctx.quadraticCurveTo(px + TILE / 2, py + 2, px + TILE - 2, py + TILE - 4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.hillLight;
      ctx.beginPath();
      ctx.moveTo(px + 14, py + TILE - 6);
      ctx.quadraticCurveTo(px + TILE / 2, py + 12, px + TILE - 16, py + TILE - 6);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(90, 84, 48, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 22, py + 34); ctx.lineTo(px + 30, py + 26);
      ctx.moveTo(px + 36, py + 40); ctx.lineTo(px + 44, py + 31);
      ctx.stroke();
      break;
    }
    case 'fort': {
      ctx.fillStyle = '#b7ab90';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = PALETTE.fort;
      ctx.fillRect(px + 6, py + 14, TILE - 12, TILE - 18);
      ctx.strokeStyle = PALETTE.fortDark;
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 6, py + 14, TILE - 12, TILE - 18);
      // battlements
      ctx.fillStyle = PALETTE.fortDark;
      for (let i = 0; i < 4; i++) ctx.fillRect(px + 8 + i * 14, py + 6, 9, 10);
      // banner
      ctx.fillStyle = '#8c2f24';
      ctx.beginPath();
      ctx.moveTo(px + 28, py + 16); ctx.lineTo(px + 38, py + 16);
      ctx.lineTo(px + 38, py + 34); ctx.lineTo(px + 33, py + 29); ctx.lineTo(px + 28, py + 34);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8b84b';
      ctx.beginPath(); ctx.arc(px + 33, py + 23, 2.6, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'water': {
      const grad = ctx.createLinearGradient(px, py, px, py + TILE);
      grad.addColorStop(0, PALETTE.waterLight);
      grad.addColorStop(1, PALETTE.waterDeep);
      ctx.fillStyle = grad;
      ctx.fillRect(px, py, TILE, TILE);
      ctx.strokeStyle = 'rgba(230, 245, 255, 0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const wy = py + 14 + i * 18 + Math.sin(time * 1.6 + x + i * 2) * 2;
        ctx.beginPath();
        ctx.moveTo(px + 8 + h1 * 10, wy);
        ctx.quadraticCurveTo(px + 24, wy - 4, px + 40, wy);
        ctx.quadraticCurveTo(px + 50, wy + 3, px + 58, wy);
        ctx.stroke();
      }
      break;
    }
    case 'bridge': {
      ctx.fillStyle = PALETTE.water;
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = PALETTE.bridge;
      ctx.fillRect(px, py + 8, TILE, TILE - 16);
      ctx.fillStyle = PALETTE.bridgeDark;
      for (let i = 0; i < 5; i++) ctx.fillRect(px + 4 + i * 13, py + 8, 2.5, TILE - 16);
      ctx.fillRect(px, py + 8, TILE, 4);
      ctx.fillRect(px, py + TILE - 12, TILE, 4);
      ctx.fillStyle = '#5d4426';
      ctx.fillRect(px + 2, py + 2, 6, 10); ctx.fillRect(px + TILE - 8, py + 2, 6, 10);
      ctx.fillRect(px + 2, py + TILE - 12, 6, 10); ctx.fillRect(px + TILE - 8, py + TILE - 12, 6, 10);
      break;
    }
    case 'mountain': {
      ctx.fillStyle = '#a9b39a';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = PALETTE.mountain;
      ctx.beginPath();
      ctx.moveTo(px + 4, py + TILE - 4); ctx.lineTo(px + 32, py + 8); ctx.lineTo(px + TILE - 4, py + TILE - 4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.mountainDark;
      ctx.beginPath();
      ctx.moveTo(px + 32, py + 8); ctx.lineTo(px + TILE - 4, py + TILE - 4); ctx.lineTo(px + 32, py + TILE - 4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.snow;
      ctx.beginPath();
      ctx.moveTo(px + 24, py + 22); ctx.lineTo(px + 32, py + 8); ctx.lineTo(px + 40, py + 22);
      ctx.lineTo(px + 35, py + 18); ctx.lineTo(px + 32, py + 23); ctx.lineTo(px + 28, py + 18);
      ctx.closePath(); ctx.fill();
      break;
    }
    default:
      break;
  }
}

function drawTree(ctx, cx, baseY, scale, autumn) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);
  ctx.fillStyle = PALETTE.trunk;
  ctx.fillRect(-3, -14, 6, 14);
  const greens = autumn ? ['#c96f2e', '#d98a3c', '#b85c22'] : [PALETTE.pine, PALETTE.pineLight, '#35784a'];
  const layers = [[0, -34, 17], [0, -46, 13.5], [0, -57, 9.5]];
  layers.forEach(([lx, ly, r], i) => {
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.fillStyle = greens[i % greens.length];
    ctx.fill();
    ctx.strokeStyle = 'rgba(24, 48, 28, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  });
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.arc(-5, -52, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawGridLines(ctx) {
  ctx.strokeStyle = 'rgba(40, 60, 30, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < COLS; x++) { ctx.moveTo(x * TILE + 0.5, 0); ctx.lineTo(x * TILE + 0.5, ROWS * TILE); }
  for (let y = 1; y < ROWS; y++) { ctx.moveTo(0, y * TILE + 0.5); ctx.lineTo(COLS * TILE, y * TILE + 0.5); }
  ctx.stroke();
}

function tileRect(ctx, x, y, fill, edge) {
  ctx.fillStyle = fill;
  ctx.fillRect(x * TILE + 1.5, y * TILE + 1.5, TILE - 3, TILE - 3);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x * TILE + 2.5, y * TILE + 2.5, TILE - 5, TILE - 5);
}

function drawOverlays(ctx, state, time) {
  const pulse = 0.75 + Math.sin(time * 5) * 0.25;
  if (state.moveTiles) {
    for (const k of state.moveTiles) {
      const [x, y] = k.split(',').map(Number);
      tileRect(ctx, x, y, PALETTE.moveFill, PALETTE.moveEdge);
    }
  }
  if (state.attackTiles) {
    ctx.save();
    ctx.globalAlpha = pulse;
    for (const k of state.attackTiles) {
      const [x, y] = k.split(',').map(Number);
      if (state.moveTiles && state.moveTiles.has(k)) continue;
      tileRect(ctx, x, y, PALETTE.attackFill, PALETTE.attackEdge);
    }
    ctx.restore();
  }
  if (state.aimTiles) {
    for (const t of state.aimTiles) tileRect(ctx, t.x, t.y, 'rgba(255, 154, 60, 0.5)', '#ffd94d');
  }
  if (state.healTiles) {
    for (const k of state.healTiles) {
      const [x, y] = k.split(',').map(Number);
      tileRect(ctx, x, y, PALETTE.healFill, PALETTE.healEdge);
    }
  }
  // danger preview: tiles the selected foe could strike next turn
  if (state.dangerTiles) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    for (const k of state.dangerTiles) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillStyle = 'rgba(183, 58, 46, 0.28)';
      ctx.fillRect(x * TILE + 1.5, y * TILE + 1.5, TILE - 3, TILE - 3);
    }
    ctx.restore();
  }
}

function drawPathPreview(ctx, state) {
  if (!state.pathPreview || state.pathPreview.length < 2) return;
  const pts = state.pathPreview.map((t) => [t.x * TILE + TILE / 2, t.y * TILE + TILE / 2]);
  ctx.save();
  ctx.strokeStyle = 'rgba(43, 33, 24, 0.55)';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.pathLine;
  ctx.lineWidth = 3.6;
  ctx.setLineDash([9, 7]);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
  ctx.stroke();
  ctx.setLineDash([]);
  const [lx, ly] = pts[pts.length - 1];
  const [qx, qy] = pts[pts.length - 2];
  const ang = Math.atan2(ly - qy, lx - qx);
  ctx.fillStyle = PALETTE.pathLine;
  ctx.beginPath();
  ctx.moveTo(lx + Math.cos(ang) * 11, ly + Math.sin(ang) * 11);
  ctx.lineTo(lx + Math.cos(ang + 2.5) * 10, ly + Math.sin(ang + 2.5) * 10);
  ctx.lineTo(lx + Math.cos(ang - 2.5) * 10, ly + Math.sin(ang - 2.5) * 10);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawUnit(ctx, unit, state, time) {
  const cx = unit.px * TILE + TILE / 2 + (unit.shake ? (Math.random() - 0.5) * unit.shake * 8 : 0);
  const feetY = unit.py * TILE + TILE - 7 - unit.hop;
  ctx.save();
  if (!unit.alive) ctx.globalAlpha = Math.max(0, unit.deathFade);
  if (unit.acted && unit.side === 'hero' && state.phase === 'player') ctx.filter = 'saturate(0.35) brightness(0.82)';

  // shadow
  ctx.fillStyle = 'rgba(30, 40, 20, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, unit.py * TILE + TILE - 8, 19, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // team ring
  const selected = state.selected === unit;
  const targeted = state.targeted === unit;
  ctx.strokeStyle = unit.side === 'hero' ? PALETTE.heroRing : PALETTE.foeRing;
  ctx.lineWidth = selected || targeted ? 4 : 2.6;
  ctx.beginPath();
  ctx.ellipse(cx, unit.py * TILE + TILE - 8, 21, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (selected) {
    ctx.strokeStyle = `rgba(255, 217, 77, ${0.65 + Math.sin(time * 6) * 0.35})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(cx, unit.py * TILE + TILE - 8, 26, 10.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const scale = unit.classId === 'brute' || unit.classId === 'warlord' ? 1.12 : 0.98;
  drawUnitSprite(ctx, unit, cx, feetY, scale, time);
  ctx.filter = 'none';

  // status pips: burn flame, bulwark shield
  if (unit.alive && unit.burnTurns > 0) {
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    const fx = cx + 16, fy = feetY - 52;
    ctx.moveTo(fx, fy - 8);
    ctx.quadraticCurveTo(fx + 6, fy, fx + 3, fy + 5);
    ctx.quadraticCurveTo(fx, fy + 8, fx - 3, fy + 5);
    ctx.quadraticCurveTo(fx - 6, fy, fx, fy - 8);
    ctx.fill();
  }
  if (unit.alive && unit.bulwark) {
    ctx.strokeStyle = 'rgba(190, 224, 255, 0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, feetY - 28, 27, -2.4, -0.7);
    ctx.stroke();
  }

  // HP bar
  if (unit.alive) {
    const w = 44, x0 = cx - w / 2, y0 = unit.py * TILE + 3;
    ctx.fillStyle = 'rgba(20, 16, 10, 0.72)';
    ctx.fillRect(x0 - 1.5, y0 - 1.5, w + 3, 10);
    const frac = unit.hp / unit.maxHp;
    ctx.fillStyle = frac > 0.5 ? '#63b84a' : frac > 0.25 ? '#e0a13c' : '#d95b4a';
    ctx.fillRect(x0, y0, w * frac, 7);
    ctx.fillStyle = '#fff';
    ctx.font = '800 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(unit.hp), cx, y0 + 7.5);
  }
  ctx.restore();
}

function drawEffects(ctx, state) {
  for (const fx of state.effects) {
    const t = fx.age / fx.life;
    ctx.save();
    if (fx.kind === 'slash') {
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = fx.color || '#fdf6e0';
      ctx.lineWidth = 5 - t * 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, 26, fx.angle - 1.1 + t * 1.6, fx.angle - 0.2 + t * 1.6);
      ctx.stroke();
    } else if (fx.kind === 'burst') {
      for (const p of fx.particles) {
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(fx.x + p.vx * fx.age * 60, fx.y + p.vy * fx.age * 60 + fx.age * fx.age * 130, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (fx.kind === 'ring') {
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(fx.x, fx.y, 10 + t * 34, 4 + t * 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.kind === 'text') {
      const rise = t * 42;
      ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      ctx.font = `900 ${fx.size}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = 'rgba(30, 20, 10, 0.85)';
      const y = fx.y - rise;
      ctx.strokeText(fx.text, fx.x, y);
      ctx.fillStyle = fx.color;
      ctx.fillText(fx.text, fx.x, y);
    }
    ctx.restore();
  }
}

function drawCursor(ctx, state, time) {
  if (!state.cursor || state.phase !== 'player') return;
  const { x, y } = state.cursor;
  const px = x * TILE, py = y * TILE;
  const inset = 3 + Math.sin(time * 6) * 1.4;
  ctx.strokeStyle = PALETTE.cursor;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const L = 15;
  ctx.beginPath();
  for (const [cx, cy, dx, dy] of [
    [px + inset, py + inset, 1, 1], [px + TILE - inset, py + inset, -1, 1],
    [px + inset, py + TILE - inset, 1, -1], [px + TILE - inset, py + TILE - inset, -1, -1],
  ]) {
    ctx.moveTo(cx + dx * L, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * L);
  }
  ctx.stroke();
}

export { key };
