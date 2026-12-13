// Ashen Banner Tactics — unit classes, heroes, foes and their signature abilities.
// Every class has a distinct silhouette (drawn in sprites.js), a weapon range band
// and one ability on a cooldown, so positioning and combos decide battles.

export const CLASSES = {
  knight: {
    title: 'Knight', weapon: 'Oathblade', range: [1, 1], move: 5,
    hp: 30, atk: 11, def: 7, spd: 5, hit: 88, crit: 5,
    ability: { id: 'bulwark', name: 'Bulwark', kind: 'self',
      text: 'Raise the shield: +5 DEF and foes must target you first, until your next turn.' },
    blurb: 'Armoured wall of the banner. Holds bridges and doors.',
  },
  archer: {
    title: 'Archer', weapon: 'Yew Longbow', range: [2, 3], move: 5,
    hp: 21, atk: 10, def: 3, spd: 8, hit: 92, crit: 12,
    ability: { id: 'rain', name: 'Rain of Arrows', kind: 'aoe', range: [2, 4], shape: 'square3',
      text: 'Loose a volley over a 3x3 area at range 2-4 for 70% damage. Hills extend its reach.' },
    blurb: 'Kills from two fields away. Deadly on high ground, fragile up close.',
  },
  mage: {
    title: 'Pyromancer', weapon: 'Ember Staff', range: [1, 2], move: 5,
    hp: 19, atk: 13, def: 2, spd: 6, hit: 86, crit: 8,
    ability: { id: 'fireball', name: 'Fireball', kind: 'aoe', range: [1, 3], shape: 'plus',
      text: 'Hurl a fireball in a plus shape: full damage and burns foes for 2 turns.' },
    blurb: 'Burns clustered foes. Fire ignores half of armour.',
  },
  cleric: {
    title: 'Cleric', weapon: 'Dawn Mace', range: [1, 1], move: 5,
    hp: 22, atk: 7, def: 4, spd: 6, hit: 84, crit: 3,
    ability: { id: 'mend', name: 'Mend', kind: 'heal', range: [1, 2], amount: 13,
      text: 'Restore 13 HP to an ally at range 1-2. A healed ally may act again if they already moved.' },
    blurb: 'Keeps the banner standing. Mend can refresh a spent hero.',
  },
  rogue: {
    title: 'Rogue', weapon: 'Twin Fangs', range: [1, 1], move: 7,
    hp: 22, atk: 10, def: 3, spd: 11, hit: 94, crit: 22,
    ability: { id: 'vanish', name: 'Vanishing Strike', kind: 'teleport-strike', range: [1, 4],
      text: 'Slip through shadow to a foe within 4 tiles and strike with a guaranteed critical.' },
    blurb: 'Fastest feet on the field. Crits finish what knights start.',
  },

  goblin: {
    title: 'Goblin Skirmisher', weapon: 'Rusty Shiv', range: [1, 1], move: 6,
    hp: 16, atk: 8, def: 2, spd: 9, hit: 82, crit: 8,
    ability: null, blurb: 'Quick, cowardly, and never alone for long.',
  },
  brute: {
    title: 'Orc Brute', weapon: 'Cleave Axe', range: [1, 1], move: 4,
    hp: 34, atk: 13, def: 5, spd: 3, hit: 78, crit: 6,
    ability: null, blurb: 'A walking siege engine. Kite it or burn it.',
  },
  darkarcher: {
    title: 'Ash Archer', weapon: 'Blackwood Bow', range: [2, 3], move: 5,
    hp: 19, atk: 10, def: 2, spd: 7, hit: 88, crit: 10,
    ability: null, blurb: 'Picks off whoever steps into the open.',
  },
  shaman: {
    title: 'Hex Shaman', weapon: 'Bone Totem', range: [1, 2], move: 5,
    hp: 20, atk: 11, def: 2, spd: 6, hit: 84, crit: 5,
    ability: { id: 'hexmend', name: 'Hex Mend', kind: 'heal', range: [1, 2], amount: 8,
      text: 'Knits a wounded ally back together.' },
    blurb: 'Heals the warband. Kill it first.',
  },
  wraith: {
    title: 'Grave Wraith', weapon: 'Soul Chill', range: [1, 2], move: 5,
    hp: 16, atk: 11, def: 1, spd: 10, hit: 90, crit: 14,
    ability: null, blurb: 'Drifts over rivers and crags alike. Fire hurts it most.',
  },
  warlord: {
    title: 'Warlord Kharvash', weapon: 'Ashreaver', range: [1, 1], move: 5,
    hp: 40, atk: 14, def: 7, spd: 6, hit: 88, crit: 12,
    ability: { id: 'bulwark', name: 'Bulwark', kind: 'self',
      text: 'Raises the black shield: +5 DEF until his next turn.' },
    blurb: 'The Ashen Warlord. End him and the war ends.',
  },
};

let nextUnitId = 1;

// Build one living unit instance from a class and a spawn point.
export function makeUnit(classId, side, name, x, y) {
  const c = CLASSES[classId];
  return {
    id: nextUnitId++, classId, side, name, x, y,
    hp: c.hp, maxHp: c.hp,
    atk: c.atk, def: c.def, spd: c.spd, hit: c.hit, crit: c.crit,
    move: c.move, range: [...c.range],
    acted: false, moved: false, alive: true,
    cooldown: 0, burnTurns: 0, bulwark: false,
    // render-only state
    px: x, py: y, hop: 0, flash: 0, shake: 0, deathFade: 0, facing: side === 'hero' ? 1 : -1,
  };
}

export function classTitle(unit) { return CLASSES[unit.classId].title; }
export function classAbility(unit) { return CLASSES[unit.classId].ability; }
export function isRanged(unit) { return unit.range[1] > 1; }
