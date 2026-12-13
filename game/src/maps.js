// Ashen Banner Tactics — the three-chapter campaign: hand-built maps where
// terrain is the plan (a bridge to hold, a forest to ambush from, a keep to storm).
// Legend: . plains  = road  T forest  ^ hill  # fort  + bridge  ~ river  M crag

export const HEROES = [
  { classId: 'knight', name: 'Ser Aldric' },
  { classId: 'archer', name: 'Wren' },
  { classId: 'mage',   name: 'Maelis' },
  { classId: 'cleric', name: 'Sister June' },
  { classId: 'rogue',  name: 'Fox' },
];

export const CHAPTERS = [
  {
    id: 'ember-ford',
    name: 'Chapter I — Ember Ford',
    subtitle: 'Hold the bridge, break the raiders',
    objective: 'Rout the raider band',
    intro: 'Raiders burned the mill and now hold the far bank. Cross the Ember Ford, ' +
           'use the forest and hills for cover, and rout them before they regroup.',
    par: 7,
    grid: [
      '..T...~..T..',
      '.^..T.+...^.',
      '...T..~.T...',
      '.T....~....T',
      '======+=====',
      '....T.~..T..',
      '.T....~....^',
      '...^..~.T...',
      '..T...~...T.',
    ],
    heroSpawns: [[3, 4], [1, 2], [1, 6], [2, 5], [3, 3]],
    foes: [
      { classId: 'goblin',     name: 'Snag',   x: 8,  y: 3 },
      { classId: 'goblin',     name: 'Pik',    x: 8,  y: 5 },
      { classId: 'brute',      name: 'Ghorza', x: 9,  y: 4 },
      { classId: 'darkarcher', name: 'Vess',   x: 10, y: 2 },
      { classId: 'goblin',     name: 'Mud',    x: 10, y: 6 },
      { classId: 'goblin',     name: 'Rusk',   x: 11, y: 4 },
    ],
  },
  {
    id: 'thornwood',
    name: 'Chapter II — Thornwood Ambush',
    subtitle: 'The forest itself is armed',
    objective: 'Rout the ambushers',
    intro: 'The warband fell back into the Thornwood and set an ambush around the old ' +
           'watch-fort. Forest grants cover, hills grant range — and their shaman ' +
           'keeps mending whoever you wound. Kill it first.',
    par: 9,
    grid: [
      'T.T....TT.T.',
      '.T..^^...T..',
      '..T....T..T.',
      '.T..##...T..',
      '....##..^^..',
      '.T....T....T',
      '..T.T...T.T.',
      '.^...TT...^.',
      'T..T....T..T',
    ],
    heroSpawns: [[2, 4], [1, 2], [1, 5], [1, 6], [2, 3]],
    foes: [
      { classId: 'goblin',     name: 'Snag',   x: 8,  y: 1 },
      { classId: 'darkarcher', name: 'Vess',   x: 9,  y: 3 },
      { classId: 'brute',      name: 'Ghorza', x: 8,  y: 4 },
      { classId: 'shaman',     name: 'Old Hex', x: 10, y: 4 },
      { classId: 'wraith',     name: 'Pale Guest', x: 7, y: 6 },
      { classId: 'goblin',     name: 'Pik',    x: 9,  y: 7 },
      { classId: 'darkarcher', name: 'Mora',   x: 10, y: 6 },
      { classId: 'goblin',     name: 'Mud',    x: 6,  y: 2 },
    ],
  },
  {
    id: 'ashen-keep',
    name: 'Chapter III — The Ashen Keep',
    subtitle: 'End Warlord Kharvash',
    objective: 'Defeat Warlord Kharvash',
    intro: 'Kharvash waits behind his moat in the Ashen Keep, guarded by wraiths and ' +
           'brutes. Storm the bridges, burn the gate guard, and bring the warlord down. ' +
           'His fall ends the war — you need not kill them all.',
    par: 10,
    bossObjective: true,
    grid: [
      '..T..~~..##.',
      '.^...~~.#...',
      '...T.~~....T',
      '.T...++..##.',
      '.....==...#.',
      '.T...++..##.',
      '...T.~~....T',
      '.^...~~.#...',
      '..T..~~..##.',
    ],
    heroSpawns: [[3, 4], [1, 2], [1, 6], [2, 5], [3, 3]],
    foes: [
      { classId: 'warlord',    name: 'Kharvash', x: 10, y: 4 },
      { classId: 'brute',      name: 'Ghorza',   x: 8,  y: 3 },
      { classId: 'brute',      name: 'Urzag',    x: 8,  y: 5 },
      { classId: 'wraith',     name: 'Pale Guest', x: 7, y: 1 },
      { classId: 'wraith',     name: 'Cold Widow', x: 7, y: 7 },
      { classId: 'darkarcher', name: 'Vess',     x: 10, y: 1 },
      { classId: 'shaman',     name: 'Old Hex',  x: 11, y: 4 },
    ],
  },
];
