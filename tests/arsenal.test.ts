import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { keyedFile, loadArsenal } from "../lib/arsenal/load";
import { writeDecision, writeLink } from "../lib/arsenal/server";
import { checkLink, coverage, indexArsenal, isFreeLicence, serializeArsenal, shownImage, type ArsenalData } from "../lib/arsenal/model";

const system = (id: string, extra: Record<string, unknown> = {}) => ({
  id, name: id.toUpperCase(), also: [], maker: "Maker", class: "mbt", domain: "land", status: "in-service", milestones: [{ date: "2025-01", what: "unveiled" }],
  what: "A tank.", size: { length_m: 9.5, width_or_span_m: 3.6, height_m: 2.4 }, look: "Low turret.", game: { role: "main tank", archetype: "mbt", counter: "aircraft" },
  images: [{ url: `https://commons.wikimedia.org/wiki/File:${id}.jpg`, license: "CC BY-SA 4.0", what: "side view", author: "A. Photographer", thumb: `https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/${id}.jpg/640px-${id}.jpg`, w: 640, h: 400, licenseChecked: "2026-12-08" }],
  sources: [{ url: "https://example.org/a", title: "A", date: "2026-11-01" }], confidence: "high", newSince2024: false, ...extra,
});

/** A pretend pair of checkouts: <tmp>/RTSAI-Web and <tmp>/RTSAI-Mod/catalog/arsenal. */
function fixture() {
  const root = mkdtempSync(join(tmpdir(), "arsenal-"));
  const web = join(root, "RTSAI-Web"); const mod = join(root, "RTSAI-Mod/catalog");
  mkdirSync(join(web, "data"), { recursive: true }); mkdirSync(join(mod, "arsenal/systems"), { recursive: true });
  writeFileSync(join(mod, "factions.json"), JSON.stringify({
    factions: [{ id: "turkey", name: "Türkiye" }, { id: "obsidian-directorate", name: "Obsidian Directorate" }],
    units: [
      { id: "bozkir", factionId: "turkey", name: "Bozkir Battle Tank", role: "Armored spearhead", variants: { ra2: { actorId: "R2BOZKIR" } } },
      { id: "kargu", factionId: "turkey", name: "Forward Drone Operator", role: "Drone infantry", variants: { ra2: { actorId: "r2kargu" } } },
      { id: "dirphantom", factionId: "obsidian-directorate", name: "Phantom Tank", role: "Decoy", variants: {} },
    ],
  }));
  writeFileSync(join(mod, "arsenal/systems/turkey.json"), JSON.stringify({
    country: "Türkiye", countryId: "turkey", factions: ["turkey"], checked: "2026-12-08", trends: ["Drones."],
    systems: [system("turkey-altay"), system("turkey-tb3", { class: "ucav", domain: "air", newSince2024: true, game: { role: "naval armed drone", archetype: "armed-drone", counter: "air defence" } }),
      system("turkey-press-only", { images: [{ url: "https://news.example/photo", license: "unverified (not a free licence; reference only)", what: "press photo" }] })],
  }));
  writeFileSync(join(mod, "arsenal/links.json"), keyedFile("Links.", "units", { bozkir: { fidelity: "inspired", refs: ["turkey-altay"] }, kargu: { fidelity: "generic", refs: [] }, dirphantom: { fidelity: "fictional", refs: [] } }));
  writeFileSync(join(mod, "arsenal/behaviours.json"), JSON.stringify({ archetypes: [
    { id: "mbt", title: "Main battle tank", state: "ready", template: null, actors: [], how: "" },
    { id: "armed-drone", title: "Armed drone", state: "build", template: null, actors: [], how: "" }] }));
  writeFileSync(join(mod, "arsenal/pipeline.json"), keyedFile("Pipeline.", "items", {}));
  writeFileSync(join(web, "data/faction-art.json"), JSON.stringify({ units: { r2bozkir: { render: { width: 480, height: 384, webp: { "480": "/faction-art/units/r2bozkir-480.webp" } } } }, flags: { turkey: { src: "/faction-art/flags/turkey.svg" } } }));
  return { web, mod };
}

test("only free-licensed pictures with a Wikimedia thumbnail are drawn", () => {
  for (const ok of ["CC BY-SA 4.0", "CC BY 2.0", "CC0", "Public domain", "Attribution", "KOGL Type 1"]) assert.equal(isFreeLicence(ok), true, ok);
  for (const no of ["", "unverified", "unverified (not a free licence; reference only)", "Fair use", "CC BY-NC 4.0", "CC BY-ND 2.0", "All rights reserved", "Copyright Reuters"]) assert.equal(isFreeLicence(no), false, no);
  const s = system("x");
  assert.equal(shownImage(s as never)?.author, "A. Photographer");
  assert.equal(shownImage({ images: [{ ...s.images[0], thumb: "https://evil.example/x.jpg" }] }), null);
  assert.equal(shownImage({ images: [{ ...s.images[0], thumb: undefined }] }), null);
});

