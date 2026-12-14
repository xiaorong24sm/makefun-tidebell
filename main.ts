// TIDEBELL — Ring the Deep, Read the Surge.
// Entry point for the make.fun fishing bounty (Node 22, standard library only).
//
// The playable game lives in game/ as plain static files: game/index.html plus
// its ES modules, no libraries and no network requests, so it runs offline in
// a desktop browser. This script is only the hand-in step: it stages game/ and
// screenshots/ into the output directory and asks the vendored make.fun helper
// to summarise that staging area into dossier.json for the judge.
//
// Where things land:
//   - In the grader, the output directory is /output.
//   - Locally, set MAKEFUN_OUTPUT_DIR to stand in for it, e.g.
//       MAKEFUN_OUTPUT_DIR=/tmp/tidebell-out node main.ts
//     then inspect /tmp/tidebell-out/dossier.json before submitting.
//
// TIDEBELL in one line: ring a bell lure to reveal what is under the surface,
// read each species' reaction, and win the surge tension duel when it bites —
// 48 species across 8 spots, 20 gear items, 96 collection entries.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// Resolve paths relative to this file, not the caller's working directory, so
// the script behaves the same however it is invoked.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Stage a fresh copy of the game and its screenshots. screenshots/ is created
// even when the repo copy is missing, so the dossier step can report the real
// problem (no cover image) instead of dying on a missing directory here.
mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });

const shotsOut = join(outputDir, 'screenshots');
mkdirSync(shotsOut, { recursive: true });
const shotsIn = join(repoRoot, 'screenshots');
if (existsSync(shotsIn)) {
  cpSync(shotsIn, shotsOut, { recursive: true });
}

// Caps mirror the scorer's limits for this bounty: the dossier text budget is
// the one that shapes the summary bytes; the rest refuse an entry the scorer
// would refuse anyway (over 4 screenshots or one over 256 KiB, an oversized
// game tree, or a path under game/ longer than 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`TIDEBELL dossier written to ${join(outputDir, 'dossier.json')}`);
} catch (err) {
  if (err instanceof DossierError) {
    // A refusal is the entry's fault, not a crash: say what was refused and
    // exit non-zero so no half-written dossier gets handed in.
    console.error(`TIDEBELL entry refused, no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
