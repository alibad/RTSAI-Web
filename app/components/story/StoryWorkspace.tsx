"use client";
/**
 * Story & Research (docs/story-workspace.md): every faction's research dossier, the world's story bible and the campaign
 * arcs, from the markdown in story/. The bundled snapshot (data/story.generated.json) shows everywhere; in the local
 * app and the dev server the page reads story/ live and saves edits back to it (lib/story/server.ts).
 */
import { Suspense, lazy, useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowLeft, BookOpen, Check, Copy, Crosshair, Download, ExternalLink, FileText, Map as MapIcon, Plus, Save, Swords, TriangleAlert } from "lucide-react";
import snapshot from "../../../data/story.generated.json";
import { LOCAL_APP } from "../../../lib/admin";
import { factionById } from "../../../lib/game-content";
import {
  BAR, CORE_SECTIONS, ID_PATTERN, STORY_STATUSES, arcTemplate, dossierTemplate, namedItem, parseArc, parseBible, parseDossier, parseStory, slug,
  type Arc, type Bible, type Dossier, type StoryData, type StoryFiles, type StoryStatus,
} from "../../../lib/story/parse";
import { Markdown, inline } from "./Markdown";
import type { ArsenalView } from "./ArsenalWall";
import { barState, useStoryDetails, type StoryDetails } from "./story-details";
import "./story.css";

// The arsenal carries a few hundred records: its code and data load when the wall or a dossier's strip is shown.
const ArsenalWall = lazy(() => import("./ArsenalWall"));
const ArsenalBand = lazy(() => import("./ArsenalWall").then(m => ({ default: m.ArsenalBand })));

type Kind = "factions" | "arcs" | "notes" | "bible";
type View = { v: "board" } | { v: "faction"; id: string } | { v: "bible"; doc: string } | { v: "arcs" } | { v: "arc"; id: string } | ({ v: "arsenal" } & ArsenalView);
type Draft = { kind: Kind; id: string; text: string; isNew: boolean };
/** A draft belongs to the page it was opened on: going back closes it. */
type OpenDraft = Draft & { at: string };

const STATUS_LABEL: Record<StoryStatus, string> = { catalog: "In the game", proposed: "Proposed", original: "RA2 original", cut: "Cut" };
const STATUS_ORDER: StoryStatus[] = ["catalog", "proposed", "original", "cut"];
const bundled = snapshot as unknown as StoryFiles;

/** The page's place lives in its URL (?view=faction&id=china), so a link or a reload opens the same dossier. */
const NAV_EVENT = "rtsai-story-nav";
const subscribeUrl = (cb: () => void) => {
  window.addEventListener("popstate", cb); window.addEventListener(NAV_EVENT, cb);
  return () => { window.removeEventListener("popstate", cb); window.removeEventListener(NAV_EVENT, cb); };
};
const useSearch = () => useSyncExternalStore(subscribeUrl, () => window.location.search, () => "");

function readView(search: string): View {
  const q = new URLSearchParams(search);
  const id = q.get("id") ?? "";
  switch (q.get("view")) {
    case "faction": return id ? { v: "faction", id } : { v: "board" };
    case "bible": return { v: "bible", doc: id || "world" };
    case "arcs": return { v: "arcs" };
    case "arc": return id ? { v: "arc", id } : { v: "arcs" };
    case "arsenal": return { v: "arsenal", lens: q.get("lens") === "units" ? "units" : "systems", ...(id ? { id } : {}), ...(q.get("who") ? { who: q.get("who")! } : {}) };
    default: return { v: "board" };
  }
}
function viewQuery(view: View) {
  const q = new URLSearchParams();
  if (view.v !== "board") q.set("view", view.v);
  if (view.v === "faction" || view.v === "arc") q.set("id", view.id);
  if (view.v === "arsenal") { if (view.lens === "units") q.set("lens", "units"); if (view.who) q.set("who", view.who); if (view.id) q.set("id", view.id); }
  if (view.v === "bible" && view.doc !== "world") q.set("id", view.doc);
  const s = q.toString();
  return s ? `?${s}` : window.location.pathname;
}

/** The Faction Studio's page for a faction in the game: the local app's Studio (lib/admin.ts). */
export const studioHref = (d: Pick<Dossier, "id" | "status" | "studio" | "catalog">) =>
  d.status === "catalog" || d.status === "original" ? `${LOCAL_APP}/art/review?mode=ra2&faction=${encodeURIComponent(d.studio ?? d.catalog ?? d.id)}` : null;
