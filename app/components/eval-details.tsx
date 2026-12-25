"use client";
/** What opens behind each number on the AI testing page. Browser numbers stay labelled as an approximate simulator. */
import { actorFor } from "../../lib/workshop";
import { policies, summarize, type EvalConfig, type Policy, type Trial } from "../../lib/behavior-eval";
import { Facts, Rows, Section, useDetails, type Row } from "./admin-kit/admin-kit";

export type NativeRow = { a: string; b: string; ticks: number; a_left: number; b_left: number; a_alive: number; b_alive: number; a_value: number; b_value: number; policy: string; rep: number };
export type PastSuite = { date: string; mode: string; name: string; passes: number; total: number };
export const nativeOutcome = (r: NativeRow) => r.b_alive === 0 && r.a_alive > 0 ? "Blue wins" : r.a_alive === 0 && r.b_alive > 0 ? "Red wins" : "Draw / limit";

const APPROXIMATE = "Approximate browser simulator, not the game engine";
const NATIVE = "Headless OpenRA match";
const outcomeName = (t: Trial) => t.outcome === "blue" ? "Blue wins" : t.outcome === "red" ? "Red wins" : "Draw / limit";
const passed = (t: Trial) => t.checks.every(c => c.pass);
const share = (n: number, of: number) => of ? n / of : 0;
const whole = (n: number) => Math.round(n).toLocaleString("en");
const seconds = (n: number) => `${n.toFixed(1)}s`;

