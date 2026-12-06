# Story & Research

The source of the Story & Research workspace (`/admin/story`, `docs/story-workspace.md`). Plain markdown in git: write
a file here, run `npm run sync:story`, and the workspace shows it. Research and story work only; nothing in this folder
is game text. Names the game shows still come from the catalog (`RTSAI-Mod/catalog/factions.json`).

```
story/
  bible.md              the world: premise, tone rules, timeline, fronts
  factions/<id>.md      one dossier per faction: originals, catalog factions and proposed ones
  arcs/<id>.md          one campaign arc per file: acts and chapters
  notes/<id>.md         longer research or design notes, shown beside the bible (e.g. space-war-layer)
```

## A faction dossier: `factions/<id>.md`

`<id>` is lowercase with dashes. For a faction already in the game, use its catalog id (`saudi-arabia`, `china`) or
its RA2 country id (`america`, `russia`).

```markdown
---
id: north-korea
name: North Korea
status: proposed
side: Soviets
catalog:
studio:
accent: "#b23a3a"
researched: 2026-12-06
---

One paragraph: who they are in this world and why a player would want to play them.

## Real-world snapshot
What is true today, with dates. Every claim that matters has a source below.

## Doctrine
How they fight, and how that becomes a playstyle.

## Signature weapons
- **Hwasong-18**: solid-fuel ICBM, first flown April 2023. In game: a superweapon that launches without warning.

## Story hooks
- A hook a campaign chapter could be built on.

## Gameplay translation
Units, powers and the counterplay this suggests.

## Sources
- [Title of the page](https://example.org/page): Publisher, 2025-03-01. What it supports.

## Open questions
- What we still don't know, or need the owner to decide.
```

Front matter is flat `key: value` lines only (no lists, no nesting).

| Key | Meaning |
|---|---|
| `id` | The file name without `.md`. Required. |
| `name` | Display name in the workspace. For a catalog faction the catalog's name is shown beside it. |
| `status` | `original` (RA2's own countries), `catalog` (our modern factions in the game), `proposed` (not in the game yet) or `cut`. |

A dossier for a faction that is not in the game must not reuse an RA2 country's id: the research's modern Russia is `modern-russia`, beside RA2's `russia`.
| `side` | `Allies`, `Soviets`, or another bloc name. |
| `catalog` | The catalog faction id, when it is in the game and differs from `id`. |
| `studio` | The Faction Studio country id, when it differs (Saudi Arabia is `saudi` there). |
| `accent` | Optional colour for the card. Use the bible's colour once one exists. |
| `researched` | The date the research was last checked, `YYYY-MM-DD`. |

Add a `## The bar` checklist (`- [x] Fantasy pillar: note`) to score the faction against the audit's nine items;
new dossiers get it from the template. Sections are found by their `##` heading, in any order; unknown sections are kept and shown as written. A
**Signature weapons** item is `- **Name**: what it is`. A **Sources** item is `- [Title](url): Publisher, date. Note`.
The workspace scores a dossier on the six core sections (snapshot, doctrine, weapons, hooks, sources, open questions)
and counts its sources.

## A campaign arc: `arcs/<id>.md`

```markdown
---
id: orbital-front
title: The Orbital Front
factions: america, china
status: draft
mode: ra2
---

The logline: one paragraph.

## Act 1: Quiet launches
What this act is about.

- **Launch window**: China lifts a station module under a weather-satellite cover. Map: Wenchang coast.
- **Dark side**: the first US kill-vehicle test.
```

`factions` is a comma list of dossier ids. `status` is `idea`, `draft`, `ready` or `in-game`. Each `## Act` holds a
summary and its chapters as `- **Chapter**: what happens` items.

## Notes: `notes/<id>.md`

Free markdown with `##` sections, like the bible. The title is the front matter's `title` (or `name`), else the first
`# ` heading. Use a note for a design proposal or a framework that is bigger than one faction.

## The story bible: `bible.md`

Free markdown with `##` sections. The workspace shows it as written, with a contents list.
