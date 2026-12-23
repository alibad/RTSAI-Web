/**
 * Each modern faction's real build roster, computed from the mod's merged rules (never hand-listed):
 *
 * - a faction owns its StartingUnits (base and support actors) and whatever they transform into;
 * - it has every prerequisite its Player/World provide for it, plus those provided by actors it owns
 *   (`ProvidesPrerequisite` with no `Factions` or with this faction listed; tech level unrestricted);
 * - an actor is buildable when its positive `Buildable.Prerequisites` are all available and none of its negated
 *   ones (`~!faction.china`) is always on for the faction, including country gates from its own production buildings.
 *   Conditional providers require their own prerequisites. Owned actors provide more prerequisites, to a fixed point.
 *
 * Modern units are the faction's own actors (gated `~faction.<id>`); everything else it can build is stock RA2.
 * A stock unit gated off with `~!faction.<id>` is one the faction replaced. Each new unit's Reference is an
 * original unit of the SAME DOMAIN (infantry, ground, air, naval, defence, base building: never a helicopter for
 * a ship), chosen in this order: replaced by this faction and the same role; the same role; replaced; any.
 */
import { child, childValue, traits, type Yaml } from "./miniyaml";
import { categorize, MODERN_FACTIONS, NEWER_FACTIONS, type ModData } from "./resolve";
import type { ArtCategory } from "./types";

export type RosterOrigin = "new" | "original" | "modified";
export type Domain = "infantry" | "ground" | "air" | "naval" | "defense" | "structure";
const DOMAINS: Record<ArtCategory, Domain> = { infantry: "infantry", vehicle: "ground", aircraft: "air", ship: "naval", defense: "defense", structure: "structure" };
/** Where a unit lives and fights, from its traits (Aircraft, a ship queue or naval locomotor, infantry body). */
export const domainOf = (u: Pick<RosterUnit, "category">): Domain => DOMAINS[u.category];

export type RosterUnit = {
  id: string;
  name: string;
  /** Other units folded into this row of a mod's "All units": same name and pictures (a country's own copy). */
  variants?: string[];
  category: ArtCategory;
  queue: string;
  order: number;
  cost: number | null;
  roles: string[];
  origin: RosterOrigin;
  /** New units: the stock unit to compare against, and why it was chosen. */
  reference: string | null;
  referenceWhy?: string;
  domain: Domain;
  /** Needs a tech or radar building (the side's standard unit does not). */
  advanced: boolean;
};

export type FactionRoster = {
  id: string;
  name: string;
  /** A mod's own flag for the faction (its chrome.yaml `flags`), as a small PNG data URL. */
  flag?: string;
  side: string;
  units: RosterUnit[];
  /** Stock units this faction can no longer build (`~!faction.<id>`): what its new units replace. */
  replaced: string[];
};

const OWN_ROSTERS: readonly string[] = [...MODERN_FACTIONS, ...NEWER_FACTIONS];
const list = (value: string | null | undefined) => (value ?? "").split(",").map(s => s.trim()).filter(Boolean);
const QUEUES = new Set(["Infantry", "Vehicle", "Aircraft", "Ship", "Building", "Defense", "Support"]);
const WEAPONS = ["Armament", "AttackTurreted", "AttackOmni", "AttackTesla", "AttackGarrisoned"];
const ORDER: ArtCategory[] = ["infantry", "vehicle", "aircraft", "ship", "defense", "structure"];

type Token = { name: string; negated: boolean };
function tokens(actor: Yaml): Token[] {
  return list(childValue(child(actor, "Buildable")?.value, "Prerequisites")).map(t => {
    const bare = t.replace(/^~/, "");
    return bare.startsWith("!") ? { name: bare.slice(1), negated: true } : { name: bare, negated: false };
  });
}

