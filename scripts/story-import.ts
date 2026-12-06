/**
 * Brings research and audit files into story/ (docs/story-workspace.md):
 *   npm run story:import -- <folder> [--arcs] [--dry]
 *
 * Each <id>.md in the folder goes to story/factions/<id>.md (story/arcs with --arcs; bible.md to story/bible.md):
 * - A full file (with front matter) replaces the dossier, keeping any section only the old one has (an audit, notes).
 * - A partial file (only ## sections, no front matter) is merged in: same-named sections are replaced, new ones added.
 *   A partial file for a faction with no dossier yet starts one from the template.
 * Then the snapshot is refreshed. Nothing is committed.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { writeStoryFile } from "../lib/story/server";
import { dossierTemplate, frontMatter, ID_PATTERN, mergeSections, replaceKeeping } from "../lib/story/parse";

const args = process.argv.slice(2);
const folder = args.find(a => !a.startsWith("--"));
if (!folder) { console.error("Usage: npm run story:import -- <folder> [--arcs] [--dry]"); process.exit(2); }
const dry = args.includes("--dry");
const kind = args.includes("--arcs") ? "arcs" : "factions";
const webRoot = fileURLToPath(new URL("..", import.meta.url));
const dir = resolve(folder);
let count = 0;
for (const name of readdirSync(dir).filter(f => f.endsWith(".md")).sort()) {
  const id = name.slice(0, -3).toLowerCase();
  const incoming = readFileSync(join(dir, name), "utf8");
  if (id === "bible") {
    const target = join(webRoot, "story/bible.md");
    const old = existsSync(target) ? readFileSync(target, "utf8") : "";
    const next = /^---\n/.test(incoming.replace(/\r\n?/g, "\n")) ? replaceKeeping(old, incoming) : mergeSections(old, incoming);
    console.log(`${dry ? "Would write" : "Wrote"} story/bible.md`);
    if (!dry) writeStoryFile(webRoot, "bible", "bible", next);
    count++; continue;
  }
  if (!ID_PATTERN.test(id) || id === "readme") { console.warn(`Skipped ${name}: not a dossier id`); continue; }
  const target = join(webRoot, "story", kind, `${id}.md`);
  const old = existsSync(target) ? readFileSync(target, "utf8") : "";
  const full = Object.keys(frontMatter(incoming).meta).length > 0;
  const base = old || (full || kind === "arcs" ? "" : dossierTemplate({ id, name: id, status: "proposed" }));
  const next = full ? replaceKeeping(old, incoming) : mergeSections(base, incoming);
  console.log(`${dry ? "Would " : ""}${full ? (old ? "replace" : "add") : "merge into"} story/${kind}/${id}.md`);
  if (!dry) writeStoryFile(webRoot, kind, id, next);
  count++;
}
console.log(`${count} file(s) ${dry ? "checked" : "imported"}. Review with git diff story/, then commit.`);
