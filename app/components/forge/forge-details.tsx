"use client";
/** What opens behind each number beside the stage: how it compares with every original and every game unit. */
import type { Opponent } from "../art/viewer/ViewerStage";
import { Facts, Rows, Section, useDetails, type Row } from "../admin-kit/admin-kit";

export type Subject = { id: string; name: string; health: number; armor: string; weapons: Opponent["weapons"] };
type Weapon = Opponent["weapons"][number];
type Rated = { id: string; name: string; role: string; kind: string; stats: Record<string, number> };

const secondsOf = (ticks: number) => `${(ticks * 0.04).toFixed(1).replace(/\.0$/, "")}s`;
const perSecond = (w: Weapon) => w.reloadTicks > 0 ? w.damage * Math.max(1, w.burst) / (w.reloadTicks * 0.04) : 0;
const round = (n: number) => String(+n.toFixed(1));
type Measure = "damage" | "range" | "reload" | "rate";
const measures: Record<Measure, { title: string; of: (w: Weapon) => number; show: (w: Weapon) => string }> = {
  damage: { title: "Damage", of: w => w.damage * Math.max(1, w.burst), show: w => `${w.damage}${w.burst > 1 ? ` ×${w.burst}` : ""}` },
  range: { title: "Range", of: w => w.range, show: w => `${w.range} cells` },
  reload: { title: "Reload", of: w => w.reloadTicks, show: w => secondsOf(w.reloadTicks) },
  rate: { title: "Damage per second", of: perSecond, show: w => round(perSecond(w)) },
};

/** `others` is everything the stage can fight; `rated` the originals with the forge's 1 to 5 ratings. */
export function useForgeDetails(self: Subject | null, others: Opponent[], rated: Rated[], show: (id: string) => void) {
  const { open, leave } = useDetails();
  const go = (id: string) => () => leave(() => show(id.replace(/^forge:/, "")));
  type One = { id: string; name: string; group?: string; health: number; armor: string; weapons: Weapon[]; mine?: boolean };
  const all = (): One[] => [...(self ? [{ ...self, mine: true }] : []), ...others.map(o => ({ id: o.id, name: o.name, group: o.group, health: o.health, armor: o.armor, weapons: o.weapons }))];
  const row = (o: One, extra: Partial<Row>): Row => ({ key: o.id, label: o.name, sub: o.mine ? "On the stage" : o.group, onOpen: o.mine ? undefined : go(o.id), ...extra });

  const health = () => {
    if (!self) return;
    const list = all().sort((a, b) => b.health - a.health), top = Math.max(1, list[0]?.health ?? 1);
    open({ kicker: self.name, title: "Health", value: self.health, sub: `${list.findIndex(o => o.mine) + 1} of ${list.length}, strongest first`, body: <Rows rows={list.map(o => row(o, { value: o.health, part: o.health / top }))} /> });
  };
  const armor = () => {
    if (!self) return;
    const kinds = new Map<string, One[]>();
    for (const o of all()) kinds.set(o.armor.toLowerCase(), [...(kinds.get(o.armor.toLowerCase()) ?? []), o]);
    const list = [...kinds].sort((a, b) => b[1].length - a[1].length);
    open({ kicker: self.name, title: "Armor", value: self.armor, body: <Rows rows={list.map(([kind, who]) => ({ key: kind, label: kind, value: who.length, note: "units", part: who.length / list[0][1].length,
      onOpen: () => open({ kicker: "Armor", title: kind, value: who.length, sub: "units", body: <Rows rows={who.map(o => row(o, { value: o.health, note: "health" }))} /> }) }))} /> });
  };
  const measure = (w: Weapon, key: Measure) => {
    const m = measures[key], list = all().flatMap(o => o.weapons.map((x, i) => ({ o, x, i }))).sort((a, b) => m.of(b.x) - m.of(a.x)), top = Math.max(1e-6, m.of(list[0]?.x ?? w));
    open({ kicker: w.label, title: m.title, value: m.show(w), sub: "beside every other weapon", body: <Rows rows={list.map(({ o, x, i }) => row(o, { key: `${o.id}-${i}`, sub: `${x.label}${o.mine ? " · on the stage" : ""}`, value: m.show(x), part: m.of(x) / top }))} /> });
  };
  const weapon = (w: Weapon) => open({
    kicker: self?.name ?? "Weapon", title: w.label, sub: "From its rules, not a balance measurement",
    body: <>
      <Facts facts={(Object.keys(measures) as Measure[]).map(key => ({ label: measures[key].title, value: measures[key].show(w), onOpen: () => measure(w, key) }))} />
      <Section title="Can hit"><Rows empty="Not recorded." rows={w.targets.map(t => ({ key: t, label: t }))} /></Section>
    </>,
  });
  const rating = (name: string, stat: string, value: number) => {
    const list = rated.filter(r => (r.stats[stat] ?? 0) > 0).sort((a, b) => b.stats[stat] - a.stats[stat] || a.name.localeCompare(b.name));
    open({ kicker: name, title: stat[0].toUpperCase() + stat.slice(1), value: `${value} of 5`, sub: "The forge's own rating",
      body: <>
        <Section title="Originals at each rating"><Rows rows={[5, 4, 3, 2, 1].map(n => { const who = list.filter(r => r.stats[stat] === n); return { key: String(n), label: `${n} of 5`, value: who.length, part: who.length / Math.max(1, list.length),
          onOpen: who.length ? () => open({ kicker: stat, title: `${n} of 5`, value: who.length, sub: "originals", body: <Rows rows={who.map(r => ({ key: r.id, label: r.name, sub: r.role, onOpen: go(r.id) }))} /> }) : undefined }; })} /></Section>
        <Section title="Highest"><Rows limit={10} rows={list.map(r => ({ key: r.id, label: r.name, sub: r.role, value: r.stats[stat], part: r.stats[stat] / 5, onOpen: go(r.id) }))} /></Section>
      </> });
  };
  return { health, armor, weapon, rating };
}