/** The players' faction page on the website. */
export const publicHref = (d: Pick<Dossier, "id" | "status" | "catalog">) =>
  d.status === "catalog" || d.status === "original" ? `/factions/${encodeURIComponent(d.catalog ?? d.id)}?mode=ra2` : null;

export function StoryWorkspace() {
  const [files, setFiles] = useState<StoryFiles>(bundled);
  const data = useMemo(() => parseStory(files), [files]);
  const [live, setLive] = useState(false);
  const [changed, setChanged] = useState<string[]>([]);
  const search = useSearch();
  const view = useMemo(() => readView(search), [search]);
  const [opened, setOpened] = useState<OpenDraft | null>(null);
  const draft = opened && opened.at === search ? opened : null;
  const setDraft = useCallback((d: Draft | null) => setOpened(d ? { ...d, at: window.location.search } : null), []);

  useEffect(() => {
    // The local app and the dev server serve story/ live; rtsai.net has no such API and keeps the snapshot.
    fetch("/api/story", { cache: "no-store" }).then(async r => {
      if (!r.ok || !(r.headers.get("content-type") ?? "").includes("json")) return;
      const body = await r.json() as { files?: StoryFiles; changed?: string[] };
      if (body.files?.schema === 2) { setFiles(body.files); setChanged(body.changed ?? []); setLive(true); }
    }).catch(() => {});
  }, []);

  const go = useCallback((next: View) => {
    setDraft(null);
    window.history.pushState(null, "", viewQuery(next));
    window.dispatchEvent(new Event(NAV_EVENT));
    window.scrollTo({ top: 0 });
  }, [setDraft]);
  const details = useStoryDetails(data, useCallback((id: string) => go({ v: "faction", id }), [go]));
  // Inside the wall a click picks a card or a filter: the address follows, the page stays where it is.
  const onArsenal = useCallback((next: ArsenalView) => {
    window.history.pushState(null, "", viewQuery({ v: "arsenal", ...next }));
    window.dispatchEvent(new Event(NAV_EVENT));
  }, []);

  const save = async (d: Draft) => {
    const r = await fetch("/api/story/file", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) });
    const body = await r.json().catch(() => ({})) as { files?: StoryFiles; changed?: string[]; error?: string };
    if (!r.ok || !body.files) throw new Error(body.error ?? `Save failed (${r.status})`);
    setFiles(body.files); setChanged(body.changed ?? []);
    setDraft(null);
    if (d.isNew) go(d.kind === "arcs" ? { v: "arc", id: d.id } : d.kind === "factions" ? { v: "faction", id: d.id } : { v: "bible", doc: d.kind === "notes" ? d.id : "world" });
  };

  const tab = view.v === "faction" || view.v === "board" ? "board" : view.v === "arc" || view.v === "arcs" ? "arcs" : view.v === "arsenal" ? "arsenal" : "bible";
  return <main id="main-content" className={`st-page ${tab === "arsenal" ? "is-arsenal" : ""}`}>
    <header className="st-head">
      <div>
        <span className="eyebrow">ADMIN · STORY &amp; RESEARCH</span>
        <h1>Every faction, grounded and worth fighting for.</h1>
        <p>Research dossiers, the world&apos;s story bible and the campaign arcs, from <code>RTSAI-Web/story/</code>, and the real-world arsenal the units stand for.</p>
      </div>
      {tab !== "arsenal" && <SourceNote live={live} changed={changed} />}
    </header>
    <nav className="st-tabs" aria-label="Story and research">
      <button type="button" aria-current={tab === "board" ? "page" : undefined} onClick={() => go({ v: "board" })}><Swords size={15} aria-hidden="true" />Factions <small>{data.dossiers.length}</small></button>
      <button type="button" aria-current={tab === "bible" ? "page" : undefined} onClick={() => go({ v: "bible", doc: "world" })}><BookOpen size={15} aria-hidden="true" />Story bible</button>
      <button type="button" aria-current={tab === "arcs" ? "page" : undefined} onClick={() => go({ v: "arcs" })}><MapIcon size={15} aria-hidden="true" />Campaign arcs <small>{data.arcs.length}</small></button>
      <button type="button" aria-current={tab === "arsenal" ? "page" : undefined} onClick={() => go({ v: "arsenal", lens: "systems" })}><Crosshair size={15} aria-hidden="true" />Arsenal</button>
    </nav>
    {data.problems.length > 0 && <Problems items={data.problems.map(p => `${p.file}: ${p.problem}`)} />}
    {draft ? <Editor draft={draft} live={live} onChange={setDraft} onSave={save} onCancel={() => setDraft(null)} />
      : view.v === "arsenal" ? <Suspense fallback={<p className="st-empty">Opening the arsenal…</p>}><ArsenalWall view={view} onView={onArsenal} /></Suspense>
      : view.v === "board" ? <Board data={data} go={go} details={details} onNew={name => {
          const id = slug(name);
          if (!ID_PATTERN.test(id)) return;
          if (data.dossiers.some(d => d.id === id)) { go({ v: "faction", id }); return; }
          setDraft({ kind: "factions", id, isNew: true, text: dossierTemplate({ id, name: name.trim(), status: "proposed" }) });
        }} />
      : view.v === "faction" ? <FactionView data={data} id={view.id} go={go} details={details} onEdit={d => setDraft({ kind: "factions", id: d.id, text: d.raw, isNew: false })} />
      : view.v === "bible" ? <BibleView data={data} doc={view.doc} go={go} onEdit={doc => {
          const note = data.notes.find(n => n.id === doc);
          setDraft(note ? { kind: "notes", id: note.id, text: note.raw, isNew: false } : { kind: "bible", id: "bible", text: data.bible?.raw ?? "## The direction\n\n", isNew: !data.bible });
        }} />
      : view.v === "arcs" ? <ArcList data={data} go={go} onNew={title => {
          const id = slug(title);
          if (!ID_PATTERN.test(id)) return;
          if (data.arcs.some(a => a.id === id)) { go({ v: "arc", id }); return; }
          setDraft({ kind: "arcs", id, isNew: true, text: arcTemplate(id, title.trim()) });
        }} />
      : <ArcView data={data} id={view.id} go={go} details={details} onEdit={a => setDraft({ kind: "arcs", id: a.id, text: a.raw, isNew: false })} />}
  </main>;
}

