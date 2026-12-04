// Starwarden Survey — make.fun entry builder.
// Copies game/ and screenshots/ into the output dir and writes dossier.json
// using the vendored makefun-game library (Node standard library only).
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// Caps mirror the bounty gate exactly, so the dossier written here is the
// dossier the scorer recomputes from the same game/ and screenshots/.
const GATE_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

const dossier = buildDossier(out, GATE_CAPS);
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`Starwarden Survey: dossier.json written (${dossier.length} bytes) to ${out}`);
