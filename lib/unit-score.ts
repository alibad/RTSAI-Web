/**
 * The owner's score for a unit in the Faction viewer (owner, 24 December 2026): 1 to 10, with voice or typed notes.
 * Kept where the Review inbox keeps its notes (lib/review/store.ts, firestore.rules "Review inbox"), under
 * reviewClips/unit-{actorId}/notes: no clip document exists for a unit, so the inbox itself never lists them.
 * A score is a note of its own whose text is "Score 7/10"; the newest one counts. Sessions read all of it with
 * `node tools/review.mjs units` (docs/review-inbox.md, "Unit scores").
 */
import type { ReviewNote } from "./review/model";

export const unitClipId = (actorId: string) => `unit-${actorId.toLowerCase()}`;
export const scoreText = (score: number) => `Score ${score}/10`;

export function scoreOf(note: Pick<ReviewNote, "text" | "said">): number | null {
  const m = note.said === "typed" ? /^Score (10|[1-9])\/10$/.exec(note.text) : null;
  return m ? Number(m[1]) : null;
}

/** The score that counts (the newest), every score note, and the owner's words, newest first. */
export function readScore(notes: ReviewNote[]): { score: number | null; scores: ReviewNote[]; words: ReviewNote[] } {
  const newest = [...notes].sort((a, b) => b.created - a.created);
  const scores = newest.filter(n => scoreOf(n) !== null);
  return { score: scores.length ? scoreOf(scores[0]) : null, scores, words: newest.filter(n => scoreOf(n) === null) };
}

/** A unit in the strip the owner walks through while scoring (the tanks, across factions). */
export type ScoreStop = { id: string; name: string; faction: string; factionName: string; cameo: string | null };