function SourceNote({ live, changed }: { live: boolean; changed: string[] }) {
  return <aside className={`st-source ${live ? "live" : ""}`}>
    <b>{live ? "Live from your checkout" : "Snapshot in this build"}</b>
    <span>{live
      ? changed.length ? `${changed.length} story file${changed.length === 1 ? "" : "s"} changed since the last commit. Commit them in RTSAI-Web to share.` : "Edits save to story/. Everything is committed."
      : "Read-only here. Edit in the local app, or copy a file and commit it to RTSAI-Web/story/."}</span>
  </aside>;
}

function Problems({ items }: { items: string[] }) {
  return <div className="st-problems" role="status"><TriangleAlert size={15} aria-hidden="true" /><ul>{items.map((p, i) => <li key={i}>{p}</li>)}</ul></div>;
}

/** The first sentence, for a tile or a folded section's preview. */
const firstSentence = (text: string) => { const t = text.trim(); const m = /^(.{20,220}?[.!?])(\s|$)/.exec(t); return m ? m[1] : t.length > 220 ? t.slice(0, 217) + "…" : t; };
/** Markdown down to plain text, for previews. */
const plain = (md: string) => md.replace(/^#+\s.*$/gm, "").replace(/^\s*([-*+]|\d+[.)])\s+/gm, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*_`>]/g, "").replace(/\s+/g, " ").trim();

const familyLabel = (f: string) => f.charAt(0).toUpperCase() + f.slice(1);
/** The doctrine family when there is one, else the side (Allies, Soviets). */
function Family({ d }: { d: Dossier }) {
  if (d.family) return <span className={`st-family fam-${d.family}`}>{familyLabel(d.family)}</span>;
  return d.side ? <small>{d.side}</small> : null;
}

const researchScore = (d: Dossier) => d.have.length / CORE_SECTIONS.length;
const barDone = (d: Dossier) => d.bar.filter(b => b.done).length;

function Meter({ value, label }: { value: number; label: string }) {
  return <span className="st-meter" role="img" aria-label={label} title={label}><i style={{ width: `${Math.round(value * 100)}%` }} /></span>;
}

function Board({ data, go, details, onNew }: { data: StoryData; go: (v: View) => void; details: StoryDetails; onNew: (name: string) => void }) {
  const [filter, setFilter] = useState<StoryStatus | "all">("all");
  const [family, setFamily] = useState<string>("all");
  const families = useMemo(() => [...new Set(data.dossiers.map(d => d.family).filter((f): f is string => !!f))].sort(), [data.dossiers]);
  const [layout, setLayout] = useState<"cards" | "matrix">("cards");
  const [name, setName] = useState("");
  const sorted = useMemo(() => [...data.dossiers].sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || a.name.localeCompare(b.name)), [data.dossiers]);
  const shown = sorted.filter(d => (filter === "all" || d.status === filter) && (family === "all" || d.family === family));
  const totals = {
    complete: data.dossiers.filter(d => d.missing.length === 0).length,
    sources: data.dossiers.reduce((n, d) => n + d.sources.length, 0),
    questions: data.dossiers.reduce((n, d) => n + d.questions.length, 0),
  };
  return <section className="st-board">
    <div className="st-stats">
      <button type="button" onClick={() => details.dossiers("Dossiers", () => true, d => d.sources.length, "sources")}><b>{data.dossiers.length}</b><span>dossiers</span></button>
      <button type="button" onClick={() => details.dossiers("Fully researched", d => d.missing.length === 0, d => d.sources.length, "sources", `every one of the ${CORE_SECTIONS.length} sections is written`)}><b>{totals.complete}</b><span>fully researched</span></button>
      <button type="button" onClick={details.allSources}><b>{totals.sources}</b><span>sources</span></button>
      <button type="button" onClick={details.allQuestions}><b>{totals.questions}</b><span>open questions</span></button>
    </div>
    <div className="st-toolbar">
      <div className="st-chips" role="group" aria-label="Show">
        {(["all", ...STORY_STATUSES] as const).map(s => {
          const n = s === "all" ? data.dossiers.length : data.dossiers.filter(d => d.status === s).length;
          if (s !== "all" && !n) return null;
          return <button type="button" key={s} aria-pressed={filter === s} onClick={() => setFilter(s)}>{s === "all" ? "All" : STATUS_LABEL[s]} <small>{n}</small></button>;
        })}
      </div>
      {families.length > 0 && <div className="st-chips" role="group" aria-label="Family">
        <button type="button" aria-pressed={family === "all"} onClick={() => setFamily("all")}>Every family</button>
        {families.map(f => <button type="button" key={f} className={`fam-${f}`} aria-pressed={family === f} onClick={() => setFamily(f)}>{familyLabel(f)} <small>{data.dossiers.filter(d => d.family === f).length}</small></button>)}
      </div>}
      <div className="st-chips" role="group" aria-label="Layout">
        <button type="button" aria-pressed={layout === "cards"} onClick={() => setLayout("cards")}>Cards</button>
        <button type="button" aria-pressed={layout === "matrix"} onClick={() => setLayout("matrix")}>Matrix</button>
      </div>
      <form className="st-new" onSubmit={e => { e.preventDefault(); if (name.trim()) { onNew(name); setName(""); } }}>
        <label htmlFor="st-new-faction" className="sr-only">New faction name</label>
        <input id="st-new-faction" value={name} onChange={e => setName(e.target.value)} placeholder="New faction, e.g. North Korea" maxLength={60} />
        <button type="submit" disabled={!ID_PATTERN.test(slug(name))}><Plus size={14} aria-hidden="true" />Start dossier</button>
      </form>
    </div>
    {layout === "matrix" ? <Matrix dossiers={shown} go={go} details={details} /> : <div className="st-grid">{shown.map(d => {
      const catalogName = factionById(d.catalog ?? d.id)?.name;
      return <article key={d.id} className="st-card" style={{ ["--accent" as string]: d.accent ?? "#6f7d58" }}>
        <span className="st-card-top"><span className={`st-status s-${d.status}`}>{STATUS_LABEL[d.status]}</span><Family d={d} /></span>
        <h2><button type="button" className="st-card-open" onClick={() => go({ v: "faction", id: d.id })}>{d.name}</button></h2>
        {catalogName && catalogName !== d.name && <small className="st-aka">In game: {catalogName}</small>}
        <button type="button" className="st-row" onClick={() => details.research(d)}><span>Research</span><Meter value={researchScore(d)} label={`${d.have.length} of ${CORE_SECTIONS.length} research sections written`} /><b>{d.have.length}/{CORE_SECTIONS.length}</b></button>
        {d.bar.length > 0 && <button type="button" className="st-row" onClick={() => details.bar(d)}><span>The bar</span><Meter value={barDone(d) / d.bar.length} label={`${barDone(d)} of ${d.bar.length} on the bar`} /><b>{barDone(d)}/{d.bar.length}</b></button>}
        <span className="st-card-foot">
          <button type="button" onClick={() => details.sources(d)}>{d.sources.length} source{d.sources.length === 1 ? "" : "s"}</button>
          <button type="button" onClick={() => details.questions(d)}>{d.questions.length} question{d.questions.length === 1 ? "" : "s"}</button>
          <span>{d.researched ? `Checked ${d.researched}` : "Not researched yet"}</span>
        </span>
        {d.problems.length > 0 && <span className="st-card-warn"><TriangleAlert size={12} aria-hidden="true" />{d.problems.length} file problem{d.problems.length === 1 ? "" : "s"}</span>}
      </article>;
    })}</div>}
  </section>;
}

