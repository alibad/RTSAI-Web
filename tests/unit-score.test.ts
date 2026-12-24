import assert from "node:assert/strict";
import test from "node:test";
import { readScore, scoreOf, scoreText, unitClipId } from "../lib/unit-score";
import { viewerTanks } from "../lib/viewer";
import type { ReviewNote } from "../lib/review/model";

const note = (id: string, text: string, created: number, said: ReviewNote["said"] = "typed"): ReviewNote => ({ id, t: 0, text, said, transcript: "typed", state: "open", round: 1, created });

test("a unit's score: the newest one counts, and words that mention a score stay words", () => {
  for (let n = 1; n <= 10; n++) assert.equal(scoreOf(note("a", scoreText(n), 1)), n);
  assert.equal(scoreOf(note("a", "Score 11/10", 1)), null);
  assert.equal(scoreOf(note("a", scoreText(7), 1, "voice")), null, "a voice note is never a score");
  const read = readScore([note("a", scoreText(9), 1), note("b", "Score 3/10 for the gun", 2), note("c", scoreText(6), 3)]);
  assert.equal(read.score, 6);
  assert.deepEqual(read.scores.map(n => n.id), ["c", "a"]);
  assert.deepEqual(read.words.map(n => n.id), ["b"]);
  assert.equal(readScore([]).score, null);
  assert.equal(unitClipId("R2PLK2"), "unit-r2plk2");
});

test("the scoring strip: every tank the project drew, once, under its own faction", () => {
  const tanks = viewerTanks();
  assert.deepEqual(tanks.map(t => t.id).sort(), ["r2bozkir", "r2dirphantom", "r2karrar", "r2m1a2s", "r2merkava", "r2plk2", "r2qilin"]);
  assert.ok(tanks.every(t => t.cameo && t.faction));
});
