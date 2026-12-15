// Dua Warung, Satu Beda — entry program for the make.fun spot-the-difference
// bounty. The playable game lives in game/ as plain static files (offline,
// no network, no build step). This program hands the entry in: it copies
// game/ and screenshots/ from beside this file into the output directory
// (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes dossier.json
// with the vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   Serve the game locally with any static server, e.g. inside game/:
//   python3 -m http.server 8080

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The output directory itself must survive (the grader owns it): clear only
// the entries inside it, never the folder. This keeps repeat runs identical
// and leaves no stale files behind.
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}

cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this bounty: the dossier text budget, at most 4
// screenshots of at most 256 KiB each, and the game tree limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written: game/ + screenshots/ handed in.');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: buildDossier refuses this entry: ${err.message}`);
  if (err.limit) console.error(`  cap exceeded: ${err.limit}`);
  console.error('  check: screenshots/ holds 3-4 PNG/JPEG files, each at most 262144 bytes;');
  console.error('  game/index.html exists; game/ holds at most 993 entries and 50331648 bytes.');
  process.exitCode = 1;
}