/** Every faction against the six research sections and the nine bar items: where the gaps are, at a glance. */
function Matrix({ dossiers, go, details }: { dossiers: Dossier[]; go: (v: View) => void; details: StoryDetails }) {
  return <div className="st-matrix-wrap"><table className="st-matrix">
    <thead><tr><th scope="col">Faction</th>
      {CORE_SECTIONS.map(c => <th scope="col" key={c.key} className="st-mx-head"><button type="button" onClick={() => details.dossiers(c.title, d => d.have.includes(c.key), d => d.sources.length, "sources", `of ${dossiers.length} dossiers have this section`)}>{c.title}</button></th>)}
      <th scope="col" className="st-mx-gap" aria-hidden="true" />
      {BAR.map(b => <th scope="col" key={b} className="st-mx-head bar"><button type="button" onClick={() => details.barItem(b)}>{b}</button></th>)}
      <th scope="col" className="st-mx-head num"><button type="button" onClick={details.allSources}>Sources</button></th>
    </tr></thead>
    <tbody>{dossiers.map(d => {
      return <tr key={d.id}>
        <th scope="row"><button type="button" style={{ ["--accent" as string]: d.accent ?? "#6f7d58" }} onClick={() => go({ v: "faction", id: d.id })}>{d.name}</button><small className={`st-status s-${d.status}`}>{STATUS_LABEL[d.status]}</small></th>
        {CORE_SECTIONS.map(c => { const on = d.have.includes(c.key); return <td key={c.key} className={on ? "on" : "off"} title={`${c.title}: ${on ? "written" : "missing"}`}><button type="button" aria-label={`${d.name}, ${c.title}: ${on ? "written" : "missing"}`} onClick={() => details.section(d, c.key)}><span /></button></td>; })}
        <td className="st-mx-gap" aria-hidden="true" />
        {BAR.map(b => { const v = barState(d, b); return <td key={b} className={v === "not tracked" ? "na" : v === "done" ? "on bar" : "off"} title={`${b}: ${v}`}><button type="button" aria-label={`${d.name}, ${b}: ${v}`} onClick={() => details.barItem(b, d)}><span /></button></td>; })}
        <td className="num"><button type="button" aria-label={`${d.name}: ${d.sources.length} sources`} onClick={() => details.sources(d)}><b>{d.sources.length}</b></button></td>
      </tr>;
    })}</tbody>
  </table></div>;
}

