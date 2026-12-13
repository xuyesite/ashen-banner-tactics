// Ashen Banner Tactics — the board: terrain grid, movement ranges (Dijkstra
// over terrain costs), attack-range overlays and area shapes.
import { COLS, ROWS, TERRAIN, LEGEND } from './config.js';

export const key = (x, y) => x + ',' + y;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);

export function parseGrid(rows) {
  return rows.map((row) => [...row].map((ch) => LEGEND[ch] || 'plain'));
}

export function terrainAt(grid, x, y) {
  return TERRAIN[grid[y][x]];
}

// Wraiths drift: they ignore terrain cost and cross river and crag.
export function enterCost(unit, grid, x, y) {
  if (unit.classId === 'wraith') return 1;
  return terrainAt(grid, x, y).moveCost;
}

// Dijkstra from the unit's tile. Allies may be passed through but not stopped on;
// foes block movement entirely. Returns a Map key -> {x, y, cost, prev}.
export function movementRange(unit, grid, units) {
  const occupied = new Map();
  for (const u of units) if (u.alive && u.id !== unit.id) occupied.set(key(u.x, u.y), u);
  const best = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, prev: null };
  best.set(key(unit.x, unit.y), start);
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (best.get(key(cur.x, cur.y)).cost < cur.cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const step = enterCost(unit, grid, nx, ny);
      if (!isFinite(step)) continue;
      const blocker = occupied.get(key(nx, ny));
      if (blocker && blocker.side !== unit.side) continue; // foes block the way
      const cost = cur.cost + step;
      if (cost > unit.move) continue;
      const k = key(nx, ny);
      if (!best.has(k) || best.get(k).cost > cost) {
        const node = { x: nx, y: ny, cost, prev: cur };
        best.set(k, node);
        queue.push(node);
      }
    }
  }
  // Tiles the unit may actually stop on: reachable and unoccupied (or its own tile).
  const stops = new Map();
  for (const [k, node] of best) {
    if (!occupied.has(k)) stops.set(k, node);
  }
  return { reachable: best, stops };
}

// Rebuild the tile path to a movement node, start tile first.
export function pathTo(node) {
  const path = [];
  for (let n = node; n; n = n.prev) path.push({ x: n.x, y: n.y });
  return path.reverse();
}

// Every tile a unit could strike from any of `fromTiles` with its range band.
// High ground extends a ranged unit's maximum range by 1.
export function attackTiles(unit, grid, fromTiles) {
  const tiles = new Set();
  for (const from of fromTiles) {
    const maxR = unit.range[1] + (unit.range[1] > 1 && terrainAt(grid, from.x, from.y).highGround ? 1 : 0);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const d = manhattan(from.x, from.y, x, y);
        if (d >= unit.range[0] && d <= maxR) tiles.add(key(x, y));
      }
    }
  }
  return tiles;
}

// Can `unit` strike a target standing on (tx, ty) from (fx, fy)?
export function canStrikeFrom(unit, grid, fx, fy, tx, ty) {
  const d = manhattan(fx, fy, tx, ty);
  const maxR = unit.range[1] + (unit.range[1] > 1 && terrainAt(grid, fx, fy).highGround ? 1 : 0);
  return d >= unit.range[0] && d <= maxR;
}

// Area shapes for abilities, centred on (cx, cy), clipped to the board.
export function areaTiles(shape, cx, cy) {
  const offsets = shape === 'plus'
    ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]
    : [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
  return offsets
    .map(([dx, dy]) => ({ x: cx + dx, y: cy + dy }))
    .filter((t) => inBounds(t.x, t.y));
}

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

export function living(units, side) {
  return units.filter((u) => u.alive && (!side || u.side === side));
}
