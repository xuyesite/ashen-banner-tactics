// Ashen Banner Tactics — the enemy mind: every foe weighs each reachable tile
// and target (expected damage, kills, counter risk, exposure, terrain) and
// takes the best line. Shamans mend, archers keep their distance, brutes charge.
import { movementRange, canStrikeFrom, terrainAt, manhattan, key, areaTiles } from './board.js';
import { strikeForecast } from './combat.js';
import { classAbility } from './units.js';

// Plan one unit's whole activation. Returns an action the game can animate:
// {type:'attack'|'heal'|'bulwark'|'aoe'|'vanish'|'move'|'wait', path, target?, centre?}
export function planActivation(unit, grid, units) {
  const foes = units.filter((u) => u.alive && u.side !== unit.side);
  const allies = units.filter((u) => u.alive && u.side === unit.side);
  if (!foes.length) return { type: 'wait' };
  const { stops } = movementRange(unit, grid, units);
  const standTiles = [...stops.values()];
  const ability = classAbility(unit);

  // Area abilities: loose when the footprint catches two or more foes,
  // or finishes one outright.
  if (ability && ability.kind === 'aoe' && unit.cooldown === 0) {
    let bestBlast = null;
    for (const tile of standTiles) {
      const maxR = ability.range[1] + (terrainAt(grid, tile.x, tile.y).highGround ? 1 : 0);
      for (let cy = 0; cy < 9; cy++) {
        for (let cx = 0; cx < 12; cx++) {
          const d = manhattan(tile.x, tile.y, cx, cy);
          if (d < ability.range[0] || d > maxR) continue;
          const caught = foes.filter((f) =>
            areaTiles(ability.shape, cx, cy).some((t) => t.x === f.x && t.y === f.y));
          if (!caught.length) continue;
          let score = 0;
          for (const foe of caught) {
            const f = strikeForecast(unit, foe, grid, tile.x, tile.y,
              ability.id === 'rain' ? { damageScale: 0.7 } : { fire: true });
            score += f.damage * (f.hit / 100) * 10 + (f.damage >= foe.hp ? 70 : 0);
          }
          if (caught.length >= 2) score += 45;
          score -= exposure(unit, tile, foes, grid, units) * 5 + tile.cost;
          if (!bestBlast || score > bestBlast.score) {
            bestBlast = { type: 'aoe', path: tile, centre: { x: cx, y: cy }, caught: caught.length, score };
          }
        }
      }
    }
    if (bestBlast && (bestBlast.caught >= 2 || bestBlast.score > 150)) return bestBlast;
  }

  // Vanishing Strike: spend it on a kill or a soft, high-value target.
  if (ability && ability.kind === 'teleport-strike' && unit.cooldown === 0) {
    for (const foe of foes) {
      if (manhattan(unit.x, unit.y, foe.x, foe.y) > ability.range[1]) continue;
      const f = strikeForecast(unit, foe, grid, unit.x, unit.y, { guaranteedCrit: true });
      if (f.damage >= foe.hp || foe.classId === 'shaman' || foe.classId === 'darkarcher') {
        return { type: 'vanish', target: foe };
      }
    }
  }

  // A healer mends the most wounded ally it can reach instead of fighting.
  if (ability && ability.kind === 'heal' && unit.cooldown === 0) {
    const wounded = allies.filter((a) => a.id !== unit.id && a.hp <= a.maxHp - 6)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
    for (const ally of wounded) {
      const tile = standTiles.find((t) => {
        const d = manhattan(t.x, t.y, ally.x, ally.y);
        return d >= ability.range[0] && d <= ability.range[1];
      });
      if (tile) return { type: 'heal', path: tile, target: ally, amount: ability.amount };
    }
  }

  // Score every (stand tile, target) attack.
  let best = null;
  for (const tile of standTiles) {
    for (const foe of foes) {
      if (!canStrikeFrom(unit, grid, tile.x, tile.y, foe.x, foe.y)) continue;
      const f = strikeForecast(unit, foe, grid, tile.x, tile.y);
      const expected = f.damage * (f.hit / 100) * (1 + 0.8 * (f.crit / 100));
      let score = expected * 10;
      if (f.damage >= foe.hp) score += 90 + f.hit;            // secure the kill
      score += (1 - foe.hp / foe.maxHp) * 26;                 // focus the wounded
      if (foe.classId === 'cleric' || foe.classId === 'mage') score += 14; // hunt soft targets
      // Counter risk: what comes back if the foe survives in range.
      const dist = manhattan(tile.x, tile.y, foe.x, foe.y);
      if (f.damage < foe.hp && dist >= foe.range[0] && dist <= foe.range[1]) {
        const back = strikeForecast(foe, { ...unit, x: tile.x, y: tile.y }, grid);
        score -= back.damage * (back.hit / 100) * 7;
        if (back.damage >= unit.hp) score -= 120;
      }
      score += terrainAt(grid, tile.x, tile.y).def * 5;
      score += terrainAt(grid, tile.x, tile.y).avoid * 0.25;
      if (unit.range[1] > 1 && terrainAt(grid, tile.x, tile.y).highGround) score += 12;
      score -= exposure(unit, tile, foes, grid, units) * 4;
      score -= tile.cost * 0.6;                               // prefer short, safe steps
      if (!best || score > best.score) best = { type: 'attack', path: tile, target: foe, score };
    }
  }
  if (best && best.score > -40) return best;

  // The warlord braces when heroes are close and no good strike exists.
  if (ability && ability.kind === 'self' && unit.cooldown === 0 &&
      foes.some((f) => manhattan(unit.x, unit.y, f.x, f.y) <= 4)) {
    return { type: 'bulwark', path: stops.get(key(unit.x, unit.y)) };
  }

  // Otherwise advance: the tile that closes on the nearest foe while
  // preferring cover, and (for archers) not ending adjacent to a blade.
  let bestMove = null;
  for (const tile of standTiles) {
    const nearest = Math.min(...foes.map((f) => manhattan(tile.x, tile.y, f.x, f.y)));
    let score = -nearest * 10 + terrainAt(grid, tile.x, tile.y).def * 4 +
      terrainAt(grid, tile.x, tile.y).avoid * 0.2 - tile.cost * 0.4;
    if (unit.range[1] > 1 && nearest < 2) score -= 30;
    if (!bestMove || score > bestMove.score) bestMove = { type: 'move', path: tile, score };
  }
  if (bestMove && (bestMove.path.x !== unit.x || bestMove.path.y !== unit.y)) return bestMove;
  return { type: 'wait' };
}

// How much expected damage foes could deal to `unit` standing on `tile` next turn.
function exposure(unit, tile, foes, grid, units) {
  let total = 0;
  for (const foe of foes) {
    const reach = foe.move + foe.range[1];
    if (manhattan(tile.x, tile.y, foe.x, foe.y) <= reach) {
      const f = strikeForecast(foe, { ...unit, x: tile.x, y: tile.y }, grid);
      total += f.damage * (f.hit / 100) * 0.35;
    }
  }
  return total;
}
