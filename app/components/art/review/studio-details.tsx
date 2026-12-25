"use client";
/** What opens behind each number in the Studio: which units it counts, and how a value compares with the others. */
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { candidateChecks, reviewCandidate, rosterStates, type PreviewStatus, type RosterState } from "../../../../lib/art-lab/chain";
import type { ModelLibrary } from "../../../../lib/art-lab/models";
import type { BehaviorFacts, WeaponFacts } from "../../../../lib/art-lab/behavior";
import type { MeasuredGroup, MeasuredRow } from "../../../../lib/art-lab/measurements";
import { candidateCost, type Candidate, type ReviewFile, type UnitWorkspace } from "../../../../lib/art-lab/review";
import type { RosterPayload } from "../../../../lib/art-lab/originals";
import { Facts, Rows, Section, useDetails, type Row } from "../../admin-kit/admin-kit";
import type { ReviewUnit } from "./versions";

export type TallyKey = keyof RosterState;
const tallyName: Record<TallyKey, [title: string, rest: string]> = {
  design: ["Designs", "No design yet"], model3d: ["3D models", "No 3D model yet"], gameModel: ["Game models", "No game model yet"],
  candidate: ["New models to review", "No new model yet"], inPreview: ["In the preview game", "Not in the preview yet"], released: ["In the game", "Not in the game yet"], decided: ["Decided", "Waiting for you"],
};
type StatKey = "health" | "speed" | "armor" | "footprint";
type WeaponKey = "range" | "reload" | "damage";
const weaponName: Record<WeaponKey, [title: string, show: (w: WeaponFacts) => string]> = {
  range: ["Weapon range", w => `${w.range} cells`], reload: ["Reload", w => `${w.reload / 25}s`], damage: ["Damage", w => w.damage === null ? "Special" : `${w.damage}`],
};
const money = (n: number) => n > 0 ? `$${n.toFixed(3)}` : "$0";
const measured = (n: number) => Math.abs(n) >= 100 ? String(Math.round(n)) : String(+n.toFixed(3));

