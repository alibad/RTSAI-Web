// Shared with installed packages. Engine rules remain authoritative for balance.
import snapshot from "../data/factions.generated.json";
import { gameMedia } from "./game-media.generated";
import { getModRelease } from "./mod-release";
export type GameMode = "ra" | "ra2";
export const catalog = snapshot.catalog;
export const factions = catalog.factions;
export const units = catalog.units;
export type Faction = (typeof factions)[number];
export type Unit = (typeof units)[number];
export const modes = catalog.modes;
export const rosters = snapshot.rosters;
export const standaloneRosters = (snapshot as { derivation?: { type: string } }).derivation?.type === "standalone-frozen-facts";
export type RosterFaction = (typeof rosters.factions)[number];
/** Catalog ids (saudi-arabia, united-states) and the mod's own faction ids (saudi, usa) name the same faction. */
export const engineFactionId = (id: string) => factions.find(f => f.id === id)?.variants.ra2.engineFactionId ?? id;
export const catalogFactionId = (id: string) => factions.find(f => f.variants.ra2.engineFactionId === id)?.id ?? id;
export function rosterFactions(mode: GameMode) { return rosters.factions.filter(f => f.mode === mode); }
export function rosterFactionById(id: string, mode: GameMode) {
  return rosterFactions(mode).find(f => f.id === engineFactionId(id));
}
export function rosterActors(faction: RosterFaction) { const keys = new Set(faction.actors); return rosters.actors.filter(a => keys.has(a.key)); }
export function dossierForRoster(faction: RosterFaction) { return factionById(catalogFactionId(faction.id)); }
export function rosterHref(faction: RosterFaction) { return `/factions/${dossierForRoster(faction)?.id ?? faction.id}?mode=${faction.mode}`; }
export const categoryLabels: Record<string, string> = { infantry: "Infantry", vehicle: "Vehicles", aircraft: "Aircraft", ship: "Naval", defense: "Defenses", structure: "Buildings" };
/**
 * One standalone product with Classic/top-down and isometric gameplay (owner clarification, 9 October 2026).
 * The Classic port and combined mode chooser remain in progress. Internal ids and catalog names stay stable.
 */
export const modeLabels: Record<GameMode, { name: string; subtitle: string; addOn: boolean }> = {
  ra2: { name: "RTS AI", subtitle: "Modern factions · own art, sound and maps", addOn: false },
  ra: { name: "Classic", subtitle: standaloneRosters ? "Top-down gameplay · standalone local roster" : "Top-down gameplay · historical catalog reference", addOn: false },
};
export const modeLabel = (mode: GameMode) => modeLabels[mode].name;
/** Legacy identifier retained for callers; original roster entries are not the new Classic-mode delivery. */
export const CLASSIC_ADDON = "Original roster";
export const CLASSIC_ADDON_NOTE = standaloneRosters ? "No Red Alert installation is required. Both standalone modes passed local integration checks. This roster reflects those local rules; release availability still comes from the published release manifest." : "No Red Alert installation is required. Both standalone modes passed local integration checks. The next browser build and new Mac build are not public downloads yet. This Classic catalog remains a historical reference until its standalone roster refresh.";
export function resolveMode(value: string | string[] | undefined, fallback: GameMode = "ra2"): GameMode { return value === "ra" || value === "ra2" ? value : fallback; }
/** Names and roles differ by mode; the catalog validator keeps each one equal to what the game shows. */
export function unitLabel(unit: Unit, mode: GameMode) { const variant = (unit.variants as Partial<Record<GameMode, { name: string; role: string; description?: string }>>)[mode]; return { name: variant?.name ?? unit.name, role: variant?.role ?? unit.role, description: variant?.description ?? unit.story }; }
export function factionById(id: string) { return factions.find(faction => faction.id === id); }
/** The doctrine family (Sky, Steel, Swarm) a modern faction belongs to; the game's lobby shows it as the faction's side. */
export function familyOf(faction: Faction) { return catalog.families.find(family => family.id === faction.family); }
export function unitById(id: string) { return units.find(unit => unit.id === id); }
export function mediaById(id: string) { return gameMedia.find(asset => asset.id === id); }
export function unitsForFaction(id: string, mode: GameMode) { return units.filter(unit => unit.factionId === id && unit.variants[mode]); }
export function downloadHref(factionId: string, mode: GameMode) { return `/download?faction=${encodeURIComponent(factionId)}&mode=${mode}`; }
export function availability(faction: Faction, mode: GameMode) {
  if (faction.variants[mode].status !== "implemented") return "Not in this mode";
  // RA2 ships as the RTS AI mod; only factions its published manifest names are claimed.
  if (mode === "ra2") {
    const mod = getModRelease();
    return mod.published && mod.ra2FactionIds.includes(faction.id) ? "In public Windows release" : "Development · release unconfirmed";
  }
  return "Development · release unconfirmed";
}
