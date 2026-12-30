// The pure half of the weekly digest: which Doha days a digest covers, and a week of dailyStats documents (plus the
// counts weekly.js gathers) into one scannable email: big numbers with week-over-week change, small bar charts, top
// errors, and links. The look comes from email-kit.js, shared by every app.
import { BRAND } from "./brand.js";
import { renderEmail } from "./email-kit.js";
import { TIME_ZONE, qatarDate } from "./rollup.js";

export const SITE = "https://rtsai.net";
/** rtsai-net's Google Analytics 4 property (Firebase project analytics details); not a secret. */
export const GA_PROPERTY = process.env.GA_PROPERTY_ID || "549381181";
const FIRESTORE_CONSOLE = "https://console.firebase.google.com/project/rtsai-net/firestore/databases/-default-/data/~2FdailyStats";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function addDays(date, n) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/** The instant a Doha day starts (UTC+3 all year). */
export const qatarMidnight = (date) => new Date(`${date}T00:00:00+03:00`);
const parts = (date) => { const [y, m, d] = date.split("-").map(Number); return { y, m, d, wd: new Date(Date.UTC(y, m - 1, d)).getUTCDay() }; };
export const dayLabel = (date) => { const p = parts(date); return `${p.d} ${MONTHS[p.m - 1]}`; };
export function rangeLabel(first, last) {
  const a = parts(first), b = parts(last);
  if (a.y !== b.y) return `${a.d} ${MONTHS[a.m - 1]} ${a.y} – ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
  if (a.m !== b.m) return `${a.d} ${MONTHS[a.m - 1]} – ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
  return `${a.d}–${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
}

/**
 * The seven Doha days a digest covers and the seven before. The Monday 08:00 digest covers last Monday to Sunday;
 * a digest sent by hand (throughToday) covers the last seven days up to now.
 */
export function digestWindow(now = new Date(), { throughToday = false } = {}) {
  const today = qatarDate(now), last = throughToday ? today : addDays(today, -1), first = addDays(last, -6);
  const days = Array.from({ length: 7 }, (_, i) => addDays(first, i));
  const previous = days.map((d) => addDays(d, -7));
  return { days, previous, throughToday, start: qatarMidnight(first), end: throughToday ? now : qatarMidnight(addDays(last, 1)), previousStart: qatarMidnight(previous[0]) };
}

/** Adds up the numbers in day documents, however deep: [{ a: { b: 1 } }, { a: { b: 2 } }] → { a: { b: 3 } }. */
export function sumDays(docs) {
  const out = {};
  const into = (target, source) => {
    for (const [key, value] of Object.entries(source ?? {})) {
      if (typeof value === "number" && Number.isFinite(value)) target[key] = (target[key] ?? 0) + value;
      else if (value && typeof value === "object" && !Array.isArray(value) && typeof value.toDate !== "function") into(target[key] ??= {}, value);
    }
  };
  for (const doc of docs) into(out, doc);
  return out;
}

const at = (obj, path) => path.split(".").reduce((o, k) => (o && typeof o === "object" ? o[k] : undefined), obj);
const n = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const fmt = (v) => Math.round(n(v)).toLocaleString("en-US");
const plural = (count, one, many = `${one}s`) => `${fmt(count)} ${count === 1 ? one : many}`;
const title = (id) => id.charAt(0).toUpperCase() + id.slice(1);

/** Week-over-week: "+12%", "−5%", "new" (nothing last week), or "—" (nothing either week). */
export function change(current, previous) {
  if (!previous) return current ? { text: "new", dir: "up" } : { text: "—", dir: "flat" };
  const pct = Math.round(((current - previous) / previous) * 100);
  return { text: `${pct > 0 ? "+" : pct < 0 ? "−" : "±"}${Math.abs(pct)}%`, dir: pct > 0 ? "up" : pct < 0 ? "down" : "flat" };
}

const LABELS = {
  kind: { skirmish: "Skirmish", campaign: "Campaign", scenario: "Scenario", multiplayer: "Multiplayer" },
  map: { random: "Random map", bundled: "Bundled map", earth: "Earth map", campaign: "Campaign mission" },
  result: { won: "Won", lost: "Lost", left: "Left early", error: "Crashed" },
  feedback: { bug: "Bug", feature: "Feature request", ui: "UI/UX", gameplay: "Gameplay", missions: "Mission generator", ai: "AI companion", general: "General" },
  method: { google: "Google", password: "Email & password" },
};
const label = (group, id) => LABELS[group]?.[id] ?? (id === "unknown" ? "Not reported" : id === "other" ? "Other" : title(id));

/** Rows of { id, label, value, second } sorted by value, from a counter map and an optional second one. */
function rows(group, map, second = {}, limit = 8) {
  const ids = new Set([...Object.keys(map ?? {}), ...Object.keys(second ?? {})]);
  return [...ids].map((id) => ({ id, label: label(group, id), value: n(map?.[id]), second: n(second?.[id]) }))
    .filter((r) => r.value || r.second).sort((a, b) => b.value - a.value || b.second - a.second).slice(0, limit);
}

/** Everything the email shows, as numbers: what the HTML and the text versions both render. */
export function digestModel(input) {
  const { window: w } = input;
  const week = sumDays(input.days), last = sumDays(input.previous);
  const ev = (sum, name) => n(at(sum, `events.${name}`));
  const finished = (sum) => n(at(sum, "finished.won")) + n(at(sum, "finished.lost"));
  const big = [
    { key: "players", label: "Active players", value: n(input.active), previous: n(input.previousActive), hint: "signed in and played" },
    { key: "signups", label: "New sign-ups", value: n(input.newPlayers), previous: n(input.previousNewPlayers), hint: "new accounts" },
    { key: "loads", label: "Game loads", value: ev(week, "game_loaded"), previous: ev(last, "game_loaded"), hint: "signed-in visits to /play" },
    { key: "started", label: "Matches started", value: ev(week, "match_started"), previous: ev(last, "match_started"), hint: "all modes" },
    { key: "finished", label: "Matches finished", value: finished(week), previous: finished(last), hint: "won or lost" },
    { key: "feedback", label: "Feedback", value: ev(week, "feedback_sent"), previous: ev(last, "feedback_sent"), hint: "reports sent" },
  ].map((b) => ({ ...b, change: change(b.value, b.previous) }));
  const timed = n(at(week, "ended.timed")), loadsTimed = n(at(week, "loaded.timed"));
  return {
    window: w,
    range: rangeLabel(w.days[0], w.days[6]),
    big,
    daily: input.days.map((d) => ({ date: d.date, weekday: WEEKDAYS[parts(d.date).wd], label: dayLabel(d.date), players: n(d.players), matches: n(at(d, "events.match_started")) })),
    modes: rows("kind", at(week, "started.kind"), at(week, "finished.kind")),
    factions: rows("faction", at(week, "started.faction"), at(week, "finished.faction"), 10),
    maps: rows("map", at(week, "started.map")),
    results: ["won", "lost", "left", "error", "other", "unknown"].map((id) => ({ id, label: label("result", id), value: n(at(week, `ended.result.${id}`)) })).filter((r) => r.value),
    signups: rows("method", at(week, "signups.method")),
    feedback: rows("feedback", at(week, "feedback.category")),
    softwareLoads: n(at(week, "loaded.gpu.software")),
    multiplayer: ev(week, "multiplayer_started"),
    assists: ev(week, "ai_assist"),
    errorCount: ev(week, "game_error"),
    previousErrorCount: ev(last, "game_error"),
    errors: (input.errors ?? []).slice(0, 5),
    avgMinutes: timed ? n(at(week, "ended.minutes")) / timed : null,
    avgLoadSeconds: loadsTimed ? n(at(week, "loaded.seconds")) / loadsTimed : null,
    // Firebase Auth's accounts are every player; stats/global's own players counter only began with the sign_up event.
    allTime: [
      input.accounts ? { label: "Player accounts", value: n(input.accounts) } : { label: "Players", value: n(input.global?.players) },
      { label: "Matches", value: n(input.global?.matches) },
      { label: "Multiplayer", value: n(input.global?.multiplayer) },
      { label: "AI assists", value: n(input.global?.aiAssists) },
    ],
    // Until the browser game reports match endings and loads to the server, say so instead of showing silent zeros.
    endingsMissing: ev(week, "match_started") > 0 && ev(week, "match_ended") === 0 && ev(week, "game_loaded") === 0,
  };
}

export function digestSubject(model) {
  const players = model.big.find((b) => b.key === "players"), started = model.big.find((b) => b.key === "started");
  const trend = started.previous ? ` (${started.change.text})` : "";
  return `RTS AI week of ${dayLabel(model.window.days[0])}: ${plural(players.value, "player")}, ${plural(started.value, "match", "matches")}${trend}`;
}

export function gaLinks() {
  return { reports: `https://analytics.google.com/analytics/web/#/p${GA_PROPERTY}/reports/intelligenthome`, realtime: `https://analytics.google.com/analytics/web/#/p${GA_PROPERTY}/realtime/overview` };
}

