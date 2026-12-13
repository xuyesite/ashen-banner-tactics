// Ashen Banner Tactics — board geometry, palette and terrain rules in one place.
export const COLS = 12;
export const ROWS = 9;
export const TILE = 64;
export const BOARD_W = COLS * TILE;
export const BOARD_H = ROWS * TILE;

// Terrain kinds. moveCost is what a unit pays to enter; Infinity is impassable.
// def/avoid are granted to the unit standing on the tile; highGround boosts ranged attacks.
export const TERRAIN = {
  plain:    { name: 'Plains',  moveCost: 1,        def: 0, avoid: 0,  highGround: false, heals: 0 },
  road:     { name: 'Road',    moveCost: 1,        def: 0, avoid: 0,  highGround: false, heals: 0 },
  forest:   { name: 'Forest',  moveCost: 2,        def: 2, avoid: 15, highGround: false, heals: 0 },
  hill:     { name: 'Hill',    moveCost: 2,        def: 1, avoid: 10, highGround: true,  heals: 0 },
  fort:     { name: 'Fort',    moveCost: 2,        def: 3, avoid: 10, highGround: false, heals: 5 },
  bridge:   { name: 'Bridge',  moveCost: 1,        def: 0, avoid: 0,  highGround: false, heals: 0 },
  water:    { name: 'River',   moveCost: Infinity, def: 0, avoid: 0,  highGround: false, heals: 0 },
  mountain: { name: 'Crag',    moveCost: Infinity, def: 0, avoid: 0,  highGround: false, heals: 0 },
};

// Map legend characters used by maps.js.
export const LEGEND = {
  '.': 'plain', '=': 'road', 'T': 'forest', '^': 'hill',
  '#': 'fort', '+': 'bridge', '~': 'water', 'M': 'mountain',
};

export const PALETTE = {
  grassA: '#7fae57', grassB: '#76a550', grassDark: '#679445',
  road: '#c9a86a', roadEdge: '#b08d4f',
  forestFloor: '#5d8a44', trunk: '#6b4a2c', pine: '#2f6b3c', pineLight: '#3f8550', autumn: '#c96f2e',
  hill: '#a8a06b', hillLight: '#bcb57e',
  fort: '#9b958c', fortDark: '#7c766d', fortRoof: '#8c4a3a',
  water: '#3f7fae', waterLight: '#5f9cc4', waterDeep: '#2f648c',
  bridge: '#9a7448', bridgeDark: '#7a5a34',
  mountain: '#8d8a94', mountainDark: '#6e6b76', snow: '#eef2f5',
  moveFill: 'rgba(46, 111, 183, 0.38)', moveEdge: 'rgba(190, 224, 255, 0.95)',
  attackFill: 'rgba(205, 52, 36, 0.48)', attackEdge: '#ff9a7a',
  healFill: 'rgba(77, 143, 58, 0.42)', healEdge: 'rgba(210, 245, 190, 0.95)',
  pathLine: '#fdf6e0', cursor: '#ffd94d',
  heroRing: '#2e6fb7', foeRing: '#b73a2e',
};

export const ABILITY_COOLDOWN = 3;
export const BURN_DAMAGE = 3;
export const BURN_TURNS = 2;