/** Prerequisites an actor provides for a faction (ProvidesPrerequisite / ProvidesTechPrerequisite). */
function provided(name: string, actor: Yaml, faction: string, available: ReadonlySet<string> = new Set()) {
  const out: string[] = [];
  for (const [, node] of traits(actor, "ProvidesPrerequisite")) {
    const factions = list(childValue(node.value, "Factions"));
    if (factions.length && !factions.includes(faction)) continue;
    const requires = list(childValue(node.value, "RequiresPrerequisites"));
    if (!requires.every(p => p.startsWith('!') ? !available.has(p.slice(1)) : available.has(p))) continue;
    out.push(childValue(node.value, "Prerequisite") ?? name);
  }
  for (const [, node] of traits(actor, "ProvidesTechPrerequisite")) out.push(...list(childValue(node.value, "Prerequisites")));
  return out;
}

const drawable = (actor: Yaml) => Boolean(child(actor, "RenderSprites") || child(actor, "RenderVoxels"));

/** Actors a faction starts with (any StartingUnits class) and what they transform into. */
function startingActors(world: Yaml, faction: string) {
  const out = new Set<string>();
  for (const [, node] of traits(world, "StartingUnits")) {
    const factions = list(childValue(node.value, "Factions"));
    if (factions.length && !factions.includes(faction)) continue;
    const base = childValue(node.value, "BaseActor");
    if (base) out.add(base.toLowerCase());
    for (const a of list(childValue(node.value, "SupportActors"))) out.add(a.toLowerCase());
  }
  return out;
}

const TRANSFORMS = ["Transforms", "TransformsIntoMobile", "DeployToUpgrade", "GrantConditionOnDeploy"];

/** Every actor a faction can own: buildable to a fixed point from its starting units. */
export function buildableFor(data: ModData, faction: string) {
  const world = data.rules.get("world")!;
  const player = data.rules.get("player");
  const always = new Set<string>([...(player ? provided("player", player, faction) : []), ...provided("world", world, faction)]);
  const available = new Set(always);
  // Country gates can come from an owned barracks/yard, not only Player/World. Other
  // temporary negations still describe alternative build states, rather than permanent exclusions.
  const countries = new Set(factionTraits(world).map(n => childValue(n.value, 'InternalName')));
  const blocked = (name: string) => always.has(name) || (available.has(name) && countries.has(name.split('.').at(-1) ?? ''));
  const owned = startingActors(world, faction);
  const buildables = [...data.rules].filter(([name, a]) => !name.startsWith("^") && child(a, "Buildable"));
  let changed = true;
  while (changed) {
    changed = false;
    for (const name of [...owned]) {
      const actor = data.rules.get(name);
      if (!actor) continue;
      for (const p of provided(name, actor, faction, available)) if (!available.has(p)) { available.add(p); changed = true; }
      for (const t of TRANSFORMS) for (const [, node] of traits(actor, t)) {
        const into = childValue(node.value, "IntoActor")?.toLowerCase();
        if (into && !owned.has(into)) { owned.add(into); changed = true; }
      }
    }
    for (const [name, actor] of buildables) {
      if (owned.has(name)) continue;
      const ts = tokens(actor);
      if (ts.some(t => t.negated && blocked(t.name))) continue;
      if (!ts.every(t => t.negated || available.has(t.name))) continue;
      owned.add(name);
      changed = true;
    }
  }
  // A country gate may have been provided later in the fixed-point traversal.
  for (const [name, actor] of buildables) if (tokens(actor).some(t => t.negated && blocked(t.name))) owned.delete(name);
  return { owned, always };
}

/**
 * A production queue's role. RTS AI's own names pass as they are; other mods' (Infantry.Shared, InfantrySQ, RAVehicle)
 * are read by keyword. Upgrade, research and power queues build no units.
 */
