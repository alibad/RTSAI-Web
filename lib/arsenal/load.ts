/**
 * Reads the real-world arsenal from RTSAI-Mod beside this checkout (catalog/arsenal, catalog/factions.json) into the
 * website's snapshot shape (lib/arsenal/model.ts). The bundled snapshot (`npm run sync:arsenal`) and the local app's
 * live view (lib/arsenal/server.ts) both come from here, so they agree. Node only.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { ArsenalBehaviour, ArsenalCountry, ArsenalData, ArsenalImage, ArsenalLink, ArsenalSystem, ArsenalUnit, PipelineItem } from "./model";

export function arsenalPaths(webRoot: string) {
  const mod = resolve(webRoot, "../RTSAI-Mod");
  const arsenal = join(mod, "catalog/arsenal");
  return {
    mod, arsenal, systems: join(arsenal, "systems"), links: join(arsenal, "links.json"), behaviours: join(arsenal, "behaviours.json"),
    pipeline: join(arsenal, "pipeline.json"), catalog: join(mod, "catalog/factions.json"),
    art: resolve(webRoot, "data/faction-art.json"), snapshot: resolve(webRoot, "data/arsenal.generated.json"),
  };
}

const json = <T>(file: string) => JSON.parse(readFileSync(file, "utf8")) as T;

type CountryFile = { country: string; countryId: string; factions: string[]; checked: string; trends?: string[]; systems: (Omit<ArsenalSystem, "country"> & { images?: (ArsenalImage & { licenseChecked?: string })[] })[] };
type Catalog = { factions: { id: string; name: string }[]; units: { id: string; factionId: string; name: string; role: string; variants?: Record<string, { actorId?: string } | undefined> }[] };
type ArtManifest = { units: Record<string, { render: { width: number; height: number; webp: Record<string, string> } }>; flags?: Record<string, { src: string }> };

/** Real countries whose national flag the Factions pages don't carry (their factions are fictional forces, or new). */
const NATIONAL: Record<string, string> = { lebanon: "/arsenal/flags/lb.svg", yemen: "/arsenal/flags/ye.svg", poland: "/arsenal/flags/pl.svg", taiwan: "/arsenal/flags/tw.svg" };
/** Arsenal country ids and catalog faction ids, as public/faction-art names their flags. */
const ART_FLAG: Record<string, string> = { usa: "america", "united-states": "america", "saudi-arabia": "saudi", "russian-federation": "russia", "orchid-shield": "orchid", "obsidian-directorate": "directorate" };

/** The arsenal as it is on disk now, or null when RTSAI-Mod is not beside this checkout (a hosted build). */
export function loadArsenal(webRoot: string): ArsenalData | null {
  const p = arsenalPaths(webRoot);
  if (!existsSync(p.systems) || !existsSync(p.links) || !existsSync(p.catalog)) return null;
  const art = existsSync(p.art) ? json<ArtManifest>(p.art) : { units: {} };
  const artFlag = (id: string) => art.flags?.[ART_FLAG[id] ?? id]?.src ?? null;
  const countries: ArsenalCountry[] = []; const systems: ArsenalSystem[] = [];
  for (const name of readdirSync(p.systems).filter(f => f.endsWith(".json")).sort()) {
    const file = json<CountryFile>(join(p.systems, name));
    countries.push({ id: file.countryId, name: file.country, factions: file.factions ?? [], checked: file.checked, trends: file.trends ?? [], flag: NATIONAL[file.countryId] ?? artFlag(file.countryId) });
    for (const s of file.systems) systems.push({
      id: s.id, name: s.name, also: s.also ?? [], maker: s.maker ?? "", class: s.class, domain: s.domain, status: s.status,
      milestones: s.milestones ?? [], what: s.what ?? "", size: s.size ?? null, look: s.look ?? "", game: s.game,
      images: (s.images ?? []).map(i => ({ url: i.url, license: i.license, what: i.what, ...(i.author ? { author: i.author } : {}), ...(i.thumb ? { thumb: i.thumb, w: i.w, h: i.h } : {}) })),
      sources: s.sources ?? [], confidence: s.confidence, newSince2024: Boolean(s.newSince2024), country: file.countryId,
    });
  }
  const catalog = json<Catalog>(p.catalog);
  const units: ArsenalUnit[] = catalog.units.map(u => {
    const actorId = (u.variants?.ra2?.actorId ?? u.variants?.ra?.actorId ?? null)?.toLowerCase() ?? null;
    const render = actorId ? art.units[actorId]?.render : undefined;
    const src = render?.webp["480"] ?? render?.webp["240"];
    return { id: u.id, factionId: u.factionId, name: u.name, role: u.role, actorId, ...(render && src ? { art: { src, w: render.width, h: render.height } } : {}) };
  });
  return {
    schema: 1, countries, systems,
    links: json<{ units: Record<string, ArsenalLink> }>(p.links).units,
    behaviours: json<{ archetypes: ArsenalBehaviour[] }>(p.behaviours).archetypes,
    pipeline: existsSync(p.pipeline) ? json<{ items: Record<string, PipelineItem> }>(p.pipeline).items : {},
    // A faction keeps its own flag or emblem (Cedar Guard, Tidebreakers); a real state without one borrows the national flag.
    factions: catalog.factions.map(f => ({ id: f.id, name: f.name, flag: artFlag(f.id) ?? NATIONAL[f.id] ?? null })),
    units,
  };
}

/** Python's json.dumps(value, ensure_ascii=False): the mod's tools write these files, and both writers must agree. */
function py(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(py).join(", ")}]`;
  if (value && typeof value === "object") return `{${Object.entries(value).map(([k, v]) => `${JSON.stringify(k)}: ${py(v)}`).join(", ")}}`;
  return JSON.stringify(value);
}

/** catalog/arsenal/links.json and pipeline.json, one entry a line, as RTSAI-Mod tools/arsenal.py writes them. */
export function keyedFile(about: string, key: "units" | "items", entries: Record<string, unknown>) {
  const keys = Object.keys(entries);
  const body = keys.length ? ` {\n${keys.map(k => `    ${JSON.stringify(k)}: ${py(entries[k])}`).join(",\n")}\n  }` : " {}";
  return `{\n  "schema": 1,\n  "about": ${JSON.stringify(about)},\n  ${JSON.stringify(key)}:${body}\n}\n`;
}
