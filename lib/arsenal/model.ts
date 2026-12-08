/**
 * The real-world arsenal (docs/arsenal.md): real systems, and which game unit stands for which. The master is
 * RTSAI-Mod/catalog/arsenal; the website carries a snapshot (data/arsenal.generated.json, `npm run sync:arsenal`).
 * This file is the shape of that snapshot and what the page works out from it. No Node imports: the page uses it too.
 */

export const FIDELITIES = ["real", "inspired", "generic", "fictional"] as const;
export type Fidelity = (typeof FIDELITIES)[number];
export const STAGES = ["approved", "modelled", "drafted", "in-game", "skipped", "parked"] as const;
export type Stage = (typeof STAGES)[number];
export const DOMAINS = ["land", "air", "sea", "undersea"] as const;
export type Domain = (typeof DOMAINS)[number];
/** ready: units play it today. template: its rules are written and measured but not in play: no unit has them yet (a new unit
 *  inherits `inherit`), or units have them behind a switch that is off. wire: the engine can do it, no rules yet. build: needs new rules or art. */
export type BehaviourState = "ready" | "template" | "wire" | "build";

export type ArsenalImage = { url: string; license: string; what: string; author?: string; thumb?: string; w?: number; h?: number };
export type ArsenalSystem = {
  id: string; name: string; also: string[]; maker: string; class: string; domain: Domain; status: string;
  milestones: { date: string; what: string }[]; what: string;
  size: { length_m?: number | null; width_or_span_m?: number | null; height_m?: number | null; note?: string } | null;
  look: string; game: { role: string; archetype: string; counter: string };
  images: ArsenalImage[]; sources: { url: string; title: string; date: string }[];
  confidence: "high" | "medium" | "low"; newSince2024: boolean;
  /** The country file it came from. */
  country: string;
};
export type ArsenalLink = { fidelity: Fidelity; refs: string[]; near?: string[]; note?: string };
export type ArsenalBehaviour = { id: string; title: string; state: BehaviourState; template: string | null; inherit?: string | null; actors: string[]; how: string };
export type PipelineItem = { stage: Stage; faction: string | null; unit: string | null; date: string; by: string; note: string };
/** `flag` is a picture on this site: the national flag (flag-icons, MIT), or null. */
export type ArsenalCountry = { id: string; name: string; factions: string[]; checked: string; trends: string[]; flag: string | null };
/** `flag` is the faction's own flag or emblem as the Factions pages show it, or null. */
export type ArsenalFaction = { id: string; name: string; flag: string | null };
export type ArsenalUnit = {
  id: string; factionId: string; name: string; role: string; actorId: string | null;
  /** The unit's own render on the website (public/faction-art), when the faction's art is exported. */
  art?: { src: string; w: number; h: number };
};
export type ArsenalData = {
  schema: 1;
  countries: ArsenalCountry[];
  systems: ArsenalSystem[];
  links: Record<string, ArsenalLink>;
  behaviours: ArsenalBehaviour[];
  pipeline: Record<string, PipelineItem>;
  factions: ArsenalFaction[];
  units: ArsenalUnit[];
};

/** Plain names for a record's class, status and a link's fidelity: the wall and the Unit studio say the same words. */
export const CLASS_LABEL: Record<string, string> = {
  soldier: "Infantry", "robot-ground": "Ground robot", mbt: "Main battle tank", ifv: "Fighting vehicle", apc: "Armoured carrier", mrap: "Protected truck",
  "light-vehicle": "Light vehicle", spg: "Self-propelled gun", mlrs: "Rocket artillery", "ballistic-missile": "Ballistic missile", "cruise-missile": "Cruise missile",
  hypersonic: "Hypersonic missile", sam: "Air defence", "c-ram": "Rocket and drone defence", laser: "Laser weapon", ew: "Jammer", aps: "Active protection",
  fighter: "Fighter", "strike-aircraft": "Strike aircraft", bomber: "Bomber", "attack-helicopter": "Attack helicopter", transport: "Transport", uav: "Recon drone",
  ucav: "Armed drone", "loitering-munition": "One-way attack drone", fpv: "FPV drone", carrier: "Carrier", warship: "Warship", "fast-attack-craft": "Fast attack craft",
  usv: "Drone boat", uuv: "Underwater drone", submarine: "Submarine", "landing-ship": "Landing ship", radar: "Radar", other: "Other",
};
export const STATUS_LABEL: Record<string, string> = { "in-service": "In service", "combat-used": "Used in combat", testing: "In testing", unveiled: "Unveiled", announced: "Announced", cancelled: "Cancelled" };
export const FIDELITY_LABEL: Record<Fidelity, string> = { real: "Real name", inspired: "Inspired by", generic: "Generic type", fictional: "Invented" };
export const FIDELITY_HINT: Record<Fidelity, string> = {
  real: "Carries the real system's name", inspired: "One real system under a name of our own", generic: "A type with no single real counterpart", fictional: "Invented for the story",
};
/** 9.53 -> "9.5 m", 73 -> "73 m". */
export const metres = (n?: number | null) => n ? `${n >= 10 ? Math.round(n) : Math.round(n * 10) / 10} m` : null;