function BackBar({ onBack, label, children }: { onBack: () => void; label: string; children?: ReactNode }) {
  return <div className="st-backbar"><button type="button" className="st-back" onClick={onBack}><ArrowLeft size={14} aria-hidden="true" />{label}</button><div className="st-actions">{children}</div></div>;
}

function FactionView({ data, id, go, details, onEdit }: { data: StoryData; id: string; go: (v: View) => void; details: StoryDetails; onEdit: (d: Dossier) => void }) {
  const d = data.dossiers.find(x => x.id === id);
  if (!d) return <><BackBar onBack={() => go({ v: "board" })} label="All factions" /><p className="st-empty">No dossier named “{id}”.</p></>;
  const studio = studioHref(d); const pub = publicHref(d);
  const catalogName = factionById(d.catalog ?? d.id)?.name;
  const arcs = data.arcs.filter(a => a.factions.includes(d.id));
  const core = new Set<string | null>(["weapons", "sources", "questions"]);
  const sections = d.sections.filter(s => !core.has(s.key) && !/^(the )?bar\b/i.test(s.heading));
  return <article className="st-dossier" style={{ ["--accent" as string]: d.accent ?? "#6f7d58" }}>
    <BackBar onBack={() => go({ v: "board" })} label="All factions">
      {studio && <a href={studio}><ExternalLink size={13} aria-hidden="true" />Faction Studio</a>}
      {pub && <a href={pub} target="_blank" rel="noreferrer"><ExternalLink size={13} aria-hidden="true" />Players&apos; page</a>}
      <button type="button" onClick={() => onEdit(d)}><FileText size={13} aria-hidden="true" />Edit</button>
    </BackBar>
    <header className="st-dossier-head">
      <span className="st-card-top"><span className={`st-status s-${d.status}`}>{STATUS_LABEL[d.status]}</span><Family d={d} /><small>{d.researched ? `Research checked ${d.researched}` : "Not researched yet"}</small></span>
      <h2>{d.name}</h2>
      {catalogName && catalogName !== d.name && <small className="st-aka">In game: {catalogName}</small>}
      <Lead text={d.lead} />
      {d.missing.length > 0 && <p className="st-missing">Still to write: {d.missing.map((k, i) => <span key={k}>{i > 0 && ", "}<button type="button" className="st-inline" onClick={() => details.section(d, k)}>{CORE_SECTIONS.find(c => c.key === k)!.title}</button></span>)}.</p>}
    </header>
    {d.problems.length > 0 && <Problems items={d.problems} />}
    <div className="st-glance">
      {([["Signature weapons", d.weapons.length, details.weapons], ["Story hooks", d.hooks.length, details.hooks], ["Sources", d.sources.length, details.sources], ["Open questions", d.questions.length, details.questions]] as const).map(([label, n, show]) =>
        <button type="button" key={label} onClick={() => show(d)}><b>{n}</b><span>{label}</span></button>)}
      {d.bar.length > 0 && <button type="button" onClick={() => details.bar(d)}><b>{barDone(d)}/{d.bar.length}</b><span>On the bar</span></button>}
    </div>
    {d.weapons.length > 0 && <section className="st-band"><h3>Signature weapons</h3>
      <ul className="st-tiles">{d.weapons.map((w, i) => <li key={i}><button type="button" onClick={() => details.one(d, "Signature weapon", w)}><b>{inline(w.name)}</b>{w.text && <span>{inline(firstSentence(w.text))}</span>}</button></li>)}</ul></section>}
    <Suspense fallback={null}><ArsenalBand faction={d.catalog ?? d.id} dossier={d.id} onOpen={v => go({ v: "arsenal", ...v })} /></Suspense>
    {d.hooks.length > 0 && <section className="st-band"><h3>Story hooks</h3>
      <ul className="st-tiles hooks">{d.hooks.map((h, i) => { const n = namedItem(h); return <li key={i}><button type="button" onClick={() => details.one(d, "Story hook", n)}><b>{inline(n.name)}</b>{n.text && <span>{inline(firstSentence(n.text))}</span>}</button></li>; })}</ul></section>}
    <div className="st-dossier-body">
      <div className="st-col">
        {sections.map((s, i) => s.body.trim() && s.key !== "hooks" ? <details key={i} className="st-section st-fold" open={s.key === "snapshot"}>
          <summary><h3>{s.heading}</h3><span className="st-peek">{firstSentence(plain(s.body))}</span></summary>
          <Markdown text={s.body} />
        </details> : null)}
      </div>
      <aside className="st-col st-side">
        {d.bar.length > 0 && <section className="st-section"><h3>The bar <small>{barDone(d)}/{d.bar.length}</small></h3>
          <ul className="st-bar">{d.bar.map((b, i) => <li key={i} className={b.done ? "done" : ""}><span className="st-box">{b.done ? <Check size={11} aria-label="Done" /> : null}</span><span><button type="button" className="st-inline" onClick={() => details.barItem(b.label, d)}>{b.label}</button>{b.note && <> {inline(b.note)}</>}</span></li>)}</ul>
          {d.bar.length < BAR.length && <small className="st-hint">The full bar has {BAR.length} items (story/README.md).</small>}</section>}
        {d.questions.length > 0 && <section className="st-section"><h3>Open questions</h3><ul className="st-questions">{d.questions.map((q, i) => <li key={i}>{inline(q)}</li>)}</ul></section>}
        <section className="st-section"><h3>Sources <small>{d.sources.length}</small></h3>
          {d.sources.length ? <ol className="st-sources">{d.sources.map((s, i) => <li key={i}>
            {s.url ? <a href={s.url} target="_blank" rel="noreferrer noopener">{s.title}</a> : <span>{s.title}</span>}
            {s.url && <small>{new URL(s.url).hostname.replace(/^www\./, "")}</small>}
            {s.detail && <span>{inline(s.detail)}</span>}
          </li>)}</ol> : <p className="st-hint">No sources yet. Every claim that matters needs one.</p>}
        </section>
        {arcs.length > 0 && <section className="st-section"><h3>In campaign arcs</h3><ul className="st-links">{arcs.map(a => <li key={a.id}><button type="button" onClick={() => go({ v: "arc", id: a.id })}>{a.title}</button></li>)}</ul></section>}
      </aside>
    </div>
  </article>;
}