export function baseQueue(queue: string): string | null {
  if (QUEUES.has(queue)) return queue;
  const q = queue.toLowerCase();
  if (/upgrade|research|power|policy|doctrine/.test(q)) return null;
  if (/infantry|soldier/.test(q)) return "Infantry";
  if (/aircraft|helicopter|plane|(^|[^a-z])air/.test(q)) return "Aircraft";
  if (/ship|naval|boat|(^|[^a-z])sea/.test(q)) return "Ship";
  if (/defen[cs]e|turret/.test(q)) return "Defense";
  if (/support/.test(q)) return "Support";
  if (/building|structure/.test(q)) return "Building";
  if (/vehicle|tank|armou?r|mech/.test(q)) return "Vehicle";
  return null;
}

function unitOf(data: ModData, id: string, origin: RosterOrigin): RosterUnit | null {
  const actor = data.rules.get(id);
  const buildable = child(actor, "Buildable")?.value;
  if (!actor || !buildable || !drawable(actor)) return null;
  const queue = list(childValue(buildable, "Queue")).map(baseQueue).filter((q): q is string => q !== null);
  if (!queue.length) return null;
  const nameKey = childValue(child(actor, "Tooltip")?.value, "Name") ?? childValue(child(actor, "DisguiseTooltip")?.value, "Name");
  const cost = child(actor, "Valued") ? Number(childValue(child(actor, "Valued")!.value, "Cost") ?? 0) : null;
  // Walls, superweapons and the like share the Support queue with defences; only armed ones are defences.
  let category = categorize(actor, queue);
  // A structure with its own armament is a defense even in a Building queue.
  if (child(actor, "Building") && traits(actor, "Armament").length) category = "defense";
  if (category === "defense" && !WEAPONS.some(w => traits(actor, w).length)) category = "structure";
  const techPrereq = tokens(actor).some(t => !t.negated && /tech|radar|naradr/.test(t.name));
  return {
    id, name: (nameKey && data.messages.get(nameKey)) || (nameKey && !nameKey.startsWith("actor-") ? nameKey : null) || id.charAt(0).toUpperCase() + id.slice(1),
    category, advanced: techPrereq, domain: DOMAINS[category], queue: queue[0] ?? "", order: Number(childValue(buildable, "BuildPaletteOrder") ?? 9999),
    cost: Number.isFinite(cost) ? cost : null,
    roles: list(childValue(child(actor, "StrategicRole")?.value, "Roles")),
    origin, reference: null,
  };
}

/**
 * The Reference for a new unit, always from the same domain: the replaced unit with the same role, else any
 * original with that role, else a replaced one, else any; ties go to the side's standard unit (no tech building)
 * and then the closest cost. A role match outranks "replaced" so a new submarine meets the Typhoon sub, not the
 * Allied Dolphin it happens to share a gate with.
 */
export function pickReference(unit: RosterUnit, replaced: RosterUnit[], stock: RosterUnit[]): { id: string; why: string } | null {
  const domain = domainOf(unit);
  let best: { id: string; score: number; why: string } | null = null;
  const consider = (s: RosterUnit, isReplaced: boolean) => {
    if (domainOf(s) !== domain) return;
    const role = s.roles.find(r => unit.roles.includes(r));
    const tier = isReplaced && role ? 3 : role ? 2 : isReplaced ? 1 : 0;
    const cost = unit.cost !== null && s.cost !== null ? Math.abs(unit.cost - s.cost) / 1e5 : 0.005;
    const score = tier * 10 + (s.advanced ? 0 : 1) - cost;
    if (best && score <= best.score) return;
    const why = [domain, isReplaced ? "replaced by this faction" : null, role ? `same role (${role.replace(/-/g, " ")})` : "closest role"].filter(Boolean).join(" · ");
    best = { id: s.id, score, why };
  };
  for (const s of replaced) consider(s, true);
  for (const s of stock) consider(s, false);
  const found = best as { id: string; why: string } | null;
  return found ? { id: found.id, why: found.why } : null;
}

const factionName = (said: string | null, messages: ReadonlyMap<string, string>) =>
  (said && messages.get(said)) || (said && !/^[a-z0-9-]+\.[a-z0-9-]+$/.test(said) ? said : null);

