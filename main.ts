// Emerald Derby hand-in program (Node 22, standard library only).
// Copies the playable game and its screenshots to the output folder and
// writes dossier.json using the vendored make.fun library from the kit.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const root = new URL('.', import.meta.url).pathname;
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(join(output, 'screenshots'), { recursive: true });
cpSync(join(root, 'game'), join(output, 'game'), { recursive: true });

const shotsDir = join(root, 'screenshots');
if (existsSync(shotsDir)) {
  cpSync(shotsDir, join(output, 'screenshots'), { recursive: true });
}

// The shared GitHub branch carries screenshots as base64 text because the
// push route is text-only; decode them back to the exact image bytes.
const encodedDir = join(root, 'screenshots-data');
if (existsSync(encodedDir)) {
  for (const name of readdirSync(encodedDir).sort()) {
    if (!name.endsWith('.b64')) continue;
    const text = readFileSync(join(encodedDir, name), 'utf8').trim();
    writeFileSync(join(output, 'screenshots', name.slice(0, -4)), Buffer.from(text, 'base64'));
  }
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(output, 'dossier.json'), buildDossier(output, caps));
const shotCount = readdirSync(join(output, 'screenshots')).length;
console.log(`Emerald Derby handed in to ${output} with ${shotCount} screenshots`);
