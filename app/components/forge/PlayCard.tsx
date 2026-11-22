"use client";
/**
 * How a concept plays (owner, 22 Nov 2026: "how does the thing get attacked, what technology does it enable"): the game
 * record RTSAI-Art tools/forge/forge_gameplay.py writes for every concept (gameplay.json, merged into each concept as
 * `play` by lib/concept-forge/server.ts). Pictures first: where it is built and what it needs are the faction's own
 * buildings, what a building unlocks are the units it makes possible (a click opens any of them); cost, power, speed,
 * sight, abilities and how it dies are short chips under them.
 */
import type { ReactNode } from "react";

export type Ability = { kind: string; radius?: number; capacity?: number; credits?: number; every?: number; count?: number; amount?: number;
  bonus?: number; target?: string; name?: string; note?: string; reload?: number; vehicles?: boolean; water?: boolean };
export type Play = {
  id: string; owner: string; side: string; faction?: string; playable?: boolean; note?: string; cls?: string; function?: string; role?: string;
  queue?: string; producer?: string; prerequisites?: string[]; tier?: number; cost?: number; buildSeconds?: number; power?: number;
  speed?: number; sight?: number; health?: number; armor?: string; provides?: string[]; looksLike?: string; unlocks?: Record<string, number>;
  abilities: Ability[]; death: string; deathKind: string; survivors?: number; goodAgainst: string[];
  /** In the local game build (forge_install.py): its abilities that work there, and those only described so far. */
  game?: { actor: string; live: string[]; shown: string[] } | null;
};
type Known = { id: string; kind: string; faction: string; name: string; play?: Play | null };

/** The base building a prerequisite token stands for, and the faction's own Forge building that shows it. */
const ROLE_OF: Record<string, string> = {
  gacnst: "yard", nacnst: "yard", structures: "yard", gapowr: "power", napowr: "power", power: "power", gapile: "barracks", nahand: "barracks",
  barracks: "barracks", garefn: "refinery", narefn: "refinery", refinery: "refinery", gaairc: "air", radar: "radar", naradr: "radar",
  gaweap: "factory", naweap: "factory", factory: "factory", gayard: "naval", nayard: "naval", naval: "naval", gadept: "depot", nadept: "depot",
  repairpad: "depot", gatech: "tech", natech: "tech", tech: "tech", air: "air", drones: "drones",
};
const ROLE_NAME: Record<string, string> = { yard: "Construction Yard", power: "Power", barracks: "Barracks", refinery: "Refinery", air: "Air Command",
  radar: "Radar", factory: "War Factory", naval: "Naval Yard", depot: "Service Depot", tech: "Tech Center", drones: "Drone works" };
const SHAPE_OF: Record<string, string> = { yard: "yard-crane", power: "power-turbine", barracks: "barracks-hall", refinery: "refinery-tanks",
  air: "airfield-strip", radar: "command-dish", factory: "factory-hall", naval: "coast-shipyard", depot: "repair-pad", tech: "lab-dome", drones: "drone-works" };
/** Orion Group's own buildings stand in for the base roles it has. */
const ORION: Record<string, string> = { barracks: "og-compound", naval: "og-boatyard", radar: "dir-uplink", tech: "dir-coil-vault" };
const STOCK_NAME: Record<string, string> = { gacnst: "Construction Yard", nacnst: "Construction Yard", gapowr: "Power Plant",
  napowr: "Tesla Reactor", gapile: "Barracks", nahand: "Barracks", garefn: "Refinery", narefn: "Refinery", gaairc: "Air Force Command",
  naradr: "Radar Tower", gaweap: "War Factory", naweap: "War Factory", gayard: "Naval Yard", nayard: "Naval Yard", gadept: "Service Depot",
  nadept: "Service Depot", gatech: "Battle Lab", natech: "Battle Lab", caairp: "tech Airport", caoild: "tech Oil Derrick",
  cahosp: "tech Hospital", caoutp: "tech Outpost" };