/** `replay` shows a trial's recording on the page. */
export function useEvalDetails(trials: Trial[], config: EvalConfig, replay: (index: number) => void) {
  const { open, leave } = useDetails();

  const trial = (t: Trial) => open({
    kicker: `${policies[t.policy]} · seed ${t.seed}`, title: "Trial", value: outcomeName(t), sub: APPROXIMATE,
    body: <>
      <Facts facts={[
        { label: "Length", value: seconds(t.seconds), sub: `limit ${config.duration}s` },
        { label: "Shots", value: whole(t.shots), onOpen: () => measure("Shots", x => x.shots) },
        { label: "Damage", value: whole(t.damage), onOpen: () => measure("Damage", x => x.damage) },
        { label: "Commands", value: t.commands, sub: `${t.rejected} rejected`, onOpen: () => commands(t) },
        { label: "Blue value left", value: whole(t.blueLeft), onOpen: () => measure("Blue value left", x => x.blueLeft) },
        { label: "Red value left", value: whole(t.redLeft), onOpen: () => measure("Red value left", x => x.redLeft) },
      ]} />
      <Section title="Checks"><Rows rows={t.checks.map(c => ({ key: c.name, label: c.name, sub: c.detail, value: c.pass ? "Pass" : "Fail", onOpen: () => check(c.name) }))} /></Section>
      <Section title="Left standing"><Rows rows={survivors(t)} empty="Nothing survived." /></Section>
      <Rows rows={[{ key: "replay", label: "Watch the replay", onOpen: () => leave(() => replay(trials.indexOf(t))) }]} />
    </>,
  });
  const trialRow = (t: Trial, extra: Partial<Row> = {}): Row => ({ key: t.id, label: `${policies[t.policy]} · seed ${t.seed}`, sub: `${outcomeName(t)} · ${seconds(t.seconds)}`, value: passed(t) ? "Pass" : "Fail", onOpen: () => trial(t), ...extra });
  const trialList = (kicker: string, title: string, list: Trial[], sub = APPROXIMATE) => open({ kicker, title, value: list.length, sub, body: <Rows rows={list.map(t => trialRow(t))} empty="No trials." /> });

  const survivors = (t: Trial): Row[] => (t.frames.at(-1)?.pieces ?? []).filter(p => p.health > 0 && p.team !== "neutral")
    .map(p => ({ key: String(p.id), label: actorFor(p.actorKey).name, sub: p.team === "blue" ? "Blue" : "Red", value: whole(p.health), note: "health" }));
  const commands = (t: Trial) => open({
    kicker: `${policies[t.policy]} · seed ${t.seed}`, title: "Commands", value: t.commands,
    sub: `${t.rejected} rejected${t.commands > t.decisions.length ? ` · the first ${t.decisions.length} are kept` : ""}`,
    body: <Rows rows={t.decisions.map((d, i) => { const [at, who, ...order] = d.split(" · "); return { key: String(i), label: order.length ? `${who} · ${order.join(" · ")}` : d, value: order.length ? at : undefined }; })} empty="No commands were given." />,
  });
  /** One measurement, across every trial of the suite. */
  const measure = (title: string, of: (t: Trial) => number) => {
    const top = Math.max(1, ...trials.map(of));
    open({ kicker: "Every trial", title, sub: APPROXIMATE, body: <Rows rows={trials.map(t => trialRow(t, { value: whole(of(t)), part: of(t) / top }))} /> });
  };
  const check = (name: string) => {
    const seen = trials.flatMap(t => t.checks.filter(c => c.name === name).map(c => ({ t, c })));
    open({
      kicker: "Check", title: name, value: `${seen.filter(s => s.c.pass).length}/${seen.length}`, sub: "trials passed",
      body: <Rows rows={seen.sort((a, b) => Number(a.c.pass) - Number(b.c.pass)).map(({ t, c }) => trialRow(t, { sub: c.detail, value: c.pass ? "Pass" : "Fail" }))} />,
    });
  };

  const of = (p: Policy) => trials.filter(t => t.policy === p);
  const results = (p: Policy) => {
    const list = of(p), rows = ([["blue", "Won"], ["draw", "Drew or hit the limit"], ["red", "Lost"]] as const).map(([key, label]) => ({ key, label, list: list.filter(t => t.outcome === key) }));
    open({ kicker: policies[p], title: "Results", value: `${rows[0].list.length} of ${list.length}`, sub: "trials won",
      body: <Rows rows={rows.map(r => ({ key: r.key, label: r.label, value: r.list.length, part: share(r.list.length, list.length), onOpen: r.list.length ? () => trialList(policies[p], r.label, r.list) : undefined }))} /> });
  };
  const score = (p: Policy) => {
    const s = summarize(trials, p);
    open({ kicker: policies[p], title: "Score", value: `${Math.round(s.score * 100)}%`, sub: "Wins plus half of the draws, over all trials",
      body: <>
        <Facts facts={[
          { label: "Wins", value: s.wins, onOpen: () => results(p) }, { label: "Draws", value: s.draws, onOpen: () => results(p) },
          { label: "Win rate range", value: `${Math.round(s.low * 100)}–${Math.round(s.high * 100)}%`, sub: "95% Wilson interval" }, { label: "Trials", value: s.n, onOpen: () => trialList(policies[p], "Trials", of(p)) },
        ]} />
        <p className="adm-empty">{s.n} trials are a hint, not proof of balance.</p>
      </> });
  };
  const checks = (p: Policy) => {
    const list = of(p), names = [...new Set(list.flatMap(t => t.checks.map(c => c.name)))];
    open({ kicker: policies[p], title: "Checks passed", value: `${list.filter(passed).length}/${list.length}`, sub: "trials that passed every check",
      body: <>
        <Section title="By check"><Rows rows={names.map(name => { const n = list.filter(t => t.checks.find(c => c.name === name)?.pass).length; return { key: name, label: name, value: `${n}/${list.length}`, part: share(n, list.length), onOpen: () => check(name) }; })} /></Section>
        <Section title="By trial"><Rows rows={list.map(t => trialRow(t))} /></Section>
      </> });
  };
  const value = (p: Policy) => {
    const list = of(p), top = Math.max(1, ...list.map(t => t.blueLeft));
    open({ kicker: policies[p], title: "Blue value left", value: whole(summarize(trials, p).value), sub: "Average build cost still standing, scaled by health",
      body: <Rows rows={list.map(t => trialRow(t, { value: whole(t.blueLeft), part: t.blueLeft / top }))} /> });
  };
  const policy = (p: Policy) => {
    const s = summarize(trials, p);
    open({ kicker: "Blue policy", title: policies[p], sub: APPROXIMATE,
      body: <>
        <Facts facts={[
          { label: "Results", value: `${s.wins} / ${s.draws} / ${s.n - s.wins - s.draws}`, sub: "win / draw / loss", onOpen: () => results(p) },
          { label: "Score", value: `${Math.round(s.score * 100)}%`, onOpen: () => score(p) },
          { label: "Checks passed", value: `${s.passes}/${s.n}`, onOpen: () => checks(p) },
          { label: "Value left", value: whole(s.value), onOpen: () => value(p) },
        ]} />
        <Section title="Trials"><Rows rows={of(p).map(t => trialRow(t))} /></Section>
      </> });
  };

  const native = (r: NativeRow, all: NativeRow[]) => {
    const same = all.filter(x => x.policy === r.policy);
    open({ kicker: `${r.policy} · trial ${r.rep + 1}`, title: "Native trial", value: nativeOutcome(r), sub: NATIVE,
      body: <>
        <Facts facts={[
          { label: "Blue value left", value: `${r.a_left}/${r.a_value}`, sub: `${r.a_alive} alive` }, { label: "Red value left", value: `${r.b_left}/${r.b_value}`, sub: `${r.b_alive} alive` },
          { label: "Length", value: seconds(r.ticks / 25), sub: `${whole(r.ticks)} ticks` },
        ]} />
        <Section title="This policy's trials"><Rows rows={nativeRows(same, all)} /></Section>
      </> });
  };
  const nativeRows = (list: NativeRow[], all: NativeRow[]): Row[] => list.map(r => ({ key: `${r.policy}-${r.rep}`, label: `${r.policy} · trial ${r.rep + 1}`, sub: seconds(r.ticks / 25), value: nativeOutcome(r), onOpen: () => native(r, all) }));
  const nativeAll = (all: NativeRow[]) => open({ kicker: "OpenRA", title: "Native trials", value: all.length, sub: NATIVE, body: <Rows rows={nativeRows(all, all)} empty="No trial has finished yet." /> });

  const past = (h: PastSuite, all: PastSuite[]) => open({
    kicker: new Date(h.date).toLocaleString(), title: h.name, value: `${h.passes}/${h.total}`, sub: `trials passed every check · ${APPROXIMATE.toLowerCase()}`,
    body: <Section title="Same experiment, other runs" sub="Only the totals are kept in this browser."><Rows empty="No other run." rows={all.filter(x => x !== h && x.name === h.name && x.mode === h.mode)
      .map(x => ({ key: x.date, label: new Date(x.date).toLocaleString(), value: `${x.passes}/${x.total}`, part: share(x.passes, x.total) }))} /></Section>,
  });

  return { trial, commands, check, policy, results, score, checks, value, native, nativeAll, past };
}
