# The Arsenal wall

`/admin/story?view=arsenal` (owner, 8 Dec 2026): the fourth tab of the Story & Research workspace. It ties what the
game is building to what real armies field: every real system on file, which game unit stands for it, and what is
not in the game yet. The owner asked for it on 3 and 8 December 2026 ("a mechanism in the admin experience to relate
real-world weapon tech with what we are building").

The master lives in RTSAI-Mod, `catalog/arsenal/` (its README has the record format and the rules for research). The
game stays fiction: real hardware, a fictional war.

## Two lenses on the same links

| Lens | Shows |
|---|---|
| **Real systems** | One photo card per real system. Country tiles show each country's share already in the game. Filters: where it fights, in the game or not, new since 2024, search. "Best next" puts what is not in the game first, led by systems whose behaviour their faction has no unit for. The panel beside the list: the photo with its credit, what it is, public size, the units that stand for it, or (when none does) which faction it would join, how it would play, whether the game can already do that, and the owner's Bring it in / Not now / Skip. |
| **Our units** | One card per unit: our render beside the real system's photo. Faction tiles show how literal each roster is (real name, inspired by, generic type, invented). The panel: how literal the unit is, the systems it stands for, look-alikes to model from. "Needs a record" lists units named after a real system the arsenal has no record of. |

A faction's dossier shows a strip of its country's systems; each opens on the wall.

The **Unit studio** (`/art/review`, local app) shows the same link beside the art being judged: a "Real world" panel
in the inspector with the real system's photo and credit, its public size, how to recognise it and its look-alikes
(`app/components/art/review/RealWorld.tsx`). It reads the local API, so it is absent where the mod is not served.

The address keeps the place: `?view=arsenal&lens=units&who=turkey&id=bozkir`.

## Where it runs

- **rtsai.net/admin/story**, behind the owner's sign-in: the snapshot in that build (`data/arsenal.generated.json`),
  read-only.
- **The local app** and `npm run dev`: the wall reads `RTSAI-Mod/catalog/arsenal` live and saves the owner's decisions
  to `pipeline.json` and unit links to `links.json` (`lib/arsenal/server.ts`: loopback only, JSON only, same origin).
  The header says how many arsenal files git sees as changed; commit them in RTSAI-Mod.

## Pictures

A real system's picture is drawn only when its licence is free (public domain, CC0, CC BY, CC BY-SA and the like:
`isFreeLicence` in `lib/arsenal/model.ts`) and its thumbnail is on Wikimedia's servers. The credit (author, licence,
Wikimedia Commons) sits on the picture and links to its Commons page. Press photos and anything unverified are
listed as reference links for modelling and never drawn. `py -3 tools/arsenal.py images --write` in RTSAI-Mod records
each picture's licence, author and thumbnail from Commons.

The four national flags the Factions pages do not carry (Lebanon, Yemen, Poland, Taiwan) are in
`public/arsenal/flags/`, from flag-icons v7.3.2 (MIT, licence beside them). The fictional forces keep their own
emblems as factions; the real countries behind the research show their national flag.

## The files

| File | Holds |
|---|---|
| `lib/arsenal/model.ts` | The snapshot's shape and what the page works out from it: states, coverage, the best-next order, which licences may be drawn. |
| `lib/arsenal/load.ts` | Reads RTSAI-Mod beside this checkout into that shape, with each unit's render and each flag from `data/faction-art.json`. |
| `lib/arsenal/server.ts` | The local API: `GET /api/arsenal`, `PUT /api/arsenal/decision`, `PUT /api/arsenal/link`. |
| `scripts/sync-arsenal.ts` | `npm run sync:arsenal` writes the snapshot; `npm run check:arsenal` (part of `npm test`) fails when it is stale. Without RTSAI-Mod beside the checkout (a hosted build) the snapshot is kept. |
| `app/components/story/ArsenalWall.tsx`, `arsenal.css` | The wall and the dossier strip, loaded only when shown. |
| `tests/arsenal.test.ts` | Licences, loading, states and coverage, saving in the mod's own format, the snapshot's consistency. |

After the arsenal changes in RTSAI-Mod, run `npm run sync:arsenal` here and commit the snapshot.
