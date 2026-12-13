// Ashen Banner Tactics — combat maths: forecasts the player can trust,
// strikes that explain themselves (hit, miss, crit, cover), and counters.
import { terrainAt, manhattan } from './board.js';
import { BURN_DAMAGE } from './config.js';

// Seeded RNG so staged screenshots and playtests are reproducible.
let rngState = 123456789;
export function seedRandom(seed) { rngState = (seed >>> 0) || 1; }
export function random() {
  rngState |= 0; rngState = (rngState + 0x6D2B79F5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const rollPercent = () => Math.floor(random() * 100);

// Effective defence including terrain and Bulwark. Fire ignores half of armour.
export function effectiveDef(unit, grid, isFire = false) {
  let def = unit.def + terrainAt(grid, unit.x, unit.y).def + (unit.bulwark ? 5 : 0);
  if (isFire) def = Math.ceil(def / 2);
  return def;
}

export function isFireAttack(unit) {
  return unit.classId === 'mage' || unit.classId === 'shaman' || unit.classId === 'wraith';
}

// One direction of a fight: what `attacker` would do to `defender` from (ax, ay).
export function strikeForecast(attacker, defender, grid, ax = attacker.x, ay = attacker.y, opts = {}) {
  const dist = manhattan(ax, ay, defender.x, defender.y);
  const highBonus = attacker.range[1] > 1 && terrainAt(grid, ax, ay).highGround ? 2 : 0;
  const fire = opts.fire ?? isFireAttack(attacker);
  // A landed blow always chips at least 1, so armour can blunt but never nullify.
  let damage = Math.max(1, attacker.atk + highBonus - effectiveDef(defender, grid, fire));
  if (opts.damageScale) damage = Math.max(1, Math.round(damage * opts.damageScale));
  if (opts.guaranteedCrit) damage = Math.round(damage * 1.8);
  const avoid = defender.spd * 2 + terrainAt(grid, defender.x, defender.y).avoid;
  const hit = opts.guaranteedHit ? 100 : clamp(attacker.hit + attacker.spd - avoid, 35, 100);
  const crit = opts.guaranteedCrit ? 100 : clamp(attacker.crit + Math.max(0, attacker.spd - defender.spd), 0, 60);
  return { damage, hit, crit, dist, highBonus, fire };
}

// Full forecast for the panel: the strike, and the counter if one is coming.
export function combatForecast(attacker, defender, grid, ax = attacker.x, ay = attacker.y, opts = {}) {
  const strike = strikeForecast(attacker, defender, grid, ax, ay, opts);
  const dist = manhattan(ax, ay, defender.x, defender.y);
  const counterMax = defender.range[1] +
    (defender.range[1] > 1 && terrainAt(grid, defender.x, defender.y).highGround ? 1 : 0);
  const canCounter = !opts.noCounter && dist >= defender.range[0] && dist <= counterMax;
  // The counter is forecast from the defender's tile against the attacker's stand tile.
  const ghost = { ...attacker, x: ax, y: ay };
  const counter = canCounter ? strikeForecast(defender, ghost, grid) : null;
  return { strike, counter, canCounter };
}

// Resolve one strike. Returns an event the renderer and log can narrate.
export function resolveStrike(attacker, defender, grid, opts = {}) {
  const f = strikeForecast(attacker, defender, grid, attacker.x, attacker.y, opts);
  const hitRoll = rollPercent();
  if (hitRoll >= f.hit) {
    const cover = terrainAt(grid, defender.x, defender.y);
    const why = cover.avoid >= 15 ? 'the trees swallowed the shot'
      : cover.avoid > 0 ? 'the high ground spoiled the aim'
      : `${defender.name} slipped aside`;
    return { kind: 'miss', attacker, defender, forecast: f, why };
  }
  const crit = rollPercent() < f.crit;
  const damage = crit ? Math.round(f.damage * 1.8) : f.damage;
  defender.hp = Math.max(0, defender.hp - damage);
  const killed = defender.hp === 0;
  if (killed) defender.alive = false;
  return { kind: crit ? 'crit' : 'hit', attacker, defender, damage, killed, forecast: f };
}

export function applyBurn(unit) {
  unit.hp = Math.max(0, unit.hp - BURN_DAMAGE);
  if (unit.hp === 0) unit.alive = false;
  return BURN_DAMAGE;
}

export function healUnit(unit, amount) {
  const before = unit.hp;
  unit.hp = Math.min(unit.maxHp, unit.hp + amount);
  return unit.hp - before;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
