import assert from "node:assert/strict";
import test from "node:test";
import { GenMapping, addMapping, toEncodedMap } from "@jridgewell/gen-mapping";
import { errorSummary } from "../lib/error-email";
import { resolvePlaces } from "../lib/error-source";
import { eventEmail } from "../lib/event-email";

const version = "341d2c2df05e";
function mapFor(file: string) {
  const map = new GenMapping({ file });
  const add = (column: number, source: string, line: number, name?: string) => addMapping(map, { generated: { line: 325, column }, source, original: { line, column: 0 }, name: name as string });
  add(0, "node_modules/react-dom/cjs/react-dom-client.production.js", 9000, "callCallback");
  add(500, "web/src/net/peer.ts", 120, "receive");
  add(900, "web/src/multiplayer.ts", 401);
  return JSON.stringify(toEncodedMap(map));
}
const asked: string[] = [];
const host = (async (url: string) => {
  asked.push(String(url));
  return /index-a1\.js\.map$/.test(url) ? new Response(mapFor("index-a1.js")) : new Response("gone", { status: 404 });
}) as unknown as typeof fetch;
const resolve = (places: string[], v: string) => resolvePlaces(places, v, host);

test("built places become source lines with links, and stay as they came when the release is gone", async () => {
  const places = await resolvePlaces(["index-a1.js:325:511", "index-old.js:325:511", "OpenRA.World.Tick", "../../etc/passwd:1:1"], version, host);
  assert.deepEqual(places[0], { label: "web/src/net/peer.ts:120", name: "receive", own: true,
    url: `https://github.com/alibad/RTSAI-WebGame/blob/${version}/web/src/net/peer.ts#L120` });
  assert.deepEqual(places.slice(1), [{ label: "index-old.js:325:511", own: false }, { label: "OpenRA.World.Tick", own: true }, { label: "../../etc/passwd:1:1", own: false }]);
  assert.ok(asked.every(url => /^https:\/\/rtsai\.net\/play\/assets\/index-(a1|old)\.js\.map$/.test(url)), "only script maps on our own host are fetched");
});

test("a game error's email leads with what broke, where, and what the player was doing", async () => {
  const props = { where: "page", message: "Cannot read properties of undefined (reading 'faction')", error: "TypeError", at: "index-a1.js:325:10", stack: "index-a1.js:325:511 < index-a1.js:325:905",
    screen: "match", kind: "skirmish", map: "twin-fords", faction: "saudi", minutes: 4.2, mode: "isometric", gpu: "hardware", version };
  const mail = eventEmail({ name: "game_error", headline: "Game error for Ali (1st)", user: { uid: "u1", name: "Ali" }, props, counts: { player: 1 }, summary: await errorSummary(props, resolve),
    context: { at: "2026-12-30T18:10:07Z", country: "SA", region: "01", userAgent: "", referer: "" } });
  assert.match(mail.text, /^Cannot read properties of undefined \(reading 'faction'\)\n\nAli · .*TypeError\n/, 'the title is what broke');
  assert.match(mail.text, /Open the code: https:\/\/github\.com\S+#L120\n/);
  assert.match(mail.text, /Where in the code: web\/src\/net\/peer\.ts:120 \(receive\) https:\/\/github\.com\S+#L120\n/, "our own code comes before a library's");
  assert.match(mail.text, /Player was: Playing a skirmish on twin-fords as saudi, 4\.2 min in\./);
  assert.match(mail.text, /Player saw: No error screen/);
  assert.match(mail.text, /Graphics: hardware/);
  assert.doesNotMatch(mail.text, /index-a1\.js:325:511/);
  assert.match(mail.html, /reading &#39;faction&#39;/);
});

test("an older game's bare 'Error' is said to have no description", async () => {
  const summary = await errorSummary({ where: "page", message: "Error", file: "index-xd-N-37u.js", line: 325 }, resolve);
  assert.match(summary.rows[0].lines[0].text, /the game sent no description/);
  assert.equal(summary.rows[1].lines[0].text, "index-xd-N-37u.js:325");
});

test("a report the game didn't send is not presented as a broken game", async () => {
  const summary = await errorSummary({ message: "x" }, resolve);
  assert.equal(summary.fromGame, false);
  const mail = eventEmail({ name: "game_error", headline: "h", user: { uid: "u1", name: null }, props: { message: "x" }, counts: {}, summary, context: { at: "2026-12-30T18:10:07Z", country: "", region: "", userAgent: "", referer: "" } });
  assert.match(mail.subject, /^⚪/);
  assert.match(mail.text, /Not a report from the game/);
});
