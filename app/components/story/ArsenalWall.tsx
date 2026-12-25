"use client";
/**
 * The Arsenal wall (docs/arsenal.md): what real armies field today, and which game unit stands for which real system.
 * Two lenses on the same links: real systems (what is in the game, what is not yet) and our units (what each stands
 * for). The bundled snapshot (data/arsenal.generated.json) shows everywhere; the local app and the dev server read
 * RTSAI-Mod/catalog/arsenal live and save the owner's decisions and links back to it (lib/arsenal/server.ts).
 */
import { createElement, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Bot, Check, ExternalLink, Plane, Radar, Rocket, Search, Shield, Ship, Sparkles, TriangleAlert, Truck, Undo2, Users, Waves, X, Zap, type LucideIcon } from "lucide-react";
import snapshot from "../../../data/arsenal.generated.json";
import { LOCAL_APP } from "../../../lib/admin";
import {
  CLASS_LABEL, DOMAINS, FIDELITIES, FIDELITY_HINT, FIDELITY_LABEL, STATE_LABEL, STATUS_LABEL, coverage, imageCredit, indexArsenal, metres, shownImage,
  type ArsenalData, type ArsenalLink, type ArsenalSystem, type ArsenalUnit, type BehaviourState, type Domain, type Fidelity, type Indexed, type Stage, type SystemState,
} from "../../../lib/arsenal/model";
import { Rows, useDetails } from "../admin-kit/admin-kit";
import { SearchSelect, type Option } from "../ui/fields";
import "./arsenal.css";

export type ArsenalView = { lens: "systems" | "units"; id?: string; who?: string };

const bundled = snapshot as unknown as ArsenalData;

const DOMAIN_LABEL: Record<Domain, string> = { land: "Land", air: "Air", sea: "Sea", undersea: "Undersea" };
const DOMAIN_ICON: Record<Domain, LucideIcon> = { land: Truck, air: Plane, sea: Ship, undersea: Waves };
const CLASS_ICON: Record<string, LucideIcon> = {
  soldier: Users, "robot-ground": Bot, "ballistic-missile": Rocket, "cruise-missile": Rocket, hypersonic: Rocket, mlrs: Rocket, sam: Shield, "c-ram": Shield,
  aps: Shield, laser: Zap, ew: Radar, radar: Radar,
};
const BEHAVIOUR_LABEL: Record<BehaviourState, string> = { ready: "Works in the game today", template: "Rules written and measured; not in play yet", wire: "The engine has it; no unit uses it yet", build: "Needs new rules or art" };
const STAGE_STEPS: Stage[] = ["approved", "modelled", "drafted", "in-game"];
const STAGE_LABEL: Record<Stage, string> = { approved: "Approved", modelled: "Modelled", drafted: "Playable draft", "in-game": "In the game", skipped: "Skipped", parked: "Not now" };
const STATES: SystemState[] = ["in-game", "coming", "open", "near", "skipped"];

const iconFor = (s: Pick<ArsenalSystem, "class" | "domain">) => CLASS_ICON[s.class] ?? DOMAIN_ICON[s.domain] ?? Truck;
const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
const studioUnitHref = (u: ArsenalUnit) => u.actorId ? `${LOCAL_APP}/art/review?mode=ra2&unit=${encodeURIComponent(u.actorId)}` : null;

function Flag({ src, size = 18 }: { src: string | null; size?: number }) {
  return src ? <img className="ar-flag" src={src} alt="" width={size} height={Math.round(size * 0.75)} draggable={false} /> : <span className="ar-flag ar-noflag" style={{ width: size, height: Math.round(size * 0.75) }} aria-hidden="true" />;
}

/** The real system's picture when its licence allows showing it, else the class icon on a plate. */
function Photo({ system, className }: { system: ArsenalSystem; className?: string }) {
  const image = shownImage(system);
  return image
    ? <img className={className} src={image.thumb} alt={image.what} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
    : <span className={`ar-noimg ${className ?? ""}`} role="img" aria-label="No free picture yet">{createElement(iconFor(system), { size: 34, "aria-hidden": true })}</span>;
}

