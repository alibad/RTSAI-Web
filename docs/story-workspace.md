# Story & Research workspace

`/admin/story` (owner, 6 Dec 2026). Where RTS AI's factions get grounded in real research before they get units, art
or missions: one dossier per faction, the world's story bible, and the campaign arcs. It answers the faction audit of
6 Dec 2026 ("Why the new factions feel dry"): every faction is scored against the audit's bar.

## Where it runs

- **rtsai.net/admin/story**, behind the owner's sign-in (lib/admin.ts): the snapshot bundled with that build, read-only.
  Copy or download a file from the editor and commit it to `RTSAI-Web/story/`.
- **The local app** (`scripts/local-app.ps1`) and `npm run dev`: the page reads `story/` live and saves edits straight
  back (`lib/story/server.ts`, served by the Studio server and the dev server, loopback only). The header says how
  many story files git sees as changed; commit them as with any other file.

It is listed on the /admin hub and as "Story" in the maker bar's Battles group, next to Campaigns.

## Views

| View | What it shows |
|---|---|
| Factions | Cards or a **matrix** (every faction against the six research sections and the nine bar items). Each card: status (in the game, proposed, RA2 original, cut), research completeness (six core sections), the bar (nine items), sources, open questions, the date the research was checked. Start a new dossier by name. |
| Dossier | Numbers first (weapons, hooks, sources, questions, the bar), then signature weapons and story hooks as tiles, then every section folded to its first sentence (the snapshot open), signature weapons, the bar, open questions, sources with their sites, the arcs it appears in. Links to the faction's Faction Studio page (local app) and its players' page. |
| Story bible | `story/bible.md` (the world direction, editable), the notes in `story/notes/` and, read-only, the campaign's own bible *Lines of Hope* (`RTSAI-Mod/docs/story-bible.md`, snapshotted at sync time). |
| Campaign arcs | One card per arc, then a timeline of its acts and their chapters, the acts and numbered chapters, with the factions involved linked to their dossiers. |
| Arsenal | The real systems on file and which game unit stands for which (owner, 8 Dec 2026): see `docs/arsenal.md`. A dossier shows a strip of its country's systems. |

## The files

The format is in `story/README.md`. In short: `story/factions/<id>.md` and `story/arcs/<id>.md`, flat front matter,
`##` sections. A file the parser can't fully read is still shown, with its problems listed above it.

- `npm run sync:story` refreshes `data/story.generated.json` (the bundled snapshot). `npm run check:story` runs in
  `npm run test` and fails when it is stale.
- `npm run story:import -- <folder> [--arcs] [--dry]` brings in another thread's output: a full dossier replaces the
  file but keeps sections only the old one had (an audit, notes); a partial file (only `##` sections) is merged in.
- Linked documents come only from public repositories. RTSAI-Art is private and is never bundled.

The page is visual first (owner, 6 Dec 2026): numbers, tiles, the matrix and timelines before prose.

## Seeded on 6 Dec 2026

- 16 dossiers for the factions in the game: the 7 catalog factions (lead and "In the game today" from the catalog,
  the audit's findings under "## Audit") and the 9 RA2 originals (side, unit count and country special from the roster).
- The research thread's 18 dossiers (6 Dec 2026), imported with `story:import`: the 7 catalog factions, 8 candidates
  (North Korea, Ukraine, modern Russia, United States, India, Pakistan, Taiwan, Europe/Poland) and 3 space powers. Its
  storytelling framework and the space-war layer are in `story/notes/`. "Research dossier" on the bar is ticked for
  the dossiers with all six sections and at least five sources.
- The world direction in `story/bible.md` and one arc idea, *The Orbital Front*.

Names in the seeded "In the game today" sections were copied from the catalog snapshot; the catalog stays the source of
what the game displays.