/** Faction traits on the World actor: OpenRA's `Faction`, or a mod's own kind of it (Cameo's `FactionCA`). */
function factionTraits(world: Yaml) {
  return world.nodes.filter(n => /^Faction[A-Za-z0-9]*(@|$)/.test(n.key) && childValue(n.value, "InternalName") !== null);
}

export function playableFactions(data: ModData): string[] {
  return factionTraits(data.rules.get("world")!).map(n => n.value)
    .filter(n => childValue(n, "Selectable")?.toLowerCase() !== "false" && !childValue(n, "RandomFactionMembers"))
    .map(n => childValue(n, "InternalName") ?? "").filter(id => id && !/^random/i.test(id));
}

export function computeRosters(data: ModData, factionIds: readonly string[] = playableFactions(data)): { factions: FactionRoster[]; stock: Record<string, RosterUnit> } {
  const world = data.rules.get("world")!;
  const modern = new Map<string, string>();
  for (const [name, actor] of data.rules) {
    if (name.startsWith("^")) continue;
    const ts = tokens(actor);
    const f = OWN_ROSTERS.find(id => ts.some(t => !t.negated && (t.name === id || t.name === `faction.${id}` || t.name === `country.${id}` || t.name.endsWith(`.${id}`))))
      ?? OWN_ROSTERS.find(id => list(childValue(child(actor, "Buildable")?.value, "Prerequisites")).includes(id));
    if (f) modern.set(name, f);
  }
  // Every stock unit any faction (modern or classic) can build: the pool for references.
  const allStock = new Map<string, RosterUnit>();
  for (const [name, actor] of data.rules) {
    if (name.startsWith("^") || modern.has(name) || !child(actor, "Buildable")) continue;
    if (tokens(actor).some(t => !t.negated && t.name === "disabled")) continue;
    const u = unitOf(data, name, "original");
    if (u) allStock.set(name, u);
  }
  const factions = factionIds.map(id => {
    const trait = factionTraits(world).find(n => childValue(n.value, "InternalName") === id);
    const { owned } = buildableFor(data, id);
    const units: RosterUnit[] = [];
    const replaced: RosterUnit[] = [];
    for (const [name, actor] of data.rules) {
      if (name.startsWith("^") || !child(actor, "Buildable")) continue;
      if (modern.get(name) === id) { const u = unitOf(data, name, "new"); if (u) units.push(u); continue; }
      // Another faction's own unit: this one has it only when the rules hand it that faction's tree (Russia fields
      // China's, Ukraine Türkiye's). It counts as shared, never as this faction's own.
      if (modern.has(name)) { if (owned.has(name)) { const u = unitOf(data, name, "original"); if (u) units.push(u); } continue; }
      if (tokens(actor).some(t => t.negated && t.name === `faction.${id}`)) { const u = allStock.get(name); if (u) replaced.push(u); continue; }
      if (owned.has(name)) { const u = allStock.get(name); if (u) units.push({ ...u }); }
    }
    const stockPool = [...allStock.values()].filter(s => !replaced.includes(s));
    for (const u of units) {
      if (u.origin !== "new") continue;
      const ref = pickReference(u, replaced, stockPool);
      u.reference = ref?.id ?? null;
      u.referenceWhy = ref?.why;
    }
    units.sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category) || (a.origin === b.origin ? 0 : a.origin === "new" ? -1 : 1) || a.order - b.order || a.id.localeCompare(b.id));
    return {
      // Name is a message key in current mods and the plain name in older ones (RA+); a key with no message falls back to the id.
      id, name: factionName(childValue(trait?.value, "Name"), data.messages) ?? id, side: childValue(trait?.value, "Side") ?? "",
      units, replaced: replaced.map(r => r.id),
    };
  });
  return { factions, stock: Object.fromEntries(allStock) };
}
