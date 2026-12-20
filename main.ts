// main.ts — hand the game in: copy game/ and screenshots/ to the output
// directory and write dossier.json with the kit's buildDossier.
// Node 22, standard library only. Deterministic: sorted traversal, no clocks.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function copyTreeSorted(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  const entries = readdirSync(from, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) copyTreeSorted(src, dst);
    else if (entry.isFile()) cpSync(src, dst);
  }
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  for (const name of ["game", "screenshots"]) {
    const from = join(repoRoot, name);
    if (!existsSync(from)) throw new Error("missing " + name + "/ in repository");
    copyTreeSorted(from, join(outputDir, name));
  }
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log("wrote game/, screenshots/ and dossier.json (" + dossier.length + " bytes) to " + outputDir);
}

try {
  main();
} catch (error) {
  if (error instanceof DossierError) {
    console.error("dossier error [" + error.code + "]: " + error.message);
  } else {
    console.error(error instanceof Error ? error.message : String(error));
  }
  process.exitCode = 1;
}
