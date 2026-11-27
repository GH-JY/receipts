// The hand-in program for Receipts. It copies the static board and the four
// screenshots from this directory into the output directory, then has the
// kit's dossier builder inventory the result under the competition's caps.
// Nothing here reads the network, and nothing changes vendor/makefun-frontend.ts.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = dirname(fileURLToPath(import.meta.url));
const target = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps from the competition's gate. text_max_bytes shapes the dossier;
// the rest are limits the scorer enforces on the files beside it.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

const appSource = join(here, 'app');
if (!existsSync(join(appSource, 'index.html'))) {
  throw new Error(`Receipts: no app/index.html beside ${fileURLToPath(import.meta.url)} — nothing to hand in.`);
}

mkdirSync(target, { recursive: true });
cpSync(appSource, join(target, 'app'), { recursive: true });

const shotsSource = join(here, 'screenshots');
mkdirSync(join(target, 'screenshots'), { recursive: true });
if (existsSync(shotsSource)) {
  cpSync(shotsSource, join(target, 'screenshots'), { recursive: true });
}

writeFileSync(join(target, 'dossier.json'), buildDossier(target, CAPS));
console.log(`Receipts: app and screenshots copied to ${target}; dossier written.`);
