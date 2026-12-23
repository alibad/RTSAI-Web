# Faction art on the public pages

`/factions`, `/factions/[factionId]` and `/units/[unitId]` are built around images. Every image is the project's own art (emblem flags included) or an MIT-licensed national flag. `npm run sync:faction-art` (`scripts/export-faction-art.py`) writes them to `public/faction-art/`.

## What ships

| Folder | Content | Source |
|---|---|---|
| `units/` | 3D render of each modern unit (480 and 240 px, AVIF + WebP) | The first seven factions: the 480x384 Blender render behind the unit's installed build-menu cameo (RTSAI-Art `tools/cameo_render.py`). The script checks that its Lanczos reduction equals the committed `render-x4.png`, then fades the frame edge so cut ground shadows end softly. |
| `cameos/` | The 60x48 build-menu cameo with its name bar | The installed art (`mods/rtsai/art-preview/icons/`), copied unchanged |
| `sprites/` | One animation strip per unit: vehicles, ships and aircraft turn, infantry run, buildings build up | The installed SHP and PAL files, decoded with OpenRA's frame layout, turret offsets and player-colour remap (lobby red `F21818`) |
| `lineups/` | One hero composite per modern faction (1440 and 720 px) | That faction's unit renders, arranged back to front |
| `flags/` | National flags, and the fictional forces' emblem flags | National flags: lipis/flag-icons v7.3.2, 4x3 SVGs, MIT (`flags/LICENSE.txt`). Emblem flags (`EMBLEM_FLAGS` in the exporter): the project's own 4x3 SVGs, drawn after the game's lobby emblems. |

`data/faction-art.json` is the slim manifest the pages read through `lib/faction-art.ts`. `data/faction-art-provenance.json` lists every output with its size, SHA-256 and source files (repository paths with their SHA-256s). Neither file is served. `npm run check:faction-art` verifies the outputs against that record and reports sources that have changed since.

`tests/faction-art.test.mjs` fails on any of these:

- a file under `public/faction-art/` that isn't recorded;
- a hash mismatch;
- a source outside RTSAI-Art, the mod's own art or the Studio's flag set;
- a modern unit with no art.

## The six forge factions (added 23 December 2026)

United States, Poland, Orchid Shield, Obsidian Directorate, Russian Federation and Ukraine (`FORGE_FACTIONS` in the exporter) get their pictures from the Concept Forge models behind their in-game art:

- **Renders:** RTSAI-Art `tools/forge/forge_site.py` renders each unit at 960x768 with the camera, light and team red of the first seven (`units/<actor>/candidates/site-v1/`).
- **Sprites:** decoded from the indexed sheets the game draws (RTSAI-Mod `modern-factions/forge/`).
- **Lineups:** placed by hand per faction, because each has only three to six units of its own.
- **The Phantom Tank has no picture** on purpose: in the game it wears the Battle Tank's look.
- **Rebuild them alone** with `python scripts/export-faction-art.py --forge`. The first seven stay as recorded, since their full-size renders live in a cache on the art PC.
- **The Faction viewer** draws them from the game's own forge sheets: `npm run sync:art` copies the sheets and palettes, `npm run sync:audio` the voices. The Phantom Tank shows the original tank it disguises itself as.
- **Russia and Ukraine are kept apart** in every list and grid (owner's rule). `SITE_ORDER` in `scripts/standalone-content.mjs` sets the order.

## Rules

- **No EA art.** Original factions (America, Russia and so on) show their national flag and their unit names as text. Shared original units on a modern faction's page are named, never pictured.
- **Every faction shows a flag:** its national flag, or, for the fictional forces (catalog ids `lebanon`, `yemen`, `orchid-shield` and `obsidian-directorate`), the project's emblem flag. The original `lebanon` glyph (`FactionEmblem`, a ridge line over a firing slit) stays in the code, retired (`retiredEmblems`), in case it is needed again. To hide a flag, list the faction in `NO_FLAG` in the exporter and re-run it; the pages then fall back to the glyph.
- **No admin material.** Public pages show no review state, candidate names or version history. Provenance stays in `data/`.
- **Names come from the catalog.** Card titles are roster names (`npm run sync:content`), never hand-written.

## Emblem flags for the fictional forces

On 6 December 2026 the owner gave the two non-state forces fictional names (catalog `lebanon` and `yemen`; the names come from the catalog) and original emblems in place of national flags. Their flags are the project's own SVGs in the Studio flag set (`app/components/art/review/flags.ts`), drawn at 4:3 from the same geometry and colours as the game's lobby emblems (RTSAI-Mod `tools/identity-flags.py`: `cedar_guard()` and `tidebreakers()`). The exporter lists them in `EMBLEM_FLAGS` and records them as `emblem flag`, licence project-made; it refuses a flag-icons SVG under those ids. When the game's emblem changes, redraw the SVG to match. `ORGANISATION_FLAGS` stays empty: no organisation's flag is published.

Before that, from 13 November 2026, the seventh faction showed Lebanon's national flag from flag-icons.

## Identity and Rivals' view

Faction pages have two narrative sections: **Identity** (motto, three keywords and the faction's story in its own in-game voice) and **Rivals' view** (each rival's propaganda or grievance, labelled with that rival's flag and name, plus the catalog's in-world framing note).
- Both read the shared catalog through `lib/faction-narrative.ts`: `faction.identity`, `faction.rivalViews[]` and `catalog.narrative.framing`.
- Each section stays hidden until its fields exist.
- `faction.flavour` (loading-screen lines and voice ideas) is never shown on the website.
- The Faction viewer should read the same module.

## Performance

- Images carry their intrinsic `width` and `height`, so nothing shifts as they load.
- Renders and lineups use `<picture>` with AVIF first and a WebP fallback, plus `srcset`/`sizes`.
- Only the faction or unit hero image loads eagerly, with `fetchpriority="high"`. Everything else is lazy.
- Sprites animate with one CSS `steps()` transform on a single strip. The animation stops under `prefers-reduced-motion`.
- `/faction-art/*` is served with immutable caching (`public/_headers` and the Vercel route rules in `vite.config.ts`).

## Faction viewer

Unit cards and heroes link to the Studio's public Faction viewer at `/viewer/<catalogFactionId>[/<actorId>]` through `viewerHref()`. The links appear once `VIEWER_READY` is on in `lib/faction-art.ts`.

Campaigns on faction pages come from `lib/faction-campaigns.ts`, the read-only source the viewer shares.