/**
 * A licence that lets the page show the picture, with credit. Anything else (unverified, press photos, fair use,
 * non-commercial) is a reference link only: never drawn.
 */
export function isFreeLicence(licence: string) {
  const l = licence.trim().toLowerCase();
  if (!l || /unverified|fair use|non-free|copyright|\bnc\b|\bnd\b|-nc|-nd/.test(l)) return false;
  return /^(cc0|cc[ -]by|cc[ -]pdm|public domain|pd\b|attribution|kogl type 1|ogl|gfdl|fal\b|no restrictions)/.test(l);
}
/** The first picture the page may draw: free licence and a thumbnail on Wikimedia's servers. */
export const shownImage = (s: Pick<ArsenalSystem, "images">) =>
  s.images.find(i => i.thumb && /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(i.thumb) && isFreeLicence(i.license)) ?? null;
/** The credit line a shown picture needs. */
export const imageCredit = (i: ArsenalImage) => [i.author, i.license, "Wikimedia Commons"].filter(Boolean).join(" · ");

/** Where a real system stands against the game. */
export type SystemState =
  | "in-game"   // a unit names it in refs
  | "near"      // only a look-alike for a unit (near), no unit of its own
  | "coming"    // the owner said yes: approved, modelled or drafted
  | "skipped"   // the owner said no or not now
  | "open";     // undecided
export const STATE_LABEL: Record<SystemState, string> = {
  "in-game": "In the game", near: "Look-alike only", coming: "On the way", skipped: "Skipped", open: "Not in the game",
};

export type Indexed = ReturnType<typeof indexArsenal>;

export function indexArsenal(data: ArsenalData) {
  const systemById = new Map(data.systems.map(s => [s.id, s]));
  const unitById = new Map(data.units.map(u => [u.id, u]));
  const factionById = new Map(data.factions.map(f => [f.id, f]));
  const countryById = new Map(data.countries.map(c => [c.id, c]));
  const behaviourById = new Map(data.behaviours.map(b => [b.id, b]));
  const unitsOf = new Map<string, { unit: ArsenalUnit; link: ArsenalLink; how: "ref" | "near" }[]>();
  for (const [unitId, link] of Object.entries(data.links)) {
    const unit = unitById.get(unitId);
    if (!unit) continue;
    for (const [ids, how] of [[link.refs, "ref"], [link.near ?? [], "near"]] as const) for (const id of ids) {
      const list = unitsOf.get(id) ?? [];
      list.push({ unit, link, how });
      unitsOf.set(id, list);
    }
  }
  const stateOf = (s: ArsenalSystem): SystemState => {
    const uses = unitsOf.get(s.id) ?? [];
    if (uses.some(u => u.how === "ref")) return "in-game";
    const stage = data.pipeline[s.id]?.stage;
    if (stage === "in-game") return "in-game";
    if (stage === "approved" || stage === "modelled" || stage === "drafted") return "coming";
    if (stage === "skipped" || stage === "parked") return "skipped";
    return uses.length ? "near" : "open";
  };
  // What each faction can already do: the behaviours of the real systems its units stand for.
  const has = new Map<string, Set<string>>();
  for (const [unitId, link] of Object.entries(data.links)) {
    const unit = unitById.get(unitId);
    if (!unit) continue;
    const set = has.get(unit.factionId) ?? new Set<string>();
    for (const id of link.refs) { const a = systemById.get(id)?.game.archetype; if (a) set.add(a); }
    has.set(unit.factionId, set);
  }
  /** The factions this system could join that have no unit with its behaviour yet. */
  const fills = (s: ArsenalSystem) => (countryById.get(s.country)?.factions ?? []).filter(f => factionById.has(f) && !has.get(f)?.has(s.game.archetype));
  /** How much an undecided system would add, and how ready it is to become a unit: higher first on "best next". */
  const score = (s: ArsenalSystem) => {
    const b = behaviourById.get(s.game.archetype);
    return (fills(s).length ? 4 : 0) + (s.newSince2024 ? 3 : 0) + (b?.state === "ready" || b?.state === "template" ? 3 : b?.state === "wire" ? 2 : 0) + (shownImage(s) ? 1 : 0)
      + (s.size?.length_m ? 1 : 0) + (s.status === "combat-used" || s.status === "in-service" ? 1 : 0) + (s.confidence === "high" ? 1 : 0);
  };
  return { data, systemById, unitById, factionById, countryById, behaviourById, unitsOf, stateOf, score, fills };
}

