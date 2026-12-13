// Ashen Banner Tactics — boot, render loop, and staged screenshot scenes.
// ?shot=cover|aim|enemy|victory renders a deterministic mid-battle tableau;
// ?auto=1&chapter=N&seed=S plays a full AI-vs-AI battle for playtesting.
import { TILE } from './config.js';
import { Game } from './game.js';
import { attachInput } from './input.js';
import { drawBoard } from './render.js';
import { seedRandom } from './combat.js';
import { pathTo, key } from './board.js';
import { classAbility } from './units.js';
import * as ui from './ui.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const game = new Game(canvas);
window.__game = game;

attachInput(game, canvas);

const shot = params.get('shot');
seedRandom(Number(params.get('seed') || 20261214));

if (shot) {
  stageShot(shot);
} else if (params.get('auto')) {
  game.autoPlay = true;
  game.timeScale = 9;
  game.startChapter(Number(params.get('chapter') || 0), { intro: false });
} else {
  // Title over the first battlefield, so the board is alive behind the card.
  game.startChapter(0, { intro: false });
  game.showTitle();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  if (!shot) game.tick(dt);
  ctx.save();
  if (game.shake > 0 && !shot) {
    ctx.translate((Math.random() - 0.5) * game.shake * 7, (Math.random() - 0.5) * game.shake * 7);
  }
  drawBoard(ctx, game, shot ? 2.35 : now / 1000);
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- screenshot tableaux ----------
function place(unit, x, y, hp) {
  unit.x = x; unit.y = y; unit.px = x; unit.py = y;
  if (hp !== undefined) unit.hp = hp;
  unit.facing = unit.side === 'hero' ? 1 : -1;
}
function byClass(cls, side = 'hero', nth = 0) {
  return game.units.filter((u) => u.classId === cls && u.side === side)[nth];
}
function frozenText(unit, text, color, size = 27) {
  game.effects.push({
    kind: 'text', text, color, size,
    x: unit.px * TILE + TILE / 2, y: unit.py * TILE - 16, age: 0.32, life: 1.25,
  });
}

function stageShot(name) {
  if (name === 'cover') {
    game.startChapter(1, { intro: false }); // Thornwood, mid-battle
    game.turn = 4;
    ui.setTurnChip('player', 4);
    place(byClass('knight'), 5, 4, 24);
    place(byClass('archer'), 5, 1, 21); // on the hill: +1 range
    place(byClass('mage'), 4, 5, 15);
    place(byClass('cleric'), 3, 6, 22);
    const rogue = byClass('rogue');
    place(rogue, 6, 5, 17);
    rogue.acted = true;
    place(byClass('brute', 'foe'), 7, 4, 26);
    place(byClass('shaman', 'foe'), 10, 4, 20);
    place(byClass('darkarcher', 'foe', 0), 9, 3, 15);
    place(byClass('darkarcher', 'foe', 1), 10, 6, 19);
    place(byClass('wraith', 'foe'), 7, 6, 18);
    place(byClass('goblin', 'foe', 0), 8, 1, 9);
    place(byClass('goblin', 'foe', 1), 9, 7, 16);
    place(byClass('goblin', 'foe', 2), 6, 2, 16);
    const knight = byClass('knight');
    game.selectUnit(knight);
    const brute = byClass('brute', 'foe');
    const best = game.bestStrikeTile(knight, brute);
    if (best) game.pathPreview = pathTo(best.node);
    game.previewStrike(brute);
    game.cursor = { x: brute.x, y: brute.y };
    frozenText(byClass('goblin', 'foe', 0), '-9', '#ff7a5c');
    ui.clearLog();
    ui.logBattle('<b>Fox</b> crits Pik for <b>14</b>!', false);
    ui.logBattle('<b>Maelis</b> burns the treeline — Snag is <b>burning</b>.', false);
    ui.logBattle('<b>Wren</b> holds the hill: +1 range, +2 damage.', false);
    ui.logBattle('<b>Turn 4</b> — Ser Aldric advances on the brute.', false);
    ui.showRoster(game.units, knight);
  } else if (name === 'aim') {
    game.startChapter(0, { intro: false }); // Ember Ford, fireball over the bridge
    game.turn = 3;
    ui.setTurnChip('player', 3);
    place(byClass('knight'), 4, 4, 27);
    place(byClass('archer'), 1, 1, 21);
    place(byClass('mage'), 5, 4, 19);
    place(byClass('cleric'), 3, 5, 22);
    place(byClass('rogue'), 5, 5, 20);
    place(byClass('goblin', 'foe', 0), 7, 4, 12);
    place(byClass('goblin', 'foe', 1), 7, 3, 16);
    place(byClass('brute', 'foe'), 8, 4, 30);
    place(byClass('darkarcher', 'foe'), 10, 2, 19);
    place(byClass('goblin', 'foe', 2), 8, 5, 16);
    place(byClass('goblin', 'foe', 3), 11, 4, 16);
    const mage = byClass('mage');
    game.selectUnit(mage);
    game.useAbility(classAbility(mage));
    game.hoverTile(7, 4);
    ui.clearLog();
    ui.logBattle('<b>Ser Aldric</b> holds the bridgehead.', false);
    ui.logBattle('The raiders bunch up on the far bank…', false);
    ui.logBattle('<b>Maelis</b> raises the Ember Staff.', false);
    ui.showRoster(game.units, mage);
  } else if (name === 'enemy') {
    game.startChapter(2, { intro: false }); // The Ashen Keep, enemy phase
    game.turn = 6;
    game.phase = 'enemy';
    ui.setTurnChip('enemy', 6);
    const knight = byClass('knight');
    place(knight, 6, 4, 14);
    knight.bulwark = true;
    place(byClass('archer'), 4, 2, 13);
    place(byClass('mage'), 4, 5, 16);
    place(byClass('cleric'), 3, 6, 18);
    place(byClass('rogue'), 6, 3, 9);
    const warlord = byClass('warlord', 'foe');
    place(warlord, 10, 4, 38);
    warlord.bulwark = true;
    place(byClass('brute', 'foe', 0), 8, 3, 21);
    place(byClass('brute', 'foe', 1), 8, 5, 34);
    place(byClass('wraith', 'foe', 0), 7, 1, 16);
    place(byClass('wraith', 'foe', 1), 7, 7, 11);
    place(byClass('darkarcher', 'foe', 0), 10, 1, 19);
    place(byClass('shaman', 'foe'), 11, 4, 20);
    for (const h of game.heroes()) h.acted = true;
    const banner = document.getElementById('phase-banner');
    document.getElementById('phase-banner-text').textContent = 'ENEMY PHASE';
    banner.classList.add('enemy');
    banner.classList.remove('hidden');
    banner.style.opacity = '1';
    ui.setHint('The warband moves — <b>Ghorza</b> charges the bridge.');
    frozenText(knight, '-11', '#ff7a5c', 30);
    game.effects.push({
      kind: 'slash', x: knight.px * TILE + TILE / 2, y: knight.py * TILE + TILE / 2 - 6,
      angle: Math.PI, color: '#fdf6e0', age: 0.12, life: 0.34,
    });
    ui.clearLog();
    ui.logBattle('<b>Fox</b> slips past the gate guard.', false);
    ui.logBattle('<b>Kharvash</b> raises the black shield.', false);
    ui.logBattle('<b>Ghorza</b> hits Ser Aldric for <b>11</b>.', false);
    ui.showUnitCard(warlord, game.grid);
    ui.showRoster(game.units, byClass('brute', 'foe', 0));
  } else if (name === 'victory') {
    game.startChapter(0, { intro: false });
    game.turn = 6;
    ui.setTurnChip('player', 6);
    place(byClass('knight'), 7, 4, 22);
    place(byClass('archer'), 6, 3, 18);
    place(byClass('mage'), 6, 5, 19);
    place(byClass('cleric'), 5, 4, 22);
    place(byClass('rogue'), 8, 4, 15);
    for (const foe of game.units.filter((u) => u.side === 'foe')) {
      foe.alive = false; foe.hp = 0; foe.deathFade = 0;
    }
    ui.clearLog();
    ui.logBattle('<b>Wren</b> drops the last raider from the hill.', false);
    ui.logBattle('<span class="good">The ford is ours.</span>', false);
    game.checkBattleEnd();
  }
  // Deterministic cursor for the cover/aim shots is set above; keep overlays.
  void key;
}
