import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { useFeedbackStore } from "../lib/stores/feedback-store";

test("feedback prefill: sets the title, keeps the panel closed, and asks the panel to launch", () => {
  const before = useFeedbackStore.getState().launchRequest;
  useFeedbackStore.getState().openWithPrefill({ title: "[art] china/r2qilin — in-game view, facing 896 (NE), part: turret" });
  const state = useFeedbackStore.getState();
  assert.equal(state.title, "[art] china/r2qilin — in-game view, facing 896 (NE), part: turret");
  assert.equal(state.isOpen, false, "the panel opens itself only after its sign-in check");
  assert.equal(state.launchRequest, before + 1);
  useFeedbackStore.getState().openWithPrefill({ title: "x".repeat(300) });
  assert.equal(useFeedbackStore.getState().title.length, 120, "titles stay within the panel's limit");
});

test("the Feedback panel routes prefill requests through its launcher, which needs no sign-in", () => {
  const panel = readFileSync(new URL("../app/components/FeedbackPanel.tsx", import.meta.url), "utf8");
  const effect = panel.slice(panel.indexOf("const launchRequest"), panel.indexOf("function launch()"));
  assert.match(effect, /launch\(\);/);
  // Owner, 25 Dec 2026: feedback on the website needs no sign-in; a signed-out visitor sends as a guest.
  assert.doesNotMatch(panel.slice(panel.indexOf("function launch()"), panel.indexOf("function launch()") + 300), /openAuth\(/);
  assert.match(panel, /getFeedbackGuest\(\)/);
});
