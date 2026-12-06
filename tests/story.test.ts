import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadStory } from "../lib/story/load";
import { writeStoryFile } from "../lib/story/server";
import { BAR, dossierTemplate, mergeSections, parseArc, parseDossier, parseStory, replaceKeeping, safeUrl, slug, type StoryFiles } from "../lib/story/parse";

const sample = `---
id: north-korea
name: North Korea
status: proposed
side: Soviets
accent: "#b23a3a"   # a comment
researched: 2026-12-06
---

# North Korea

Missiles first.

## Real-world snapshot
Solid-fuel ICBMs since 2023.

## Doctrine
Brinkmanship.

## Signature weapons
- **Hwasong-18**: solid-fuel ICBM,
  first flown April 2023.
- **Haeil** - underwater drone

## Story hooks
- A launch nobody announced.

## Sources
- [Missile Threat](https://missilethreat.csis.org/country/dprk/): CSIS, 2025-03-01. Inventory.
- [Bad](javascript:alert(1)): never a link
- https://example.org/page Plain URL

## Open questions
- How far toward pulp?

## The bar
- [x] Research dossier: started
- [ ] Damage superweapon:

## Notes
Kept as written.
`;

test("a dossier reads its front matter, sections, weapons, sources, questions and the bar", () => {
  const d = parseDossier(sample, "north-korea");
  assert.deepEqual(d.problems, []);
  assert.equal(d.name, "North Korea");
  assert.equal(d.status, "proposed");
  assert.equal(d.accent, "#b23a3a");
  assert.equal(d.lead, "Missiles first.");
  assert.deepEqual(d.weapons, [{ name: "Hwasong-18", text: "solid-fuel ICBM, first flown April 2023." }, { name: "Haeil", text: "underwater drone" }]);
  assert.deepEqual(d.hooks, ["A launch nobody announced."]);
  assert.equal(d.sources[0].url, "https://missilethreat.csis.org/country/dprk/");
  assert.equal(d.sources[0].detail, "CSIS, 2025-03-01. Inventory.");
  assert.equal(d.sources[1].url, null, "only http(s) links");
  assert.equal(d.sources[2].url, "https://example.org/page");
  assert.deepEqual(d.questions, ["How far toward pulp?"]);
  assert.deepEqual(d.bar.map(b => [b.label, b.done]), [["Research dossier", true], ["Damage superweapon", false]]);
  assert.deepEqual(d.missing, []);
  assert.ok(d.sections.some(s => s.heading === "Notes" && s.body === "Kept as written."));
});

test("a bad file is reported, not thrown", () => {
  const d = parseDossier("## Doctrine\nTODO\n", "x");
  assert.match(d.problems.join(" "), /No front matter/);
  assert.equal(d.status, "proposed");
  assert.ok(!d.have.includes("doctrine"), "a TODO placeholder is not research");
  const e = parseDossier("---\nid: other\nstatus: maybe\naccent: red\n---\n", "x");
  assert.equal(e.id, "x");
  assert.equal(e.problems.length, 3);
});

test("safe links and ids", () => {
  assert.equal(safeUrl("javascript:alert(1)"), null);
  assert.equal(safeUrl("data:text/html,x"), null);
  assert.equal(safeUrl("https://a.org/x"), "https://a.org/x");
  assert.equal(slug("Türkiye's Navy"), "turkiye-s-navy");
});

test("the template scores empty and carries the bar for new factions", () => {
  const d = parseDossier(dossierTemplate({ id: "ukraine", name: "Ukraine", status: "proposed" }), "ukraine");
  assert.deepEqual(d.problems, []);
  assert.equal(d.have.length, 0);
  assert.equal(d.bar.length, BAR.length);
  assert.equal(parseDossier(dossierTemplate({ id: "russia", name: "Russia", status: "original" }), "russia").bar.length, 0);
});

test("imports merge an audit section and keep it when a full dossier replaces the file", () => {
  const merged = mergeSections(sample, "## Audit\n\n- Dry.\n\n## Doctrine\n\nNew doctrine.\n");
  const d = parseDossier(merged, "north-korea");
  assert.equal(d.sections.find(s => s.heading === "Doctrine")!.body, "New doctrine.");
  assert.equal(d.sections.at(-1)!.heading, "Audit");
  assert.equal(d.name, "North Korea");
  const replaced = parseDossier(replaceKeeping(merged, "---\nid: north-korea\nname: DPRK\nstatus: proposed\n---\n\nNew lead.\n\n## Doctrine\n\nResearched.\n"), "north-korea");
  assert.equal(replaced.name, "DPRK");
  assert.ok(replaced.sections.some(s => s.heading === "Audit"), "the audit survives");
  assert.ok(replaced.sections.some(s => s.heading === "Notes"));
  assert.equal(replaced.accent, "#b23a3a", "front matter keys only the old file had are kept");
  assert.equal(replaced.sections.find(s => s.heading === "Doctrine")!.body, "Researched.");
});

test("an arc reads its acts and chapters", () => {
  const a = parseArc("---\nid: orbit\ntitle: Orbit\nfactions: china, america\nstatus: draft\n---\n\nLogline.\n\n## Act 1: Launch\n\nSummary.\n\n- **Window**: hold the pad.\n- **Dark side**: test.\n", "orbit");
  assert.deepEqual(a.factions, ["china", "america"]);
  assert.equal(a.status, "draft");
  assert.equal(a.acts[0].summary, "Summary.");
  assert.deepEqual(a.acts[0].chapters.map(c => c.name), ["Window", "Dark side"]);
});

test("the repository's story folder reads cleanly and the snapshot is current", () => {
  const root = fileURLToPath(new URL("../story", import.meta.url));
  const snapshot = JSON.parse(readFileSync(new URL("../data/story.generated.json", import.meta.url), "utf8")) as StoryFiles;
  const files = loadStory(root, snapshot.linked);
  assert.deepEqual(files, snapshot, "run npm run sync:story");
  const data = parseStory(files);
  assert.deepEqual(data.problems, []);
  for (const d of [...data.dossiers, ...data.arcs]) assert.deepEqual(d.problems, [], d.id);
  assert.ok(data.dossiers.length >= 16);
});

test("the local save writes only story/<kind>/<id>.md and refreshes the snapshot", () => {
  const web = mkdtempSync(join(tmpdir(), "story-"));
  mkdirSync(join(web, "story/factions"), { recursive: true });
  mkdirSync(join(web, "data"));
  const files = writeStoryFile(web, "factions", "north-korea", sample.replace(/\n/g, "\r\n"));
  assert.equal(parseStory(files).dossiers[0].name, "North Korea");
  assert.ok(!readFileSync(join(web, "story/factions/north-korea.md"), "utf8").includes("\r"));
  assert.ok(existsSync(join(web, "data/story.generated.json")));
  for (const [kind, id] of [["factions", "../x"], ["factions", "a/b"], ["arcs", "UP"], ["secrets", "x"]]) assert.throws(() => writeStoryFile(web, kind, id, "x"));
  writeStoryFile(web, "bible", "anything", "## Tone\n\nPulp.\n");
  assert.equal(parseStory(loadStory(join(web, "story"))).bible!.sections[0].heading, "Tone");
  writeStoryFile(web, "notes", "space-war", "---\ntitle: Space war\n---\n\n## Orbit\n\nISR.\n");
  assert.equal(parseStory(loadStory(join(web, "story"))).notes[0].title, "Space war");
  writeFileSync(join(web, "story/factions/Bad Name.md"), "x");
  assert.equal(loadStory(join(web, "story")).problems.length, 1);
});
