import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = path => readFileSync(join(root, path));
const json = path => JSON.parse(read(path).toString("utf8"));
const walk = dir => readdirSync(dir).flatMap(name => { const p = join(dir, name); return statSync(p).isDirectory() ? walk(p) : [p]; });
const manifest = json("data/faction-art.json");
const provenance = json("data/faction-art-provenance.json");
const artLab = json("data/art-lab.json");

test("every public faction-art file is recorded, content-hashed and made by the project", () => {
  const listed = new Map(provenance.files.map(f => [f.path, f]));
  const files = walk(join(root, "public/faction-art")).map(p => relative(root, p).replaceAll("\\", "/"));
  assert.deepEqual(files.filter(p => !listed.has(p)), [], "no unrecorded file ships");
  for (const path of files) {
    const bytes = read(path), record = listed.get(path);
    assert.equal(record.sha256, createHash("sha256").update(bytes).digest("hex"), path);
    assert.equal(record.bytes, bytes.length, path);
    if (!path.endsWith("LICENSE.txt")) assert.ok(path.includes(`.${record.sha256.slice(0, 12)}.`), `${path} carries its content hash`);
    for (const source of record.derivedFrom ?? []) {
      // Project sources only: the art repo, the mod's installed art, or the Studio's flag-icons copy. Never EA data.
      if (source.path) assert.match(source.path, /^(RTSAI-Art\/|RTSAI-Mod[\w-]*\/mods\/rtsai\/|RTSAI-Web[\w-]*\/(docs\/flag-icons-LICENSE\.txt|app\/components\/art\/review\/flags\.ts))/, `${path} <- ${source.path}`);
      assert.doesNotMatch(JSON.stringify(source), /reference-local|ra2-originals|classic-originals|\.mix\b/i);
    }
  }
  assert.match(provenance.policy, /No EA\/RA2 file/);
});

test("all modern units have a render and a cameo; every faction has a lineup", () => {
  const actors = artLab.factions.flatMap(f => f.actors);
  assert.equal(actors.length, 150);
  for (const id of actors.filter(id => id !== "r2dirphantom")) {
    const unit = manifest.units[id];
    assert.ok(unit, id);
    for (const src of [...Object.values(unit.render.avif), ...Object.values(unit.render.webp), unit.cameo.src, unit.sprite?.src].filter(Boolean)) assert.ok(existsSync(join(root, "public", src)), src);
    assert.equal(unit.render.width / unit.render.height, 1.25, `${id} keeps the 5:4 render frame`);
  }
  // The six newer factions: every unit of their own in the game's rosters, except the Phantom Tank, which wears the
  // Battle Tank's look in the game and so has no picture of its own.
  const { rosters, catalog } = json("data/factions.generated.json");
  const newer = catalog.factions.filter(f => artLab.factions.findIndex(a => a.catalogId === f.id) >= 7);
  assert.equal(newer.length, 6);
  assert.deepEqual([...manifest.viewer].sort(), catalog.factions.map(f => f.id).sort(), "every modern faction opens in the viewer");
  const missing = catalog.units.filter(u => !manifest.units[u.variants.ra2.actorId.toLowerCase()]).map(u => u.id);
  assert.deepEqual(missing, ["dirphantom"]);
  for (const f of newer) {
    const roster = rosters.factions.find(r => r.mode === "ra2" && r.id === f.variants.ra2.engineFactionId);
    const own = Object.keys(manifest.units).filter(id => manifest.units[id].faction === f.id);
    assert.ok(own.length >= 3, f.id);
    for (const id of own) {
      const unit = manifest.units[id];
      assert.ok(roster.actors.includes(`ra2:${id}`), `${f.id} builds ${id}`);
      for (const src of [...Object.values(unit.render.avif), ...Object.values(unit.render.webp), unit.cameo.src, unit.sprite.src]) assert.ok(existsSync(join(root, "public", src)), src);
      assert.equal(unit.render.width / unit.render.height, 1.25, `${id} keeps the 5:4 render frame`);
    }
  }
  assert.ok(Object.values(manifest.units).filter(u => u.sprite).length >= 100, "most units animate");
  assert.deepEqual(Object.keys(manifest.lineups).sort(), catalog.factions.map(f => f.id).sort());
  for (const [id, lineup] of Object.entries(manifest.lineups)) for (const actor of lineup.actors) assert.equal(manifest.units[actor].faction, id, `${id} lineup uses its own units`);
});

test("every flag is a flag-icons national flag (MIT) or one of the project's own emblem flags", () => {
  const licence = read("public/faction-art/flags/LICENSE.txt").toString("utf8");
  assert.match(licence, /The MIT License/);
  assert.match(licence, /Panayiotis Lipiridis/);
  for (const id of ["china", "iran", "turkey", "saudi", "yemen", "israel", "lebanon", "america", "russia", "england", "ukraine", "usa", "poland", "rusfed", "ukr", "orchid", "directorate"]) assert.ok(manifest.flags[id], id);
  const records = new Map(provenance.files.map(f => [f.path, f]));
  for (const [id, flag] of Object.entries(manifest.flags)) {
    const svg = read(join("public", flag.src)).toString("utf8"), record = records.get(`public${flag.src}`);
    // In-document references (#id) are fine; nothing external, no scripts, no editor metadata.
    assert.doesNotMatch(svg, /flag-icons-|<script|href="(?!#)|url\((?!#)|<image|inkscape|sodipodi/i, flag.src);
    assert.match(svg, /^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"[\s\S]*<\/svg>\s*$/, `${flag.src} is a complete SVG document`);
    assert.ok([...svg].every(c => c.charCodeAt(0) >= 32 || c === "\n" || c === "\r" || c === "\t"), `${flag.src} has no control characters`);
    // No organisation flag is published (docs/faction-art.md): every flag is 4:3, a national flag under MIT except the
    // fictional forces' emblems (lebanon, yemen, orchid, directorate), which the project drew after the game's lobby emblems.
    assert.match(svg, /^<svg[^>]+viewBox="0 0 640 480"/);
    if (["lebanon", "yemen", "orchid", "directorate"].includes(id)) {
      assert.equal(record.kind, "emblem flag", id);
      assert.match(record.licence, /^project-made/);
      assert.match(record.derivedFrom[0].role, /identity-flags\.py/);
    } else {
      assert.equal(record.kind, "national flag", id);
      assert.match(record.licence, /^MIT/);
    }
  }
});