/** A long lead shows four lines; a click opens the rest. */
function Lead({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return <div role="button" tabIndex={0} aria-expanded={open} title={open ? undefined : "Show all"} onClick={() => setOpen(true)} onKeyDown={e => { if (e.key === "Enter") setOpen(true); }}>
    <Markdown text={text} className={`st-md st-lead clamp ${open ? "open" : ""}`} />
  </div>;
}

function BibleDoc({ bible }: { bible: Bible }) {
  return <div className="st-bible">
    <nav className="st-toc" aria-label="Contents"><b>Contents</b><ol>{bible.sections.map((s, i) => <li key={i}><a href={`#st-sec-${i}`}>{s.heading}</a></li>)}</ol></nav>
    <div className="st-bible-text">
      <Markdown text={bible.lead} className="st-md st-lead" />
      {bible.sections.map((s, i) => <section key={i} id={`st-sec-${i}`} className="st-section"><h3>{s.heading}</h3><Markdown text={s.body} /></section>)}
    </div>
  </div>;
}

function BibleView({ data, doc, go, onEdit }: { data: StoryData; doc: string; go: (v: View) => void; onEdit: (doc: string) => void }) {
  const linked = data.linked.find(l => l.id === doc);
  const note = data.notes.find(n => n.id === doc);
  const shown = linked?.bible ?? note?.bible ?? data.bible;
  return <section>
    <div className="st-backbar">
      <div className="st-chips" role="group" aria-label="Document">
        <button type="button" aria-pressed={!linked && !note} onClick={() => go({ v: "bible", doc: "world" })}>World direction</button>
        {data.notes.map(n => <button type="button" key={n.id} aria-pressed={note?.id === n.id} onClick={() => go({ v: "bible", doc: n.id })}>{n.title}</button>)}
        {data.linked.map(l => <button type="button" key={l.id} aria-pressed={linked?.id === l.id} onClick={() => go({ v: "bible", doc: l.id })}>{l.title}</button>)}
      </div>
      <div className="st-actions">{linked ? <small className="st-hint">Read-only here: edit <code>{linked.path}</code>.</small> : <button type="button" onClick={() => onEdit(note?.id ?? "world")}><FileText size={13} aria-hidden="true" />{note || data.bible ? "Edit" : "Start the bible"}</button>}</div>
    </div>
    {shown ? <BibleDoc bible={shown} /> : <p className="st-empty">No story bible yet: <code>story/bible.md</code>.</p>}
  </section>;
}

const ARC_LABEL: Record<Arc["status"], string> = { idea: "Idea", draft: "Draft", ready: "Ready", "in-game": "In the game" };

function FactionChips({ data, ids, go }: { data: StoryData; ids: string[]; go: (v: View) => void }) {
  return <span className="st-fchips">{ids.map(f => {
    const d = data.dossiers.find(x => x.id === f);
    return d ? <button type="button" key={f} style={{ ["--accent" as string]: d.accent ?? "#6f7d58" }} onClick={e => { e.stopPropagation(); go({ v: "faction", id: f }); }}>{d.name}</button>
      : <span key={f} className="st-unknown" title="No dossier with this id">{f}</span>;
  })}</span>;
}

function ArcList({ data, go, onNew }: { data: StoryData; go: (v: View) => void; onNew: (title: string) => void }) {
  const [title, setTitle] = useState("");
  return <section>
    <div className="st-toolbar">
      <p className="st-hint">Arcs shape a campaign before it goes to the <a href="/workshop/campaigns?mode=ra2">Campaign studio</a>. The campaign in the game today is <button type="button" className="st-inline" onClick={() => go({ v: "bible", doc: "lines-of-hope" })}>Lines of Hope</button>.</p>
      <form className="st-new" onSubmit={e => { e.preventDefault(); if (title.trim()) { onNew(title); setTitle(""); } }}>
        <label htmlFor="st-new-arc" className="sr-only">New arc title</label>
        <input id="st-new-arc" value={title} onChange={e => setTitle(e.target.value)} placeholder="New arc, e.g. The Orbital Front" maxLength={80} />
        <button type="submit" disabled={!ID_PATTERN.test(slug(title))}><Plus size={14} aria-hidden="true" />Start arc</button>
      </form>
    </div>
    {data.arcs.length ? <div className="st-arcs">{data.arcs.map(a => <div key={a.id} className="st-arc-card" role="button" tabIndex={0} onClick={() => go({ v: "arc", id: a.id })} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go({ v: "arc", id: a.id }); } }}>
      <span className="st-card-top"><span className={`st-status a-${a.status}`}>{ARC_LABEL[a.status]}</span>{a.mode && <small>{a.mode === "ra" ? "Classic" : "RA2"}</small>}<small>{a.acts.length} act{a.acts.length === 1 ? "" : "s"} · {a.acts.reduce((n, x) => n + x.chapters.length, 0)} chapters</small></span>
      <h2>{a.title}</h2>
      <Markdown text={a.logline.split(/\n\s*\n/)[0] ?? ""} className="st-md st-clamp" />
      <FactionChips data={data} ids={a.factions} go={go} />
    </div>)}</div> : <p className="st-empty">No arcs yet.</p>}
  </section>;
}