export function renderDigest(input) {
  const m = digestModel(input), subject = digestSubject(m), ga = gaLinks();
  const span = m.window.throughToday ? `last 7 days, ${m.range}, to now` : m.range;
  const extras = [
    m.avgMinutes !== null ? `average match ${m.avgMinutes.toFixed(1)} min` : "",
    m.multiplayer ? plural(m.multiplayer, "multiplayer match", "multiplayer matches") : "",
    m.assists ? plural(m.assists, "AI co-commander assist") : "",
    m.avgLoadSeconds !== null ? `game loads in ${m.avgLoadSeconds.toFixed(1)} s on average` : "",
    m.softwareLoads ? `${plural(m.softwareLoads, "load")} on software rendering (no GPU)` : "",
  ].filter(Boolean);
  const errorsChange = change(m.errorCount, m.previousErrorCount);
  const bars = (rows) => rows.map((r) => ({ label: r.label, value: r.value, second: r.second, shown: r.second === undefined ? fmt(r.value) : `${fmt(r.value)} · ${fmt(r.second)}` }));
  const started = m.big.find((b) => b.key === "started"), players = m.big.find((b) => b.key === "players");
  const { html, text } = renderEmail(BRAND, {
    subject,
    preview: m.big.slice(1).map((b) => `${b.label} ${fmt(b.value)}`).join(" · "),
    kind: "Weekly report",
    title: `${plural(players.value, "player")}, ${plural(started.value, "match", "matches")}`,
    lead: `Week of ${dayLabel(m.window.days[0])}: ${span}, Doha time.`,
    blocks: [
      { type: "stats", items: m.big.map((b) => ({ label: b.label, value: fmt(b.value), change: b.previous || b.value ? `${b.change.text} vs ${fmt(b.previous)}` : "", up: b.change.dir === "flat" ? undefined : b.change.dir === "up" })) },
      ...(extras.length ? [{ type: "text", text: extras.map((line) => line[0].toUpperCase() + line.slice(1)).join("\n") }] : []),
      ...(m.endingsMissing ? [{ type: "note", tone: "warn", text: "Finished matches and game loads stay at 0 until the browser game reports them to the server." }] : []),
      { type: "days", title: "Players each day", rows: m.daily.map((d) => ({ label: d.weekday, sub: d.label, value: d.players })) },
      ...(m.modes.length
        ? [{ type: "bars", title: "Matches by mode", note: "Started · finished", rows: bars(m.modes) }, { type: "bars", title: "Matches by faction", note: "Started · finished", rows: bars(m.factions) }]
        : [{ type: "note", text: "No matches this week." }]),
      ...(m.maps.length ? [{ type: "bars", title: "Maps", rows: bars(m.maps.map(({ label, value }) => ({ label, value }))) }] : []),
      ...(m.results.length ? [{ type: "bars", title: "How matches ended", rows: bars(m.results.map(({ label, value }) => ({ label, value }))) }] : []),
      ...(m.signups.length || m.feedback.length ? [{ type: "bars", title: "Sign-ups and feedback", rows: bars([...m.signups.map((r) => ({ label: `Sign-up: ${r.label}`, value: r.value })), ...m.feedback.map((r) => ({ label: `Feedback: ${r.label}`, value: r.value }))]) }] : []),
      ...(m.errors.length
        ? [{ type: "list", title: `Game errors: ${fmt(m.errorCount)} (${errorsChange.text} vs last week)`, items: m.errors.map((e) => ({ title: e.message, text: e.where && e.where !== "unknown" ? e.where : undefined, value: `${fmt(e.count)}×` })) }]
        : [{ type: "note", tone: "good", text: "No game errors reported this week." }]),
      { type: "stats", title: "All time", items: m.allTime.map((t) => ({ label: t.label, value: fmt(t.value) })) },
    ],
    action: { label: "Open the daily stats", url: FIRESTORE_CONSOLE },
    links: [{ label: "Play", url: `${SITE}/play` }, { label: "GA4 reports", url: ga.reports }, { label: "GA4 realtime", url: ga.realtime }],
    why: `Sent every Monday at 08:00. Days are Doha days (${TIME_ZONE}). Counts are signed-in players; anonymous visitors are in GA4.`,
  }, 90_000);
  return { subject, html, text, model: m };
}
