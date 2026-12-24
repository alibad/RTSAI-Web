import assert from "node:assert/strict";
import test from "node:test";
import { createWalkthroughsHandler } from "../app/api/walkthroughs/route";
import { OWNER_EMAILS } from "../lib/admin";
import type { FirebaseIdentity } from "../lib/firebase-token";
import { TOURS, filmFiles, filmFolder, isFilmFile, liveGuide } from "../lib/walkthroughs";

const film = new TextEncoder().encode("film");
const asked: string[] = [];
const route = (identity: FirebaseIdentity | null, size = film.length) => createWalkthroughsHandler({
  verifyIdentity: async () => identity,
  read: async (path) => { asked.push(path); return { stream: new Response(film).body!, type: "video/mp4", size }; },
  reportError: () => {},
});
const ask = (identity: FirebaseIdentity | null, file = "tour-0-en.mp4") =>
  route(identity)(new Request(`https://rtsai.net/api/walkthroughs?file=${encodeURIComponent(file)}`));
const owner = { uid: "o", email: OWNER_EMAILS[0], name: null, emailVerified: true };

test("films play from Hangar in the local app, and from the private route on rtsai.net", () => {
  assert.equal(filmFolder(true), "http://127.0.0.1:3370/media/rts");
  assert.equal(filmFolder(false), "/api/walkthroughs?file=");
});

test("only the verified owner gets a film; for anyone else the store is not even read", async () => {
  assert.equal((await ask(null)).status, 401);
  assert.equal((await ask({ uid: "p", email: "player@example.com", name: null, emailVerified: true })).status, 403);
  assert.equal((await ask({ ...owner, emailVerified: false })).status, 403);
  assert.equal((await ask({ uid: "o", email: OWNER_EMAILS[0], name: null })).status, 403);
  assert.deepEqual(asked, []);
  const ok = await ask(owner);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get("cache-control"), "private, no-store");
  assert.equal(await ok.text(), "film");
  assert.deepEqual(asked, ["rts/tour-0-en.mp4"]);
});

test("a file whose size the store doesn't report still arrives whole", async () => {
  const response = await route(owner, 0)(new Request("https://rtsai.net/api/walkthroughs?file=tour-0-ar.vtt"));
  assert.equal(response.headers.get("content-length"), null);
  assert.equal(await response.text(), "film");
});

test("the route serves this game's film files only", async () => {
  asked.length = 0;
  for (const name of ["", "manifest.json", "../stackquest/tour-0-en.mp4", "tour-0-en.mp4/../x", "live/index.html"]) assert.equal((await ask(owner, name)).status, 404);
  assert.deepEqual(asked, []);
  for (const t of TOURS) for (const l of ["en", "ar"] as const) for (const f of Object.values(filmFiles(t, l))) assert.ok(isFilmFile(f), f);
});

test("each tour's place in the list is its role number in Hangar's guide", () => {
  TOURS.forEach((t, i) => assert.equal(t.role, i));
  assert.deepEqual(TOURS[0].chapters, TOURS.slice(1).flatMap((t) => t.chapters), "the overview has every chapter");
  assert.equal(filmFiles(TOURS[2], "ar").video, "tour-2-ar.mp4");
  assert.equal(liveGuide(TOURS[3], "en"), "http://127.0.0.1:3370/open/rts?tour=3&lang=en&play=live");
});