const ARMOUR: Record<string, string> = { none: "Infantry", flak: "Armoured infantry", plate: "Plate", light: "Light vehicles", medium: "Medium armour",
  heavy: "Heavy armour", wood: "Buildings", concrete: "Bunkers", steel: "Steel" };

function ability(a: Ability): string {
  const r = a.radius ? ` (${a.radius} cells)` : "";
  switch (a.kind) {
    case "transport": return `Carries ${a.capacity}${a.vehicles ? ", vehicles too" : ""}`;
    case "heal": return `Heals ${a.target ?? "units"} nearby${r}`;
    case "repair": return `Repairs ${a.target ?? "units"} nearby${r}`;
    case "reveal": return `Sees far${r}${a.water ? " over water" : ""}`;
    case "jam": return `Jams radar${r}`;
    case "income": return `+${a.credits} credits every ${a.every} s${a.note ? `: ${a.note}` : ""}`;
    case "capturable": return `An engineer captures it${a.bonus ? ` (+${a.bonus})` : ""}`;
    case "garrison": return "Infantry can hold it";
    case "bridge": return (a as { rail?: boolean }).rail ? "Trains cross it" : (a as { infantry?: boolean }).infantry ? "Infantry cross it" : "Units cross it";
    case "superweapon": return `${a.name}: ${a.note}`;
    case "cloak": return "Hides until it fires";
    case "limit": return `Only ${a.count} at a time`;
    case "fast": return "Fast";
    case "designate": return `Marks targets: +${a.bonus}% damage`;
    case "deploy-artillery": return "Deploys to fire further";
    case "command-aura": return `Crews nearby reload faster${r}`;
    case "launch-drone": return "Launches drones";
    case "clear-mines": return "Clears mines";
    case "lay-bridge": return "Lays a bridge over a gap";
    case "clear-rubble": return "Clears rubble and roadblocks";
    case "dig-in": return "Digs positions";
    case "tow-wreck": return "Tows wrecks away";
    case "resupply": return `Keeps units nearby fighting longer${r}`;
    case "store-credits": return `Stores ${a.amount} credits`;
    case "rearm": return `Rearms ${a.target ?? "units"} nearby${r}`;
    case "gate": return "Opens for your own units";
    case "power-line": return "Carries power to the towns";
    case "blocks-ships": return "Blocks boats";
    case "blocks-vehicles": return "Blocks vehicles";
    case "cover-infantry": return "Cover for infantry";
    case "wall": return "A wall";
    case "rails": return "Runs on rails";
    case "drives-roads": return "Drives the roads; flees fighting";
    case "sails-lanes": return "Sails the lanes; flees fighting";
    case "shield": return `Shields what stands near it${r}`;
    case "uncrewed": return "No crew aboard";
    case "spoof-picture": return "Shows false contacts on enemy radar";
    case "links-network": return "Links the network";
    case "stores-coils": return "Holds the coils";
    case "reveal-map-pulse": return `Shows the whole map every ${a.every} s`;
    case "radar": return "Gives you the radar map";
    case "power": return `+${a.amount} power`;
    case "train-station": return "Trains stop here";
    case "paradrop": return "Paratroopers once captured";
    case "grows-ore": return "Ore grows around it";
    case "hide-ships": return "Hides ships from the air";
    case "veteran-infantry": return "Infantry trained here start veteran";
    case "repair-aura-buildings": return `Repairs buildings nearby${r}`;
    case "repair-building": return "Repairs buildings";
    case "repair-bridge": return "Repairs bridges";
    case "long-sight": return `Sees far${r}`;
    case "deploy-yard": return "Deploys into a Construction Yard";
    default: return a.note ?? a.kind;
  }
}

