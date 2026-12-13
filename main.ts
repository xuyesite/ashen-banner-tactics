// Ashen Banner Tactics — hand-in program (Node 22, standard library only).
// The game is the static site under game/ (index.html plus ES modules, fully
// offline). This program copies game/ and screenshots/ beside it into the
// output directory and writes dossier.json — the summary the AI judge reads —
// with the vendored make.fun library, under the scorer's own caps.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   (then open the printed address)

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: dossier text 160 KiB, at most 4 screenshots of 256 KiB,
// game/ at most 993 entries and 48 MiB, paths at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('main.ts: game/, screenshots/ and dossier.json written to ' + out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; list every cap violation we can
  // measure locally so one run shows all the fixes needed.
  console.error('main.ts: dossier refused: ' + err.message);
  for (const line of measureViolations(out)) console.error('  ' + line);
  process.exitCode = 1;
}

// Walk the output tree and report each scorer cap it breaks.
function measureViolations(dir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (rel: string) => {
    for (const entry of readdirSync(join(gameDir, rel), { withFileTypes: true })) {
      const path = rel === '' ? entry.name : rel + '/' + entry.name;
      entries++;
      if (Buffer.byteLength(path) > 1000) problems.push(`game/${path}: path over 1000 bytes`);
      const stat = lstatSync(join(gameDir, path));
      if (stat.isDirectory()) walk(path);
      else if (stat.isFile()) {
        bytes += stat.size;
        if (path === 'index.html' && stat.size > 1024 * 1024) {
          problems.push(`game/index.html: ${stat.size} bytes (max 1 MiB)`);
        }
      } else {
        problems.push(`game/${path}: not a plain file or directory`);
      }
    }
  };
  if (existsSync(gameDir)) walk('');
  else problems.push('game/ is missing');
  if (entries > 993) problems.push(`game/: ${entries} entries (max 993)`);
  if (bytes > 50331648) problems.push(`game/: ${bytes} bytes (max 48 MiB)`);

  const shotsDir = join(dir, 'screenshots');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length < 3 || shots.length > 4) {
      problems.push(`screenshots/: ${shots.length} images (need 3 or 4)`);
    }
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) problems.push(`screenshots/${name}: ${size} bytes (max 256 KiB)`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name}: name must be letters, digits and . _ -`);
      }
    }
  } else {
    problems.push('screenshots/ is missing');
  }
  return problems;
}