/** The wall's headline numbers. */
export function coverage(ix: Indexed) {
  const { data } = ix;
  const states = data.systems.map(ix.stateOf);
  const linked = Object.values(data.links);
  const tied = linked.filter(l => l.refs.length > 0).length;
  const gaps = Object.entries(data.links).filter(([, l]) => (l.fidelity === "real" || l.fidelity === "inspired") && !l.refs.length).map(([id]) => id);
  return {
    systems: data.systems.length,
    inGame: states.filter(s => s === "in-game").length,
    coming: states.filter(s => s === "coming").length,
    fresh: data.systems.filter(s => s.newSince2024).length,
    freshOpen: data.systems.filter((s, i) => s.newSince2024 && (states[i] === "open" || states[i] === "near")).length,
    units: data.units.length, tied, gaps,
    fidelity: Object.fromEntries(FIDELITIES.map(f => [f, linked.filter(l => l.fidelity === f).length])) as Record<Fidelity, number>,
  };
}

/** The snapshot's bytes: one record a line, so a diff shows which system or unit changed. */
export function serializeArsenal(d: ArsenalData) {
  const lines = (items: unknown[]) => items.length ? `[\n${items.map(i => `  ${JSON.stringify(i)}`).join(",\n")}\n ]` : "[]";
  const record = (o: Record<string, unknown>) => { const k = Object.keys(o); return k.length ? `{\n${k.map(key => `  ${JSON.stringify(key)}: ${JSON.stringify(o[key])}`).join(",\n")}\n }` : "{}"; };
  return `{\n "schema": 1,\n "countries": ${lines(d.countries)},\n "factions": ${lines(d.factions)},\n "units": ${lines(d.units)},\n "links": ${record(d.links)},\n "behaviours": ${lines(d.behaviours)},\n "pipeline": ${record(d.pipeline)},\n "systems": ${lines(d.systems)}\n}\n`;
}

const isId = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v);

/** A link as the page may save it, or the reason it can't. */
export function checkLink(data: ArsenalData, unit: string, link: unknown): ArsenalLink | string {
  const l = link as Partial<ArsenalLink> | null;
  if (!data.units.some(u => u.id === unit)) return "No such unit";
  if (!l || !FIDELITIES.includes(l.fidelity as Fidelity)) return "fidelity must be real, inspired, generic or fictional";
  const known = new Set(data.systems.map(s => s.id));
  const list = (v: unknown) => Array.isArray(v) && v.length <= 8 && v.every(x => isId(x) && known.has(x)) ? [...new Set(v as string[])] : null;
  const refs = list(l.refs ?? []); const near = list(l.near ?? []);
  if (!refs || !near) return "refs and near must name systems in the arsenal";
  if (l.fidelity === "fictional" && refs.length) return "A fictional unit has no refs; use near for a look reference";
  const note = typeof l.note === "string" ? l.note.trim().slice(0, 300) : "";
  return { fidelity: l.fidelity as Fidelity, refs, ...(near.length ? { near: near.filter(n => !refs.includes(n)) } : {}), ...(note ? { note } : {}) };
}
