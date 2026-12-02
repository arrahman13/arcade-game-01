// Neon Void — the hand-in program (Node 22, standard library only).
// It gathers this repository's game/ and screenshots/ into the output
// directory, then asks the kit's vendored library to build dossier.json,
// which is how the judge reads the entry. It prints a short summary of
// the hand-in, and fails loudly (exit code 1) instead of handing in a
// partial or refused dossier. Run locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message) {
  console.error(`main.ts: ${message}`);
  process.exitCode = 1;
}

function listImages(dir) {
  return readdirSync(dir)
    .filter((name) => /\.(png|jpe?g)$/i.test(name))
    .sort();
}

function validateHandIn(gameDir, shotsDir, shots) {
  const gameFiles = countGameFiles(gameDir);
  if (gameFiles > dossierCaps.game_max_files) {
    return `game/ holds ${gameFiles} files, but the dossier allows at most ${dossierCaps.game_max_files}.`;
  }
  for (const shot of shots) {
    const bytes = statSync(join(shotsDir, shot)).size;
    if (bytes > dossierCaps.screenshots.max_bytes) {
      return `screenshots/${shot} is ${bytes} bytes, over the ${dossierCaps.screenshots.max_bytes}-byte cap per image.`;
    }
  }
  return null;
}

function countGameFiles(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory()
      ? countGameFiles(join(dir, entry.name))
      : 1;
  }
  return total;
}

function handIn() {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) {
    fail('game/index.html is missing — there is no game to hand in.');
    return;
  }
  if (!existsSync(shotsDir)) {
    fail('screenshots/ is missing — the judge needs real renders of the game.');
    return;
  }
  const shots = listImages(shotsDir);
  if (shots.length === 0) {
    fail('screenshots/ holds no images — the judge needs real renders of the game.');
    return;
  }
  if (shots.length > DOSSIER_MAX_IMAGES) {
    fail(`${shots.length} screenshots, but the dossier allows at most ${DOSSIER_MAX_IMAGES}.`);
    return;
  }

  const problem = validateHandIn(gameDir, shotsDir, shots);
  if (problem) {
    fail(problem);
    return;
  }

  mkdirSync(outDir, { recursive: true });
  cpSync(gameDir, join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

  let dossier;
  try {
    dossier = buildDossier(outDir, dossierCaps);
  } catch (err) {
    if (err instanceof DossierError) {
      fail(
        `dossier refused — ${err.message} ` +
        `(limits: ${DOSSIER_MAX_IMAGES} images, ${DOSSIER_MAX_BYTES} bytes per dossier)`,
      );
      return;
    }
    throw err;
  }
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const dossierBytes = Buffer.byteLength(dossier, 'utf8');
  if (dossierBytes > DOSSIER_MAX_BYTES) {
    fail(`dossier.json is ${dossierBytes} bytes, over the ${DOSSIER_MAX_BYTES}-byte cap.`);
    return;
  }
  console.log(`Neon Void handed in to ${outDir}`);
  console.log(`  game files: ${countGameFiles(join(outDir, 'game'))}`);
  console.log(`  screenshots: ${shots.join(', ')}`);
  console.log(`  dossier.json: ${dossierBytes} bytes`);
}

handIn();
