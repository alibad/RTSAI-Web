/**
 * Names the source line behind a game error. The game reports places in its built scripts ("index-ab12.js:325:41200");
 * each /play release publishes a trimmed source map beside every script (RTSAI-WebGame tools/error-maps.mjs), and this
 * turns the places into "web/src/net/peer.ts:120" with a link to that line on GitHub. Best effort: a release that is no
 * longer live, or a slow host, leaves the built place as it came.
 */
import { TraceMap, originalPositionFor } from "@jridgewell/trace-mapping";

const ASSETS = "https://rtsai.net/play/assets/";
const MAX_MAP_BYTES = 20_000_000;

export type ErrorPlace = {
  /** "web/src/net/peer.ts:120", or the place as reported when it can't be resolved. */
  label: string;
  /** The function's name in the source, when the map has it. */
  name?: string;
  url?: string;
  /** Our own code, not a library's. */
  own: boolean;
};

/** "a.js:1:2 < b.js:3:4" into its places, innermost first. */
export function reportedPlaces(at: unknown, stack: unknown) {
  return [at, ...(typeof stack === "string" ? stack.split(" < ") : [])]
    .filter((place): place is string => typeof place === "string" && Boolean(place.trim())).slice(0, 7);
}

function sourceUrl(source: string, line: number, version: string) {
  if (!source.startsWith("web/src/") || !/^[a-f0-9]{7,40}$/.test(version)) return undefined;
  return `https://github.com/alibad/RTSAI-WebGame/blob/${version}/${source.split("/").map(encodeURIComponent).join("/")}#L${line}`;
}

async function loadMap(file: string, fetcher: typeof fetch) {
  try {
    const response = await fetcher(`${ASSETS}${file}.map`, { signal: AbortSignal.timeout(4_000) });
    if (!response.ok || Number(response.headers.get("content-length") ?? 0) > MAX_MAP_BYTES) return null;
    return new TraceMap(await response.text());
  } catch { return null; }
}

export async function resolvePlaces(places: string[], version: string, fetcher: typeof fetch = fetch): Promise<ErrorPlace[]> {
  const parsed = places.map(place => ({ place, script: /^([A-Za-z0-9_.-]{1,80}\.js):(\d{1,9}):(\d{1,9})$/.exec(place) }));
  const files = [...new Set(parsed.flatMap(({ script }) => script ? [script[1]] : []))].slice(0, 3);
  const maps = new Map(await Promise.all(files.map(async file => [file, await loadMap(file, fetcher)] as const)));
  return parsed.map(({ place, script }) => {
    const raw = { label: place, own: /^(OpenRA|RTSAI)\./i.test(place) };
    const map = script && maps.get(script[1]), line = Number(script?.[2]), column = Number(script?.[3]);
    if (!map || line < 1 || column < 1) return raw;
    const found = originalPositionFor(map, { line, column: column - 1 });
    if (!found.source || found.line === null) return raw;
    return { label: `${found.source}:${found.line}`, name: found.name ?? undefined, url: sourceUrl(found.source, found.line, version), own: !found.source.startsWith("node_modules/") };
  });
}
