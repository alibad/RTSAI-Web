import assert from "node:assert/strict";
import test from "node:test";
import { TOURS, filmFiles, filmFolder, liveGuide } from "../lib/walkthroughs";

test("films play from Hangar in the local app, and on rtsai.net only once published", () => {
  assert.equal(filmFolder("", true), "http://127.0.0.1:3370/media/rts");
  assert.equal(filmFolder("", false), null);
  assert.equal(filmFolder("https://films.example", false), "https://films.example");
});

test("each tour's place in the list is its role number in Hangar's guide", () => {
  TOURS.forEach((t, i) => assert.equal(t.role, i));
  assert.deepEqual(TOURS[0].chapters, TOURS.slice(1).flatMap((t) => t.chapters), "the overview has every chapter");
  assert.equal(filmFiles("/f", TOURS[2], "ar").video, "/f/tour-2-ar.mp4");
  assert.equal(liveGuide(TOURS[3], "en"), "http://127.0.0.1:3370/open/rts?tour=3&lang=en&play=live");
});
