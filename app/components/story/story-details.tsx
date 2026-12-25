"use client";
/** What opens behind each number on the Story & Research page: the dossiers, sources, questions and checks it counts. */
import { useMemo } from "react";
import { CORE_SECTIONS, namedItem, type Act, type CoreKey, type Dossier, type Source, type StoryData } from "../../../lib/story/parse";
import { Facts, Rows, Section, useDetails, type Row } from "../admin-kit/admin-kit";
import { Markdown, inline } from "./Markdown";

const plural = (n: number, one: string) => `${n.toLocaleString("en")} ${one}${n === 1 ? "" : "s"}`;
const site = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } };
const barDone = (d: Dossier) => d.bar.filter(b => b.done).length;
export type BarState = "done" | "not yet" | "not tracked";
export const barState = (d: Dossier, item: string): BarState => {
  const found = d.bar.find(b => b.label.toLowerCase() === item.toLowerCase());
  return !found ? "not tracked" : found.done ? "done" : "not yet";
};

export function useStoryDetails(data: StoryData, goFaction: (id: string) => void) {
  const { open, leave } = useDetails();
  return useMemo(() => {
    const all = data.dossiers;
    const page = (d: Dossier) => leave(() => goFaction(d.id));
    const sourceRows = (list: Source[], key = ""): Row[] => list.map((s, i) => ({ key: `${key}${i}`, label: s.title, sub: [s.url && site(s.url), s.detail].filter(Boolean).join(" · ") || undefined, href: s.url ?? undefined }));
    const textRows = (list: string[]): Row[] => list.map((q, i) => ({ key: String(i), label: inline(q) }));

    const dossier = (d: Dossier) => open({
      kicker: "Dossier", title: d.name, sub: d.researched ? `Research checked ${d.researched}` : "Not researched yet",
      body: <>
        <Facts facts={[
          { label: "Research", value: `${d.have.length}/${CORE_SECTIONS.length}`, sub: "sections written", onOpen: () => research(d) },
          ...(d.bar.length ? [{ label: "The bar", value: `${barDone(d)}/${d.bar.length}`, sub: "done", onOpen: () => bar(d) }] : []),
          { label: "Sources", value: d.sources.length, onOpen: () => sources(d) },
          { label: "Open questions", value: d.questions.length, onOpen: () => questions(d) },
        ]} />
        <Section title="The faction"><Markdown text={d.lead} className="st-md" /></Section>
        <Rows rows={[{ key: "page", label: "Open the full dossier", onOpen: () => page(d) }]} />
      </>,
    });
    const dossiers = (title: string, test: (d: Dossier) => boolean, value: (d: Dossier) => number, unit: string, sub?: string) => {
      const list = all.filter(test).sort((a, b) => value(b) - value(a) || a.name.localeCompare(b.name));
      const top = Math.max(1, ...list.map(value));
      open({ kicker: "Factions", title, value: list.length, sub, body: <Rows rows={list.map(d => ({ key: d.id, label: d.name, sub: d.researched ? `Checked ${d.researched}` : "Not researched yet", value: value(d), note: unit, part: value(d) / top, onOpen: () => dossier(d) }))} empty="None." /> });
    };
    const research = (d: Dossier) => open({
      kicker: d.name, title: "Research", value: `${d.have.length}/${CORE_SECTIONS.length}`, sub: "sections written",
      body: <Rows rows={CORE_SECTIONS.map(c => ({ key: c.key, label: c.title, value: d.have.includes(c.key) ? "Written" : "Missing", onOpen: () => section(d, c.key) }))} />,
    });
    const section = (d: Dossier, key: CoreKey) => {
      const about = CORE_SECTIONS.find(c => c.key === key)!, text = d.sections.filter(s => s.key === key).map(s => s.body).join("\n\n").trim();
      open({
        kicker: d.name, title: about.title, sub: text ? undefined : "Not written yet",
        body: <>{key === "sources" && d.sources.length ? <Rows rows={sourceRows(d.sources)} /> : text ? <Markdown text={text} className="st-md" /> : null}
          <Rows rows={[{ key: "page", label: "Open the full dossier", onOpen: () => page(d) }]} /></>,
      });
    };
    const barItem = (item: string, d?: Dossier) => {
      const note = d?.bar.find(b => b.label.toLowerCase() === item.toLowerCase())?.note;
      const states = all.map(x => ({ d: x, state: barState(x, item) })), order: BarState[] = ["done", "not yet", "not tracked"];
      open({
        kicker: d ? d.name : "The bar", title: item, value: d ? { done: "Done", "not yet": "Not yet", "not tracked": "Not tracked" }[barState(d, item)] : `${states.filter(s => s.state === "done").length}/${all.length}`,
        sub: d ? note && inline(note) : "factions done",
        body: <Section title="Every faction"><Rows rows={states.sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state) || a.d.name.localeCompare(b.d.name)).map(s => ({ key: s.d.id, label: s.d.name, value: { done: "Done", "not yet": "Not yet", "not tracked": "Not tracked" }[s.state], onOpen: () => dossier(s.d) }))} /></Section>,
      });
    };
    const bar = (d: Dossier) => open({
      kicker: d.name, title: "The bar", value: `${barDone(d)}/${d.bar.length}`, sub: "done",
      body: <Rows rows={d.bar.map(b => ({ key: b.label, label: b.label, sub: b.note ? inline(b.note) : undefined, value: b.done ? "Done" : "Not yet", onOpen: () => barItem(b.label, d) }))} />,
    });
    const sources = (d: Dossier) => open({ kicker: d.name, title: "Sources", value: d.sources.length, body: <Rows rows={sourceRows(d.sources)} empty="No sources yet." /> });
    const questions = (d: Dossier) => open({ kicker: d.name, title: "Open questions", value: d.questions.length, body: <Rows rows={textRows(d.questions)} empty="None open." /> });
    const allSources = () => {
      const sites = new Map<string, { d: Dossier; s: Source }[]>();
      for (const d of all) for (const s of d.sources) { const key = s.url ? site(s.url) : "No link"; sites.set(key, [...(sites.get(key) ?? []), { d, s }]); }
      const list = [...sites].sort((a, b) => b[1].length - a[1].length), per = all.filter(d => d.sources.length).sort((a, b) => b.sources.length - a.sources.length);
      open({
        kicker: "Research", title: "Sources", value: all.reduce((n, d) => n + d.sources.length, 0), sub: `from ${plural(list.length, "site")}, cited by ${plural(per.length, "faction")}`,
        body: <>
          <Section title="By faction"><Rows limit={10} rows={per.map(d => ({ key: d.id, label: d.name, value: d.sources.length, part: d.sources.length / per[0].sources.length, onOpen: () => sources(d) }))} /></Section>
          <Section title="By site"><Rows limit={20} rows={list.map(([key, used]) => ({ key, label: key, value: used.length, part: used.length / list[0][1].length,
            onOpen: () => open({ kicker: "Sources", title: key, value: used.length, body: <Rows rows={used.map(({ d, s }, i) => ({ key: String(i), label: s.title, sub: d.name, href: s.url ?? undefined }))} /> }) }))} /></Section>
        </>,
      });
    };
    const allQuestions = () => {
      const list = all.filter(d => d.questions.length).sort((a, b) => b.questions.length - a.questions.length);
      open({ kicker: "Research", title: "Open questions", value: list.reduce((n, d) => n + d.questions.length, 0), sub: `in ${plural(list.length, "dossier")}`,
        body: <Rows rows={list.map(d => ({ key: d.id, label: d.name, sub: d.questions[0].replace(/[*_`]/g, "").slice(0, 110), value: d.questions.length, part: d.questions.length / list[0].questions.length, onOpen: () => questions(d) }))} /> });
    };
    const named = (d: Dossier, title: string, items: { name: string; text: string }[]) => open({ kicker: d.name, title, value: items.length, body: <Rows rows={items.map((w, i) => ({ key: String(i), label: inline(w.name), onOpen: () => one(d, title, w) }))} empty="None yet." /> });
    const one = (d: Dossier, kind: string, item: { name: string; text: string }) => open({ kicker: `${d.name} · ${kind}`, title: inline(item.name), body: item.text ? <Markdown text={item.text} className="st-md" /> : undefined });
    const act = (arc: string, a: Act) => open({ kicker: arc, title: a.title, value: a.chapters.length, sub: a.chapters.length === 1 ? "chapter" : "chapters",
      body: <><Markdown text={a.summary} className="st-md" /><Rows rows={a.chapters.map((c, i) => ({ key: String(i), label: inline(c.name), sub: c.text ? inline(c.text) : undefined }))} empty="No chapters yet." /></> });
    return { dossiers, research, section, bar, barItem, sources, questions, allSources, allQuestions, one, act,
      weapons: (d: Dossier) => named(d, "Signature weapons", d.weapons), hooks: (d: Dossier) => named(d, "Story hooks", d.hooks.map(namedItem)) };
  }, [data, goFaction, open, leave]);
}
export type StoryDetails = ReturnType<typeof useStoryDetails>;
