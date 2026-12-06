/**
 * The Story & Research workspace's local API (docs/story-workspace.md), served only by the dev server and the local
 * app's Studio server (scripts/art-lab-preview.ts), both on the owner's machine. Never part of a website build.
 *
 *   GET  /api/story        the story/ folder as it is on disk now, and which files git sees as changed
 *   PUT  /api/story/file   { kind: "factions" | "arcs" | "notes" | "bible", id, text } writes story/<kind>/<id>.md
 *
 * It writes only inside story/, only .md files named by a valid id, and refreshes data/story.generated.json so the
 * next build carries the change. Committing is left to the owner (or a session), as with every other file.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { loadStory, serializeStory, STORY_FILE_LIMIT } from "./load";
import { ID_PATTERN, type StoryFiles } from "./parse";

export const STORY_ROUTE = "/api/story";

export function storyPaths(webRoot: string) {
  return { story: resolve(webRoot, "story"), snapshot: resolve(webRoot, "data/story.generated.json"), webRoot };
}

/** Changed story files by git, relative to RTSAI-Web; empty when git is not there. */
function gitChanges(webRoot: string): string[] {
  try {
    return execFileSync("git", ["status", "--porcelain", "--", "story"], { cwd: webRoot, encoding: "utf8", timeout: 5000 })
      .split("\n").map(l => l.slice(3).trim()).filter(Boolean);
  } catch { return []; }
}

const local = (req: IncomingMessage) => ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress ?? "");

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

export function writeStoryFile(webRoot: string, kind: string, id: string, text: string) {
  const { story, snapshot } = storyPaths(webRoot);
  if (kind !== "factions" && kind !== "arcs" && kind !== "notes" && kind !== "bible") throw new Error("Unknown kind");
  if (kind !== "bible" && !ID_PATTERN.test(id)) throw new Error("The id must be lowercase letters, digits and dashes");
  if (Buffer.byteLength(text) > STORY_FILE_LIMIT) throw new Error("Too long");
  const file = kind === "bible" ? join(story, "bible.md") : join(story, kind, `${id}.md`);
  if (!file.startsWith(story)) throw new Error("Outside story/");
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, text.replace(/\r\n?/g, "\n").trimEnd() + "\n");
  const data = loadStory(story, previousLinked(snapshot));
  writeFileSync(snapshot, serializeStory(data));
  return data;
}

function previousLinked(snapshot: string) {
  try { return (JSON.parse(readFileSync(snapshot, "utf8")) as StoryFiles).linked ?? []; } catch { return []; }
}

export function createStoryMiddleware(webRoot: string) {
  const { story } = storyPaths(webRoot);
  return async (req: IncomingMessage, res: ServerResponse) => {
    if (!local(req)) return send(res, 403, { error: "Only on this machine" });
    const path = (req.url ?? "").split("?")[0].replace(/^\/api\/story/, "") || "/";
    try {
      if (req.method === "GET" && path === "/") return send(res, 200, { files: loadStory(story, previousLinked(storyPaths(webRoot).snapshot)), changed: gitChanges(webRoot) });
      if (req.method === "PUT" && path === "/file") {
        // A browser page on another origin can't send this: JSON only, and the Origin must be this host.
        const origin = req.headers.origin;
        if (origin && new URL(origin).host !== req.headers.host) return send(res, 403, { error: "Wrong origin" });
        if (!String(req.headers["content-type"] ?? "").startsWith("application/json")) return send(res, 415, { error: "JSON only" });
        const parts: Buffer[] = []; let size = 0;
        for await (const chunk of req) { size += chunk.length; if (size > STORY_FILE_LIMIT + 4096) return send(res, 413, { error: "Too long" }); parts.push(Buffer.from(chunk)); }
        const body = JSON.parse(Buffer.concat(parts).toString("utf8")) as { kind?: string; id?: string; text?: string };
        if (typeof body.text !== "string" || typeof body.kind !== "string") return send(res, 400, { error: "kind and text are required" });
        const data = writeStoryFile(webRoot, body.kind, String(body.id ?? ""), body.text);
        return send(res, 200, { files: data, changed: gitChanges(webRoot) });
      }
      return send(res, 404, { error: "Not found" });
    } catch (e) {
      return send(res, 400, { error: e instanceof Error ? e.message : "Failed" });
    }
  };
}
