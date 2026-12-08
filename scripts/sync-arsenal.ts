/**
 * RTSAI-Mod/catalog/arsenal -> data/arsenal.generated.json, the Arsenal wall's bundled snapshot (docs/arsenal.md).
 *   npm run sync:arsenal           write it
 *   npm run check:arsenal          fail when it is stale
 * Without RTSAI-Mod beside this checkout (a hosted build) the snapshot is kept as it is.
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { arsenalPaths, loadArsenal } from "../lib/arsenal/load";
import { coverage, indexArsenal, serializeArsenal } from "../lib/arsenal/model";

const webRoot = fileURLToPath(new URL("..", import.meta.url));
const output = arsenalPaths(webRoot).snapshot;
const data = loadArsenal(webRoot);
if (!data) {
  console.log("RTSAI-Mod is not beside this checkout; the arsenal snapshot is kept as it is");
  process.exit(0);
}
const text = serializeArsenal(data);
const c = coverage(indexArsenal(data));
const summary = `${c.systems} real systems (${c.inGame} in the game), ${c.units} units (${c.tied} tied to a real system)`;
if (process.argv.includes("--check")) {
  const current = await readFile(output, "utf8").catch(() => "");
  if (current !== text) { console.error("data/arsenal.generated.json is stale; run npm run sync:arsenal"); process.exit(1); }
  console.log(`Arsenal snapshot current: ${summary}`);
} else {
  await writeFile(output, text);
  console.log(`Wrote data/arsenal.generated.json: ${summary}`);
}
