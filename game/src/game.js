// Ashen Banner Tactics — battle flow: selection, movement, action menus,
// animated combat with counters, enemy phase, win/lose and campaign progress.
import { TILE, ABILITY_COOLDOWN } from './config.js';
import { CHAPTERS, HEROES } from './maps.js';
import { makeUnit, classAbility, classTitle } from './units.js';
import {
  parseGrid, movementRange, pathTo, attackTiles, canStrikeFrom, areaTiles,
  unitAt, living, key, manhattan, terrainAt,
} from './board.js';
import { combatForecast, resolveStrike, applyBurn, healUnit, seedRandom } from './combat.js';
import { planActivation } from './ai.js';
import { sfx } from './audio.js';
import * as ui from './ui.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.boardWrap = canvas.parentElement;
    this.screen = 'title';
    this.chapterIndex = 0;
    this.unlocked = Number(localStorage.getItem('ashen-banner-unlocked') || 1);
    this.campaign = { turns: 0, fallen: 0 };
    this.resetBattleState();
    this.tweens = [];
    this.timeScale = 1;
    this.autoPlay = false;
  }

  resetBattleState() {
    this.grid = parseGrid(CHAPTERS[0].grid);
    this.units = [];
    this.phase = 'player';
    this.turn = 1;
    this.mode = 'idle'; // idle | move | menu | target-attack | target-ability | target-heal | aim
    this.selected = null;
    this.targeted = null;
    this.moveTiles = null;
    this.attackTiles = null;
    this.aimTiles = null;
    this.healTiles = null;
    this.dangerTiles = null;
    this.pathPreview = null;
    this.cursor = null;
    this.effects = [];
    this.shake = 0;
    this.busy = false;
    this.moveSnapshot = null;
    this.pendingAbility = null;
  }

  // ---------- chapter setup ----------
  startChapter(index, { intro = true } = {}) {
    this.chapterIndex = index;
    const chapter = CHAPTERS[index];
    this.resetBattleState();
    this.grid = parseGrid(chapter.grid);
    this.units = [
      ...HEROES.map((h, i) => makeUnit(h.classId, 'hero', h.name, ...chapter.heroSpawns[i])),
      ...chapter.foes.map((f) => makeUnit(f.classId, 'foe', f.name, f.x, f.y)),
    ];
    this.screen = 'battle';
    ui.hideOverlay();
    ui.clearLog();
    ui.setObjective(chapter.objective);
    ui.setTurnChip('player', 1);
    ui.showUnitCard(null, this.grid);
    ui.hideForecast();
    ui.showRoster(this.units, null);
    ui.logBattle(`<b>${chapter.name}</b> — ${chapter.objective}.`);
    ui.setHint('Select a <b>hero</b> to see where they can move. Blue = move, red = strike range.');
    if (intro) ui.showPhaseBanner('PLAYER PHASE');
    sfx.drum();
    if (this.autoPlay) this.runAutoBattle();
  }

  chapter() { return CHAPTERS[this.chapterIndex]; }
  heroes() { return living(this.units, 'hero'); }
  foes() { return living(this.units, 'foe'); }

  // ---------- selection & movement ----------
  selectUnit(unit) {
    this.selected = unit;
    this.targeted = null;
    this.dangerTiles = null;
    this.mode = 'move';
    const { stops } = movementRange(unit, this.grid, this.units);
    this.currentStops = stops;
    this.moveTiles = new Set(stops.keys());
    this.attackTiles = attackTiles(unit, this.grid, [...stops.values()]);
    this.pathPreview = null;
    ui.showUnitCard(unit, this.grid);
    ui.showRoster(this.units, unit);
    ui.setHint(`<b>${unit.name}</b> — click a blue tile to move, a foe in red to strike, or press <b>Esc</b> to cancel.`);
    sfx.select();
  }

  clearSelection() {
    this.selected = null;
    this.targeted = null;
    this.mode = 'idle';
    this.moveTiles = this.attackTiles = this.aimTiles = this.healTiles = null;
    this.pathPreview = null;
    this.pendingAbility = null;
    ui.hideForecast();
    ui.hideActionMenu();
    ui.showRoster(this.units, null);
  }

  hoverTile(x, y) {
    this.cursor = { x, y };
    if (this.busy || this.screen !== 'battle' || this.phase !== 'player') return;
    const hovered = unitAt(this.units, x, y);
    if (this.mode === 'idle') {
      if (hovered) ui.showUnitCard(hovered, this.grid);
      return;
    }
    if (this.mode === 'move' && this.selected) {
      const node = this.currentStops.get(key(x, y));
      this.pathPreview = node && (x !== this.selected.x || y !== this.selected.y) ? pathTo(node) : null;
      if (hovered && hovered.side === 'foe') this.previewStrike(hovered);
      else ui.hideForecast();
      if (hovered) ui.showUnitCard(hovered, this.grid);
      return;
    }
    if (this.mode === 'target-attack' && this.selected) {
      if (hovered && hovered.side === 'foe' &&
          canStrikeFrom(this.selected, this.grid, this.selected.x, this.selected.y, x, y)) {
        this.targeted = hovered;
        ui.showForecast(this.selected, hovered,
          combatForecast(this.selected, hovered, this.grid), this.forecastNote(this.selected, hovered));
        ui.showUnitCard(hovered, this.grid);
      } else {
        this.targeted = null;
        ui.hideForecast();
      }
      return;
    }
    if (this.mode === 'aim' && this.pendingAbility) {
      const ability = this.pendingAbility;
      const d = manhattan(this.selected.x, this.selected.y, x, y);
      const maxR = ability.range[1] + (terrainAt(this.grid, this.selected.x, this.selected.y).highGround ? 1 : 0);
      this.aimTiles = d >= ability.range[0] && d <= maxR ? areaTiles(ability.shape, x, y) : null;
      this.aimCentre = this.aimTiles ? { x, y } : null;
      return;
    }
    if ((this.mode === 'target-heal' || this.mode === 'target-ability') && hovered) {
      ui.showUnitCard(hovered, this.grid);
    }
  }

  forecastNote(attacker, defender) {
    const notes = [];
    const dTerrain = terrainAt(this.grid, defender.x, defender.y);
    if (dTerrain.avoid >= 15) notes.push(`${defender.name} is in forest: +${dTerrain.avoid} avoid, shots may vanish into the trees.`);
    else if (dTerrain.avoid > 0) notes.push(`${defender.name} holds ${dTerrain.name.toLowerCase()} cover: +${dTerrain.avoid} avoid.`);
    if (attacker.range[1] > 1 && terrainAt(this.grid, attacker.x, attacker.y).highGround) {
      notes.push('High ground: +1 range and +2 damage.');
    }
    if (attacker.classId === 'mage') notes.push('Fire ignores half of armour and burns.');
    return notes.join(' ');
  }

  // Forecast from the best reachable tile that can strike `foe`.
  bestStrikeTile(unit, foe) {
    let best = null;
    for (const node of this.currentStops.values()) {
      if (!canStrikeFrom(unit, this.grid, node.x, node.y, foe.x, foe.y)) continue;
      const f = combatForecast(unit, foe, this.grid, node.x, node.y);
      const score = f.strike.damage * f.strike.hit - node.cost * 8 +
        terrainAt(this.grid, node.x, node.y).def * 30;
      if (!best || score > best.score) best = { node, forecast: f, score };
    }
    return best;
  }

  previewStrike(foe) {
    const best = this.bestStrikeTile(this.selected, foe);
    if (best) {
      this.targeted = foe;
      ui.showForecast(this.selected, foe, best.forecast, this.forecastNote(this.selected, foe));
    } else {
      this.targeted = null;
      ui.hideForecast();
    }
  }

  async clickTile(x, y) {
    if (this.busy || this.screen !== 'battle' || this.phase !== 'player') return;
    const clicked = unitAt(this.units, x, y);

    if (this.mode === 'idle') {
      if (clicked && clicked.side === 'hero' && !clicked.acted) this.selectUnit(clicked);
      else if (clicked && clicked.side === 'foe') this.inspectFoe(clicked);
      else { this.dangerTiles = null; ui.showUnitCard(null, this.grid); }
      return;
    }

    if (this.mode === 'move') {
      const unit = this.selected;
      if (clicked && clicked.side === 'hero' && clicked !== unit && !clicked.acted) {
        this.selectUnit(clicked);
        return;
      }
      if (clicked && clicked.side === 'foe') {
        const best = this.bestStrikeTile(unit, clicked);
        if (best) {
          await this.moveUnitAlong(unit, best.node);
          this.openTargeting(clicked);
        } else {
          ui.setHint(`${clicked.name} is out of ${unit.name}'s reach this turn.`);
          sfx.cancel();
        }
        return;
      }
      const node = this.currentStops.get(key(x, y));
      if (node) {
        await this.moveUnitAlong(unit, node);
        this.openActionMenu();
      } else {
        this.clearSelection();
        ui.setHint('Select a <b>hero</b> to see where they can move.');
      }
      return;
    }

    if (this.mode === 'target-attack') {
      if (clicked && clicked.side === 'foe' &&
          canStrikeFrom(this.selected, this.grid, this.selected.x, this.selected.y, x, y)) {
        await this.performAttack(this.selected, clicked);
        this.finishActivation(this.selected);
      } else {
        this.openActionMenu();
      }
      return;
    }

    if (this.mode === 'aim') {
      if (this.aimTiles && this.aimCentre) {
        await this.performAreaAbility(this.selected, this.pendingAbility, this.aimCentre);
        this.finishActivation(this.selected);
      }
      return;
    }

    if (this.mode === 'target-heal') {
      const ability = this.pendingAbility;
      if (clicked && clicked.side === 'hero' && clicked.id !== this.selected.id) {
        const d = manhattan(this.selected.x, this.selected.y, x, y);
        if (d >= ability.range[0] && d <= ability.range[1]) {
          await this.performHeal(this.selected, clicked, ability.amount);
          this.finishActivation(this.selected);
          return;
        }
      }
      this.openActionMenu();
      return;
    }

    if (this.mode === 'target-ability') { // vanishing strike
      const ability = this.pendingAbility;
      if (clicked && clicked.side === 'foe' &&
          manhattan(this.selected.x, this.selected.y, x, y) <= ability.range[1]) {
        await this.performVanishStrike(this.selected, clicked);
        this.finishActivation(this.selected);
        return;
      }
      this.openActionMenu();
    }
  }

  inspectFoe(foe) {
    this.dangerTiles = null;
    const { stops } = movementRange(foe, this.grid, this.units);
    this.dangerTiles = attackTiles(foe, this.grid, [...stops.values()]);
    ui.showUnitCard(foe, this.grid);
    ui.showRoster(this.units, foe);
    ui.setHint(`<b>${foe.name}</b> (${classTitle(foe)}) — the red wash is everywhere they could strike next turn.`);
    sfx.select();
  }

  cancel() {
    if (this.busy || this.screen !== 'battle' || this.phase !== 'player') return;
    if (this.mode === 'target-attack' || this.mode === 'aim' ||
        this.mode === 'target-heal' || this.mode === 'target-ability') {
      this.openActionMenu();
    } else if (this.mode === 'menu' || this.mode === 'move') {
      if (this.moveSnapshot && this.selected) {
        const { unit, x, y } = this.moveSnapshot;
        unit.x = x; unit.y = y; unit.px = x; unit.py = y; unit.moved = false;
        this.moveSnapshot = null;
        this.selectUnit(unit);
      } else {
        this.clearSelection();
        ui.setHint('Select a <b>hero</b> to see where they can move.');
      }
    }
    sfx.cancel();
  }

  // ---------- action menu ----------
  openActionMenu() {
    const unit = this.selected;
    this.mode = 'menu';
    this.moveTiles = this.attackTiles = this.aimTiles = this.healTiles = null;
    this.pathPreview = null;
    ui.hideForecast();
    const foesInRange = this.foes().filter((f) =>
      canStrikeFrom(unit, this.grid, unit.x, unit.y, f.x, f.y));
    const ability = classAbility(unit);
    const items = [];
    items.push({
      label: '⚔ Attack', sub: foesInRange.length ? `${foesInRange.length} in range` : 'none in range',
      disabled: !foesInRange.length,
      onPick: () => this.openTargeting(),
    });
    if (ability) {
      const ready = unit.cooldown === 0;
      items.push({
        label: `✦ ${ability.name}`,
        sub: ready ? 'ready' : `in ${unit.cooldown} turns`,
        disabled: !ready,
        onPick: () => this.useAbility(ability),
      });
    }
    if (this.moveSnapshot) {
      items.push({ label: '↩ Undo move', sub: 'reposition', onPick: () => this.cancel() });
    }
    items.push({ label: '⛨ Wait', sub: 'end activation', onPick: () => this.finishActivation(unit) });
    ui.setHint(`<b>${unit.name}</b> — choose an action.`);
    ui.showActionMenu(items, unit.px * TILE + TILE / 2 + 12, unit.py * TILE + TILE / 2 + 12, this.boardWrap);
  }

  openTargeting(preselected = null) {
    const unit = this.selected;
    this.mode = 'target-attack';
    ui.hideActionMenu();
    this.attackTiles = attackTiles(unit, this.grid, [{ x: unit.x, y: unit.y }]);
    this.moveTiles = null;
    ui.setHint(`<b>${unit.name}</b> — click a foe in the red to strike. Forecast shows damage, hit and crit.`);
    if (preselected) {
      this.targeted = preselected;
      ui.showForecast(unit, preselected, combatForecast(unit, preselected, this.grid),
        this.forecastNote(unit, preselected));
      ui.showUnitCard(preselected, this.grid);
    }
  }

  useAbility(ability) {
    const unit = this.selected;
    ui.hideActionMenu();
    this.moveTiles = this.attackTiles = this.pathPreview = null;
    this.pendingAbility = ability;
    if (ability.kind === 'self') {
      this.performBulwark(unit).then(() => this.finishActivation(unit));
    } else if (ability.kind === 'aoe') {
      this.mode = 'aim';
      this.aimTiles = null;
      ui.setHint(`<b>${ability.name}</b> — aim the ${ability.shape === 'plus' ? 'plus' : '3×3'} footprint, click to loose.`);
    } else if (ability.kind === 'heal') {
      this.mode = 'target-heal';
      this.healTiles = new Set();
      for (let y = 0; y < 9; y++) for (let x = 0; x < 12; x++) {
        const d = manhattan(unit.x, unit.y, x, y);
        if (d >= ability.range[0] && d <= ability.range[1]) this.healTiles.add(key(x, y));
      }
      ui.setHint(`<b>${ability.name}</b> — click a wounded ally in the green.`);
    } else if (ability.kind === 'teleport-strike') {
      this.mode = 'target-ability';
      this.attackTiles = new Set();
      for (const foe of this.foes()) {
        if (manhattan(unit.x, unit.y, foe.x, foe.y) <= ability.range[1]) {
          this.attackTiles.add(key(foe.x, foe.y));
        }
      }
      ui.setHint(`<b>${ability.name}</b> — click a foe within ${ability.range[1]} tiles. Guaranteed critical.`);
    }
  }

  finishActivation(unit) {
    unit.acted = true;
    unit.moved = true;
    this.moveSnapshot = null;
    this.clearSelection();
    if (this.checkBattleEnd()) return;
    const remaining = this.heroes().filter((h) => !h.acted);
    if (!remaining.length && this.phase === 'player' && !this.autoPlay) {
      ui.setHint('All heroes have acted — the enemy moves.');
      setTimeout(() => { if (this.screen === 'battle' && this.phase === 'player') this.endTurn(); }, 650);
    } else if (remaining.length) {
      ui.setHint(`<b>${remaining.length}</b> hero${remaining.length > 1 ? 'es' : ''} still to act. ` +
        `Select one, or press <b>End Turn</b>.`);
    }
    ui.showRoster(this.units, null);
  }

  // ---------- movement & combat animation ----------
  tween(durMs, onUpdate) {
    return new Promise((resolve) => {
      this.tweens.push({ t: 0, dur: durMs / this.timeScale, onUpdate, resolve });
    });
  }

  tick(dtMs) {
    for (const fx of this.effects) fx.age += dtMs / 1000 * this.timeScale;
    this.effects = this.effects.filter((fx) => fx.age < fx.life);
    for (const unit of this.units) {
      unit.flash = Math.max(0, unit.flash - dtMs / 220);
      unit.shake = Math.max(0, unit.shake - dtMs / 160);
      if (!unit.alive && unit.deathFade > 0) unit.deathFade = Math.max(0, unit.deathFade - dtMs / 900);
    }
    const done = [];
    for (const tw of this.tweens) {
      tw.t += dtMs;
      const k = Math.min(1, tw.t / tw.dur);
      tw.onUpdate(k);
      if (k >= 1) done.push(tw);
    }
    this.tweens = this.tweens.filter((tw) => !done.includes(tw));
    for (const tw of done) tw.resolve();
  }

  async moveUnitAlong(unit, node) {
    if (unit.side === 'hero' && !unit.moved) {
      this.moveSnapshot = { unit, x: unit.x, y: unit.y };
    }
    const path = pathTo(node);
    this.moveTiles = this.attackTiles = null;
    this.pathPreview = null;
    ui.hideForecast();
    if (path.length > 1) {
      this.busy = true;
      for (let i = 1; i < path.length; i++) {
        const from = path[i - 1], to = path[i];
        unit.facing = to.x > from.x ? 1 : to.x < from.x ? -1 : unit.facing;
        sfx.step();
        await this.tween(112, (k) => {
          unit.px = from.x + (to.x - from.x) * k;
          unit.py = from.y + (to.y - from.y) * k;
          unit.hop = Math.sin(k * Math.PI) * 7;
        });
      }
      unit.hop = 0;
      this.busy = false;
    }
    unit.x = node.x; unit.y = node.y;
    unit.px = node.x; unit.py = node.y;
    unit.moved = true;
  }

  fxText(unit, text, color, size = 26) {
    this.effects.push({
      kind: 'text', text, color, size,
      x: unit.px * TILE + TILE / 2, y: unit.py * TILE + 6,
      age: 0, life: 1.25,
    });
  }

  fxBurst(unit, colors, count = 16, speed = 2.2) {
    const particles = Array.from({ length: count }, () => {
      const a = Math.random() * Math.PI * 2;
      const v = (0.4 + Math.random()) * speed;
      return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.1, r: 2 + Math.random() * 3,
               color: colors[Math.floor(Math.random() * colors.length)] };
    });
    this.effects.push({
      kind: 'burst', particles,
      x: unit.px * TILE + TILE / 2, y: unit.py * TILE + TILE / 2,
      age: 0, life: 0.65,
    });
  }

  async animateStrike(attacker, defender, event) {
    const dx = Math.sign(defender.x - attacker.x) || attacker.facing;
    attacker.facing = dx;
    const ranged = manhattan(attacker.x, attacker.y, defender.x, defender.y) > 1;
    if (attacker.classId === 'mage' || attacker.classId === 'shaman' || attacker.classId === 'wraith') sfx.fire();
    else if (ranged) sfx.bow();
    else sfx.slash();

    const homeX = attacker.px, homeY = attacker.py;
    if (!ranged) {
      await this.tween(150, (k) => {
        attacker.px = homeX + (defender.x - homeX) * 0.38 * Math.sin(k * Math.PI);
        attacker.py = homeY + (defender.y - homeY) * 0.38 * Math.sin(k * Math.PI);
        attacker.hop = Math.sin(k * Math.PI) * 5;
      });
      attacker.px = homeX; attacker.py = homeY; attacker.hop = 0;
    } else {
      await sleep(210 / this.timeScale);
    }

    this.effects.push({
      kind: 'slash',
      x: defender.px * TILE + TILE / 2, y: defender.py * TILE + TILE / 2 - 6,
      angle: Math.atan2(defender.y - attacker.y, defender.x - attacker.x),
      color: event.kind === 'crit' ? '#ffd94d' : '#fdf6e0',
      age: 0, life: 0.34,
    });

    if (event.kind === 'miss') {
      sfx.miss();
      this.fxText(defender, 'MISS', '#dfe6ec', 24);
      ui.logBattle(`<b>${attacker.name}</b> misses ${defender.name} — ${event.why}.`);
      await sleep(360 / this.timeScale);
      return;
    }
    defender.flash = 1;
    defender.shake = event.kind === 'crit' ? 1.4 : 0.8;
    if (event.kind === 'crit') { sfx.crit(); this.shake = 1; } else sfx.hit();
    this.fxText(defender, (event.kind === 'crit' ? 'CRIT ' : '') + '-' + event.damage,
      event.kind === 'crit' ? '#ffd94d' : '#ff7a5c', event.kind === 'crit' ? 32 : 27);
    this.fxBurst(defender, event.forecast.fire ? ['#ff9a3c', '#ffd94d', '#b73a2e'] : ['#e8b84b', '#fdf6e0', '#b73a2e']);
    ui.logBattle(event.kind === 'crit'
      ? `<b>${attacker.name}</b> <span class="bad">crits ${defender.name} for ${event.damage}</span>!`
      : `<b>${attacker.name}</b> hits ${defender.name} for <b>${event.damage}</b>.`);
    ui.showUnitCard(defender, this.grid);
    ui.showRoster(this.units, attacker);
    await sleep(390 / this.timeScale);
    if (event.killed) await this.animateDeath(defender);
  }

  async animateDeath(unit) {
    sfx.death();
    unit.deathFade = 1;
    this.fxBurst(unit, ['#d7e6ec', '#8fb0c0', '#fdf6e0'], 22, 1.6);
    this.fxText(unit, unit.side === 'hero' ? 'FALLEN' : 'SLAIN', unit.side === 'hero' ? '#ff7a5c' : '#a8e063', 24);
    ui.logBattle(unit.side === 'hero'
      ? `<span class="bad">${unit.name} has fallen!</span>`
      : `<span class="good">${unit.name} is slain.</span>`);
    if (unit.side === 'hero') this.campaign.fallen++;
    await sleep(500 / this.timeScale);
  }

  async performAttack(attacker, defender, opts = {}) {
    this.busy = true;
    ui.hideForecast();
    this.attackTiles = this.moveTiles = null;
    const event = resolveStrike(attacker, defender, this.grid, opts);
    await this.animateStrike(attacker, defender, event);
    // Counterattack if the defender lives and can reach back.
    if (defender.alive && !opts.noCounter && this.screen === 'battle') {
      const dist = manhattan(attacker.x, attacker.y, defender.x, defender.y);
      const counterMax = defender.range[1] +
        (defender.range[1] > 1 && terrainAt(this.grid, defender.x, defender.y).highGround ? 1 : 0);
      if (dist >= defender.range[0] && dist <= counterMax) {
        await sleep(180 / this.timeScale);
        const back = resolveStrike(defender, attacker, this.grid);
        await this.animateStrike(defender, attacker, back);
      }
    }
    this.busy = false;
    return event;
  }

  async performAreaAbility(unit, ability, centre) {
    this.busy = true;
    this.aimTiles = null;
    unit.cooldown = ABILITY_COOLDOWN;
    const tiles = areaTiles(ability.shape, centre.x, centre.y);
    const targets = this.units.filter((u) => u.alive && u.side !== unit.side &&
      tiles.some((t) => t.x === u.x && t.y === u.y));
    if (ability.id === 'fireball') sfx.fire(); else sfx.bow();
    for (const t of tiles) {
      this.effects.push({
        kind: 'burst',
        particles: Array.from({ length: 9 }, () => {
          const a = Math.random() * Math.PI * 2, v = 0.5 + Math.random() * 1.6;
          return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.4, r: 2.4 + Math.random() * 3,
                   color: ability.id === 'fireball' ? ['#ff9a3c', '#ffd94d', '#b73a2e'][Math.floor(Math.random() * 3)]
                                                  : ['#dfe6ec', '#c9a86a'][Math.floor(Math.random() * 2)] };
        }),
        x: t.x * TILE + TILE / 2, y: t.y * TILE + TILE / 2, age: 0, life: 0.7,
      });
    }
    ui.logBattle(`<b>${unit.name}</b> unleashes <b>${ability.name}</b>!`);
    await sleep(360 / this.timeScale);
    for (const target of targets) {
      const opts = ability.id === 'rain'
        ? { damageScale: 0.7, noCounter: true }
        : { fire: true, noCounter: true };
      const event = resolveStrike(unit, target, this.grid, opts);
      await this.animateStrike(unit, target, event);
      if (ability.id === 'fireball' && target.alive) {
        target.burnTurns = 2;
        this.fxText(target, 'BURNING', '#ff9a3c', 19);
      }
    }
    if (!targets.length) ui.logBattle('It strikes only empty ground.');
    this.busy = false;
  }

  async performHeal(unit, ally, amount) {
    this.busy = true;
    this.healTiles = null;
    const ability = classAbility(unit);
    if (ability) unit.cooldown = ABILITY_COOLDOWN;
    sfx.heal();
    const healed = healUnit(ally, amount);
    this.effects.push({
      kind: 'ring', color: '#a8e063',
      x: ally.px * TILE + TILE / 2, y: ally.py * TILE + TILE - 10, age: 0, life: 0.8,
    });
    this.fxBurst(ally, ['#a8e063', '#fdf6e0', '#7cc45e'], 14, 1.2);
    this.fxText(ally, '+' + healed, '#a8e063', 27);
    // Mend refreshes a hero who already acted: the combo the cleric exists for.
    let refreshed = false;
    if (ally.side === 'hero' && ally.acted && unit.side === 'hero') {
      ally.acted = false;
      refreshed = true;
    }
    ui.logBattle(`<b>${unit.name}</b> mends ${ally.name} for <span class="good">${healed} HP</span>` +
      (refreshed ? ' — and they may act again!' : '.'));
    ui.showUnitCard(ally, this.grid);
    await sleep(560 / this.timeScale);
    this.busy = false;
  }

  async performBulwark(unit) {
    this.busy = true;
    unit.cooldown = ABILITY_COOLDOWN;
    unit.bulwark = true;
    sfx.confirm();
    this.effects.push({
      kind: 'ring', color: '#bedfff',
      x: unit.px * TILE + TILE / 2, y: unit.py * TILE + TILE - 10, age: 0, life: 0.9,
    });
    this.fxText(unit, 'BULWARK', '#bedfff', 22);
    ui.logBattle(`<b>${unit.name}</b> raises the Bulwark (+5 DEF).`);
    await sleep(520 / this.timeScale);
    this.busy = false;
  }

  async performVanishStrike(unit, foe) {
    this.busy = true;
    this.attackTiles = null;
    unit.cooldown = ABILITY_COOLDOWN;
    // Appear on a free tile beside the foe.
    const spots = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => ({ x: foe.x + dx, y: foe.y + dy }))
      .filter((t) => t.x >= 0 && t.y >= 0 && t.x < 12 && t.y < 9 && !unitAt(this.units, t.x, t.y) &&
        isFinite(terrainAt(this.grid, t.x, t.y).moveCost));
    this.fxBurst(unit, ['#8fb0c0', '#274b52'], 18, 1.4);
    sfx.miss();
    await sleep(260 / this.timeScale);
    if (spots.length) {
      const spot = spots[0];
      unit.x = spot.x; unit.y = spot.y; unit.px = spot.x; unit.py = spot.y;
      unit.facing = Math.sign(foe.x - spot.x) || 1;
    }
    this.fxBurst(unit, ['#8fb0c0', '#fdf6e0'], 14, 1.2);
    ui.logBattle(`<b>${unit.name}</b> vanishes — and strikes from the shadow!`);
    const event = resolveStrike(unit, foe, this.grid, { guaranteedCrit: true, guaranteedHit: true, noCounter: true });
    await this.animateStrike(unit, foe, event);
    this.busy = false;
  }

  // ---------- phases ----------
  async endTurn() {
    if (this.busy || this.screen !== 'battle' || this.phase !== 'player') return;
    this.clearSelection();
    this.dangerTiles = null;
    this.phase = 'enemy';
    ui.setTurnChip('enemy', this.turn);
    ui.showPhaseBanner('ENEMY PHASE', true);
    ui.setHint('The warband moves…');
    sfx.drum();
    await sleep(820 / this.timeScale);
    await this.runEnemyPhase();
    if (this.screen !== 'battle') return;
    this.turn++;
    this.campaign.turns++;
    this.startPlayerTurn();
  }

  async runEnemyPhase() {
    for (const foe of this.units.filter((u) => u.side === 'foe')) {
      if (!foe.alive || this.screen !== 'battle') continue;
      if (this.checkBattleEnd()) return;
      ui.showRoster(this.units, foe);
      ui.showUnitCard(foe, this.grid);
      const plan = planActivation(foe, this.grid, this.units);
      if (plan.path && (plan.path.x !== foe.x || plan.path.y !== foe.y)) {
        await this.moveUnitAlong(foe, plan.path);
      }
      if (plan.type === 'attack' && plan.target.alive) {
        await this.performAttack(foe, plan.target);
      } else if (plan.type === 'aoe') {
        await this.performAreaAbility(foe, classAbility(foe), plan.centre);
      } else if (plan.type === 'vanish' && plan.target.alive) {
        await this.performVanishStrike(foe, plan.target);
      } else if (plan.type === 'heal' && plan.target.alive) {
        await this.performHeal(foe, plan.target, plan.amount);
      } else if (plan.type === 'bulwark') {
        await this.performBulwark(foe);
      } else {
        await sleep(240 / this.timeScale);
      }
      foe.acted = true;
      if (this.checkBattleEnd()) return;
      await sleep(130 / this.timeScale);
    }
  }

  async startPlayerTurn() {
    this.phase = 'player';
    // Start-of-turn effects: burn ticks, forts mend, cooldowns and bulwarks lapse.
    for (const unit of this.units) {
      unit.acted = false;
      unit.moved = false;
      if (!unit.alive) continue;
      if (unit.cooldown > 0) unit.cooldown--;
      unit.bulwark = false;
      if (unit.burnTurns > 0) {
        unit.burnTurns--;
        const dmg = applyBurn(unit);
        this.fxText(unit, '-' + dmg + ' burn', '#ff9a3c', 20);
        ui.logBattle(`${unit.name} burns for ${dmg}.`);
        if (!unit.alive) await this.animateDeath(unit);
      }
      const terrain = terrainAt(this.grid, unit.x, unit.y);
      if (unit.alive && terrain.heals > 0 && unit.hp < unit.maxHp) {
        const healed = healUnit(unit, terrain.heals);
        if (healed > 0) this.fxText(unit, '+' + healed, '#a8e063', 20);
      }
    }
    if (this.checkBattleEnd()) return;
    ui.setTurnChip('player', this.turn);
    ui.showPhaseBanner('PLAYER PHASE');
    ui.setHint(`<b>Turn ${this.turn}</b> — select a hero. ${this.foes().length} foes remain.`);
    ui.showRoster(this.units, null);
    sfx.drum();
    if (this.autoPlay) this.runAutoBattle();
  }

  // ---------- battle end ----------
  checkBattleEnd() {
    if (this.screen !== 'battle') return true;
    const chapter = this.chapter();
    const boss = this.units.find((u) => u.classId === 'warlord');
    const won = chapter.bossObjective ? boss && !boss.alive : this.foes().length === 0;
    const lost = this.heroes().length === 0;
    if (!won && !lost) return false;
    this.screen = won ? 'victory' : 'defeat';
    this.clearSelection();
    const standing = this.heroes().length;
    const rank = !won ? '—'
      : this.turn <= chapter.par && standing === 5 ? 'S'
      : this.turn <= chapter.par + 2 && standing >= 4 ? 'A'
      : standing >= 3 ? 'B' : 'C';
    if (won) {
      sfx.victory();
      const nextUnlocked = Math.min(CHAPTERS.length, this.chapterIndex + 2);
      if (nextUnlocked > this.unlocked) {
        this.unlocked = nextUnlocked;
        localStorage.setItem('ashen-banner-unlocked', String(this.unlocked));
      }
    } else sfx.defeat();

    const isLast = this.chapterIndex === CHAPTERS.length - 1;
    ui.showOverlay({
      kicker: chapter.name.toUpperCase(),
      title: won ? (isLast ? 'The War Is Won' : 'Victory!') : 'The Banner Falls',
      text: won
        ? (isLast
          ? 'Kharvash is dead and the Ashen Keep burns behind you. The banner flies over a quiet ford at last.'
          : 'The field is yours. The banner advances — the warband falls back, and so does the dark.')
        : 'Every hero has fallen. But banners can be raised again: rethink the ground, ' +
          'use the forest and hills, and strike the shaman first.',
      stats: [
        [String(this.turn), 'turns'],
        [`${standing}/5`, 'heroes standing'],
        [rank, 'rank'],
      ],
      actions: [
        ...(won && !isLast ? [{ label: 'Next Chapter ▸', onPick: () => this.startChapter(this.chapterIndex + 1) }] : []),
        { label: won ? 'Replay Chapter' : 'Try Again', secondary: won && !isLast, onPick: () => this.startChapter(this.chapterIndex) },
        { label: 'Title', secondary: true, onPick: () => this.showTitle() },
      ],
      foot: `Par for this chapter is ${chapter.par} turns. Rank S needs par with every hero standing.`,
    });
    return true;
  }

  showTitle() {
    this.screen = 'title';
    ui.showOverlay({
      kicker: 'A TURN-BASED TACTICS GAME',
      title: 'Ashen Banner',
      text: 'Five heroes. Three battlefields. One warlord. Move on the blue, strike in the red, ' +
            'let terrain and timing do the heavy lifting — and read the forecast before you commit.',
      chapters: CHAPTERS.map((ch, i) => ({
        name: ch.name,
        subtitle: ch.subtitle,
        state: i < this.unlocked ? 'PLAY ▸' : 'LOCKED',
        onPick: () => { if (i < this.unlocked) this.startChapter(i); },
      })),
      actions: [{ label: 'Begin the Campaign ▸', onPick: () => this.startChapter(0) }],
      foot: 'Mouse: select, move, strike. Keys: arrows move the cursor, Enter confirms, ' +
            'Tab cycles heroes, E ends the turn, Esc cancels, H help, M sound.',
    });
  }

  showHelp() {
    ui.showOverlay({
      kicker: 'HOW TO PLAY',
      title: 'Field Manual',
      text:
        '<b>Goal.</b> Rout the enemy force — or, in the Keep, kill Warlord Kharvash.<br>' +
        '<b>Your turn.</b> Each hero may move once and act once: attack, use their ability, or wait. ' +
        'Blue tiles are movement, red tiles are strike range, and the forecast shows damage, hit % and crit % both ways.<br>' +
        '<b>Terrain.</b> Forest: +2 DEF, +15 avoid. Hill: +1 range and +2 damage for archers and mages. ' +
        'Fort: +3 DEF and mends 5 HP a turn. Rivers and crags block everyone but wraiths.<br>' +
        '<b>Combos.</b> Knight Bulwark holds a bridge. Mage Fireball burns clusters. Archer Rain softens a 3×3. ' +
        'Cleric Mend can refresh a hero who already acted. Rogue Vanishing Strike is a guaranteed crit.<br>' +
        '<b>Counters.</b> A defender who survives and can reach back will counterattack — the forecast warns you.',
      actions: [{ label: 'Back to Battle', onPick: () => { ui.hideOverlay(); if (this.screen === 'title') this.showTitle(); } }],
      foot: 'Keys: arrows/WASD cursor · Enter confirm · Tab next hero · E end turn · Esc cancel · R restart · M sound.',
    });
  }

  // Playtest driver: both sides use the same AI until the battle ends.
  async runAutoBattle() {
    if (this.screen !== 'battle' || this.phase !== 'player') return;
    for (const hero of this.units.filter((u) => u.side === 'hero')) {
      if (!hero.alive || this.screen !== 'battle') continue;
      const plan = planActivation(hero, this.grid, this.units);
      if (plan.path && (plan.path.x !== hero.x || plan.path.y !== hero.y)) {
        await this.moveUnitAlong(hero, plan.path);
      }
      if (plan.type === 'attack' && plan.target.alive) await this.performAttack(hero, plan.target);
      else if (plan.type === 'aoe') await this.performAreaAbility(hero, classAbility(hero), plan.centre);
      else if (plan.type === 'vanish' && plan.target.alive) await this.performVanishStrike(hero, plan.target);
      else if (plan.type === 'heal' && plan.target.alive) await this.performHeal(hero, plan.target, plan.amount);
      else if (plan.type === 'bulwark') await this.performBulwark(hero);
      hero.acted = true;
      if (this.checkBattleEnd()) return;
    }
    if (this.screen === 'battle') this.endTurn();
  }
}

export { seedRandom };
