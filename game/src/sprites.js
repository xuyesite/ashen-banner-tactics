// Ashen Banner Tactics — hand-drawn vector sprites. Every class reads by
// silhouette alone: plume and shield, hood and bow, tall hat, twin daggers,
// horned mask, drifting wraith. Heroes wear blue and gold, foes ash and crimson.

const OUTLINE = 'rgba(28, 20, 12, 0.55)';

function shape(ctx, fill, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function blob(ctx, fill, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function limb(ctx, color, x1, y1, x2, y2, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function head(ctx, skin, x, y, r = 8.5) {
  blob(ctx, skin, x, y, r, r * 1.05);
  // eyes, looking toward facing (+x in local space)
  ctx.fillStyle = '#241a10';
  ctx.beginPath(); ctx.arc(x + r * 0.38, y - 0.5, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + r * 0.05, y - 0.5, 1.3, 0, Math.PI * 2); ctx.fill();
}

const SKIN = '#f0c297';
const GOBLIN_SKIN = '#7fae4c';
const ORC_SKIN = '#6d8a52';

// Each painter draws in local space: origin at the feet, facing +x, ~52px tall.
const PAINTERS = {
  knight(ctx, t) {
    const bob = Math.sin(t * 2.2) * 0.8;
    limb(ctx, '#5b6672', -5, -12, -6, 0, 6); limb(ctx, '#5b6672', 5, -12, 7, 0, 6); // greaves
    shape(ctx, '#aeb9c4', [[-11, -34 + bob], [11, -34 + bob], [9, -12], [-9, -12]]); // cuirass
    shape(ctx, '#2e6fb7', [[-11, -34 + bob], [11, -34 + bob], [10, -27 + bob], [-10, -27 + bob]]); // tabard band
    blob(ctx, '#e8b84b', 0, -23 + bob, 3.4, 3.4); // sun emblem
    // shield on the front arm
    shape(ctx, '#2e6fb7', [[8, -36 + bob], [19, -33 + bob], [18, -16], [13, -9], [8, -16]]);
    shape(ctx, '#e8b84b', [[11, -32 + bob], [16, -31 + bob], [13.5, -22 + bob]]);
    limb(ctx, '#8b98a5', -9, -30 + bob, -16, -20 + bob, 6); // sword arm
    limb(ctx, '#dfe6ec', -16, -20 + bob, -24, -34 + bob, 4); // blade
    limb(ctx, '#8a6414', -18, -17 + bob, -13, -23 + bob, 3.4); // guard
    head(ctx, SKIN, 0, -42 + bob);
    shape(ctx, '#c3cedb', [[-9.5, -44 + bob], [9.5, -44 + bob], [8, -52 + bob], [-8, -52 + bob]]); // helm
    shape(ctx, '#2e6fb7', [[-2, -52 + bob], [-13, -58 + bob], [-6, -50 + bob]]); // plume
  },
  archer(ctx, t) {
    const bob = Math.sin(t * 2.6) * 0.9;
    shape(ctx, '#3f6b35', [[-9, -32 + bob], [8, -32 + bob], [11, 0], [-12, 0]]); // cloak
    shape(ctx, '#5d8a44', [[-9, -32 + bob], [8, -32 + bob], [6, -18 + bob], [-7, -18 + bob]]);
    limb(ctx, '#4a3826', 3, -12, 8, 0, 5.5); limb(ctx, '#4a3826', -4, -12, -7, 0, 5.5);
    head(ctx, SKIN, 1, -40 + bob);
    shape(ctx, '#2f5a2a', [[-9, -38 + bob], [10, -38 + bob], [4, -53 + bob], [-6, -51 + bob]]); // hood
    limb(ctx, '#7a5a34', 13, -46 + bob, 17, -26 + bob, 3.4); // bow upper
    limb(ctx, '#7a5a34', 17, -26 + bob, 13, -6, 3.4); // bow lower
    limb(ctx, 'rgba(240,230,210,0.9)', 13, -46 + bob, 13, -6, 1.2); // string
    limb(ctx, '#c9a86a', -8, -34 + bob, -13, -22 + bob, 4.5); // quiver
    blob(ctx, '#e8b84b', 0, -26 + bob, 2.6, 2.6); // clasp
  },
  mage(ctx, t) {
    const bob = Math.sin(t * 2.0) * 1.0;
    shape(ctx, '#5b3a8c', [[-8, -34 + bob], [9, -34 + bob], [13, 0], [-13, 0]]); // robe
    shape(ctx, '#7a55b0', [[-8, -34 + bob], [9, -34 + bob], [7, -20 + bob], [-6, -20 + bob]]);
    shape(ctx, '#e8b84b', [[-12, -4], [12, -4], [13, 0], [-13, 0]]); // hem trim
    head(ctx, SKIN, 0, -41 + bob);
    shape(ctx, '#4a2c78', [[-13, -45 + bob], [13, -45 + bob], [3, -66 + bob], [-3, -52 + bob]]); // tall hat
    blob(ctx, '#ffd94d', 3, -66 + bob, 3, 3);
    limb(ctx, '#6b4a2c', 13, -40 + bob, 15, -2, 4); // staff
    const glow = 0.65 + Math.sin(t * 4) * 0.35;
    ctx.save();
    ctx.globalAlpha = glow;
    blob(ctx, '#ff9a3c', 13, -45 + bob, 6, 6);
    blob(ctx, '#ffd94d', 13, -45 + bob, 3.2, 3.2);
    ctx.restore();
  },
  cleric(ctx, t) {
    const bob = Math.sin(t * 2.3) * 0.8;
    shape(ctx, '#f3ead6', [[-9, -33 + bob], [9, -33 + bob], [12, 0], [-12, 0]]); // white robe
    shape(ctx, '#e8b84b', [[-9, -33 + bob], [9, -33 + bob], [8, -26 + bob], [-8, -26 + bob]]);
    shape(ctx, '#b73a2e', [[-2, -24 + bob], [2, -24 + bob], [2, -14], [-2, -14]]); // stole
    head(ctx, SKIN, 0, -41 + bob);
    shape(ctx, '#8a5a34', [[-9, -42 + bob], [9, -42 + bob], [8, -50 + bob], [-8, -50 + bob]]); // hair
    blob(ctx, '#fff3c4', 0, -53 + bob, 7, 2.4); // halo hint
    limb(ctx, '#8a6414', 12, -30 + bob, 17, -16 + bob, 4); // mace haft
    blob(ctx, '#c9a86a', 18, -14 + bob, 5.5, 5.5); // mace head
    limb(ctx, '#d8c49a', -9, -29 + bob, -14, -18 + bob, 5.5);
  },
  rogue(ctx, t) {
    const bob = Math.sin(t * 3.1) * 1.1;
    shape(ctx, '#274b52', [[-8, -31 + bob], [8, -31 + bob], [10, -8], [-11, -8]]); // cloak
    limb(ctx, '#1d363c', 3, -10, 10, 0, 5.5); limb(ctx, '#1d363c', -4, -10, -9, 0, 5.5);
    shape(ctx, '#c9962e', [[-8, -31 + bob], [8, -31 + bob], [7, -25 + bob], [-7, -25 + bob]]); // scarf band
    head(ctx, SKIN, 1, -39 + bob);
    shape(ctx, '#1d363c', [[-9, -37 + bob], [11, -37 + bob], [5, -52 + bob], [-5, -50 + bob]]); // hood
    limb(ctx, '#dfe6ec', 10, -24 + bob, 19, -17 + bob, 3.4); // dagger front
    limb(ctx, '#dfe6ec', -9, -23 + bob, -17, -29 + bob, 3.4); // dagger back
    blob(ctx, '#e8b84b', 0, -19 + bob, 2.4, 2.4);
  },
  goblin(ctx, t) {
    const bob = Math.sin(t * 3.6) * 1.2;
    shape(ctx, '#7a5a34', [[-8, -26 + bob], [8, -26 + bob], [9, -8], [-9, -8]]); // rags
    limb(ctx, GOBLIN_SKIN, 3, -9, 8, 0, 5); limb(ctx, GOBLIN_SKIN, -3, -9, -7, 0, 5);
    head(ctx, GOBLIN_SKIN, 1, -33 + bob, 8);
    shape(ctx, GOBLIN_SKIN, [[-6, -38 + bob], [-17, -44 + bob], [-8, -31 + bob]]); // ear back
    shape(ctx, GOBLIN_SKIN, [[7, -38 + bob], [16, -46 + bob], [9, -32 + bob]]); // ear front
    blob(ctx, '#3a2c1c', 2, -40 + bob, 6, 3.4); // hair tuft
    limb(ctx, '#c9ced4', 9, -20 + bob, 18, -14 + bob, 3.2); // shiv
    limb(ctx, GOBLIN_SKIN, -8, -22 + bob, -14, -13 + bob, 4.5);
  },
  brute(ctx, t) {
    const bob = Math.sin(t * 1.7) * 0.7;
    limb(ctx, '#4a4038', -7, -14, -9, 0, 8); limb(ctx, '#4a4038', 7, -14, 10, 0, 8);
    shape(ctx, '#5d5348', [[-15, -38 + bob], [15, -38 + bob], [12, -13], [-12, -13]]); // bulk
    shape(ctx, '#8c2f24', [[-15, -38 + bob], [15, -38 + bob], [13, -29 + bob], [-13, -29 + bob]]); // war paint band
    blob(ctx, ORC_SKIN, -14, -33 + bob, 7, 8); blob(ctx, ORC_SKIN, 14, -33 + bob, 7, 8); // shoulders
    head(ctx, ORC_SKIN, 0, -46 + bob, 9.5);
    shape(ctx, '#3a3f46', [[-10, -50 + bob], [10, -50 + bob], [8, -57 + bob], [-8, -57 + bob]]); // helm
    shape(ctx, '#d8cfb8', [[-9, -54 + bob], [-17, -62 + bob], [-6, -49 + bob]]); // horn
    shape(ctx, '#d8cfb8', [[9, -54 + bob], [17, -62 + bob], [6, -49 + bob]]);
    limb(ctx, '#6b4a2c', 15, -30 + bob, 22, -12 + bob, 5); // axe haft
    shape(ctx, '#aeb9c4', [[20, -20 + bob], [30, -16 + bob], [27, -4], [19, -8]]); // axe head
    shape(ctx, '#f3ead6', [[-3, -40 + bob], [0, -36 + bob], [3, -40 + bob]]); // tusks hint
  },
  darkarcher(ctx, t) {
    const bob = Math.sin(t * 2.6) * 0.9;
    shape(ctx, '#33302e', [[-9, -32 + bob], [8, -32 + bob], [11, 0], [-12, 0]]);
    shape(ctx, '#8c2f24', [[-9, -32 + bob], [8, -32 + bob], [7, -25 + bob], [-8, -25 + bob]]); // crimson scarf
    limb(ctx, '#242220', 3, -12, 8, 0, 5.5); limb(ctx, '#242220', -4, -12, -7, 0, 5.5);
    head(ctx, '#d9b48c', 1, -40 + bob);
    shape(ctx, '#1e1c1a', [[-9, -38 + bob], [10, -38 + bob], [4, -53 + bob], [-6, -51 + bob]]);
    limb(ctx, '#4a3826', 13, -46 + bob, 17, -26 + bob, 3.4);
    limb(ctx, '#4a3826', 17, -26 + bob, 13, -6, 3.4);
    limb(ctx, 'rgba(240,230,210,0.85)', 13, -46 + bob, 13, -6, 1.2);
  },
  shaman(ctx, t) {
    const bob = Math.sin(t * 2.1) * 0.9;
    shape(ctx, '#4a3a5c', [[-9, -33 + bob], [9, -33 + bob], [12, 0], [-12, 0]]); // robe
    shape(ctx, '#b73a2e', [[-9, -33 + bob], [9, -33 + bob], [8, -26 + bob], [-8, -26 + bob]]);
    head(ctx, GOBLIN_SKIN, 0, -41 + bob);
    shape(ctx, '#e8dfc8', [[-8, -46 + bob], [8, -46 + bob], [6, -34 + bob], [-6, -34 + bob]]); // bone mask
    ctx.fillStyle = '#241a10';
    ctx.beginPath(); ctx.arc(3.4, -41 + bob, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-3.4, -41 + bob, 1.8, 0, Math.PI * 2); ctx.fill();
    shape(ctx, '#d8cfb8', [[-7, -47 + bob], [-15, -56 + bob], [-4, -44 + bob]]); // horns
    shape(ctx, '#d8cfb8', [[7, -47 + bob], [15, -56 + bob], [4, -44 + bob]]);
    limb(ctx, '#6b4a2c', 13, -42 + bob, 15, -2, 4); // totem staff
    blob(ctx, '#e8dfc8', 13, -47 + bob, 5.5, 6.5); // skull
    ctx.fillStyle = '#7ee08a';
    ctx.beginPath(); ctx.arc(14.5, -47 + bob, 1.7, 0, Math.PI * 2); ctx.fill();
  },
  wraith(ctx, t) {
    const hover = Math.sin(t * 1.8) * 2.4 - 4;
    ctx.save();
    ctx.globalAlpha = 0.88;
    shape(ctx, '#b9cdd6', [[-10, -38 + hover], [10, -38 + hover], [13, -6 + hover], [6, -12 + hover], [0, -4 + hover], [-6, -12 + hover], [-13, -6 + hover]]);
    shape(ctx, '#8fb0c0', [[-10, -38 + hover], [10, -38 + hover], [8, -26 + hover], [-8, -26 + hover]]);
    blob(ctx, '#d7e6ec', 0, -44 + hover, 9, 10); // hood head
    ctx.fillStyle = '#12303c';
    ctx.beginPath(); ctx.ellipse(2, -43 + hover, 5.5, 6.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8ef2ff';
    ctx.beginPath(); ctx.arc(4.4, -44 + hover, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0.2, -44 + hover, 1.5, 0, Math.PI * 2); ctx.fill();
    limb(ctx, '#b9cdd6', 9, -30 + hover, 18, -20 + hover, 5); // reaching arm
    limb(ctx, '#b9cdd6', -9, -30 + hover, -16, -22 + hover, 5);
    ctx.restore();
  },
  warlord(ctx, t) {
    const bob = Math.sin(t * 1.9) * 0.7;
    shape(ctx, '#6d2018', [[-14, -40 + bob], [-4, -40 + bob], [-16, 0], [-20, 0]]); // cape
    limb(ctx, '#2e3138', -6, -14, -8, 0, 7.5); limb(ctx, '#2e3138', 6, -14, 9, 0, 7.5);
    shape(ctx, '#3a3f46', [[-14, -40 + bob], [14, -40 + bob], [11, -13], [-11, -13]]); // black plate
    shape(ctx, '#8c2f24', [[-14, -40 + bob], [14, -40 + bob], [12, -31 + bob], [-12, -31 + bob]]);
    blob(ctx, '#e8b84b', 0, -24 + bob, 4, 4); // ash sigil
    blob(ctx, '#4a4f57', -14, -35 + bob, 7.5, 8.5); blob(ctx, '#4a4f57', 14, -35 + bob, 7.5, 8.5); // pauldrons
    head(ctx, '#d9b48c', 0, -48 + bob, 9.5);
    shape(ctx, '#24272c', [[-10, -52 + bob], [10, -52 + bob], [8, -60 + bob], [-8, -60 + bob]]); // helm
    shape(ctx, '#d8cfb8', [[-9, -57 + bob], [-19, -68 + bob], [-5, -52 + bob]]); // great horns
    shape(ctx, '#d8cfb8', [[9, -57 + bob], [19, -68 + bob], [5, -52 + bob]]);
    limb(ctx, '#c9ced4', 15, -28 + bob, 26, -44 + bob, 5); // Ashreaver raised
    limb(ctx, '#8a6414', 12, -24 + bob, 18, -31 + bob, 3.6);
  },
};

// Draw one unit centred on (cx, feetY). facing flips the sprite horizontally.
export function drawUnitSprite(ctx, unit, cx, feetY, scale, time) {
  const painter = PAINTERS[unit.classId] || PAINTERS.knight;
  ctx.save();
  ctx.translate(cx, feetY);
  ctx.scale(scale * unit.facing, scale);
  if (unit.flash > 0) {
    ctx.shadowColor = 'rgba(255,255,255,0.95)';
    ctx.shadowBlur = 18 * unit.flash;
  }
  painter(ctx, time + unit.id * 1.37);
  ctx.restore();
}

// Small class glyph used in the roster and forecast (drawn, never an emoji).
export function drawClassGlyph(ctx, classId, cx, cy, r, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const s = r / 10;
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.beginPath();
  switch (classId) {
    case 'knight': case 'warlord': // shield
      ctx.moveTo(-6, -8); ctx.lineTo(6, -8); ctx.lineTo(6, 2); ctx.lineTo(0, 9); ctx.lineTo(-6, 2);
      ctx.closePath(); ctx.fill(); break;
    case 'archer': case 'darkarcher': // bow
      ctx.arc(-2, 0, 8, -1.2, 1.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3.4, -7.4); ctx.lineTo(3.4, 7.4); ctx.stroke(); break;
    case 'mage': // flame
      ctx.moveTo(0, -9); ctx.quadraticCurveTo(7, -1, 4, 5); ctx.quadraticCurveTo(2, 9, 0, 9);
      ctx.quadraticCurveTo(-2, 9, -4, 5); ctx.quadraticCurveTo(-7, -1, 0, -9); ctx.fill(); break;
    case 'cleric': case 'shaman': // cross / totem
      ctx.fillRect(-2, -9, 4, 18); ctx.fillRect(-7, -4, 14, 4); break;
    case 'rogue': // dagger
      ctx.moveTo(6, -9); ctx.lineTo(2, 3); ctx.lineTo(-4, 8); ctx.lineTo(-7, 5); ctx.lineTo(-1, -1);
      ctx.closePath(); ctx.fill(); break;
    case 'brute': // axe
      ctx.moveTo(-6, 9); ctx.lineTo(4, -6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1, -9); ctx.quadraticCurveTo(10, -6, 8, 2); ctx.quadraticCurveTo(4, -1, 1, -2);
      ctx.closePath(); ctx.fill(); break;
    case 'wraith': // ghost
      ctx.arc(0, -2, 7, Math.PI, 0); ctx.lineTo(7, 8); ctx.lineTo(3.5, 4); ctx.lineTo(0, 8);
      ctx.lineTo(-3.5, 4); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill(); break;
    default: // goblin fang
      ctx.moveTo(-6, -8); ctx.lineTo(0, 8); ctx.lineTo(6, -8); ctx.lineTo(2, -8); ctx.lineTo(0, 2); ctx.lineTo(-2, -8);
      ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