function ArcView({ data, id, go, details, onEdit }: { data: StoryData; id: string; go: (v: View) => void; details: StoryDetails; onEdit: (a: Arc) => void }) {
  const a = data.arcs.find(x => x.id === id);
  if (!a) return <><BackBar onBack={() => go({ v: "arcs" })} label="All arcs" /><p className="st-empty">No arc named “{id}”.</p></>;
  let n = 0;
  return <article className="st-arc">
    <BackBar onBack={() => go({ v: "arcs" })} label="All arcs"><button type="button" onClick={() => onEdit(a)}><FileText size={13} aria-hidden="true" />Edit</button></BackBar>
    <header className="st-dossier-head">
      <span className="st-card-top"><span className={`st-status a-${a.status}`}>{ARC_LABEL[a.status]}</span>{a.mode && <small>{a.mode === "ra" ? "Classic" : "RA2"}</small>}</span>
      <h2>{a.title}</h2>
      <FactionChips data={data} ids={a.factions} go={go} />
      <Markdown text={a.logline} className="st-md st-lead" />
    </header>
    {a.problems.length > 0 && <Problems items={a.problems} />}
    {a.acts.length > 0 && <ol className="st-timeline" aria-label="Timeline">{a.acts.map((act, i) => <li key={i} style={{ flexGrow: Math.max(1, act.chapters.length) }}>
      <button type="button" className="st-inline" onClick={() => details.act(a.title, act)}>{act.title}</button>
      <span className="st-tl-dots">{act.chapters.map((c, j) => <i key={j} title={c.name} />)}</span>
    </li>)}</ol>}
    <ol className="st-acts">{a.acts.map((act, i) => <li key={i} className="st-act">
      <h3>{act.title}</h3>
      <Markdown text={act.summary} />
      {act.chapters.length > 0 && <ol className="st-chapters">{act.chapters.map((c, j) => <li key={j}><span className="st-chno">{++n}</span><div><b>{inline(c.name)}</b>{c.text && <span>{inline(c.text)}</span>}</div></li>)}</ol>}
    </li>)}</ol>
  </article>;
}

