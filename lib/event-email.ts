/**
 * One event as an email to the event log group: what happened, who, and from where (the server adds the where).
 * Only what the team needs: the player's display name and account ID (the Firebase console has the rest), and a
 * coarse location (region and country, never the city). The player's email address is never in these emails.
 */
import { BRAND } from "./email/brand";
import { renderEmail, type Fact } from "./email/email-kit";
import type { ErrorSummary } from "./error-email";
import { EVENTS, type EventName, type Severity } from "./event-registry";

export type EventContext = {
  at: string;
  country: string;
  region: string;
  userAgent: string;
  referer: string;
};

/** Names for event details that would read badly, or twice, under their own key. */
const DETAIL_LABELS: Record<string, string> = { where: "Part of the game", gpu: "Graphics" };

/** "Chrome on Windows" from a user agent, without a parsing library. */
export function describeDevice(userAgent: string) {
  const ua = userAgent || "";
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Unknown browser";
  const os = /Windows/.test(ua) ? "Windows" : /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "unknown OS";
  return `${browser} on ${os}${/Mobile/.test(ua) ? " (mobile)" : ""}`;
}

export function eventEmail(input: {
  name: EventName;
  headline: string;
  user: { uid: string; name: string | null };
  props: Record<string, string | number | boolean>;
  counts: { player?: number; global?: number };
  context: EventContext;
  /** A game error's own story, shown above the facts (lib/error-email.ts). */
  summary?: ErrorSummary;
}) {
  const spec = EVENTS[input.name];
  const severity: Severity = spec.severity;
  const dot = input.summary?.fromGame === false ? "⚪" : severity === "critical" ? "🔴" : severity === "notable" ? "🟡" : "🟢";
  const where = [input.context.region, input.context.country].filter(Boolean).join(", ");
  const facts: Fact[] = [
    ...(input.counts.player !== undefined ? [{ label: "Player total", value: input.counts.player }] : []),
    ...(input.counts.global !== undefined ? [{ label: "Overall total", value: input.counts.global.toLocaleString("en-US") }] : []),
    { label: "Where", value: where || "Unknown" },
    { label: "From page", value: input.context.referer || "Unknown" },
    { label: "When (UTC)", value: input.context.at.replace("T", " ").slice(0, 19) },
    ...Object.entries(input.props).filter(([k]) => !input.summary?.told.includes(k)).map(([k, v]) => ({ label: DETAIL_LABELS[k] ?? k[0].toUpperCase() + k.slice(1).replace(/_/g, " "), value: String(v) })),
    { label: "Account ID", value: input.user.uid },
  ];
  // A game error's title is what broke; the rest of its story follows as facts.
  const told = input.summary?.fromGame, story = input.summary?.rows ?? [], place = story.find((row) => row.label === "Where in the code")?.lines[0];
  return renderEmail(BRAND, {
    subject: `${dot} ${input.headline}${where ? ` · ${where}` : ""}`,
    preview: story.length ? story.slice(1, 4).map((row) => row.lines[0].text).join(" · ") : facts.slice(0, 4).map((fact) => `${fact.label}: ${fact.value}`).join(" · "),
    kind: told === false ? "Not from the game" : spec.label,
    tone: told === false ? "plain" : severity === "critical" ? "bad" : "good",
    title: told ? story[0].lines[0].text : input.headline,
    lead: [input.user.name || "A player", where, describeDevice(input.context.userAgent), told ? story[0].lines[1]?.text : ""].filter(Boolean).join(" · "),
    blocks: story.length ? [{ type: "facts", rows: story.slice(told ? 1 : 0).map(({ label, lines }) => ({
      label, value: lines[0].text, url: lines[0].url, note: lines.slice(1).map((line) => line.text).join("\n") || undefined,
    })) }] : [],
    action: place?.url ? { label: "Open the code", url: place.url } : undefined,
    details: facts,
    why: "Sent to the RTS AI team when something worth knowing happens in the game.",
  });
}
