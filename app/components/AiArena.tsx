"use client";
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { Bot, BrainCircuit, Clapperboard, Compass, Crown, Gamepad2, KeyRound, Play, Square, Swords, Timer, Coins, Check, X, Minus } from "lucide-react";
import { factions } from "../../lib/game-content";
import { FactionFlag } from "./FactionVisuals";
import { OptionSelect, type Option } from "./ui/fields";
import { Facts, Rows, Section, useDetails } from "./admin-kit/admin-kit";

// The AI Arena runner (RTSAI-WebGame tools/arena/server.mjs) on this machine; the page shows nothing useful without it.
const endpoint = "http://127.0.0.1:3463";
const OPPONENT_ORDER = ["easy", "normal", "rush", "hard", "brutal"] as const;
const SKILL: Record<string, number> = { easy: 1, normal: 2, rush: 3, hard: 4, brutal: 5 };

type Provider = { label: string; paid: boolean; ready: boolean; keyHint: string; price: { input: number } | null };
type Job = { index: number; opponent: string; ours: string; theirs: string; state: string; gameSeconds?: number; decisions?: number; result?: string; gameId?: string };
type Run = { id: string; status: string; brain: string; provider: string | null; capUsd: number; spentUsd: number; jobs: Job[]; note?: string };
type Status = { ready: boolean; page: { page: string; release: string; since: string } | null; providers: Record<string, Provider>; opponents: Record<string, { label: string; hint: string }>;
  factions: string[]; maps: string[]; budget: { dailyCapUsd: number; spentToday: number; maxParallel: number }; runs: Run[]; brainVersion?: string; experiments?: Record<string, string> };
type Game = { id: string; brain: string; provider: string | null; version?: string; opponent: string; ours: string; theirs: string; map: string; result: string; gameSeconds: number; wallSeconds: number;
  decisionCount: number; questionCount: number; usd: number; ms: { p50: number; p95: number }; fallbacks: number; finishedAt: string; us?: { killsCost: number; deathsCost: number }; stopReason?: string };
type Summary = { matrix: Record<string, Record<string, { win: number; draw: number; loss: number }>>; ladder: { id: string; label: string; rating: number; games: number; kind: string }[];
  perf: Record<string, { label: string; games: number; decisions: number; usdPerGame: number; msMedian: number; wallPerGame: number; fallbacks: number }>; games: Game[] };
type BenchRecord = { id: string; orders: string; path: "model" | "pipeline"; label: string; only: string; cases: number; overall: number; executable: number; guarded: number; questions: number;
  unsafeAccepts: number; orderCalls: { count: number; p50: number; p95: number; usd: number }; usd: number; usdPer1000Turns: number; finishedAt: string; failedCalls: number };
type Bench = { brains: Record<string, string>; running: { orders: string; path: string; done: number; last: string } | null; queued: { orders: string; path: string }[]; lastError: { orders: string; error: string } | null; records: BenchRecord[] };
type Decision = { tick: number; auto: { label: string; accepted: boolean }[]; questions: { name: string; instructions: string; choice: string | null; accepted?: boolean; options: { value: string; label: string; p: number }[] }[]; ms: number; usd: number; fallback?: boolean };
type Tally = { win: number; draw: number; loss: number; minutes: number[] };
type Film = { game: string; shot: string; caption: string; file: string; poster: string; ready: boolean };
type NotebookEntry = { id: string; date: string; kind: string; status: string; title: string; question: string; change: string; finding: string; lesson: string; tip: string;
  results: { label: string; version: string; games: number; byOpponent: Record<string, Tally> }[]; story: string | null; films: Film[] };

// Matches the runner (tools/arena/server.mjs): a decision brain is one competitor per provider and brain version.
const competitor = (g: { brain: string; provider: string | null; version?: string }) => (g.brain === "decision" ? `decision:${g.provider}@${g.version ?? "earlier"}` : g.brain);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const money = (usd: number) => (usd === 0 ? "$0" : usd < 0.01 ? `${(usd * 100).toFixed(2)}¢` : `$${usd.toFixed(2)}`);
function faction(id: string) {
  const f = factions.find(x => x.id === (id === "saudi" ? "saudi-arabia" : id));
  return { id, name: f?.name ?? id, accent: f?.accent ?? "#c9b782" };
}
async function api<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(endpoint + path, body === undefined ? { cache: "no-store" } : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
  return data as T;
}

const BRAIN_TILES = [
  { id: "decision", label: "Decision brain", icon: BrainCircuit, hint: "Picks from the options a turn allows" },
  { id: "adviser", label: "Built-in adviser", icon: Compass, hint: "The public game's co-commander" },
  { id: "bot", label: "Normal AI", icon: Bot, hint: "The engine's AI in our seat" },
] as const;

