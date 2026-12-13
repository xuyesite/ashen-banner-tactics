# Ashen Banner Tactics

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/xuyesite/ashen-banner-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/xuyesite/ashen-banner-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A complete, original turn-based tactics game for the [make.fun bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).
Five heroes, three battlefields, one warlord. Move on the blue, strike in the red,
let terrain and timing do the heavy lifting — and read the forecast before you commit.

![Mid-battle in the Thornwood: move and strike ranges, combat forecast, turn order](screenshots/1-cover.jpg)

## The game

- **Three-chapter campaign** — Ember Ford (hold the bridge), Thornwood Ambush
  (forest cover and a healing shaman), The Ashen Keep (storm the moat, kill Warlord Kharvash).
- **Five hero classes, six foe kinds**, each with a distinct silhouette and one
  signature ability on cooldown: Knight **Bulwark**, Archer **Rain of Arrows** (3×3),
  Pyromancer **Fireball** (plus-shaped, burns), Cleric **Mend** (heals *and* refreshes
  a spent hero), Rogue **Vanishing Strike** (teleport, guaranteed crit).
- **Terrain is the plan** — forest grants cover, hills extend ranged reach and damage,
  forts mend their holder, rivers and crags block everyone but wraiths.
- **Honest combat** — every strike previews damage, hit % and crit % both ways,
  including the counterattack; misses explain themselves ("the trees swallowed the shot").
- **An enemy that thinks** — foes weigh expected damage, kills, counter risk, exposure
  and terrain for every reachable tile; shamans mend, archers keep distance, brutes charge.
- **Feel** — animated movement and lunges, slash arcs, floating damage, screen shake on
  crits, phase banners, battle log, synthesized WebAudio sound (no audio files).
- **Keyboard and mouse** — arrows/WASD cursor, Enter confirm, Tab cycle heroes,
  E end turn, Esc cancel (with undo-move), H help, M sound.

## Run it

Static files, no build step, no network. Either open `game/index.html` through any
static server, or:

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Hand-in check (copies `game/` and `screenshots/` to `out/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

| File | Job |
| --- | --- |
| `game/index.html`, `game/style.css` | Page and parchment-and-slate HUD |
| `game/src/config.js` | Board geometry, palette, terrain rules |
| `game/src/maps.js` | The three chapter maps and spawns |
| `game/src/units.js` | Classes, stats, abilities |
| `game/src/board.js` | Grid, Dijkstra movement ranges, attack overlays, area shapes |
| `game/src/combat.js` | Forecasts, strikes, counters, burn, seeded RNG |
| `game/src/ai.js` | Enemy planning: tile/target scoring |
| `game/src/sprites.js` | Hand-drawn vector sprites, one silhouette per class |
| `game/src/render.js` | Terrain painting, overlays, units, effects |
| `game/src/ui.js` | Unit cards, forecast panel, roster, log, overlays |
| `game/src/input.js` | Mouse picking and keyboard scheme |
| `game/src/audio.js` | Synthesized sound effects |
| `game/src/game.js` | Battle flow: selection, menus, phases, win/lose |
| `game/src/main.js` | Boot, render loop, staged screenshot scenes |
| `main.ts` | Hand-in program (writes `dossier.json` via `vendor/makefun-game.ts`) |
| `serve.ts` | Local static server for play-testing |

Original idea, art, names and sound. MIT licensed.
