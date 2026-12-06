/**
 * Reads the story/ folder (story/README.md) as text: the bundled snapshot (`npm run sync:story` ->
 * data/story.generated.json) and the local app's live view (lib/story/server.ts) both come from here, so they agree.
 * The page parses the text itself (lib/story/parse.ts parseStory).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ID_PATTERN, type StoryFiles } from "./parse";

/** At most this many bytes per file: a dossier is notes, not a dump. */
export const STORY_FILE_LIMIT = 256 * 1024;

/**
 * Story documents that live in another repository and are shown read-only. RTSAI-Mod is public, so its text may be
 * bundled; RTSAI-Art is private and is never read here.
 */
export const LINKED = [
  { id: "lines-of-hope", title: "Lines of Hope (campaign bible)", path: "RTSAI-Mod/docs/story-bible.md" },
];

/** The linked documents found beside this checkout (`<parent>/RTSAI-Mod/...`); a missing one keeps `fallback`'s copy. */
export function loadLinked(storyRoot: string, fallback: StoryFiles["linked"] = []): StoryFiles["linked"] {
  return LINKED.flatMap(l => {
    const file = join(storyRoot, "../..", l.path);
    if (!existsSync(file)) return fallback.filter(f => f.id === l.id);
    return [{ ...l, raw: readFileSync(file, "utf8").replace(/\r\n?/g, "\n") }];
  });
}

function mdFiles(dir: string) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter(f => f.endsWith(".md") && !f.startsWith("_") && f !== "README.md").sort();
}

export function loadStory(root: string, fallbackLinked: StoryFiles["linked"] = []): StoryFiles {
  const problems: StoryFiles["problems"] = [];
  const read = (file: string, rel: string) => {
    const text = readFileSync(file, "utf8");
    if (Buffer.byteLength(text) > STORY_FILE_LIMIT) { problems.push({ file: rel, problem: `Over ${STORY_FILE_LIMIT / 1024} KB; left out.` }); return null; }
    return text.replace(/\r\n?/g, "\n");
  };
  const each = (sub: string) => mdFiles(join(root, sub)).flatMap(name => {
    const id = name.slice(0, -3);
    const rel = `story/${sub}/${name}`;
    if (!ID_PATTERN.test(id)) { problems.push({ file: rel, problem: "File name must be lowercase letters, digits and dashes." }); return []; }
    const raw = read(join(root, sub, name), rel);
    return raw === null ? [] : [{ id, raw }];
  });
  const biblePath = join(root, "bible.md");
  return {
    schema: 2,
    bible: existsSync(biblePath) ? read(biblePath, "story/bible.md") : null,
    notes: each("notes"),
    dossiers: each("factions"),
    arcs: each("arcs"),
    linked: loadLinked(root, fallbackLinked),
    problems,
  };
}

/** The snapshot's bytes: stable, so `--check` can compare. */
export const serializeStory = (files: StoryFiles) => JSON.stringify(files, null, 1) + "\n";
