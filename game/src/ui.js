// Ashen Banner Tactics — the DOM HUD: unit cards, combat forecast, turn-order
// roster, battle log, phase banners and overlay screens around the canvas.
import { CLASSES, classTitle, classAbility } from './units.js';
import { drawUnitSprite, drawClassGlyph } from './sprites.js';
import { terrainAt } from './board.js';

const $ = (id) => document.getElementById(id);

export function setObjective(text) { $('objective-text').textContent = text; }

export function setTurnChip(phase, turn) {
  $('phase-label').textContent = phase === 'player' ? 'Player Phase' : 'Enemy Phase';
  $('turn-label').textContent = 'Turn ' + turn;
  $('turn-chip').classList.toggle('enemy', phase !== 'player');
  $('btn-end-turn').disabled = phase !== 'player';
}

export function setHint(html) { $('hint-text').innerHTML = html; }

export function showPhaseBanner(text, enemy = false) {
  const banner = $('phase-banner');
  $('phase-banner-text').textContent = text;
  banner.classList.toggle('enemy', enemy);
  banner.classList.remove('hidden', 'show');
  void banner.offsetWidth; // restart the animation
  banner.classList.add('show');
  setTimeout(() => banner.classList.add('hidden'), 1550);
}

// Unit card for the hovered/selected unit, with a painted portrait.
export function showUnitCard(unit, grid) {
  const empty = $('unit-card-empty');
  const card = $('unit-card');
  if (!unit) {
    empty.classList.remove('hidden');
    card.classList.add('hidden');
    $('unit-panel-title').textContent = 'Unit';
    return;
  }
  empty.classList.add('hidden');
  card.classList.remove('hidden');
  $('unit-panel-title').textContent = unit.side === 'hero' ? 'Hero' : 'Foe';
  $('unit-name').textContent = unit.name;
  $('unit-class').textContent = classTitle(unit) + ' · ' + CLASSES[unit.classId].weapon;
  const side = $('unit-side');
  side.textContent = unit.side === 'hero' ? 'ASHEN BANNER' : 'ASHEN WARBAND';
  side.className = 'tag ' + (unit.side === 'hero' ? 'hero' : 'foe');

  const frac = Math.max(0, unit.hp / unit.maxHp);
  const fill = $('hp-fill');
  fill.style.width = (frac * 100) + '%';
  fill.className = frac > 0.5 ? '' : frac > 0.25 ? 'low' : 'critical';
  $('hp-text').textContent = `${unit.hp}/${unit.maxHp}`;

  const terrain = terrainAt(grid, unit.x, unit.y);
  const rangeText = unit.range[0] === unit.range[1] ? String(unit.range[0]) : `${unit.range[0]}-${unit.range[1]}`;
  $('unit-stats').innerHTML = [
    ['ATK', unit.atk], ['DEF', unit.def + terrain.def + (unit.bulwark ? 5 : 0)],
    ['MOVE', unit.move], ['RANGE', rangeText],
    ['HIT', unit.hit], ['CRIT', unit.crit + '%'],
    ['SPD', unit.spd], ['TILE', terrain.name],
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');

  const ability = classAbility(unit);
  $('unit-ability').innerHTML = ability
    ? `<b>${ability.name}</b>${unit.cooldown > 0 ? ` (ready in ${unit.cooldown})` : ' (ready)'} — ${ability.text}`
    : `<i>${CLASSES[unit.classId].blurb}</i>`;

  const notes = [];
  if (unit.burnTurns > 0) notes.push(`Burning (${unit.burnTurns} turns)`);
  if (unit.bulwark) notes.push('Bulwark raised (+5 DEF)');
  if (terrain.def > 0) notes.push(`${terrain.name} cover +${terrain.def} DEF`);
  if (terrain.avoid > 0) notes.push(`+${terrain.avoid} avoid`);
  if (terrain.highGround && unit.range[1] > 1) notes.push('High ground: +1 range, +2 damage');
  if (terrain.heals > 0) notes.push(`Fort restores ${terrain.heals} HP each turn`);
  $('unit-status').textContent = notes.join(' · ');

  const portrait = $('unit-portrait');
  const pctx = portrait.getContext('2d');
  pctx.clearRect(0, 0, 72, 72);
  const ghost = { ...unit, flash: 0, facing: 1 };
  drawUnitSprite(pctx, ghost, 36, 68, 1.05, 1.2);
}

// The forecast panel: damage, hit and crit both ways, with the reason lines
// that teach the player why a shot might miss.
export function showForecast(attacker, defender, forecast, note = '') {
  const panel = $('forecast-panel');
  if (!attacker || !defender || !forecast) {
    panel.classList.add('hidden');
    return;
  }
  panel.classList.remove('hidden');
  const row = (who, f, cls) => `
    <div class="fc-row">
      <span class="who" style="color:${cls}">${who}</span>
      <span class="fc-nums"><span class="dmg">${f.damage}</span> dmg ·
      <span class="hit">${f.hit}%</span> hit ·
      <span class="crit">${f.crit}%</span> crit</span>
    </div>`;
  let html = row(`${attacker.name} → ${defender.name}`, forecast.strike, '#2e6fb7');
  if (forecast.counter) {
    html += `<div class="fc-vs">counterattack</div>`;
    html += row(`${defender.name} → ${attacker.name}`, forecast.counter, '#b73a2e');
  } else {
    html += `<div class="fc-note">No counterattack — ${defender.name} cannot reach back.</div>`;
  }
  if (forecast.strike.damage >= defender.hp && forecast.strike.hit >= 70) {
    html += `<div class="fc-note"><b>Lethal if it lands.</b></div>`;
  }
  if (note) html += `<div class="fc-note">${note}</div>`;
  $('forecast-body').innerHTML = html;
}

export function hideForecast() { $('forecast-panel').classList.add('hidden'); }

// Turn order: heroes first in activation order, then foes; acted units dim.
export function showRoster(units, activeUnit) {
  const order = [...units].sort((a, b) =>
    (a.side === b.side ? a.id - b.id : a.side === 'hero' ? -1 : 1));
  $('roster').innerHTML = order.map((u) => {
    const cls = [!u.alive ? 'dead' : '', u.acted ? 'acted' : '', u === activeUnit ? 'active' : ''].join(' ');
    const color = u.side === 'hero' ? '#2e6fb7' : '#b73a2e';
    const state = !u.alive ? 'fallen' : u.acted ? 'done' : `${u.hp}/${u.maxHp} HP`;
    return `<li class="${cls}"><span class="dot" style="background:${color}"></span>` +
      `<span>${u.name}</span>` +
      `<span class="hp">${state}</span></li>`;
  }).join('');
}

export function logBattle(html, fresh = true) {
  const log = $('battle-log');
  const li = document.createElement('li');
  li.innerHTML = html;
  if (fresh) log.prepend(li); else log.append(li);
  while (log.children.length > 7) log.removeChild(log.lastChild);
}

export function clearLog() { $('battle-log').innerHTML = ''; }

// Overlay screens: title, chapter intro, victory, defeat, help.
export function showOverlay({ kicker, title, text, stats, chapters, actions, foot }) {
  const overlay = $('overlay');
  overlay.classList.remove('hidden');
  $('overlay-kicker').textContent = kicker || 'ASHEN BANNER TACTICS';
  $('overlay-title').textContent = title;
  $('overlay-text').innerHTML = text || '';

  const statsEl = $('overlay-stats');
  if (stats && stats.length) {
    statsEl.classList.remove('hidden');
    statsEl.innerHTML = stats.map(([v, label]) => `<div><b>${v}</b><span>${label}</span></div>`).join('');
  } else statsEl.classList.add('hidden');

  const listEl = $('chapter-list');
  if (chapters && chapters.length) {
    listEl.classList.remove('hidden');
    listEl.innerHTML = '';
    for (const ch of chapters) {
      const btn = document.createElement('button');
      btn.innerHTML = `<span><span class="ch-name">${ch.name}</span><br>` +
        `<span class="ch-sub">${ch.subtitle}</span></span>` +
        `<span class="ch-state${ch.state.startsWith('LOCKED') ? ' locked' : ''}">${ch.state}</span>`;
      btn.addEventListener('click', ch.onPick);
      listEl.appendChild(btn);
    }
  } else listEl.classList.add('hidden');

  const actionsEl = $('overlay-actions');
  actionsEl.innerHTML = '';
  for (const action of actions || []) {
    const btn = document.createElement('button');
    btn.textContent = action.label;
    if (action.secondary) btn.className = 'secondary';
    btn.addEventListener('click', action.onPick);
    actionsEl.appendChild(btn);
  }
  $('overlay-foot').innerHTML = foot || '';
}

export function hideOverlay() { $('overlay').classList.add('hidden'); }

// The floating action menu beside the active unit.
export function showActionMenu(items, anchorPx, anchorPy, boardWrap) {
  const menu = $('action-menu');
  menu.innerHTML = '';
  menu.classList.remove('hidden');
  for (const item of items) {
    const btn = document.createElement('button');
    btn.disabled = !!item.disabled;
    btn.innerHTML = `<span>${item.label}</span><span class="sub">${item.sub || ''}</span>`;
    btn.addEventListener('click', () => item.onPick());
    menu.appendChild(btn);
  }
  const wrapRect = boardWrap.getBoundingClientRect();
  const menuW = 190;
  let left = anchorPx + 18;
  if (left + menuW > wrapRect.width - 8) left = anchorPx - menuW - 6;
  menu.style.left = Math.max(8, left) + 'px';
  menu.style.top = Math.max(8, Math.min(anchorPy - 30, wrapRect.height - 190)) + 'px';
}

export function hideActionMenu() { $('action-menu').classList.add('hidden'); }

export { drawClassGlyph };
