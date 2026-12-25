"use client";
/** What opens behind each number in the Campaign Studio: chapters, shots, objectives, branches and the story meters. */
import { modeLabel } from "../../lib/game-content";
import { actorFor } from "../../lib/workshop";
import { duration, type Campaign, type Mission, type StoryProgress } from "../../lib/campaign";
import { Facts, Rows, Section, useDetails, type Row } from "./admin-kit/admin-kit";

const signed = (n: number) => `${n >= 0 ? "+" : ""}${n}`;
const sum = (list: Mission[], of: (m: Mission) => number) => list.reduce((n, m) => n + of(m), 0);
const branches = (m: Mission) => m.choices.length;
type Meter = "trust" | "supplies";
const meterName: Record<Meter, string> = { trust: "Community trust", supplies: "Supplies" };

export function useCampaignDetails(campaign: Campaign, progress: StoryProgress, go: { mission: (id: string) => void; shot: (mission: string, index: number) => void }) {
  const { open, leave } = useDetails();
  const all = campaign.missions;
  const title = (id: string | null) => all.find(m => m.id === id)?.title ?? "Campaign ending";
  const speaker = (id: string) => campaign.characters.find(c => c.id === id)?.name ?? "Title card";

  const shotRows = (m: Mission): Row[] => m.shots.map((s, i) => ({ key: s.id, label: s.caption, sub: `${speaker(s.speaker)}: ${s.dialogue}`, value: `${s.seconds}s`, part: s.seconds / Math.max(...m.shots.map(x => x.seconds)), onOpen: () => leave(() => go.shot(m.id, i)) }));
  const objectiveRows = (m: Mission): Row[] => m.objectives.map(o => {
    const placed = m.scene?.pieces.find(p => p.id === o.actorId);
    const who = placed ? actorFor(placed.actorKey).name : m.scene ? `Actor #${o.actorId}` : o.actorId === 1 ? actorFor(m.actorKey).name : o.actorId === 2 ? "Service building" : "Power building";
    const need = o.kind === "reach" ? `reach ${o.x}, ${o.y}` : o.kind === "repair" ? `repair to ${o.health}%` : `${o.kind} for ${o.seconds}s`;
    return { key: o.id, label: o.title, sub: `${who} · ${need}` };
  });
  const branchRows = (m: Mission): Row[] => m.choices.map(c => {
    const next = all.find(n => n.id === c.next);
    return { key: c.id, label: c.label, sub: `${c.outcome === "success" ? "Success" : "Setback"} · leads to ${title(c.next)}`, value: `${signed(c.trust)} / ${signed(c.supplies)}`, note: "trust / supplies", onOpen: next ? () => chapter(next) : undefined };
  });

  const intro = (m: Mission) => open({ kicker: m.title, title: "Intro", value: `${duration(m)}s`, sub: `${m.shots.length} shots`, body: <Rows rows={shotRows(m)} /> });
  const objectives = (m: Mission) => open({ kicker: m.title, title: "Objectives", value: m.objectives.length, sub: `Time limit ${m.limit}s`, body: <Rows rows={objectiveRows(m)} /> });
  const chapter = (m: Mission) => {
    const from = all.filter(n => n.choices.some(c => c.next === m.id));
    open({
      kicker: `Chapter ${all.indexOf(m) + 1}`, title: m.title, sub: m.location,
      body: <>
        <Facts facts={[
          { label: "Intro", value: `${duration(m)}s`, sub: `${m.shots.length} shots`, onOpen: () => intro(m) },
          { label: "Objectives", value: m.objectives.length, sub: `limit ${m.limit}s`, onOpen: () => objectives(m) },
        ]} />
        <Section title="Where it leads"><Rows rows={branchRows(m)} /></Section>
        {from.length > 0 && <Section title="Reached from"><Rows rows={from.map(n => ({ key: n.id, label: n.title, onOpen: () => chapter(n) }))} /></Section>}
        <Rows rows={[{ key: "edit", label: "Edit this chapter", onOpen: () => leave(() => go.mission(m.id)) }]} />
      </>,
    });
  };
  const per = (name: string, unit: string, of: (m: Mission) => number, next: (m: Mission) => void) => {
    const top = Math.max(1, ...all.map(of));
    open({ kicker: campaign.title, title: name, value: `${sum(all, of)}${unit}`, sub: "by chapter", body: <Rows rows={all.map(m => ({ key: m.id, label: m.title, value: `${of(m)}${unit}`, part: of(m) / top, onOpen: () => next(m) }))} /> });
  };
  const chapters = () => open({
    kicker: campaign.title, title: "Chapters", value: all.length, sub: modeLabel(campaign.mode),
    body: <>
      <Facts facts={[
        { label: "Intros", value: `${sum(all, duration)}s`, onOpen: () => per("Intro length", "s", duration, intro) },
        { label: "Objectives", value: sum(all, m => m.objectives.length), onOpen: () => per("Objectives", "", m => m.objectives.length, objectives) },
        { label: "Branches", value: sum(all, branches), onOpen: () => per("Branches", "", branches, chapter) },
        { label: "Characters", value: campaign.characters.length, onOpen: people },
      ]} />
      <Section title="In order"><Rows rows={all.map((m, i) => ({ key: m.id, label: m.title, sub: m.location, value: i + 1, onOpen: () => chapter(m) }))} /></Section>
    </>,
  });
  const people = () => open({
    kicker: campaign.title, title: "Characters", value: campaign.characters.length,
    body: <Rows empty="No characters yet." rows={campaign.characters.map(c => { const lines = all.flatMap(m => m.shots.map((s, i) => ({ m, s, i }))).filter(x => x.s.speaker === c.id); return {
      key: c.id, label: c.name, sub: c.role, value: lines.length, note: lines.length === 1 ? "line" : "lines",
      onOpen: () => open({ kicker: c.role, title: c.name, sub: c.bio, value: lines.length, body: <Section title="Lines"><Rows empty="No lines yet." rows={lines.map(x => ({ key: `${x.m.id}-${x.s.id}`, label: x.s.dialogue, sub: x.m.title, onOpen: () => leave(() => go.shot(x.m.id, x.i)) }))} /></Section> }),
    }; })} />,
  });

  /** The meter, and what every decision so far did to it. */
  const meter = (key: Meter) => open({
    kicker: "Story playthrough", title: meterName[key], value: progress[key], sub: "of 100. A story value, not a bonus in the game.",
    body: <>
      <Section title="What moved it"><Rows empty="No decision has been made in this playthrough." rows={progress.history.map((h, i) => {
        const m = all.find(x => x.id === h.mission), c = m?.choices.find(x => x.id === h.choice);
        return { key: String(i), label: c?.label ?? h.consequence, sub: m?.title, value: c ? signed(c[key]) : "—", onOpen: m ? () => chapter(m) : undefined };
      })} /></Section>
      <Section title="What can still move it"><Rows rows={all.flatMap(m => m.choices.filter(c => c[key] !== 0).map(c => ({ key: `${m.id}-${c.id}`, label: c.label, sub: m.title, value: signed(c[key]), onOpen: () => chapter(m) })))} empty="No branch changes it." /></Section>
    </>,
  });
  const decision = (h: StoryProgress["history"][number]) => {
    const m = all.find(x => x.id === h.mission), c = m?.choices.find(x => x.id === h.choice);
    open({ kicker: m?.title ?? "Decision", title: c?.label ?? "Decision", sub: h.consequence,
      body: c && m ? <><Facts facts={[{ label: "Trust", value: signed(c.trust), onOpen: () => meter("trust") }, { label: "Supplies", value: signed(c.supplies), onOpen: () => meter("supplies") }]} /><Rows rows={[{ key: "m", label: m.title, sub: "Chapter", onOpen: () => chapter(m) }]} /></> : <p className="adm-empty">This branch has been edited since.</p> });
  };
  const playtest = (m: Mission, result: { status: string; seconds: number }) => open({
    kicker: m.title, title: "Browser playtest", value: `${result.seconds.toFixed(1)}s`, sub: `${result.status} · approximate browser mechanics, not the game engine`,
    body: <Section title="Objectives played"><Rows rows={objectiveRows(m)} /></Section>,
  });

  return { chapters, chapter, intro, objectives, meter, decision, playtest };
}