export function PlayCard({ play, faction, known, thumb, onOpen }: { play: Play; faction: string; known: Known[];
  thumb: (k: Known) => ReactNode; onOpen: (id: string) => void }) {
  const mine = known.filter(k => (k.play?.faction ?? k.faction) === faction);
  const building = (role: string) => {
    const id = faction === "directorate" ? ORION[role] : `b-${faction}-${SHAPE_OF[role]}`;
    return mine.find(k => k.id === id);
  };
  const needs = (play.prerequisites ?? []).map(t => ROLE_OF[t]).filter((r, i, a) => r && a.indexOf(r) === i);
  const at = play.producer ? ROLE_OF[play.producer] : undefined;
  const wants = new Set([...(play.provides ?? []), ...(play.looksLike ? [play.looksLike] : [])]);
  const unlocked = wants.size ? mine.filter(k => k.id !== play.id && (k.play?.prerequisites ?? []).some(p => wants.has(p) || wants.has(ROLE_OF[p] ?? ""))) : [];
  const chips = [
    play.cost ? `${play.cost.toLocaleString("en-US")} credits` : null,
    play.buildSeconds ? `${play.buildSeconds} s to build` : null,
    play.power ? `${play.power > 0 ? "+" : ""}${play.power} power` : null,
    play.speed ? `speed ${play.speed} cells/s` : null,
    play.sight ? `sight ${play.sight}` : null,
  ].filter(Boolean) as string[];
  const tile = (k: Known | undefined, label: string) => k
    ? <button key={label} className="cf-play-tile" onClick={() => onOpen(k.id)} title={`Open the ${k.name}`}>{thumb(k)}<span>{label}</span></button>
    : <span key={label} className="cf-play-tile none"><span>{label}</span></span>;
  const shownOnly = new Set(play.game?.shown ?? []);
  const playsAs = play.game?.live.find(l => l.startsWith("plays as "))?.slice(9);
  return (
    <section className="cf-play" aria-label="How it plays">
      <p className={`cf-play-game ${play.game ? "in" : "out"}`}>
        {play.game ? <>Experimental: pick it in the Battle simulator{playsAs ? <span>Works exactly like the {STOCK_NAME[playsAs] ?? playsAs}</span> : null}</>
          : <>Not in the simulator yet</>}
      </p>
      {play.owner === "Neutral" || play.owner === "Orion Group"
        ? <p className={`cf-play-owner ${play.owner === "Neutral" ? "neutral" : "enemy"}`}>{play.owner === "Neutral" ? "Neutral" : "Orion Group, the enemy"}
            {play.note ? <span>{play.note}</span> : null}</p> : null}
      {play.role ? <p className="cf-play-role">{play.role}</p> : null}
      {at || needs.length ? <div className="cf-play-row">
        <em>{play.queue === "Building" || play.queue === "Defense" ? "Built from" : "Built at"}</em>
        <div className="cf-play-tiles">
          {at ? tile(building(at), ROLE_NAME[at]) : null}
          {needs.filter(r => r !== at).map(r => <Fragment2 key={r}><i className="cf-play-plus">+</i>{tile(building(r), ROLE_NAME[r])}</Fragment2>)}
        </div>
      </div> : null}
      {unlocked.length ? <div className="cf-play-row">
        <em>Unlocks</em>
        <div className="cf-play-tiles">{unlocked.slice(0, 7).map(k => tile(k, k.name))}{unlocked.length > 7 ? <span className="cf-play-more">+{unlocked.length - 7}</span> : null}</div>
      </div> : null}
      {chips.length ? <div className="cf-play-chips">{chips.map(c => <span key={c}>{c}</span>)}</div> : null}
      {play.abilities.length ? <div className="cf-play-chips ab">{play.abilities.map((a, i) => play.game && shownOnly.has(a.kind)
        ? <span key={i} className="off" title="Described only: this does not work in the game yet">{ability(a)}</span>
        : <span key={i}>{ability(a)}</span>)}</div> : null}
      {play.goodAgainst.length ? <p className="cf-play-line"><b>Good against</b> {play.goodAgainst.slice(0, 3).map(a => ARMOUR[a] ?? a).join(", ")}</p> : null}
      <p className="cf-play-line"><b>When it falls</b> {play.death}</p>
    </section>
  );
}

function Fragment2({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
