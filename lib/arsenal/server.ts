/**
 * The Arsenal wall's local API (docs/arsenal.md), served only by the dev server and the local app's Studio server
 * (scripts/art-lab-preview.ts), both on the owner's machine. Never part of a website build.
 *
 *   GET  /api/arsenal            the arsenal as it is in RTSAI-Mod now, and which of its files git sees as changed
 *   PUT  /api/arsenal/decision   { system, stage, faction?, note? }   the owner's yes / skip / park; stage null clears it
 *   PUT  /api/arsenal/link       { unit, link: { fidelity, refs, near?, note? } }   which real systems a unit stands for
 *
 * It writes only RTSAI-Mod/catalog/arsenal/pipeline.json and links.json, and refreshes data/arsenal.generated.json so
 * the next build carries the change. Committing is left to the owner (or a session), as with every other file.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { arsenalPaths, keyedFile, loadArsenal } from "./load";
import { STAGES, checkLink, serializeArsenal, type ArsenalData, type ArsenalLink, type PipelineItem, type Stage } from "./model";

export const ARSENAL_ROUTE = "/api/arsenal";

/** Changed arsenal files by git, relative to RTSAI-Mod; empty when git is not there. */
function gitChanges(mod: string): string[] {
  try {
    return execFileSync("git", ["status", "--porcelain", "--", "catalog/arsenal"], { cwd: mod, encoding: "utf8", timeout: 5000 })
      .split("\n").map(l => l.slice(3).trim()).filter(Boolean);
  } catch { return []; }
}

const local = (req: IncomingMessage) => ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress ?? "");

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

const about = (file: string) => (JSON.parse(readFileSync(file, "utf8")) as { about?: string }).about ?? "";
const today = () => new Date().toLocaleDateString("sv-SE");

function refresh(webRoot: string): ArsenalData {
  const data = loadArsenal(webRoot);
  if (!data) throw new Error("RTSAI-Mod is not beside this checkout");
  writeFileSync(arsenalPaths(webRoot).snapshot, serializeArsenal(data));
  return data;
}

/** The owner's answer for a real system: `stage` null takes the answer back. */
export function writeDecision(webRoot: string, system: string, stage: Stage | null, faction?: string | null, note?: string): ArsenalData {
  const p = arsenalPaths(webRoot);
  const data = loadArsenal(webRoot);
  if (!data) throw new Error("RTSAI-Mod is not beside this checkout");
  if (!data.systems.some(s => s.id === system)) throw new Error("No such system");
  if (stage !== null && !STAGES.includes(stage)) throw new Error("Unknown stage");
  if (faction && !data.factions.some(f => f.id === faction)) throw new Error("No such faction");
  const items: Record<string, PipelineItem> = { ...data.pipeline };
  if (stage === null) delete items[system];
  else items[system] = { stage, faction: faction ?? items[system]?.faction ?? null, unit: items[system]?.unit ?? null, date: today(), by: "owner", note: (note ?? items[system]?.note ?? "").trim().slice(0, 300) };
  writeFileSync(p.pipeline, keyedFile(about(p.pipeline), "items", items));
  return refresh(webRoot);
}

export function writeLink(webRoot: string, unit: string, link: unknown): ArsenalData {
  const p = arsenalPaths(webRoot);
  const data = loadArsenal(webRoot);
  if (!data) throw new Error("RTSAI-Mod is not beside this checkout");
  const checked = checkLink(data, unit, link);
  if (typeof checked === "string") throw new Error(checked);
  const units: Record<string, ArsenalLink> = { ...data.links, [unit]: checked };
  writeFileSync(p.links, keyedFile(about(p.links), "units", units));
  return refresh(webRoot);
}

export function createArsenalMiddleware(webRoot: string) {
  const { mod } = arsenalPaths(webRoot);
  return async (req: IncomingMessage, res: ServerResponse) => {
    if (!local(req)) return send(res, 403, { error: "Only on this machine" });
    const path = (req.url ?? "").split("?")[0].replace(/^\/api\/arsenal/, "") || "/";
    try {
      if (req.method === "GET" && path === "/") {
        const data = loadArsenal(webRoot);
        return data ? send(res, 200, { data, changed: gitChanges(mod) }) : send(res, 404, { error: "RTSAI-Mod is not beside this checkout" });
      }
      if (req.method === "PUT" && (path === "/decision" || path === "/link")) {
        // A browser page on another origin can't send this: JSON only, and the Origin must be this host.
        const origin = req.headers.origin;
        if (origin && new URL(origin).host !== req.headers.host) return send(res, 403, { error: "Wrong origin" });
        if (!String(req.headers["content-type"] ?? "").startsWith("application/json")) return send(res, 415, { error: "JSON only" });
        const parts: Buffer[] = []; let size = 0;
        for await (const chunk of req) { size += chunk.length; if (size > 16 * 1024) return send(res, 413, { error: "Too long" }); parts.push(Buffer.from(chunk)); }
        const body = JSON.parse(Buffer.concat(parts).toString("utf8")) as { system?: string; stage?: Stage | null; faction?: string | null; note?: string; unit?: string; link?: unknown };
        const data = path === "/decision"
          ? writeDecision(webRoot, String(body.system ?? ""), body.stage ?? null, body.faction, body.note)
          : writeLink(webRoot, String(body.unit ?? ""), body.link);
        return send(res, 200, { data, changed: gitChanges(mod) });
      }
      return send(res, 404, { error: "Not found" });
    } catch (e) {
      return send(res, 400, { error: e instanceof Error ? e.message : "Failed" });
    }
  };
}