export default function ArsenalWall({ view, onView }: { view: ArsenalView; onView: (v: ArsenalView) => void }) {
  const [data, setData] = useState<ArsenalData>(bundled);
  const [live, setLive] = useState(false);
  const [changed, setChanged] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ix = useMemo(() => indexArsenal(data), [data]);

  useEffect(() => {
    // The local app and the dev server serve the mod's arsenal live; rtsai.net has no such API and keeps the snapshot.
    fetch("/api/arsenal", { cache: "no-store" }).then(async r => {
      if (!r.ok || !(r.headers.get("content-type") ?? "").includes("json")) return;
      const body = await r.json() as { data?: ArsenalData; changed?: string[] };
      if (body.data?.schema === 1) { setData(body.data); setChanged(body.changed ?? []); setLive(true); }
    }).catch(() => {});
  }, []);

  const put = useCallback(async (path: "decision" | "link", payload: unknown) => {
    setBusy(true); setError(null);
    try {
      const r = await fetch(`/api/arsenal/${path}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const body = await r.json().catch(() => ({})) as { data?: ArsenalData; changed?: string[]; error?: string };
      if (!r.ok || !body.data) throw new Error(body.error ?? `Save failed (${r.status})`);
      setData(body.data); setChanged(body.changed ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : "Save failed"); } finally { setBusy(false); }
  }, []);

  const c = useMemo(() => coverage(ix), [ix]);
  const { open, leave } = useDetails();
  const showSystems = (title: string, test: (s: ArsenalSystem, state: SystemState) => boolean) => {
    const list = data.systems.filter(s => test(s, ix.stateOf(s))).sort((a, b) => a.name.localeCompare(b.name));
    open({ kicker: "Real systems", title, value: list.length, body: <Rows empty="None." rows={list.map(s => ({
      key: s.id, label: s.name, sub: `${ix.countryById.get(s.country)?.name ?? s.country} · ${CLASS_LABEL[s.class] ?? s.class}`, note: STATE_LABEL[ix.stateOf(s)], onOpen: () => leave(() => onView({ lens: "systems", id: s.id })),
    }))} /> });
  };
  const showTied = () => {
    const list = data.units.map(u => ({ u, refs: data.links[u.id]?.refs ?? [] })).sort((a, b) => b.refs.length - a.refs.length || a.u.name.localeCompare(b.u.name));
    open({ kicker: "Our units", title: "Tied to a real system", value: `${c.tied}/${c.units}`, body: <Rows rows={list.map(({ u, refs }) => ({
      key: u.id, label: u.name, sub: refs.map(r => ix.systemById.get(r)?.name ?? r).join(", ") || "Not tied yet", note: ix.factionById.get(u.factionId)?.name, onOpen: () => leave(() => onView({ lens: "units", id: u.id })),
    }))} /> });
  };
  return <section className="ar">
    <div className="ar-top">
      <div className="ar-tiles">
        <button type="button" onClick={() => showSystems("On file", () => true)}><b>{c.systems}</b><span>real systems on file</span></button>
        <button type="button" onClick={() => showSystems("In the game", (_, state) => state === "in-game")}><b>{c.inGame}</b><span>have a unit in the game</span></button>
        <button type="button" className={c.freshOpen ? "hot" : ""} onClick={() => showSystems("New since 2024, not in the game", (s, state) => s.newSince2024 && (state === "open" || state === "near"))}><b>{c.freshOpen}</b><span>new since 2024, not in the game</span></button>
        <button type="button" onClick={showTied}><b>{c.tied}<small>/{c.units}</small></b><span>units tied to a real system</span></button>
        {c.coming > 0 && <button type="button" onClick={() => showSystems("On the way in", (_, state) => state === "coming")}><b>{c.coming}</b><span>on the way in</span></button>}
      </div>
      <aside className={`st-source ${live ? "live" : ""}`}>
        <b>{live ? "Live from RTSAI-Mod" : "Snapshot in this build"}</b>
        <span>{live
          ? changed.length ? `${changed.length} arsenal file${changed.length === 1 ? "" : "s"} changed since the last commit. Commit them in RTSAI-Mod to share.` : "Decisions and links save to catalog/arsenal. Everything is committed."
          : "Read-only here. Decide and relink in the local app."}</span>
      </aside>
    </div>
    <div className="st-chips ar-lens" role="group" aria-label="Lens">
      <button type="button" aria-pressed={view.lens === "systems"} onClick={() => onView({ lens: "systems" })}>Real systems <small>{c.systems}</small></button>
      <button type="button" aria-pressed={view.lens === "units"} onClick={() => onView({ lens: "units" })}>Our units <small>{c.units}</small></button>
    </div>
    {error && <div className="st-problems" role="alert"><TriangleAlert size={15} aria-hidden="true" /><ul><li>{error}</li></ul></div>}
    {view.lens === "systems"
      ? <SystemsLens ix={ix} view={view} onView={onView} live={live} busy={busy} put={put} />
      : <UnitsLens ix={ix} view={view} onView={onView} live={live} busy={busy} put={put} gaps={c.gaps} />}
  </section>;
}

type LensProps = { ix: Indexed; view: ArsenalView; onView: (v: ArsenalView) => void; live: boolean; busy: boolean; put: (path: "decision" | "link", payload: unknown) => Promise<void> };

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return <label className="ar-search"><Search size={14} aria-hidden="true" /><span className="sr-only">{placeholder}</span>
    <input type="search" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} />
  </label>;
}

/** One stacked bar: in the game, on the way, not yet. */
function Split({ parts, label }: { parts: [number, string][]; label: string }) {
  const total = parts.reduce((n, [v]) => n + v, 0) || 1;
  return <span className="ar-split" role="img" aria-label={label} title={label}>{parts.map(([v, cls], i) => v ? <i key={i} className={cls} style={{ flexGrow: v / total }} /> : null)}</span>;
}

function SystemsLens({ ix, view, onView, live, busy, put }: LensProps) {
  const { data } = ix;
  const [q, setQ] = useState("");
  const [domain, setDomain] = useState<Domain | "all">("all");
  const [state, setState] = useState<SystemState | "all" | "new">("all");
  const [sort, setSort] = useState<"next" | "name">("next");
  const who = view.who ?? "all";
  const states = useMemo(() => new Map(data.systems.map(s => [s.id, ix.stateOf(s)])), [data.systems, ix]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = data.systems.filter(s =>
      (who === "all" || s.country === who)
      && (domain === "all" || s.domain === domain)
      && (state === "all" || (state === "new" ? s.newSince2024 : states.get(s.id) === state))
      && (!needle || `${s.name} ${s.also.join(" ")} ${s.maker} ${CLASS_LABEL[s.class] ?? s.class} ${s.game.role}`.toLowerCase().includes(needle)));
    const rank = (s: ArsenalSystem) => { const st = states.get(s.id); return (st === "open" || st === "near" ? 100 : st === "coming" ? 50 : 0) + ix.score(s); };
    return sort === "name" ? list.sort((a, b) => a.name.localeCompare(b.name)) : list.sort((a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name));
  }, [data.systems, q, who, domain, state, sort, states, ix]);

  const selected = (view.id && ix.systemById.get(view.id)) || shown[0] || null;
  const count = (f: (s: ArsenalSystem) => boolean) => data.systems.filter(s => (who === "all" || s.country === who) && f(s)).length;

  return <>
    <div className="ar-who" role="group" aria-label="Country">
      <button type="button" className="ar-country" aria-pressed={who === "all"} onClick={() => onView({ lens: "systems" })}><b>All countries</b><small>{data.systems.length} systems</small></button>
      {data.countries.map(c => {
        const mine = data.systems.filter(s => s.country === c.id);
        const inGame = mine.filter(s => states.get(s.id) === "in-game").length;
        const coming = mine.filter(s => states.get(s.id) === "coming").length;
        return <button type="button" key={c.id} className="ar-country" aria-pressed={who === c.id} onClick={() => onView({ lens: "systems", who: c.id })}>
          <span className="ar-country-top"><Flag src={c.flag} size={22} /><b>{c.name}</b></span>
          <Split label={`${inGame} of ${mine.length} in the game${coming ? `, ${coming} on the way` : ""}`} parts={[[inGame, "in"], [coming, "coming"], [mine.length - inGame - coming, "open"]]} />
          <small>{inGame} of {mine.length} in the game</small>
        </button>;
      })}
    </div>
    <div className="ar-bar">
      <SearchBox value={q} onChange={setQ} placeholder="Search systems, makers, types" />
      <div className="st-chips" role="group" aria-label="Where it fights">
        <button type="button" aria-pressed={domain === "all"} onClick={() => setDomain("all")}>All</button>
        {DOMAINS.map(d => { const Icon = DOMAIN_ICON[d]; const n = count(s => s.domain === d); return n ? <button type="button" key={d} aria-pressed={domain === d} onClick={() => setDomain(d)}><Icon size={13} aria-hidden="true" /> {DOMAIN_LABEL[d]} <small>{n}</small></button> : null; })}
      </div>
      <div className="st-chips" role="group" aria-label="In the game">
        <button type="button" aria-pressed={state === "all"} onClick={() => setState("all")}>All</button>
        {STATES.map(s => { const n = count(x => states.get(x.id) === s); return n ? <button type="button" key={s} aria-pressed={state === s} onClick={() => setState(s)}><i className={`ar-dot s-${s}`} aria-hidden="true" />{STATE_LABEL[s]} <small>{n}</small></button> : null; })}
        <button type="button" aria-pressed={state === "new"} onClick={() => setState("new")}><Sparkles size={12} aria-hidden="true" /> New since 2024 <small>{count(s => s.newSince2024)}</small></button>
      </div>
      <div className="st-chips" role="group" aria-label="Order">
        <button type="button" aria-pressed={sort === "next"} onClick={() => setSort("next")} title="Not in the game first, the readiest to add on top">Best next</button>
        <button type="button" aria-pressed={sort === "name"} onClick={() => setSort("name")}>A to Z</button>
      </div>
    </div>
    <div className="ar-body">
      <div className="ar-grid" role="group" aria-label="Real systems">
        {shown.map(s => {
          const st = states.get(s.id)!;
          const uses = (ix.unitsOf.get(s.id) ?? []).filter(u => u.how === "ref");
          const country = ix.countryById.get(s.country);
          return <button type="button" key={s.id} className="ar-card" aria-pressed={selected?.id === s.id} onClick={() => onView({ ...view, id: s.id })}>
            <span className="ar-photo"><Photo system={s} />
              <span className="ar-photo-top"><Flag src={country?.flag ?? null} />{s.newSince2024 && <span className="ar-new">New</span>}</span>
            </span>
            <b>{s.name}</b>
            <small>{CLASS_LABEL[s.class] ?? s.class}</small>
            <span className={`ar-state s-${st}`}><i className={`ar-dot s-${st}`} aria-hidden="true" />{st === "in-game" && uses.length ? uses.map(u => u.unit.name).join(", ") : STATE_LABEL[st]}</span>
          </button>;
        })}
        {!shown.length && <p className="st-empty">Nothing matches.</p>}
      </div>
      {selected && <SystemDetail key={selected.id} ix={ix} system={selected} state={states.get(selected.id)!} live={live} busy={busy} put={put} onView={onView} />}
    </div>
  </>;
}

function UnitChip({ ix, unit, link, how, onOpen }: { ix: Indexed; unit: ArsenalUnit; link: ArsenalLink; how?: "ref" | "near"; onOpen: () => void }) {
  const faction = ix.factionById.get(unit.factionId);
  return <button type="button" className="ar-unit" onClick={onOpen} title="Open this unit">
    {unit.art ? <img src={unit.art.src} alt="" width={64} height={Math.round(64 * unit.art.h / unit.art.w)} loading="lazy" /> : <span className="ar-unit-noart" aria-hidden="true"><Flag src={faction?.flag ?? null} size={24} /></span>}
    <span><b>{unit.name}</b><small>{faction?.name ?? unit.factionId} · {how === "near" ? "looks like it" : FIDELITY_LABEL[link.fidelity].toLowerCase()}</small></span>
  </button>;
}

function Section({ title, children, note }: { title: string; children: ReactNode; note?: string }) {
  return <section className="ar-sec"><h3>{title}{note && <small>{note}</small>}</h3>{children}</section>;
}

function SystemDetail({ ix, system: s, state, live, busy, put, onView }: { ix: Indexed; system: ArsenalSystem; state: SystemState } & Pick<LensProps, "live" | "busy" | "put" | "onView">) {
  const image = shownImage(s);
  const country = ix.countryById.get(s.country);
  const uses = ix.unitsOf.get(s.id) ?? [];
  const behaviour = ix.behaviourById.get(s.game.archetype);
  const item = ix.data.pipeline[s.id];
  const factions = (country?.factions ?? []).map(f => ix.factionById.get(f)).filter(Boolean) as { id: string; name: string; flag: string | null }[];
  const references = s.images.filter(i => i !== image);
  const sizes = [["Length", metres(s.size?.length_m)], [s.domain === "air" ? "Span" : "Width", metres(s.size?.width_or_span_m)], ["Height", metres(s.size?.height_m)]].filter(([, v]) => v) as [string, string][];
  const gap = ix.fills(s);
  const decide = (stage: Stage | null) => void put("decision", { system: s.id, stage, faction: factions[0]?.id ?? null });
  return <aside className="ar-detail" aria-label={s.name}>
    <figure className="ar-hero"><Photo system={s} />
      {image && <figcaption><a href={image.url} target="_blank" rel="noreferrer noopener" title="The picture's page on Wikimedia Commons">Photo: {imageCredit(image)}</a></figcaption>}
    </figure>
    <header className="ar-head">
      <span className="ar-head-top"><Flag src={country?.flag ?? null} /><span>{country?.name}</span><span>·</span><span>{CLASS_LABEL[s.class] ?? s.class}</span>
        {s.newSince2024 && <span className="ar-new">New since 2024</span>}</span>
      <h2>{s.name}</h2>
      {(s.also.length > 0 || s.maker) && <small>{[s.also.join(", "), s.maker].filter(Boolean).join(" · ")}</small>}
      <span className="ar-head-top"><span className={`ar-state s-${state}`}><i className={`ar-dot s-${state}`} aria-hidden="true" />{STATE_LABEL[state]}</span>
        <span className="st-status">{STATUS_LABEL[s.status] ?? s.status}</span>{s.confidence !== "high" && <span className="st-status s-proposed" title="How sure the public record is">{s.confidence} confidence</span>}</span>
    </header>
    <p className="ar-what">{s.what}</p>
    {sizes.length > 0 && <div className="ar-sizes" title={s.size?.note}>{sizes.map(([k, v]) => <div key={k}><b>{v}</b><span>{k}</span></div>)}</div>}

    <Section title="In the game">
      {uses.length > 0 && <div className="ar-units">{uses.map(u => <UnitChip key={`${u.unit.id}-${u.how}`} ix={ix} unit={u.unit} link={u.link} how={u.how} onOpen={() => onView({ lens: "units", id: u.unit.id })} />)}</div>}
      {state !== "in-game" && <>
        {!uses.length && <p className="ar-none">No unit stands for it yet.</p>}
        <dl className="ar-fit">
          {factions.length > 0 && <><dt>Would join</dt><dd>{factions.map(f => <span key={f.id} className="ar-pill"><Flag src={f.flag} size={14} />{f.name}</span>)}</dd></>}
          <dt>Would play as</dt><dd>{s.game.role}</dd>
          <dt>Behaviour</dt><dd>{behaviour ? <><b>{behaviour.title}</b> <span className={`ar-beh b-${behaviour.state}`}>{BEHAVIOUR_LABEL[behaviour.state]}</span></> : s.game.archetype}</dd>
          {s.game.counter && <><dt>Beaten by</dt><dd>{s.game.counter}</dd></>}
          {gap.length > 0 && behaviour && <><dt>Adds</dt><dd className="ar-adds">{gap.map(f => ix.factionById.get(f)?.name).join(", ")} {gap.length === 1 ? "has" : "have"} no {behaviour.title.toLowerCase()} yet</dd></>}
        </dl>
        {item && item.stage !== "skipped" && item.stage !== "parked" && <ol className="ar-steps" aria-label="Progress">{STAGE_STEPS.map((step, i) =>
          <li key={step} className={STAGE_STEPS.indexOf(item.stage) >= i ? "done" : ""}><span>{STAGE_STEPS.indexOf(item.stage) >= i ? <Check size={11} aria-hidden="true" /> : i + 1}</span>{STAGE_LABEL[step]}</li>)}</ol>}
        {item && (item.stage === "skipped" || item.stage === "parked") && <p className="ar-none">{STAGE_LABEL[item.stage]} on {item.date}.</p>}
        {live ? <div className="st-actions ar-decide">
          {!item && <><button type="button" className="st-primary" disabled={busy} onClick={() => decide("approved")}><Check size={13} aria-hidden="true" />Bring it in</button>
            <button type="button" disabled={busy} onClick={() => decide("parked")}>Not now</button>
            <button type="button" disabled={busy} onClick={() => decide("skipped")}><X size={13} aria-hidden="true" />Skip</button></>}
          {item && <button type="button" disabled={busy} onClick={() => decide(null)}><Undo2 size={13} aria-hidden="true" />Take the answer back</button>}
        </div> : !item && <p className="st-hint">Say yes or skip in the local app.</p>}
      </>}
    </Section>
    {s.look && <Section title="How to recognise it"><p>{s.look}</p></Section>}
    {s.milestones.length > 0 && <Section title="Timeline"><ol className="ar-miles">{s.milestones.map((m, i) => <li key={i}><time>{m.date}</time><span>{m.what}</span></li>)}</ol></Section>}
    <Section title="Sources" note={`${s.sources.length}`}>
      <ol className="st-sources">{s.sources.map((src, i) => <li key={i}><a href={src.url} target="_blank" rel="noreferrer noopener">{src.title || host(src.url)}</a><small>{host(src.url)}{src.date ? ` · ${src.date}` : ""}</small></li>)}</ol>
      {references.length > 0 && <p className="st-hint">Reference pictures for modelling: {references.map((r, i) => <a key={i} href={r.url} target="_blank" rel="noreferrer noopener">{r.what || host(r.url)}{i < references.length - 1 ? ", " : ""}</a>)}</p>}
    </Section>
  </aside>;
}

function UnitsLens({ ix, view, onView, live, busy, put, gaps }: LensProps & { gaps: string[] }) {
  const { data } = ix;
  const [q, setQ] = useState("");
  const [fidelity, setFidelity] = useState<Fidelity | "all" | "gap">("all");
  const who = view.who ?? "all";
  const gapSet = useMemo(() => new Set(gaps), [gaps]);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return data.units.filter(u => {
      const link = data.links[u.id];
      return (who === "all" || u.factionId === who)
        && (fidelity === "all" || (fidelity === "gap" ? gapSet.has(u.id) : link?.fidelity === fidelity))
        && (!needle || `${u.name} ${u.role} ${(link?.refs ?? []).map(r => ix.systemById.get(r)?.name ?? "").join(" ")}`.toLowerCase().includes(needle));
    });
  }, [data.units, data.links, q, who, fidelity, gapSet, ix]);
  const selected = (view.id && ix.unitById.get(view.id)) || shown[0] || null;
  const inScope = (f: (u: ArsenalUnit) => boolean) => data.units.filter(u => (who === "all" || u.factionId === who) && f(u)).length;

  return <>
    <div className="ar-who" role="group" aria-label="Faction">
      <button type="button" className="ar-country" aria-pressed={who === "all"} onClick={() => onView({ lens: "units" })}><b>All factions</b><small>{data.units.length} units</small></button>
      {data.factions.map(f => {
        const mine = data.units.filter(u => u.factionId === f.id);
        if (!mine.length) return null;
        const n = (x: Fidelity) => mine.filter(u => data.links[u.id]?.fidelity === x).length;
        const tied = mine.filter(u => (data.links[u.id]?.refs.length ?? 0) > 0).length;
        return <button type="button" key={f.id} className="ar-country" aria-pressed={who === f.id} onClick={() => onView({ lens: "units", who: f.id })}>
          <span className="ar-country-top"><Flag src={f.flag} size={22} /><b>{f.name}</b></span>
          <Split label={`${n("real")} real names, ${n("inspired")} inspired, ${n("generic")} generic, ${n("fictional")} invented`} parts={[[n("real"), "f-real"], [n("inspired"), "f-inspired"], [n("generic"), "f-generic"], [n("fictional"), "f-fictional"]]} />
          <small>{tied} of {mine.length} tied to a real system</small>
        </button>;
      })}
    </div>
    <div className="ar-bar">
      <SearchBox value={q} onChange={setQ} placeholder="Search units and the systems they stand for" />
      <div className="st-chips" role="group" aria-label="How literal">
        <button type="button" aria-pressed={fidelity === "all"} onClick={() => setFidelity("all")}>All</button>
        {FIDELITIES.map(f => <button type="button" key={f} aria-pressed={fidelity === f} onClick={() => setFidelity(f)} title={FIDELITY_HINT[f]}><i className={`ar-dot f-${f}`} aria-hidden="true" />{FIDELITY_LABEL[f]} <small>{inScope(u => data.links[u.id]?.fidelity === f)}</small></button>)}
        {gaps.length > 0 && <button type="button" aria-pressed={fidelity === "gap"} onClick={() => setFidelity("gap")} title="Named after a real system, but no record of it yet"><TriangleAlert size={12} aria-hidden="true" /> Needs a record <small>{inScope(u => gapSet.has(u.id))}</small></button>}
      </div>
    </div>
    <div className="ar-body">
      <div className="ar-grid" role="group" aria-label="Our units">
        {shown.map(u => {
          const link = data.links[u.id];
          const real = [...(link?.refs ?? []), ...(link?.near ?? [])].map(id => ix.systemById.get(id)).find(Boolean) ?? null;
          const faction = ix.factionById.get(u.factionId);
          return <button type="button" key={u.id} className="ar-card ar-pair" aria-pressed={selected?.id === u.id} onClick={() => onView({ ...view, id: u.id })}>
            <span className="ar-photo two">
              {u.art ? <img className="ar-ours" src={u.art.src} alt="" loading="lazy" /> : <span className="ar-noimg ar-ours"><Flag src={faction?.flag ?? null} size={34} /></span>}
              {real ? <Photo system={real} /> : <span className="ar-noimg ar-none-real">{link?.fidelity === "fictional" ? "Invented" : "No real one"}</span>}
            </span>
            <b>{u.name}</b>
            <small>{real ? `${link?.refs.length ? "" : "looks like "}${real.name}` : u.role}</small>
            <span className={`ar-state f-${link?.fidelity ?? "generic"}`}><i className={`ar-dot f-${link?.fidelity ?? "generic"}`} aria-hidden="true" />{FIDELITY_LABEL[link?.fidelity ?? "generic"]}{gapSet.has(u.id) && <em> · needs a record</em>}</span>
          </button>;
        })}
        {!shown.length && <p className="st-empty">Nothing matches.</p>}
      </div>
      {selected && <UnitDetail key={selected.id} ix={ix} unit={selected} live={live} busy={busy} put={put} onView={onView} gap={gapSet.has(selected.id)} />}
    </div>
  </>;
}

function SystemRow({ ix, system, onOpen, onRemove }: { ix: Indexed; system: ArsenalSystem; onOpen: () => void; onRemove?: () => void }) {
  const country = ix.countryById.get(system.country);
  return <div className="ar-sysrow">
    <button type="button" onClick={onOpen} title="Open this system"><Photo system={system} /><span><b>{system.name}</b><small><Flag src={country?.flag ?? null} size={14} /> {CLASS_LABEL[system.class] ?? system.class} · {STATUS_LABEL[system.status] ?? system.status}</small></span></button>
    {onRemove && <button type="button" className="ar-x" onClick={onRemove} aria-label={`Remove ${system.name}`}><X size={14} aria-hidden="true" /></button>}
  </div>;
}

function UnitDetail({ ix, unit, live, busy, put, onView, gap }: { ix: Indexed; unit: ArsenalUnit; gap: boolean } & Pick<LensProps, "live" | "busy" | "put" | "onView">) {
  const link: ArsenalLink = ix.data.links[unit.id] ?? { fidelity: "generic", refs: [] };
  const faction = ix.factionById.get(unit.factionId);
  const refs = link.refs.map(id => ix.systemById.get(id)).filter(Boolean) as ArsenalSystem[];
  const near = (link.near ?? []).map(id => ix.systemById.get(id)).filter(Boolean) as ArsenalSystem[];
  const studio = studioUnitHref(unit);
  const save = (next: ArsenalLink) => void put("link", { unit: unit.id, link: next });
  // The picker lists the systems of this faction's own countries first, then every other.
  const options = useMemo<Option<string>[]>(() => {
    const home = new Set(ix.data.countries.filter(c => c.factions.includes(unit.factionId)).map(c => c.id));
    const taken = new Set([...link.refs, ...(link.near ?? [])]);
    return [...ix.data.systems].filter(s => !taken.has(s.id)).sort((a, b) => Number(home.has(b.country)) - Number(home.has(a.country)) || a.country.localeCompare(b.country) || a.name.localeCompare(b.name))
      .map(s => { const c = ix.countryById.get(s.country); return { value: s.id, label: s.name, description: CLASS_LABEL[s.class] ?? s.class, group: c?.name ?? s.country, leading: <Flag src={c?.flag ?? null} size={16} /> }; });
  }, [ix, unit.factionId, link.refs, link.near]);
  return <aside className="ar-detail" aria-label={unit.name}>
    <figure className="ar-hero ours">{unit.art ? <img src={unit.art.src} alt={unit.name} width={unit.art.w} height={unit.art.h} /> : <span className="ar-noimg"><Flag src={faction?.flag ?? null} size={48} /></span>}</figure>
    <header className="ar-head">
      <span className="ar-head-top"><Flag src={faction?.flag ?? null} /><span>{faction?.name ?? unit.factionId}</span><span>·</span><span>{unit.role}</span></span>
      <h2>{unit.name}</h2>
      <span className="ar-head-top">
        {studio && <a className="ar-link" href={studio}><ExternalLink size={12} aria-hidden="true" />Unit studio</a>}
        {unit.art && unit.actorId && <a className="ar-link" href={`/viewer/${encodeURIComponent(unit.factionId)}/${encodeURIComponent(unit.actorId)}`} target="_blank" rel="noreferrer"><ExternalLink size={12} aria-hidden="true" />Players&apos; viewer</a>}
      </span>
    </header>
    <Section title="How literal">
      <div className="st-chips" role="group" aria-label="How literal">
        {FIDELITIES.map(f => <button type="button" key={f} aria-pressed={link.fidelity === f} disabled={!live || busy || (f === "fictional" && link.refs.length > 0)} title={FIDELITY_HINT[f]} onClick={() => save({ ...link, fidelity: f })}><i className={`ar-dot f-${f}`} aria-hidden="true" />{FIDELITY_LABEL[f]}</button>)}
      </div>
      {gap && <p className="ar-none warn"><TriangleAlert size={13} aria-hidden="true" /> Named after a real system, but the arsenal has no record of it yet.</p>}
      {link.note && <p className="ar-note">{link.note}</p>}
    </Section>
    <Section title="Stands for" note={`${refs.length}`}>
      {refs.map(s => <SystemRow key={s.id} ix={ix} system={s} onOpen={() => onView({ lens: "systems", id: s.id })} onRemove={live && !busy ? () => save({ ...link, refs: link.refs.filter(r => r !== s.id) }) : undefined} />)}
      {!refs.length && <p className="ar-none">{link.fidelity === "fictional" ? "Invented for the story: no real system." : "No real system linked."}</p>}
      {live && link.fidelity !== "fictional" && <label className="ar-add-row">Add a real system<SearchSelect<string> value="" onValueChange={id => save({ ...link, refs: [...link.refs, id] })} options={options} placeholder="Search the arsenal…" className="ar-add" size="sm" /></label>}
    </Section>
    {(near.length > 0 || live) && <Section title="Looks like" note="model from these">
      {near.map(s => <SystemRow key={s.id} ix={ix} system={s} onOpen={() => onView({ lens: "systems", id: s.id })} onRemove={live && !busy ? () => save({ ...link, near: (link.near ?? []).filter(r => r !== s.id) }) : undefined} />)}
      {live && <label className="ar-add-row">Add a look-alike<SearchSelect<string> value="" onValueChange={id => save({ ...link, near: [...(link.near ?? []), id] })} options={options} placeholder="Search the arsenal…" className="ar-add" size="sm" /></label>}
    </Section>}
    {!live && <p className="st-hint">Change the links in the local app.</p>}
  </aside>;
}

/** On a faction's dossier: the real systems on file for its country, pictures first, each opening on the wall. */
export function ArsenalBand({ faction, dossier, onOpen }: { faction: string; dossier: string; onOpen: (v: ArsenalView) => void }) {
  const ix = useMemo(() => indexArsenal(bundled), []);
  const countries = bundled.countries.filter(c => c.factions.includes(faction) || c.id === dossier);
  if (!countries.length) return null;
  const mine = bundled.systems.filter(s => countries.some(c => c.id === s.country));
  const inGame = mine.filter(s => ix.stateOf(s) === "in-game").length;
  const rank = (s: ArsenalSystem) => (shownImage(s) ? 10 : 0) + (s.newSince2024 ? 4 : 0) + (ix.stateOf(s) === "in-game" ? 2 : 0);
  const top = [...mine].sort((a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name)).slice(0, 8);
  return <section className="st-band ar-band">
    <h3>Real-world arsenal <small>{mine.length} systems on file · {inGame} in the game</small>
      <button type="button" className="st-inline" onClick={() => onOpen({ lens: "systems", who: countries[0].id })}>Open the wall</button></h3>
    <div className="ar-strip">{top.map(s => { const st = ix.stateOf(s); return <button type="button" key={s.id} className="ar-card" onClick={() => onOpen({ lens: "systems", who: s.country, id: s.id })}>
      <span className="ar-photo"><Photo system={s} />{s.newSince2024 && <span className="ar-photo-top"><span /><span className="ar-new">New</span></span>}</span>
      <b>{s.name}</b><small>{CLASS_LABEL[s.class] ?? s.class}</small>
      <span className={`ar-state s-${st}`}><i className={`ar-dot s-${st}`} aria-hidden="true" />{STATE_LABEL[st]}</span>
    </button>; })}</div>
  </section>;
}