function Editor({ draft, live, onChange, onSave, onCancel }: { draft: Draft; live: boolean; onChange: (d: Draft) => void; onSave: (d: Draft) => Promise<void>; onCancel: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const file = draft.kind === "bible" ? "story/bible.md" : `story/${draft.kind}/${draft.id}.md`;
  const problems = useMemo(() => draft.kind === "factions" ? parseDossier(draft.text, draft.id).problems
    : draft.kind === "arcs" ? parseArc(draft.text, draft.id).problems : [], [draft]);
  const preview = useMemo(() => draft.kind === "bible" || draft.kind === "notes" ? parseBible(draft.text) : null, [draft]);
  const download = () => {
    const url = URL.createObjectURL(new Blob([draft.text], { type: "text/markdown" }));
    const a = document.createElement("a"); a.href = url; a.download = `${draft.id}.md`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <section className="st-editor">
    <div className="st-backbar">
      <button type="button" className="st-back" onClick={onCancel}><ArrowLeft size={14} aria-hidden="true" />Cancel</button>
      <div className="st-actions">
        <button type="button" onClick={() => void navigator.clipboard.writeText(draft.text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}><Copy size={13} aria-hidden="true" />{copied ? "Copied" : "Copy markdown"}</button>
        <button type="button" onClick={download}><Download size={13} aria-hidden="true" />Download</button>
        {live && <button type="button" className="st-primary" disabled={busy} onClick={() => { setBusy(true); setError(null); onSave(draft).catch(e => setError(e instanceof Error ? e.message : "Save failed")).finally(() => setBusy(false)); }}><Save size={13} aria-hidden="true" />{busy ? "Saving" : `Save to ${file}`}</button>}
      </div>
    </div>
    {!live && <p className="st-hint">Saving needs the local app. Here, copy or download the file and commit it as <code>RTSAI-Web/{file}</code>.</p>}
    {error && <Problems items={[error]} />}
    {problems.length > 0 && <Problems items={problems} />}
    <div className="st-edit-grid">
      <label className="st-edit-label"><span>{file}</span>
        <textarea value={draft.text} spellCheck onChange={e => onChange({ ...draft, text: e.target.value })} rows={32} />
      </label>
      <div className="st-preview" aria-label="Preview">{preview ? <BibleDoc bible={preview} /> : <Markdown text={draft.text.replace(/^---\n[\s\S]*?\n---\n?/, "")} />}</div>
    </div>
  </section>;
}
