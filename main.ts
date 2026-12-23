// main.ts — hands Monsoon Grand Prix in. It copies game/ and
// screenshots/ beside this file into the output directory (/output in
// the grader, MAKEFUN_OUTPUT_DIR locally) and writes dossier.json there
// with the kit library's buildDossier, so the judge reads exactly the
// game that was built. Running it twice writes the same bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The scorer's caps: 160 KiB of source text in the dossier, at most four
// screenshots of 256 KiB each, and game/ inside its file and byte limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossier = buildDossier(out, caps);
writeFileSync(join(out, "dossier.json"), dossier);
console.log(`Monsoon Grand Prix handed in: dossier ${dossier.length} bytes`);