function useStudio({ units, workspace, library, preview, review, roster, goUnit }: {
  /** The new roster, one entry per actor. */
  units: ReviewUnit[]; workspace: Map<string, UnitWorkspace>; library: ModelLibrary | null; preview: PreviewStatus | null; review: ReviewFile | undefined;
  roster: RosterPayload | null; goUnit: (id: string) => void;
}) {
  const { open, leave } = useDetails();
  return useMemo(() => {
    const go = (id: string) => () => leave(() => goUnit(id));
    const states = () => rosterStates(units.map(u => u.id), workspace, library, preview, review);
    const unitRow = (u: ReviewUnit, extra: Partial<Row> = {}): Row => ({ key: `${u.factionId}:${u.id}`, label: u.name, sub: [u.factionName, u.role].filter(Boolean).join(" · "), onOpen: go(u.id), ...extra });

    /** A roster count: how far each faction is, who counts and who is missing. `of` narrows what it is counted over. */
    const tally = (key: TallyKey, options: { faction?: { id: string; name: string }; of?: TallyKey; missing?: boolean } = {}) => {
      const all = states(), pool = units.filter(u => (!options.faction || u.factionId === options.faction.id) && (!options.of || all.get(u.id)?.[options.of]));
      const has = pool.filter(u => all.get(u.id)?.[key]), rest = pool.filter(u => !all.get(u.id)?.[key]);
      const factions = options.faction ? [] : [...new Map(pool.map(u => [u.factionId, u.factionName])).entries()].map(([id, name]) => ({ id, name }));
      const missing = <Section title={tallyName[key][1]} sub={`${rest.length} units`}><Rows rows={rest.map(u => unitRow(u))} empty="None." limit={20} /></Section>;
      open({
        kicker: options.faction?.name ?? "New roster", title: options.missing ? tallyName[key][1] : tallyName[key][0], value: options.missing ? rest.length : `${has.length}/${pool.length}`,
        sub: options.of ? "of the units with a new model" : "units, each counted once",
        body: <>
          {factions.length > 1 && <Section title="By faction"><Rows rows={factions.map(f => { const list = pool.filter(u => u.factionId === f.id), n = list.filter(u => all.get(u.id)?.[key]).length;
            return { key: f.id, label: f.name, value: `${n}/${list.length}`, part: n / list.length, onOpen: () => tally(key, { ...options, faction: f }) }; })} /></Section>}
          {options.missing ? null : <Section title={tallyName[key][0]} sub={`${has.length} units`}><Rows rows={has.map(u => unitRow(u))} empty="None yet." limit={20} /></Section>}
          {missing}
        </>,
      });
    };

    const others = (category: string) => Object.entries(roster?.stock ?? {}).filter(([, s]) => (s.info?.category ?? s.spec.category) === category && s.info).map(([id, s]) => ({ id, name: s.info!.name || id, facts: s.behavior }));
    /** One game rule value beside every other unit of the same kind. */
    const stat = (unit: ReviewUnit, facts: BehaviorFacts, key: StatKey) => {
      const list = others(unit.category), title = { health: "Health", speed: "Speed", armor: "Armor", footprint: "Footprint" }[key], own = facts[key];
      const numeric = key === "health" || key === "speed", top = Math.max(1, ...list.map(o => Number(o.facts[key]) || 0));
      const shown = numeric ? [...list].sort((a, b) => Number(b.facts[key] ?? -1) - Number(a.facts[key] ?? -1)) : list.filter(o => o.facts[key] === own);
      open({
        kicker: unit.name, title, value: own ?? { health: "—", speed: "Stationary", armor: "—", footprint: "Mobile" }[key], sub: "Configured in the game rules, not a balance measurement",
        body: <Section title={numeric ? "Every unit of this kind" : `Same ${title.toLowerCase()}`}><Rows empty="Nothing to compare with." rows={shown.map(o => ({ key: o.id, label: o.name, sub: o.id === unit.id ? "This unit" : undefined,
          ...(numeric ? { value: o.facts[key] ?? "—", part: (Number(o.facts[key]) || 0) / top } : {}), onOpen: go(o.id) }))} /></Section>,
      });
    };
    const weapon = (unit: ReviewUnit, w: WeaponFacts) => open({
      kicker: unit.name, title: w.id, sub: w.projectile,
      body: <>
        <Facts facts={[...(["range", "reload", "damage"] as const).map(key => ({ label: weaponName[key][0], value: weaponName[key][1](w), onOpen: () => weapons(unit, w, key) })),
          { label: "Burst", value: w.burst }, ...(w.minRange >= .01 ? [{ label: "Minimum range", value: `${w.minRange} cells` }] : [])]} />
        <Section title="Damage by armor"><Rows empty="The same against every armor." rows={Object.entries(w.versus).sort((a, b) => b[1] - a[1]).map(([armor, n]) => ({ key: armor, label: armor, value: `${n}%`, part: n / Math.max(100, ...Object.values(w.versus)) }))} /></Section>
        <Section title="Can hit"><Rows rows={(w.targets.length ? w.targets : ["Engine default targets"]).map(t => ({ key: t, label: t }))} /></Section>
      </>,
    });
    const weapons = (unit: ReviewUnit, w: WeaponFacts, key: WeaponKey) => {
      const list = others(unit.category).flatMap(o => o.facts.weapons.map((x, i) => ({ ...o, x, i }))).filter(o => o.x[key] !== null).sort((a, b) => Number(b.x[key]) - Number(a.x[key]));
      const top = Math.max(1, ...list.map(o => Number(o.x[key])));
      open({ kicker: w.id, title: weaponName[key][0], value: weaponName[key][1](w), sub: "Configured in the game rules, not a balance measurement",
        body: <Section title="Every weapon of this kind of unit"><Rows empty="Nothing to compare with." rows={list.map(o => ({ key: `${o.id}-${o.i}`, label: o.name, sub: `${o.x.id}${o.id === unit.id ? " · this unit" : ""}`, value: weaponName[key][1](o.x), part: Number(o.x[key]) / top, onOpen: go(o.id) }))} /></Section> });
    };

    /** One art check: what it measured, why it exists and how every other new model does on it. */
    const check = (group: MeasuredGroup, r: MeasuredRow, name: string | null) => {
      const same = units.flatMap(u => {
        const g = candidateChecks(reviewCandidate(workspace.get(u.id), preview?.actors[u.id]?.model)).flatMap(x => x.rows.filter(y => x.id === group.id && y.metric === r.metric))[0];
        return g ? [{ u, r: g }] : [];
      }).sort((a, b) => Number(a.r.pass) - Number(b.r.pass));
      const passing = same.filter(s => s.r.pass).length;
      open({
        kicker: name ?? "Check", title: r.label, value: r.value === null ? r.pass ? "Pass" : "Fail" : measured(r.value), sub: r.why,
        body: <>
          <Facts facts={[{ label: "Result", value: r.pass ? "Pass" : "Fail" }, ...(r.range ? [{ label: "Needs", value: r.range }] : []), ...(r.stock ? [{ label: "Original units", value: r.stock.replace(/^stock /, ""), sub: group.family.join(", ") || undefined }] : []), { label: "Measured by", value: group.tool, sub: group.file }]} />
          <Section title="Every new model" sub={same.length ? `${passing} of ${same.length} pass this check` : undefined}><Rows empty="No other model has this check." rows={same.map(s => unitRow(s.u, { value: s.r.pass ? "Pass" : "Fail", note: s.r.value === null ? undefined : measured(s.r.value) }))} /></Section>
        </>,
      });
    };

    const score = (c: Candidate, all: Candidate[], part = "total") => {
      const value = (x: Candidate) => { const v = x.scores?.[part]; return typeof v === "number" ? v : null; };
      const list = all.filter(x => value(x) !== null).sort((a, b) => value(b)! - value(a)!), top = Math.max(1, ...list.map(x => value(x)!));
      open({ kicker: c.id, title: part === "total" ? "Forge score" : `Score: ${part}`, value: value(c) ?? "Not scored", sub: part === "total" && c.scores?.bar !== undefined ? `The bar is ${String(c.scores.bar)}` : undefined,
        body: <>
          {part === "total" && <Section title="Made of"><Rows empty="No parts were recorded." rows={Object.entries(c.scores ?? {}).filter(([k, v]) => typeof v === "number" && k !== "total" && k !== "bar").map(([k, v]) => ({ key: k, label: k, value: v as number, onOpen: () => score(c, all, k) }))} /></Section>}
          <Section title="Every version of this unit"><Rows rows={list.map(x => ({ key: x.id, label: x.id, sub: x.id === c.id ? "This version" : undefined, value: value(x)!, part: value(x)! / top }))} empty="None scored." /></Section>
        </> });
    };
    const cost = (c: Candidate, all: Candidate[]) => {
      const own = candidateCost(c, all), list = all.map(x => ({ x, total: candidateCost(x, all).total })).sort((a, b) => b.total - a.total), top = Math.max(.001, ...list.map(l => l.total));
      open({ kicker: c.id, title: "Cost", value: money(own.total), sub: c.createdAt ? `Made ${new Date(c.createdAt).toLocaleString()}` : undefined,
        body: <>
          <Section title="Paid for"><Rows empty="No paid step was recorded." rows={own.parts.map(p => ({ key: p, label: p }))} /></Section>
          <Section title="Every version of this unit" sub="Versions that share a design each include its cost."><Rows rows={list.map(({ x, total }) => ({ key: x.id, label: x.id, sub: x.id === c.id ? "This version" : undefined, value: money(total), part: total / top }))} /></Section>
        </> });
    };
    return { tally, stat, weapon, check, score, cost };
  }, [units, workspace, library, preview, review, roster, goUnit, open, leave]);
}

type StudioDetails = ReturnType<typeof useStudio>;
const Context = createContext<StudioDetails | null>(null);
export function StudioDetailsProvider({ children, ...data }: Parameters<typeof useStudio>[0] & { children: ReactNode }) {
  return <Context.Provider value={useStudio(data)}>{children}</Context.Provider>;
}
export function useStudioDetails(): StudioDetails {
  const details = useContext(Context);
  if (!details) throw new Error("Studio details need a StudioDetailsProvider");
  return details;
}
