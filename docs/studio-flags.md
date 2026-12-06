# Local faction identification

National SVG flags come from [lipis/flag-icons v7.3.2](https://github.com/lipis/flag-icons/tree/v7.3.2/flags/4x3), under MIT; see flag-icons-LICENSE.txt. The game IDs England and Korea map to GB and KR. Ukraine is included for Classic.

The fictional forces (`lebanon`, `yemen`) have no national flag since 2026-12-06: their entries are the project's own emblem SVGs, drawn after the game's lobby emblems in RTSAI-Mod `tools/identity-flags.py` (docs/faction-art.md, "Emblem flags for the fictional forces"). The flags module itself is imported only by the local Studio; public pages use the exported files.

All flags are inline, so the Studio makes no flag requests to external servers. No EA assets are involved.

The public faction pages publish these flags as static files in `public/faction-art/flags/`, with the MIT licence beside them.
