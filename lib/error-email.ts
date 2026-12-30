/**
 * What a game error's email says first: what broke, where in the code, what the player was doing and what they saw. The
 * game sends these facts (RTSAI-WebGame web/src/net/error-report.ts and telemetry.ts); anything missing is said to be
 * missing, never guessed.
 */
import { reportedPlaces, resolvePlaces, type ErrorPlace } from "./error-source";

type Props = Record<string, string | number | boolean>;
/** One line of the summary; `lines` beyond the first are smaller print under it. */
export type SummaryRow = { label: string; lines: { text: string; url?: string }[] };
export type ErrorSummary = { fromGame: boolean; rows: SummaryRow[]; /** Props the summary already tells. */ told: string[] };

// Every report the game makes says which part of it failed.
const SAW: Record<string, string> = {
  runtime: "The game stopped and showed the error screen.",
  page: "No error screen: something on the page failed while the game stayed open.",
  promise: "No error screen: something in the background failed while the game stayed open.",
  multiplayer: "The multiplayer match stopped.",
  network: "They could not join a multiplayer match.",
};
const KINDS: Record<string, string> = { skirmish: "a skirmish", multiplayer: "a multiplayer match", campaign: "a campaign mission", scenario: "a scenario" };
const KIND_ONLY = /^(Error|TypeError|ReferenceError|SyntaxError|RangeError|URIError|EvalError|AggregateError)$/;

export const fromGame = (props: Props) => typeof props.where === "string" && Object.hasOwn(SAW, props.where);

function doing(props: Props) {
  if (props.screen === "menu") return "In the menus, not in a match.";
  if (props.screen === "loading") return "Waiting for the game to load.";
  if (props.screen !== "match") return null;
  const parts = [`Playing ${KINDS[String(props.kind)] ?? "a match"}`];
  if (props.map) parts.push(`on ${props.map}`);
  if (props.faction) parts.push(`as ${props.faction}`);
  return `${parts.join(" ")}${typeof props.minutes === "number" ? `, ${props.minutes} min in` : ""}.`;
}

function placeText(place: ErrorPlace) { return place.name ? `${place.label} (${place.name})` : place.label; }

export async function errorSummary(props: Props, resolve = resolvePlaces): Promise<ErrorSummary> {
  const message = String(props.message ?? "").trim();
  if (!fromGame(props)) return {
    fromGame: false, told: ["message"],
    rows: [
      { label: "What this is", lines: [{ text: "Not a report from the game. Every report the game sends says which part failed, and this one doesn't, so it was probably a test or a script." }] },
      { label: "It says", lines: [{ text: message || "Nothing" }] },
    ],
  };

  const version = String(props.version ?? "");
  const reported = reportedPlaces(props.at ?? (props.file ? `${props.file}:${props.line ?? 0}` : undefined), props.stack);
  const places = await resolve(reported, version).catch(() => reported.map(label => ({ label, own: false }) as ErrorPlace));
  // Our own code comes first: a library's line rarely says what to fix.
  const main = places.find(place => place.own) ?? places[0];
  const rows: SummaryRow[] = [];
  const kind = typeof props.error === "string" && props.error !== "Error" && props.error !== message ? props.error : "";
  rows.push({ label: "What broke", lines: [
    { text: !message || KIND_ONLY.test(message) ? `${message || "Error"} (the game sent no description)` : message },
    ...(kind || props.code ? [{ text: [kind, props.code].filter(Boolean).join(" · ") }] : []),
  ] });
  rows.push({ label: "Where in the code", lines: main
    ? [{ text: placeText(main), url: main.url }, ...places.filter(place => place !== main).slice(0, 4).map(place => ({ text: placeText(place), url: place.url }))]
    : [{ text: "Not reported" }] });
  const activity = doing(props);
  if (activity) rows.push({ label: "Player was", lines: [{ text: activity }] });
  rows.push({ label: "Player saw", lines: [{ text: SAW[String(props.where)] }, ...(props.shown ? [{ text: `“${props.shown}”` }] : [])] });
  if (/^[a-f0-9]{7,40}$/.test(version)) rows.push({ label: "Game version", lines: [{ text: version.slice(0, 7), url: `https://github.com/alibad/RTSAI-WebGame/commit/${version}` }] });
  return { fromGame: true, rows, told: ["message", "error", "code", "at", "file", "line", "stack", "version", "shown", ...(activity ? ["screen", "kind", "map", "faction", "minutes"] : [])] };
}