test("the arsenal loads from the mod beside the checkout, with each unit's art and each faction's flag", () => {
  const { web } = fixture();
  const data = loadArsenal(web)!;
  assert.equal(data.systems.length, 3);
  assert.equal(data.systems[0].country, "turkey");
  assert.equal("licenseChecked" in data.systems[0].images[0], false);
  assert.deepEqual(data.units.find(u => u.id === "bozkir"), { id: "bozkir", factionId: "turkey", name: "Bozkir Battle Tank", role: "Armored spearhead", actorId: "r2bozkir", art: { src: "/faction-art/units/r2bozkir-480.webp", w: 480, h: 384 } });
  assert.equal(data.units.find(u => u.id === "kargu")?.art, undefined);
  assert.equal(data.countries[0].flag, "/faction-art/flags/turkey.svg");
  assert.equal(data.factions.find(f => f.id === "obsidian-directorate")?.flag, null);
  assert.equal(loadArsenal(join(web, "nowhere")), null);
  const text = serializeArsenal(data);
  assert.deepEqual(JSON.parse(text), data);
  assert.equal(text.split("\n").filter(l => l.startsWith('  {"id":"turkey-')).length, 3, "one system a line");
});

test("states, coverage and the best-next order follow the links and the pipeline", () => {
  const { web } = fixture();
  const ix = indexArsenal(loadArsenal(web)!);
  const [altay, tb3, press] = ix.data.systems;
  assert.equal(ix.stateOf(altay), "in-game");
  assert.equal(ix.stateOf(tb3), "open");
  assert.deepEqual(ix.fills(tb3), ["turkey"], "Türkiye has no armed drone yet");
  assert.deepEqual(ix.fills(altay), []);
  assert.ok(ix.score(tb3) > ix.score(press));
  const c = coverage(ix);
  assert.deepEqual([c.systems, c.inGame, c.freshOpen, c.units, c.tied], [3, 1, 1, 3, 1]);
  assert.deepEqual(c.gaps, []);
  ix.data.links.kargu = { fidelity: "inspired", refs: [] };
  assert.deepEqual(coverage(indexArsenal(ix.data)).gaps, ["kargu"]);
});

test("a behaviour whose rules are written and measured counts as ready in the best-next order", () => {
  const { web } = fixture();
  const data = loadArsenal(web)!;
  const scoreWith = (state: "ready" | "template" | "wire" | "build") => {
    const copy = structuredClone(data);
    copy.behaviours.find(b => b.id === "armed-drone")!.state = state;
    const ix = indexArsenal(copy);
    return ix.score(ix.data.systems[1]);
  };
  assert.equal(scoreWith("template"), scoreWith("ready"));
  assert.ok(scoreWith("template") > scoreWith("wire"));
  assert.ok(scoreWith("wire") > scoreWith("build"));
});

test("a decision and a link save to the mod in its own format and refresh the snapshot", () => {
  const { web, mod } = fixture();
  let data: ArsenalData = writeDecision(web, "turkey-tb3", "approved", "turkey");
  assert.equal(indexArsenal(data).stateOf(data.systems[1]), "coming");
  assert.match(readFileSync(join(mod, "arsenal/pipeline.json"), "utf8"), /^ {4}"turkey-tb3": \{"stage": "approved", "faction": "turkey", "unit": null, "date": "\d{4}-\d\d-\d\d", "by": "owner", "note": ""\}$/m);
  assert.deepEqual(JSON.parse(readFileSync(join(web, "data/arsenal.generated.json"), "utf8")).pipeline["turkey-tb3"].stage, "approved");
  data = writeDecision(web, "turkey-tb3", null);
  assert.deepEqual(data.pipeline, {});
  assert.equal(readFileSync(join(mod, "arsenal/pipeline.json"), "utf8"), keyedFile("Pipeline.", "items", {}));
  assert.throws(() => writeDecision(web, "nope", "approved"), /No such system/);
  assert.throws(() => writeDecision(web, "turkey-tb3", "shipped" as never), /Unknown stage/);

  data = writeLink(web, "kargu", { fidelity: "inspired", refs: ["turkey-tb3", "turkey-tb3"], near: ["turkey-tb3", "turkey-altay"], note: "  A note.  " });
  assert.deepEqual(data.links.kargu, { fidelity: "inspired", refs: ["turkey-tb3"], near: ["turkey-altay"], note: "A note." });
  assert.match(readFileSync(join(mod, "arsenal/links.json"), "utf8"), /^ {4}"kargu": \{"fidelity": "inspired", "refs": \["turkey-tb3"\], "near": \["turkey-altay"\], "note": "A note\."\},$/m);
  assert.throws(() => writeLink(web, "dirphantom", { fidelity: "fictional", refs: ["turkey-altay"] }), /fictional/);
  assert.throws(() => writeLink(web, "kargu", { fidelity: "real", refs: ["not-a-system"] }), /must name systems/);
  assert.throws(() => writeLink(web, "nobody", { fidelity: "real", refs: [] }), /No such unit/);
  assert.equal(typeof checkLink(data, "kargu", { fidelity: "sort-of", refs: [] }), "string");
});

test("the bundled snapshot is consistent: every link names a unit and systems that exist", () => {
  const data = JSON.parse(readFileSync(fileURLToPath(new URL("../data/arsenal.generated.json", import.meta.url)), "utf8")) as ArsenalData;
  const systems = new Set(data.systems.map(s => s.id)); const units = new Set(data.units.map(u => u.id));
  assert.equal(systems.size, data.systems.length, "system ids are unique");
  for (const [unit, link] of Object.entries(data.links)) {
    assert.ok(units.has(unit), unit);
    for (const ref of [...link.refs, ...(link.near ?? [])]) assert.ok(systems.has(ref), `${unit} -> ${ref}`);
  }
  for (const u of data.units) assert.ok(data.links[u.id], `${u.id} has a link`);
  for (const s of data.systems) { assert.ok(data.countries.some(c => c.id === s.country), s.id); assert.ok(data.behaviours.some(b => b.id === s.game.archetype), s.id); }
});
