// Ashen Banner Tactics — input: mouse picking on the canvas and a full
// keyboard scheme (cursor, confirm, cancel, cycle heroes, end turn).
import { TILE } from './config.js';
import { sfx, setSoundEnabled, soundEnabled } from './audio.js';

export function attachInput(game, canvas) {
  const tileFromEvent = (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) * (canvas.width / rect.width) / TILE);
    const y = Math.floor((event.clientY - rect.top) * (canvas.height / rect.height) / TILE);
    return { x, y };
  };

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = tileFromEvent(event);
    if (x >= 0 && y >= 0 && x < 12 && y < 9) game.hoverTile(x, y);
  });

  canvas.addEventListener('click', (event) => {
    const { x, y } = tileFromEvent(event);
    if (x >= 0 && y >= 0 && x < 12 && y < 9) game.clickTile(x, y);
  });

  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    game.cancel();
  });

  window.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    if (k === 'm') { toggleSound(game); return; }
    if (game.screen !== 'battle') return;
    const cursor = game.cursor || { x: 5, y: 4 };
    const move = (dx, dy) => {
      const x = Math.max(0, Math.min(11, cursor.x + dx));
      const y = Math.max(0, Math.min(8, cursor.y + dy));
      game.hoverTile(x, y);
      event.preventDefault();
    };
    if (k === 'arrowleft' || k === 'a') move(-1, 0);
    else if (k === 'arrowright' || k === 'd') move(1, 0);
    else if (k === 'arrowup' || k === 'w') move(0, -1);
    else if (k === 'arrowdown' || k === 's') move(0, 1);
    else if (k === 'enter' || k === ' ') { game.clickTile(cursor.x, cursor.y); event.preventDefault(); }
    else if (k === 'escape') game.cancel();
    else if (k === 'e') game.endTurn();
    else if (k === 'r') game.startChapter(game.chapterIndex);
    else if (k === 'h') game.showHelp();
    else if (k === 'tab') {
      event.preventDefault();
      cycleHero(game);
    }
  });

  document.getElementById('btn-end-turn').addEventListener('click', () => game.endTurn());
  document.getElementById('btn-restart').addEventListener('click', () => {
    if (game.screen === 'battle') game.startChapter(game.chapterIndex);
  });
  document.getElementById('btn-help').addEventListener('click', () => game.showHelp());
  document.getElementById('btn-sound').addEventListener('click', () => toggleSound(game));
}

function toggleSound(game) {
  setSoundEnabled(!soundEnabled());
  document.getElementById('btn-sound').textContent = soundEnabled() ? 'Sound On' : 'Sound Off';
  if (soundEnabled()) sfx.confirm();
}

// Tab: jump the selection to the next hero who can still act.
function cycleHero(game) {
  if (game.phase !== 'player' || game.busy) return;
  const ready = game.heroes().filter((h) => !h.acted);
  if (!ready.length) return;
  const current = game.selected ? ready.indexOf(game.selected) : -1;
  const next = ready[(current + 1) % ready.length];
  game.cursor = { x: next.x, y: next.y };
  game.selectUnit(next);
}
