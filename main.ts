// BANK OR BURN — dossier entrypoint.
// Copies game/ and screenshots/ into /output and builds dossier.json
// with vendor/makefun-game.ts. Node 22, standard library only.
// Run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// (Inside the grader container MAKEFUN_OUTPUT_DIR is /output.)
//
// IMPORTANT: main.ts must be hand-written in a recorded session — the
// starter kit's main.ts is byte-identical to the kit and does not count
// toward authorship. This file is written fresh for this game.
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, copyTree, shotRefusals, SHOT_MAX_BYTES } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const TITLE = 'BANK OR BURN — burn charts to fly, chain finds x8, bank 1,000 or lose it all: 24 systems · 96 sites · 60 feats';
const SEED = 1;

mkdirSync(outDir, { recursive: true });

// 1. Copy the whole playable game.
const gameFiles = copyTree(join(here, 'game'), join(outDir, 'game'));
console.log('main.ts: copied ' + gameFiles.length + ' game files to ' + join(outDir, 'game'));

// 2. Copy the four screenshots, each at most 256 KiB.
const shotNames = ['1-thesis.jpg', '2-decision.jpg', '3-stranded.jpg', '4-debrief.jpg'];
const shotPaths: string[] = [];
const refusals: string[] = [];
for (const name of shotNames) {
  const src = join(here, 'screenshots', name);
  const dest = join(outDir, name);
  if (!existsSync(src)) {
    refusals.push('screenshot: ' + name + ' is missing from screenshots/');
    continue;
  }
  copyFileSync(src, dest);
  shotPaths.push(dest);
  refusals.push(...shotRefusals(dest));
}
for (const line of refusals) console.error(line);
if (refusals.length > 0) {
  console.error('main.ts: ' + refusals.length + ' refusal(s); screenshots must each be <= ' +
    SHOT_MAX_BYTES.toLocaleString('en-US') + ' bytes. Dossier not written.');
  process.exitCode = 1;
} else {
  // 3. Build dossier.json.
  const dossier = buildDossier(outDir, TITLE, SEED, shotPaths);
  console.log('main.ts: dossier written: ' + dossier.shots.length + ' shots, seed ' + dossier.seed +
    ', title: ' + dossier.title);
  console.log('main.ts: shots: ' + dossier.shots.map((s) => s.file + ' (' + s.bytes + ' B)').join(', '));
}
