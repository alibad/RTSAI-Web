/**
 * One event as an email to the event log group: what happened, who, and from where (the server adds the where).
 * Only what the team needs: the player's display name and account ID (the Firebase console has the rest), and a
 * coarse location (region and country, never the city). The player's email address is never in these emails.
 */
import type { ErrorSummary } from "./error-email";
import { EVENTS, type EventName, type Severity } from "./event-registry";

export type EventContext = {
  at: string;
  country: string;
  region: string;
  userAgent: string;
  referer: string;
};

const esc = (value: string) => value.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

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
  const rows: [string, string][] = [
    ["Event", `${spec.label} (${input.name})`],
    ["Player", input.user.name || "No display name"],
    ...(input.counts.player !== undefined ? [["Player total", String(input.counts.player)] as [string, string]] : []),
    ...(input.counts.global !== undefined ? [["Overall total", input.counts.global.toLocaleString("en-US")] as [string, string]] : []),
    ["Where", where || "—"],
    ["Device", describeDevice(input.context.userAgent)],
    ["From page", input.context.referer || "—"],
    ["When (UTC)", input.context.at.replace("T", " ").slice(0, 19)],
    ...Object.entries(input.props).filter(([k]) => !input.summary?.told.includes(k)).map(([k, v]) => [k.replace(/_/g, " "), String(v)] as [string, string]),
    ["Account ID", input.user.uid],
  ];
  const summary = input.summary?.rows ?? [];
  const link = (line: { text: string; url?: string }) => line.url ? `<a href="${esc(line.url)}" style="color:#1f5fbf;">${esc(line.text)}</a>` : esc(line.text);
  const summaryHtml = summary.map(({ label, lines }) => `<tr><td style="padding:8px 18px 2px;">
<div style="font-size:12px;font-weight:700;color:#6d7566;">${esc(label)}</div>
<div style="padding-top:2px;font-size:15px;line-height:21px;color:#151a12;word-break:break-word;">${link(lines[0])}</div>${lines.slice(1).map(line =>
    `<div style="font-size:12px;line-height:18px;color:#6d7566;word-break:break-word;">${link(line)}</div>`).join("")}</td></tr>`).join("\n");
  const html = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#0f130e;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:20px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e4e7df;">
<tr><td style="padding:16px 18px;background:#1b2316;color:#f0d68c;font-size:12px;letter-spacing:.14em;font-weight:700;">RTS AI · EVENT LOG</td></tr>
<tr><td style="padding:16px 18px 6px;font-size:18px;font-weight:700;color:#151a12;">${dot} ${esc(input.headline)}</td></tr>
${summaryHtml ? `${summaryHtml}
<tr><td style="padding:12px 18px 0;"><div style="border-top:1px solid #e4e7df;"></div></td></tr>
` : ""}<tr><td style="padding:4px 8px 14px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.map(([k, v]) =>
    `<tr><td style="padding:6px 10px;color:#6d7566;font-size:13px;white-space:nowrap;vertical-align:top;">${esc(k)}</td><td style="padding:6px 10px;color:#151a12;font-size:13px;word-break:break-word;">${esc(v)}</td></tr>`).join("")}</table></td></tr>
</table></td></tr></table></body></html>`;
  const summaryText = summary.map(({ label, lines }) => `${label}: ${lines.map(line => line.url ? `${line.text} ${line.url}` : line.text).join("\n  ")}\n`).join("");
  const text = `${dot} ${input.headline}\n\n${summaryText ? `${summaryText}\n` : ""}${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n`;
  return { subject: `${dot} ${input.headline}${where ? ` · ${where}` : ""}`.slice(0, 190), html, text };
}
