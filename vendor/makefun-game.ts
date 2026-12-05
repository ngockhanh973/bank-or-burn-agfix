// makefun-game.ts — dossier helper for a game entry (vendor file).
//
// NOTE (foundation agent, 05/12): the kit supplied for this repo
// (news-image-20261203-kit-v103) ships only starter/main.ts for an image
// entry; it contains NO makefun-game.ts anywhere in the bundle. This file
// is therefore a minimal equivalent written from the kit's own starter
// pattern (copy game + screenshots to /output, check the 256 KiB per-shot
// cap, write dossier.json). It is kit-side plumbing, not game code, and
// it is not counted toward authorship.
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';

export const SHOT_MAX_BYTES = 256 * 1024;
export const SHOT_WIDTH = 1280;
export const SHOT_HEIGHT = 720;

export interface DossierShot {
  id: string;
  file: string;
  width: number;
  height: number;
  bytes: number;
}

export interface Dossier {
  title: string;
  game: string;
  shots: DossierShot[];
  seed: number;
  builtAt: string;
}

/** Copy a directory tree (game source) into the output directory. */
export function copyTree(srcDir: string, destDir: string): string[] {
  const copied: string[] = [];
  mkdirSync(destDir, { recursive: true });
  for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
    const src = join(srcDir, entry.name);
    const dest = join(destDir, entry.name);
    if (entry.isDirectory()) {
      copied.push(...copyTree(src, dest));
    } else if (entry.isFile()) {
      copyFileSync(src, dest);
      copied.push(dest);
    }
  }
  return copied;
}

/** Check one screenshot file against the dossier cap; returns refusal lines. */
export function shotRefusals(file: string): string[] {
  const name = basename(file);
  if (!existsSync(file)) return ['screenshot: ' + name + ' is missing'];
  const size = statSync(file).size;
  if (size > SHOT_MAX_BYTES) {
    return ['screenshot cap: ' + name + ' is ' + size.toLocaleString('en-US') +
      ' bytes (max ' + SHOT_MAX_BYTES.toLocaleString('en-US') + ')'];
  }
  return [];
}

/** Build dossier.json in the output dir and return its object. */
export function buildDossier(outputDir: string, title: string, seed: number, shotFiles: string[]): Dossier {
  const shots: DossierShot[] = shotFiles.map((f) => ({
    id: basename(f).replace(/^\d-/, '').replace(/\.(jpg|png)$/, ''),
    file: basename(f),
    width: SHOT_WIDTH,
    height: SHOT_HEIGHT,
    bytes: statSync(f).size
  }));
  const dossier: Dossier = {
    title,
    game: 'game/index.html',
    shots,
    seed,
    builtAt: new Date().toISOString()
  };
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'dossier.json'), JSON.stringify(dossier, null, 2) + '\n');
  return dossier;
}
