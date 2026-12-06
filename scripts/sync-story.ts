/**
 * story/ -> data/story.generated.json, the Story & Research workspace's bundled snapshot (docs/story-workspace.md).
 *   npm run sync:story           write it
 *   npm run check:story          fail when it is stale
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { loadStory, serializeStory } from "../lib/story/load";
import { parseStory, type StoryFiles } from "../lib/story/parse";

const root = fileURLToPath(new URL("../story", import.meta.url));
const output = fileURLToPath(new URL("../data/story.generated.json", import.meta.url));
// Without RTSAI-Mod beside this checkout (a hosted build), the linked documents keep the snapshot's copy.
const previous = await readFile(output, "utf8").then(t => JSON.parse(t) as StoryFiles).catch(() => null);
const files = loadStory(root, previous?.linked ?? []);
const text = serializeStory(files);
const data = parseStory(files);
for (const p of data.problems) console.warn(`${p.file}: ${p.problem}`);
for (const d of [...data.dossiers, ...data.arcs]) for (const p of d.problems) console.warn(`${d.id}: ${p}`);
if (process.argv.includes("--check")) {
  const current = await readFile(output, "utf8").catch(() => "");
  if (current !== text) { console.error("data/story.generated.json is stale; run npm run sync:story"); process.exit(1); }
  console.log(`Story snapshot current: ${data.dossiers.length} dossiers, ${data.arcs.length} arcs`);
} else {
  await writeFile(output, text);
  console.log(`Wrote data/story.generated.json: ${data.dossiers.length} dossiers, ${data.arcs.length} arcs, ${data.notes.length} notes${files.bible !== null ? ", the bible" : ""}`);
}