export function AiArena() {
  const [status, setStatus] = useState<Status | null>(null), [offline, setOffline] = useState(false), [summary, setSummary] = useState<Summary | null>(null);
  const [brain, setBrain] = useState<string>("decision"), [provider, setProvider] = useState("scripted");
  const [opponents, setOpponents] = useState<string[]>(["normal", "rush", "hard", "brutal"]), [games, setGames] = useState(2);
  const [side, setSide] = useState("rotate"), [map, setMap] = useState("ra2-tournament-2B"), [cap, setCap] = useState(1);
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false), [key, setKey] = useState("");
  const [selected, setSelected] = useState<string | null>(null), [log, setLog] = useState<Decision[] | null>(null), [filter, setFilter] = useState<{ c?: string; o?: string }>({});

  const [bench, setBench] = useState<Bench | null>(null), [benchPath, setBenchPath] = useState<"model" | "pipeline">("model");
  const [notebook, setNotebook] = useState<NotebookEntry[] | null>(null), [experiment, setExperiment] = useState("");
  const refresh = useCallback(async () => {
    try {
      const [s, m, b, n] = await Promise.all([api<Status>("/status"), api<Summary>("/summary"), api<Bench>("/bench").catch(() => null), api<{ entries: NotebookEntry[] }>("/notebook").catch(() => null)]);
      setStatus(s); setSummary(m); setBench(b); setNotebook(n?.entries ?? null); setOffline(false);
    } catch { setOffline(true); }
  }, []);
  useEffect(() => { const first = setTimeout(refresh, 0); const t = setInterval(refresh, 4000); return () => { clearTimeout(first); clearInterval(t); }; }, [refresh]);
  useEffect(() => {
    if (!selected) return;
    let live = true;
    api<Decision[]>(`/games/${selected}/decisions`).then(d => { if (live) setLog(d); }).catch(() => { if (live) setLog([]); });
    return () => { live = false; };
  }, [selected]);

  const p = status?.providers[provider];
  const paid = brain === "decision" && !!p?.paid;
  const total = opponents.length * games;
  const avgWall = summary?.perf[brain === "decision" ? `decision:${provider}` : brain]?.wallPerGame || 300;
  const minutes = Math.max(1, Math.round(total * avgWall / 60 / (status?.budget.maxParallel ?? 2)));
  const canStart = !!status?.ready && opponents.length > 0 && !busy && (brain !== "decision" || !!p?.ready);

  async function start() {
    setBusy(true); setError(""); setNotice("");
    try {
      await api("/runs", { brain, provider, opponents, games, ours: side, theirs: "mirror", map, capUsd: cap, speed: 6, ...(brain === "decision" && experiment ? { experiment } : {}) });
      setNotice(`${total} game${total === 1 ? "" : "s"} queued.`); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  }
  async function play(opponent: string) {
    setError("");
    try { await api("/play", { opponent, ours: side === "rotate" ? "saudi" : side, theirs: "mirror", map }); setNotice(`A game window is opening: you vs ${status?.opponents[opponent]?.label}. Your result lands on the ladder when the match ends.`); await refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }
  async function saveKey() {
    try { await api("/keys", { provider, key }); setKey(""); await refresh(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }

  const rows = useMemo(() => {
    const ids = Object.keys(summary?.matrix ?? {});
    return ids.sort((a, b) => (summary!.ladder.find(l => l.id === b)?.rating ?? 0) - (summary!.ladder.find(l => l.id === a)?.rating ?? 0));
  }, [summary]);
  const { open } = useDetails();
  const label = (id: string) => summary?.ladder.find(l => l.id === id)?.label ?? summary?.perf[id]?.label ?? id;
  const shown = (summary?.games ?? []).filter(g => (!filter.c || competitor(g) === filter.c) && (!filter.o || g.opponent === filter.o)).slice(0, 40);
  // Playing runs first, then the queue in the order it will play.
  const activeRuns = (status?.runs ?? []).filter(r => ["queued", "running"].includes(r.status)).reverse().sort((a, b) => Number(b.status === "running") - Number(a.status === "running"));
  const ladder = summary?.ladder ?? [];
  // What opens behind the numbers: the games they are counted from.
  const against = (o: string) => status?.opponents[o]?.label ?? o;
  const openGame = (g: Game) => open({ kicker: "Game", title: `${label(competitor(g))} vs ${against(g.opponent)}`, value: g.result, sub: `${faction(g.ours).name} against ${faction(g.theirs).name} on ${g.map.replace(/^ra2-/, "").replace(/-/g, " ")}, ${new Date(g.finishedAt).toLocaleString()}`,
    body: <Facts facts={[{ label: "Length", value: clock(g.gameSeconds) }, { label: "Turns", value: g.decisionCount }, { label: "Answer time", value: g.ms?.p50 ? `${g.ms.p50} ms` : "None", sub: g.ms?.p95 ? `95% within ${g.ms.p95} ms` : undefined }, { label: "Cost", value: money(g.usd) }, { label: "Failed calls", value: g.fallbacks },
      ...(g.us ? [{ label: "Destroyed", value: g.us.killsCost.toLocaleString("en"), sub: `lost ${g.us.deathsCost.toLocaleString("en")}` }] : [])]} /> });
  const gameRows = (list: Game[]) => <Rows empty="No finished games yet." rows={list.map(g => ({ key: g.id, label: `${label(competitor(g))} vs ${against(g.opponent)}`, sub: `${new Date(g.finishedAt).toLocaleString()} · ${clock(g.gameSeconds)}`, value: g.result, note: g.usd ? money(g.usd) : undefined, onOpen: () => openGame(g) }))} />;
  const openCompetitor = (id: string) => {
    const entry = ladder.find(l => l.id === id), perf = summary?.perf[id];
    // A built-in AI is the opponent of its games; everyone else is the competitor.
    const list = (summary?.games ?? []).filter(g => competitor(g) === id || (entry?.kind === "opponent" && against(g.opponent) === entry.label));
    open({ kicker: "Arena", title: label(id), value: entry?.rating, sub: entry && `rating, from ${entry.games} game${entry.games === 1 ? "" : "s"}`,
      body: <>
        {perf && id !== "you" && <Facts facts={[{ label: "A turn", value: id.startsWith("decision:") ? `${perf.msMedian} ms` : "None" }, { label: "Cost a game", value: money(perf.usdPerGame) }, { label: "Turns a game", value: Math.round(perf.decisions / Math.max(1, perf.games)) }, { label: "Failed calls", value: perf.fallbacks }]} />}
        <Section title={entry?.kind === "opponent" ? "Games against it" : "Its games"}>{gameRows(list)}</Section>
      </> });
  };
  const openSpending = () => status && open({ kicker: "Budget", title: "Spent today", value: money(status.budget.spentToday), sub: `of ${money(status.budget.dailyCapUsd)} a day`,
    body: <Section title="Runs"><Rows empty="No runs yet." rows={status.runs.map(r => ({ key: r.id, label: r.brain === "decision" ? status.providers[r.provider ?? ""]?.label ?? r.provider : r.brain, sub: `${r.status} · ${r.jobs.filter(j => j.state === "done").length} of ${r.jobs.length} games`, value: money(r.spentUsd), note: `cap ${money(r.capUsd)}` }))} /></Section> });
  const [lo, hi] = ladder.length ? [Math.min(...ladder.map(l => l.rating)) - 60, Math.max(...ladder.map(l => l.rating)) + 20] : [0, 1];

  if (offline && !status) return <section className="arena-offline">
    <Swords size={40} aria-hidden="true" />
    <h2>The Arena runner is not running</h2>
    <p>It plays the matches on this machine. The local app starts it; to start it by hand:</p>
    <code>node tools/arena/server.mjs</code><small>in RTSAI-WebGame</small>
  </section>;

  return <div className="arena">
    <div className="arena-strip" aria-live="polite">
      <span className={status?.ready ? "ok" : "warn"}><i />{status?.ready ? "Runner online" : offline ? "Runner offline" : "No live game to test"}</span>
      {status?.page && <span title={`Release ${status.page.release}`}><Gamepad2 size={14} aria-hidden="true" />Live game {status.page.page} · {new Date(status.page.since).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span>}
      {status && <button type="button" className="arena-count" onClick={openSpending}><Coins size={14} aria-hidden="true" />Today {money(status.budget.spentToday)} of {money(status.budget.dailyCapUsd)}</button>}
    </div>

    <div className="arena-layout">
      <aside className="arena-panel">
        <h2>Brain</h2>
        <div className="arena-tiles">{BRAIN_TILES.map(t => <button key={t.id} className={brain === t.id ? "active" : ""} onClick={() => setBrain(t.id)}><t.icon size={22} aria-hidden="true" /><b>{t.label}</b><small>{t.hint}</small></button>)}</div>
        {brain === "decision" && status && <>
          <h3>Who answers</h3>
          <div className="arena-providers">{Object.entries(status.providers).map(([id, v]) => <button key={id} className={provider === id ? "active" : ""} onClick={() => setProvider(id)}>
            <b>{v.label}</b><small>{v.paid ? `$${v.price?.input}/M tokens` : id === "local" || id === "laya" ? (v.ready ? "Free · on this PC" : "Free · not running") : "Free"}</small>
            {v.paid && !v.ready && <KeyRound size={13} aria-label="Needs a key" />}
          </button>)}</div>
          {paid && !p!.ready && <div className="arena-key"><label>Your {p!.label} key<input type="password" autoComplete="off" value={key} onChange={e => setKey(e.target.value)} placeholder="Paste key" /></label><button onClick={saveKey} disabled={!key}>Save</button><small>Kept on this PC only.</small></div>}
          {paid && p!.ready && <p className="arena-keyhint"><KeyRound size={13} aria-hidden="true" /> Key {p!.keyHint} <button onClick={() => { setKey(""); void api("/keys", { provider, key: "" }).then(refresh); }}>Remove</button></p>}
          {provider === "local" && !p?.ready && <p className="arena-hint">Start the local AI stack (gateway on port 4000) to use it.</p>}
          {provider === "laya" && !p?.ready && <p className="arena-hint">Start Laya in the BeTenshi console (Services) to use it.</p>}
          {status.experiments && Object.keys(status.experiments).length > 0 && <>
            <label>Rules<OptionSelect value={experiment} onValueChange={setExperiment}
              options={[{ value: "", label: `Current brain (${status.brainVersion ?? "live"})` }, ...Object.keys(status.experiments).map(e => ({ value: e, label: `Experiment: ${e}` }))]} /></label>
            {experiment && <p className="arena-hint">{status.experiments[experiment]}</p>}
          </>}
        </>}

        <h2>Opponents</h2>
        <div className="arena-opponents">{OPPONENT_ORDER.map(o => <button key={o} className={opponents.includes(o) ? "active" : ""} title={status?.opponents[o]?.hint} onClick={() => setOpponents(v => v.includes(o) ? v.filter(x => x !== o) : [...v, o].sort((a, b) => SKILL[a] - SKILL[b]))}>
          <span className="pips" aria-hidden="true">{[1, 2, 3, 4, 5].map(i => <i key={i} className={i <= SKILL[o] ? "on" : ""} />)}</span>{status?.opponents[o]?.label ?? o}
        </button>)}</div>
        <div className="arena-two">
          <label>Games each<OptionSelect value={games} onValueChange={setGames} options={[1, 2, 4, 6, 10].map(n => ({ value: n, label: String(n) }))} /></label>
          <label>Map<OptionSelect value={map} onValueChange={setMap} options={(status?.maps ?? [map]).map(m => ({ value: m, label: m.replace(/^ra2-/, "").replace(/-/g, " ") }))} /></label>
        </div>
        <label>Faction (both sides)<OptionSelect value={side} onValueChange={setSide} options={[{ value: "rotate", label: "Rotate the seven factions" }, ...(status?.factions ?? []).map(f => ({ value: f, label: faction(f).name }))] as Option[]} /></label>
        {paid && <label>Spending cap for this run<OptionSelect value={cap} onValueChange={setCap} options={[0.25, 1, 2, 5].map(n => ({ value: n, label: `$${n.toFixed(2)}` }))} /></label>}
        <button className="primary" disabled={!canStart} onClick={start}><Play size={15} aria-hidden="true" />Play {total} game{total === 1 ? "" : "s"}</button>
        <p className="arena-estimate">≈ {minutes} min{paid ? ` · at most ${money(cap)}` : " · free"}</p>
        {error && <p className="arena-error" role="alert">{error}</p>}
        {notice && <p className="arena-notice">{notice}</p>}

        <h2 className="arena-you"><Crown size={16} aria-hidden="true" />Play it yourself</h2>
        <div className="arena-opponents compact">{OPPONENT_ORDER.map(o => <button key={o} onClick={() => play(o)} disabled={!status?.ready}>vs {status?.opponents[o]?.label ?? o}</button>)}</div>
      </aside>

      <section className="arena-results">
        {activeRuns.map(r => <div key={r.id} className="arena-card arena-run">
          <div className="arena-heading"><h2>{r.brain === "decision" ? `Decision · ${status?.providers[r.provider ?? ""]?.label ?? r.provider}` : r.brain === "you" ? "You" : r.brain === "adviser" ? "Built-in adviser" : "Normal AI"} playing</h2>
            <span>{r.jobs.filter(j => j.state === "done").length} / {r.jobs.length}{r.spentUsd ? ` · ${money(r.spentUsd)}` : ""}</span>
            <button onClick={() => void api(`/runs/${r.id}/stop`, {}).then(refresh)}><Square size={13} aria-hidden="true" />Stop</button></div>
          <div className="arena-jobs">{r.jobs.map(j => <span key={j.index} className={`job ${j.state} ${j.result ?? ""}`} title={`${faction(j.ours).name} vs ${status?.opponents[j.opponent]?.label}`}>
            <b>{status?.opponents[j.opponent]?.label}</b>{j.state === "running" ? <small>{clock(j.gameSeconds ?? 0)} · {j.decisions ?? 0}</small> : j.result ? <small>{j.result}</small> : <small>{j.state}</small>}
          </span>)}</div>
        </div>)}

        {notebook && notebook.length > 0 && <Notebook entries={notebook} opponents={status?.opponents ?? {}} />}

        <div className="arena-card">
          <div className="arena-heading"><h2>Ladder</h2><span>Rating from every finished game · Normal AI = 1000</span></div>
          {ladder.length ? <ol className="arena-ladder">{ladder.map(l => <li key={l.id} className={l.kind}>
            <button className="name" title={`Show ${l.label}'s games`} onClick={() => openCompetitor(l.id)}>{l.kind === "you" ? <Crown size={14} aria-hidden="true" /> : l.kind === "opponent" ? <Bot size={14} aria-hidden="true" /> : <BrainCircuit size={14} aria-hidden="true" />}{l.label}</button>
            <span className="bar"><i style={{ width: `${Math.max(3, (l.rating - lo) / (hi - lo) * 100)}%` }} /></span>
            <b><button type="button" className="arena-count" onClick={() => openCompetitor(l.id)}>{l.rating}</button></b><small><button type="button" className="arena-count" onClick={() => openCompetitor(l.id)}>{l.games} games</button></small>
          </li>)}</ol> : <p className="arena-empty">No finished games yet. Start a run, or play one yourself.</p>}
        </div>

        {rows.length > 0 && <div className="arena-card">
          <div className="arena-heading"><h2>Wins against each AI</h2><span>win – loss (– draw)</span></div>
          <div className="arena-matrix" style={{ "--cols": OPPONENT_ORDER.length } as CSSProperties}>
            <span />{OPPONENT_ORDER.map(o => <span key={o} className="col"><span className="pips" aria-hidden="true">{[1, 2, 3, 4, 5].map(i => <i key={i} className={i <= SKILL[o] ? "on" : ""} />)}</span>{status?.opponents[o]?.label ?? o}</span>)}
            {rows.map(c => <div key={c} className="row">
              <span className="who"><button type="button" className="arena-count" onClick={() => openCompetitor(c)}>{label(c)}</button></span>
              {OPPONENT_ORDER.map(o => {
                const cell = summary!.matrix[c]?.[o];
                if (!cell) return <span key={o} className="cell none">·</span>;
                const n = cell.win + cell.loss + cell.draw, rate = (cell.win + cell.draw / 2) / n;
                return <button key={o} className="cell" style={{ "--rate": rate } as CSSProperties} onClick={() => setFilter({ c, o })} title={`${Math.round(rate * 100)}% over ${n} games`}>
                  <b>{cell.win}–{cell.loss}{cell.draw ? `–${cell.draw}` : ""}</b><small>{Math.round(rate * 100)}%</small></button>;
              })}
            </div>)}
          </div>
        </div>}

        {summary && Object.keys(summary.perf).length > 0 && <div className="arena-card">
          <div className="arena-heading"><h2>Speed and cost</h2><span>per brain</span></div>
          <div className="arena-perf">{Object.entries(summary.perf).filter(([id]) => id !== "bot").map(([id, v]) => <div key={id}>
            <b><button type="button" className="arena-count" onClick={() => openCompetitor(id)}>{v.label}</button></b>
            {id === "you" ? <span><Gamepad2 size={13} aria-hidden="true" />{v.games} game{v.games === 1 ? "" : "s"} played · no AI cost</span> : <>
              <span><Timer size={13} aria-hidden="true" />{id.startsWith("decision:") ? `${v.msMedian} ms a turn` : "—"}</span>
              <span><Coins size={13} aria-hidden="true" />{money(v.usdPerGame)} a game</span>
              <span><BrainCircuit size={13} aria-hidden="true" />{Math.round(v.decisions / Math.max(1, v.games))} turns a game</span>
            </>}
            {v.fallbacks > 0 && <span className="warn">{v.fallbacks} failed calls</span>}
          </div>)}</div>
        </div>}

        {bench && <VoiceOrders bench={bench} path={benchPath} setPath={setBenchPath} providers={status?.providers ?? {}}
          run={(orders) => void api("/bench", { orders, path: benchPath }).then(refresh).catch((e) => setError(e instanceof Error ? e.message : String(e)))}
          stop={() => void api("/bench/stop", {}).then(refresh)} />}

        {summary && summary.games.length > 0 && <div className="arena-card">
          <div className="arena-heading"><h2>Games</h2>
            {(filter.c || filter.o) ? <button onClick={() => setFilter({})}><X size={13} aria-hidden="true" />{[filter.c && label(filter.c), filter.o && status?.opponents[filter.o]?.label].filter(Boolean).join(" vs ")}</button> : <span>newest first</span>}</div>
          <ul className="arena-games">{shown.map(g => <li key={g.id} className={selected === g.id ? "open" : ""}>
            <button onClick={() => { setLog(null); setSelected(selected === g.id ? null : g.id); }}>
              <span className={`result ${g.result}`}>{g.result === "win" ? <Check size={14} /> : g.result === "loss" ? <X size={14} /> : <Minus size={14} />}{g.result}</span>
              <span className="side"><FactionFlag factionId={faction(g.ours).id === "saudi" ? "saudi-arabia" : g.ours} name={faction(g.ours).name} accent={faction(g.ours).accent} size="sm" />{label(competitor(g))}</span>
              <span className="vs">vs {status?.opponents[g.opponent]?.label ?? g.opponent}</span>
              <span>{clock(g.gameSeconds)}</span>
              <span>{g.decisionCount} turns</span>
              <span>{g.ms?.p50 ? `${g.ms.p50} ms` : ""}</span>
              <span>{g.usd ? money(g.usd) : ""}</span>
            </button>
            {selected === g.id && (g.brain === "you" ? <p className="arena-empty">You played this one{g.stopReason ? ` (${g.stopReason.toLowerCase()})` : ""}; your own orders are in its replay, not logged as choices.</p> : <DecisionLog log={log} />)}
          </li>)}</ul>
        </div>}
      </section>
    </div>
  </div>;
}

/**
 * The experiment notebook (RTSAI-WebGame tools/arena/notebook.json): one story per question asked of the brain, newest
 * first. Each has its story film (tools/arena/story.mjs), the question, the change, the results of each brain version
 * on the same seeds (counted live), the lesson, and the films of single games (tools/arena/film.mjs).
 */
function Notebook({ entries, opponents }: { entries: NotebookEntry[]; opponents: Record<string, { label: string }> }) {
  const ordered = [...entries].reverse();
  const [open, setOpen] = useState<string>(ordered[0]?.id ?? ""), [playing, setPlaying] = useState<Record<string, string>>({});
  return <div className="arena-card arena-notebook">
    <div className="arena-heading"><h2>Notebook</h2><span>What we asked the brain, what we changed, what happened</span></div>
    <ol>{ordered.map(e => {
      const shown = open === e.id;
      const video = playing[e.id] ?? e.story ?? e.films.find(f => f.ready)?.file ?? null;
      const cols = ["normal", "rush", "hard", "brutal"].filter(o => e.results.some(r => r.byOpponent[o]));
      return <li key={e.id} className={`${shown ? "open" : ""} ${e.status}`}>
        <button className="nb-head" aria-expanded={shown} onClick={() => setOpen(shown ? "" : e.id)}>
          <span className="nb-date">{new Date(e.date).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span>
          <b>{e.title}</b>
          <span className={`nb-chip ${e.status}`}>{e.status === "running" ? "Running" : e.kind === "milestone" ? "Milestone" : "Done"}</span>
        </button>
        {shown && <div className="nb-body">
          <div className="nb-media">
            {video ? <video key={video} src={`${endpoint}/films/${video}`} poster={`${endpoint}/films/${video.replace(/\.mp4$/, ".jpg")}`} controls preload="metadata" aria-label={`${e.title}: film`}>
              <track kind="captions" src={`${endpoint}/films/${video.replace(/\.mp4$/, ".vtt")}`} srcLang="en" label="English captions" /></video>
              : <div className="nb-novideo"><Clapperboard size={28} aria-hidden="true" />Films come when the games are in</div>}
            {/* Posters come from the Arena runner on this machine, which next/image cannot optimize. */}
            {/* eslint-disable @next/next/no-img-element */}
            {(e.story || e.films.some(f => f.ready)) && <div className="nb-reel">
              {e.story && <button className={video === e.story ? "on" : ""} onClick={() => setPlaying(p => ({ ...p, [e.id]: e.story! }))}><img src={`${endpoint}/films/${e.story.replace(/\.mp4$/, ".jpg")}`} alt="" /><small>The story</small></button>}
              {e.films.filter(f => f.ready).map(f => <button key={f.file} className={video === f.file ? "on" : ""} title={f.caption} onClick={() => setPlaying(p => ({ ...p, [e.id]: f.file }))}>
                <img src={`${endpoint}/films/${f.poster}`} alt="" /><small>{f.caption}</small></button>)}
            </div>}
            {/* eslint-enable @next/next/no-img-element */}
          </div>
          <div className="nb-text">
            <p><span>Question</span>{e.question}</p>
            <p><span>Change</span>{e.change}</p>
            {cols.length > 0 && <table className="nb-results"><thead><tr><th />{cols.map(o => <th key={o}>vs {opponents[o]?.label ?? o}</th>)}</tr></thead>
              <tbody>{e.results.map(r => <tr key={r.label}><td>{r.label}<small>{r.games} games</small></td>{cols.map(o => {
                const t = r.byOpponent[o];
                if (!t) return <td key={o} className="none">·</td>;
                return <td key={o} title={`Ended at minute ${t.minutes.join(", ")}`}>
                  <span className="nb-bar">{t.win > 0 && <i className="w" style={{ flex: t.win }} />}{t.draw > 0 && <i className="d" style={{ flex: t.draw }} />}{t.loss > 0 && <i className="l" style={{ flex: t.loss }} />}</span>
                  <small>{[t.win && `${t.win} W`, t.draw && `${t.draw} D`, t.loss && `${t.loss} L`].filter(Boolean).join(" · ")}</small></td>;
              })}</tr>)}</tbody></table>}
            {e.finding && <p><span>What happened</span>{e.finding}</p>}
            {e.lesson && <p className="nb-lesson"><span>Lesson</span>{e.lesson}{e.tip && <em>{e.tip}</em>}</p>}
          </div>
        </div>}
      </li>;
    })}</ol>
  </div>;
}

const BENCH_ORDER = ["llm", "openai", "jev", "laya", "offline"] as const;
const BENCH_SHORT: Record<string, string> = { llm: "LLM", openai: "OpenAI Decisions", jev: "Jev", laya: "Laya", offline: "Rules only" };

/** The companion's 281 spoken-order cases, interpreted by each brain: accuracy, time per order and cost. */
function VoiceOrders({ bench, path, setPath, providers, run, stop }: { bench: Bench; path: "model" | "pipeline"; setPath: (p: "model" | "pipeline") => void;
  providers: Record<string, Provider>; run: (orders: string) => void; stop: () => void }) {
  // The newest full run (all cases, not a test slice) per brain for the chosen path.
  const latest = BENCH_ORDER.map(o => bench.records.find(r => r.orders === o && !r.only && (o === "offline" || r.path === path))).filter((r): r is BenchRecord => !!r);
  const busy = !!bench.running || bench.queued.length > 0;
  const { open } = useDetails();
  const openRecord = (r: BenchRecord) => open({ kicker: "Voice orders", title: BENCH_SHORT[r.orders], value: `${Math.round(r.overall)}%`, sub: `right, over ${r.cases} orders, ${new Date(r.finishedAt).toLocaleString()}`,
    body: <Facts facts={[{ label: "Orders", value: `${Math.round(r.executable)}%` }, { label: "Refusals", value: `${Math.round(r.guarded)}%` }, { label: "Questions", value: `${Math.round(r.questions)}%` }, { label: "Accepted but unsafe", value: r.unsafeAccepts }, { label: "Per order", value: r.orderCalls.count ? `${r.orderCalls.p50} ms` : "None", sub: r.orderCalls.count ? `95% within ${r.orderCalls.p95} ms` : undefined }, { label: "This run cost", value: money(r.usd), sub: `${money(r.usdPer1000Turns)} per 1,000 turns` }, { label: "Failed calls", value: r.failedCalls }]} /> });
  const openBrain = (r: BenchRecord) => { const all = bench.records.filter(x => x.orders === r.orders); open({ kicker: "Voice orders", title: BENCH_SHORT[r.orders], value: `${Math.round(r.overall)}%`, sub: "right, in the newest full run",
    body: <Section title="Every run"><Rows rows={all.map(x => ({ key: x.id, label: new Date(x.finishedAt).toLocaleString(), sub: `${x.path === "model" ? "Every order" : "Full pipeline"} · ${x.cases} orders${x.only ? ` · only ${x.only}` : ""}`, value: `${Math.round(x.overall)}%`, part: x.overall / 100, onOpen: () => openRecord(x) }))} /></Section> }); };
  const fastest = Math.min(...latest.filter(r => r.orderCalls.count).map(r => r.orderCalls.p50));
  return <div className="arena-card arena-voice">
    <div className="arena-heading"><h2>Voice orders</h2><span>281 spoken orders from the companion&apos;s test set</span></div>
    <div className="arena-voice-controls">
      <div className="seg" role="radiogroup" aria-label="What the brain answers">
        <button role="radio" aria-checked={path === "model"} className={path === "model" ? "active" : ""} onClick={() => setPath("model")}>Every order</button>
        <button role="radio" aria-checked={path === "pipeline"} className={path === "pipeline" ? "active" : ""} onClick={() => setPath("pipeline")}>Full pipeline</button>
      </div>
      <div className="runs">{BENCH_ORDER.map(o => <button key={o} disabled={busy || (o !== "offline" && o !== "llm" && providers[o] && !providers[o].ready)} onClick={() => run(o)}><Play size={12} aria-hidden="true" />{BENCH_SHORT[o]}</button>)}</div>
    </div>
    <p className="arena-hint">{path === "model" ? "The companion's rules are off: every order is the brain's to read. Compares brains." : "The product: the companion's rules read what they can; the brain gets the rest."}</p>
    {bench.running && <div className="arena-voice-run"><span><b>{BENCH_SHORT[bench.running.orders]}</b> · {bench.running.done} / 281</span><i style={{ width: `${Math.min(100, bench.running.done / 2.81)}%` }} />
      <small>{bench.running.last}</small><button onClick={stop}><Square size={12} aria-hidden="true" />Stop</button></div>}
    {bench.queued.length > 0 && <p className="arena-hint">Next: {bench.queued.map(q => BENCH_SHORT[q.orders]).join(", ")}</p>}
    {bench.lastError && <p className="arena-error">{BENCH_SHORT[bench.lastError.orders]}: {bench.lastError.error}</p>}
    {latest.length ? <div className="arena-voice-table">
      <span className="h">Brain</span><span className="h">Right</span><span className="h opt">Orders</span><span className="h opt">Refusals</span><span className="h opt">Questions</span><span className="h">Per order</span><span className="h opt">Per 1,000 turns</span>
      {latest.map(r => <div key={r.id} className="row">
        <span className="who"><button type="button" className="arena-count" onClick={() => openBrain(r)}>{BENCH_SHORT[r.orders]}</button></span>
        <span className="score"><i style={{ width: `${r.overall}%` }} /><b>{Math.round(r.overall)}%</b></span>
        <span className="opt">{Math.round(r.executable)}%</span><span className="opt">{Math.round(r.guarded)}%</span><span className="opt">{Math.round(r.questions)}%</span>
        <span className={r.orderCalls.count && r.orderCalls.p50 === fastest ? "best" : ""}>{r.orderCalls.count ? `${r.orderCalls.p50} ms` : "—"}{r.orderCalls.count ? <small> · p95 {r.orderCalls.p95}</small> : null}</span>
        <span className="opt">{money(r.usdPer1000Turns)}</span>
      </div>)}
    </div> : <p className="arena-empty">No bench run yet for this view.</p>}
  </div>;
}

const QUESTION_LABEL: Record<string, string> = { build: "Build", defense: "Defense", infantry: "Infantry", vehicle: "Vehicles", aircraft: "Aircraft", ship: "Ships", army: "Army", advice: "Adviser" };

function DecisionLog({ log }: { log: Decision[] | null }) {
  if (!log) return <p className="arena-empty">Loading the decisions…</p>;
  const asked = log.filter(d => d.questions.length);
  if (!asked.length) return <p className="arena-empty">This brain makes no recorded choices: the engine&apos;s own AI plays.</p>;
  return <ol className="arena-log">{asked.slice(0, 400).map((d, i) => <li key={i}>
    <span className="when">{clock(d.tick / 25)}</span>
    <div className="qs">{d.questions.map(q => {
      const top = [...q.options].sort((a, b) => b.p - a.p).slice(0, 3);
      return <div key={q.name} className={`q ${q.accepted === false ? "refused" : ""}`}>
        <span className="qn">{QUESTION_LABEL[q.name] ?? q.name}</span>
        <div className="opts">{top.map(o => <span key={o.value} className={o.value === q.choice ? "chosen" : ""}><i style={{ width: `${Math.round(o.p * 100)}%` }} /><em>{o.label}</em><small>{Math.round(o.p * 100)}%</small></span>)}</div>
      </div>;
    })}</div>
    <span className="cost">{d.fallback ? "fallback" : d.ms ? `${d.ms} ms` : ""}{d.usd ? ` · ${money(d.usd)}` : ""}</span>
  </li>)}</ol>;
}
