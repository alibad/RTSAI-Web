---
id: lebanon
name: Cedar Guard
status: catalog
accent: "#b3b881"
researched: 2026-12-06
family: swarm
---

The catalog's Lebanon ("Cedar Guard", doctrine "Salvo and swarm") plays like Hezbollah: veteran light infantry,
concealed positions, cheap rocket volleys and FPV drones. In late 2026 that creates a real tension, because the
Lebanese state and Hezbollah are no longer one story. Hezbollah was badly hurt in 2024 (pager and radio explosions,
the killing of its long-time leader, a ground war), rebuilt, then went to war again on 2 March 2026 in solidarity
with Iran, and used fibre-optic FPV drones to striking effect against Israeli armour. Meanwhile the Lebanese
government banned Hezbollah's military activity, approved a state monopoly on arms (August 2025), signed a US-brokered
framework with Israel (June 2026) and is asking its multi-confessional army, the LAF, to take over the south zone by
zone. A Lebanon faction can be compelling, the underdog mountain defender with patience, small drones and stubborn
villages, but the owner has to decide whose story it tells: a national army trying to become the only armed force in
its country, a non-state militia that the state is trying to disarm, or a clearly fictional blend that flies neither
flag.

This dossier builds on `RTSAI-Mod/docs/lebanon-doctrine.md` (the implemented "Salvo and swarm" doctrine: Rail
Technical, FPV Team, Veteran-from-the-barracks infantry, link-dependent micro-drones). It does not restate that
design; it checks it against 2026 reality and proposes the story layer.

## Real-world snapshot

- **17-18 September 2024**: thousands of Hezbollah pagers and radios explode (widely attributed to Israel); at least
  12 killed including two children, about 2,800 injured on day one; HRW and UN experts call it unlawful [S9][S5].
- **Late September 2024**: Hassan Nasrallah is killed in an Israeli strike after 32 years as leader; Naim Qassem
  becomes Secretary-General [S5].
- **27 November 2024**: US-brokered ceasefire. Hezbollah moves most military infrastructure north of the Litani; the LAF
  deploys south from January 2025. Israel keeps five hilltop positions and strikes almost daily; Lebanese counts put
  deaths after the truce at 340+ in its first year [S10][S6].
- **5-7 August 2025**: cabinet adopts the goal that only the state holds arms; Hezbollah- and Amal-aligned ministers
  walk out. **5 September 2025**: the army presents a five-phase disarmament plan (south of the Litani, to the Awali,
  Beirut, the Bekaa, then the rest) [S5][S6].
- **8 January 2026**: the army declares phase one (south of the Litani) complete; **17 February 2026** it says phase two
  needs at least four months; Hezbollah calls the effort a "grave mistake" [S11][S12].
- **2 March 2026**: after the US-Israeli strikes on Iran (28 February) Hezbollah fires on northern Israel. The 2026
  Lebanon war follows: Israeli ground operations from 16 March, Litani bridges destroyed, a "yellow line" zone of 55
  towns and villages (18 April), Israeli forces past the Litani to Beaufort Castle (31 May) [S1].
- **2 March 2026**: Prime Minister Nawaf Salam condemns the attacks as outside state authority; Hezbollah's military
  activity is banned [S5].
- **March-June 2026**: Hezbollah uses fibre-optic FPV drones (immune to jamming; reported to defeat tank active
  protection), explosive drones, anti-tank fire and rockets; Israeli troops improvise nets and fire rifles at drones
  [S7][S8][S1].
- **16-17 April 2026**: US-announced Israel-Lebanon cessation of hostilities, later extended. Israel keeps a zone up to
  ~10 km deep [S2].
- **Casualties as summarised in July 2026**: 4,000+ killed in Lebanon, 1.2 million+ displaced; LAF, UNIFIL, civil
  defence and paramedics among the dead; Israeli military deaths in the dozens [S1].
- **26 June 2026**: Washington framework (Israel, Lebanon, US) links Israeli withdrawal to Hezbollah disarmament;
  Qassem calls it "humiliating" and a "surrender of sovereignty" [S3].
- **July 2026**: pilot zones; Israel hands sections to the LAF, which deploys in Zawtar al-Gharbiyeh (21 July) [S1].
- **August-October 2026**: Rome talks; political and military tracks split; Lebanon refuses direct military
  coordination with Israel (Tampa, October); verification mechanism not agreed; Israel says it stays until Hezbollah
  disarms [S14][S4].
- **December 2026**: Qassem says government steps on weapons serve Israel but Hezbollah will not clash with the army
  [S13].
- **Hezbollah strength (estimates, contested)**: the Alma centre's 2026 estimate is ~25,000 rockets, several hundred
  advanced missiles, ~1,000 one-way drones and ~40,000 regular fighters (5,000 Radwan), down from a pre-2023 Israeli
  estimate near 150,000 rockets. A May 2026 poll: ~58% of Lebanese back a state monopoly on arms, ~88% of Shia
  respondents oppose disarmament [S5].

## Doctrine

Two forces, two doctrines.

**Hezbollah (what the catalog actually models)**
- **Dispersed defence in depth**: small teams in villages, valleys and prepared positions near the border, trading
  ground slowly; 2026 fighting centred on towns like Khiam and Bint Jbeil and the Litani crossings [S1].
- **Cheap precision against expensive armour**: fibre-optic FPV drones (a few hundred dollars each, per reporting)
  and anti-tank missiles against Merkava tanks and engineering vehicles [S8][S7].
- **Volume fire**: rocket and drone salvos at bases and northern Israel, meant to saturate and to impose cost, not to
  win ground [S1].
- **Survive decapitation**: the organisation kept fighting after losing much of its senior leadership in 2024 [S5].

**Lebanese Armed Forces (what a "Lebanon" label would literally mean)**
- **The army of all communities**: ~80,000 active, voluntary since 2007; Maronite commander, multi-confessional
  military council; trusted across communities and by foreign partners [S6].
- **Deploy, don't fight**: in 2024 it stepped back rather than fight Israel; its 2025-2026 mission is to occupy, clear
  and hold ground the state wants back, phase by phase [S6][S11].
- **Border sealing and demining**: sealed the Syrian border after Assad fell (December 2024); takes over caches and
  tunnels as Hezbollah withdraws [S6][S10].
- **Poor but resilient**: a $635 million budget (FY2024), mostly US-made equipment (M113, A-29 Super Tucano, Huey II),
  small navy, no jets [S6].

## Signature weapons

Hezbollah (research names; the catalog uses generic names, which is right):
- **Fibre-optic FPV drone**: unjammable short-range attack drone; first published strike video late March 2026;
  defined the 2026 war on the ground [S7][S8].
- **One-way attack drones**: larger explosive drones; the 12 May 2026 coordinated drone attack was its largest [S1].
- **Unguided rocket barrages (Katyusha-class and heavier)**: the backbone of salvo fire [S1][S5].
- **Precision-guided missiles**: "several hundred" remain per Alma's estimate [S5].
- **Anti-tank guided missiles (Kornet-class)**: knocked out armour and engineering vehicles in March 2026 [S1].
- **Anti-ship missiles**: a coastal threat publicly attributed to Hezbollah since 2006 (not re-verified this pass).
- **Tunnels and prepared positions**: hidden depth; the main target of LAF clearance phases [S10].

Lebanese Armed Forces:
- **M113 armoured personnel carrier**: the army's workhorse [S6].
- **A-29 Super Tucano**: light attack aircraft, five in service [S6].
- **Small UAV fleet (18)**: surveillance [S6].
- **US-supplied artillery and light vehicles**: the bulk of the inventory [S6].

## Signature tactics

- **Fibre FPV ambush** [S7][S8] -> already built as the FPV Team; add a *fibre tether* variant: unjammable but with a
  visible cable line the enemy can follow back to the operator, and that trees and storms can cut.
- **Nets and rifles** (the defender's answer) [S7] -> already the `MicroDrone` small-arms rule; good.
- **Salvo from the ridge, then move** [S1] -> built (Rail Technical, Rocket Battery); keep the shoot-and-move window.
- **Hold the village, not the line** [S1] -> *Village defence*: concealed bonus inside neutral stone buildings is
  dangerous framing (see Sensitivities); prefer *terraces and ridgelines* as the cover terrain.
- **Phase-by-phase takeover** (LAF) [S6][S11] -> *Zone control*: the player claims sectors one at a time; each claimed
  sector needs a garrison and clearance (demining engineers) before it produces income.
- **Seal the border** (LAF) [S6] -> *Checkpoint*: cheap structure that reveals and slows infiltrating units.

## Identity and storytelling

**Critique of the current entry.** The gameplay (Salvo and swarm) is the most coherent modern doctrine in the roster
and matches 2026 reality closely; the FPV Team is almost prophetic. The identity text ("sons and daughters of the cedar
mountains", "patience is our armor") is evocative. But it describes a guerrilla army with "fighters who train for
years" and hidden rockets while flying Lebanon's national flag, at the very moment Lebanon's government is disarming
that guerrilla army. Two rival lines make this worse: Türkiye's line ("a country that hides rockets in its villages
has built a fortress, not a peace") turns a contested human-shield accusation into flavour text about the whole
nation, and Israel's view of Lebanon ("they dig launchers into the hills") echoes live IDF messaging. The faction is
the opposite of dry; its problem is that its label and its content describe two different actors.

**Three ways to resolve it (owner decision):**
1. **Lebanon = the national army ("Cedar Guard" as a fictionalised LAF).** Identity: the one army of all
   communities, rebuilding the state; mechanics: zone control, demining, border checkpoints, plus mountain infantry and
   cheap drones as a poor army's modern kit. Keep Salvo and swarm units but reframe them as "Homeland Shield" militia
   reserve integrated into the army. Most respectful of the state; loses some guerrilla flavour.
2. **Unflag it.** Keep the guerrilla doctrine, give the faction a fictional name and no national flag (a fictional
   "Cedar mountains" resistance in an invented country). Most honest about what the gameplay models; loses Lebanon.
3. **Keep as is, add a disclaimer.** Lowest effort; weakest given story-bible rule 2 in spirit (real nations never
   villains) and the live war.

**Emotional core, whichever route**: patience of a small country between larger powers; the village that wakes up
free; ingenuity over money. Motto ideas: "Small wings, many eyes." / "We were here before the empires." / "The
mountain keeps its own." Aesthetic: pale limestone, olive, cedar green, terraces; radio voices in Lebanese Arabic
(already licensed set). Hero fantasy: the Cedar Scout as a mountain guide who knows every path, not an assassin.

## Story hooks

- **Phase One**: the army takes over a fictional mountain district from a Directorate-armed smuggling network; clear
  caches and demine roads before families return (route 1).
- **The Litani of Glass** (fictional river): Orion floods the valley with jammer-proof tethered drones; follow the
  cables back through the terraces to the operators.
- **Harbour Lights**: protect a fictional port's power station from a Directorate sabotage cell during a blackout; the
  city's generators keep hospitals running.
- **Border Post 7**: a lone checkpoint on a fictional mountain pass holds against a Directorate convoy until the
  weather clears.
- **The Cedar Road**: escort reconstruction convoys (cement, glass, water pipe) through ridges watched by Orion drones.
- **Signal Post**: hold a hilltop relay so the mountain villages can call for help (re-uses the Signal Post unit).

All hooks keep one real nation versus the Directorate/Orion in fictional places; none depicts Israel, Hezbollah by
name, or a real town.

## Gameplay translation

Current roster (19 units, see `lebanon-doctrine.md`) is already rich. Additions and renames by route:

| Name idea | Role | Inspiration | Route |
|---|---|---|---|
| Line Fighter [hzrifle] | Veteran infantry | Radwan-style light infantry / LAF commandos | all |
| Ridge Missile Team [hzat] | AT ambush | ATGM teams | all |
| FPV Team [hzfpv] | Micro-drone swarm | 2026 FPV use | all |
| Fibre FPV Team (new variant) | Unjammable, tethered, cable reveals operator | fibre-optic FPV | all |
| Rail Technical / Rocket Battery [hzrail, hzrockets] | Salvo artillery | rocket barrages | 2, 3 |
| Cedar Scout [hzscout] | Hero, mountain guide | LAF commandos / guides | all |
| Demining Engineer (new) | Clears mines, captures caches, claims zones | LAF clearance | 1 |
| M113 Carrier (new name idea "Cedar Carrier") | Cheap APC | LAF M113 | 1 |
| Tucano Light Attack (new) | Slow light-attack aircraft | A-29 | 1 |
| Checkpoint (new structure) | Detects, slows | border sealing | 1 |
| Signal Post [hzrelay] | Drone link, vision | relays | all |
| Concealed Bunker [hzbunker] | Defence | prepared positions | 2, 3 |

**Faction mechanics**: keep Salvo and swarm; add *Zone control* (route 1) or *Tether* (all). **Support power**:
*Mountain Fog*: hide all units on rough ground for a short time (fits patience/concealment, no mass-destruction
analogue). **Strengths**: cheap volume, concealment, micro-drones. **Weaknesses**: no heavy armour, weak air,
fragile economy. **Counterplay**: as in the doctrine file (anti-air and small arms kill drones, kill operators, detect).

## Space and strategic layer

Minimal. Lebanon has no space programme and no strategic missiles of its own; Hezbollah's precision missiles are
Iranian-supplied. In a strategic layer Lebanon should be a *target and a survivor*: its signal posts can be blinded,
its strength is staying hidden from satellites (Mountain Fog), not reaching orbit.

## Sensitivities

- Hezbollah is designated a terrorist organisation (in full or its military wing) by at least 28 countries, and is
  also a legal political party with MPs and ministers [S5]. Do not present it as the Lebanese state; do not glorify
  attacks on Israeli civilians or towns.
- Lebanon's civilians bore most of the 2024 and 2026 losses (4,000+ killed in 2026, more than a million displaced)
  [S1]. No village or civilian building as a combat bonus; no "hidden launcher in a house" mechanic.
- The pager operation should not be referenced as a game ability on either side [S9].
- Sectarian identity: avoid coding the faction as Shia-only; Lebanon is multi-confessional, and so is its army [S6].
- Rival lines from Türkiye and Israel about "rockets in villages" should be rewritten (see Open questions).
- No real leaders (Nasrallah, Qassem, Aoun, Salam) anywhere; no real towns (Khiam, Bint Jbeil) as maps.

## Sources

- [S1] [2026 Lebanon war](https://en.wikipedia.org/wiki/2026_Lebanon_war): Wikipedia, read Nov 2026 (narrative to June, summary to July 2026).
- [S2] [Israel-Lebanon ceasefire deal explainer](https://rte.ie/news/middle-east/2026/0417/1568774-ceasefire-deal-explainer/): RTÉ, 17 Apr 2026.
- [S3] [Israel strikes Lebanon, testing days-old peace deal](https://www.aljazeera.com/amp/news/2026/6/28/israel-strikes-lebanon-testing-days-old-peace-deal): Al Jazeera, 28 Jun 2026.
- [S4] [Lebanon to reject direct military coordination with Israel at Florida talks](https://www.thenationalnews.com/news/mena/2026/10/19/lebanon-to-reject-direct-military-co-ordination-with-israel-at-florida-talks/): The National, 19 Oct 2026.
- [S5] [Hezbollah](https://en.wikipedia.org/wiki/Hezbollah): Wikipedia, read Nov 2026 (2024-2026 sections, Alma estimate, May 2026 poll).
- [S6] [Lebanese Armed Forces](https://en.wikipedia.org/wiki/Lebanese_Armed_Forces): Wikipedia, read Nov 2026.
- [S7] [How Hezbollah's fibre-optic drones test Israel's radar system](https://aljazeera.com/news/2026/4/29/how-hezbollahs-fibre-optic-drones-test-israels-sophisticated-radar-system): Al Jazeera, 29 Apr 2026.
- [S8] [Frustrating Israel, fiber-optic killer drone technology has arrived in southern Lebanon](https://www.defensenews.com/global/mideast-africa/2026/06/23/frustrating-israel-fiber-optic-killer-drone-technology-has-arrived-in-southern-lebanon/): Defense News, 23 Jun 2026.
- [S9] [Lebanon: Exploding pagers harmed Hezbollah, civilians](https://www.hrw.org/news/2024/09/18/lebanon-exploding-pagers-harmed-hezbollah-civilians): Human Rights Watch, 18 Sep 2024.
- [S10] [Ceasefire or controlled pause? The first year of the Israel-Lebanon truce](https://www.yahoo.com/news/articles/ceasefire-controlled-pause-first-israel-130858871.html): The Media Line via Yahoo, Nov 2025.
- [S11] [Lebanon army says phase one of disarming non-state groups in south complete](https://www.aljazeera.com/news/2026/1/8/lebanons-army-says-phase-one-of-hezbollah-disarmament-in-south-completed): Al Jazeera, 8 Jan 2026 (headline read).
- [S12] [Lebanon sets four months for second phase of Hezbollah disarmament](https://www.aljazeera.com/news/2026/2/17/lebanon-says-four-months-needed-for-second-phase-of-hezbollah-disarmament): Al Jazeera, 17 Feb 2026 (headline read).
- [S13] [War returns to Iran with Israel, US strikes (live page)](https://www.dawn.com/news/1976395/iran-launches-missiles-at-israel-for-first-time-since-ceasefire-with-us): Dawn, early Dec 2026.
- [S14] [Lebanon and Israel still split over disarming Hezbollah at Rome talks](https://aljazeera.com/news/2026/8/5/lebanon-and-israel-still-split-over-disarming-hezbollah-at-rome-talks): Al Jazeera, 5 Aug 2026 (headline read).
- [S15] [Hezbollah's refusal to disarm makes direct negotiations more likely](https://www.chathamhouse.org/2025/11/hezbollahs-refusal-disarm-makes-direct-negotiations-between-lebanon-and-israel-more-likely): Chatham House, Nov 2025 (headline read).
- [S16] RTS AI internal: `RTSAI-Mod/docs/lebanon-doctrine.md` and `catalog/factions.json` (lebanon entry).

## Open questions

- **The label tension (most important)**: the catalog's Cedar Guard models Hezbollah's doctrine under Lebanon's
  national flag while Lebanon's state is disarming Hezbollah and banned its military activity in March 2026. Choose a
  route: national army (1), unflagged fictional force (2) or keep with disclaimer (3).
- Rewrite Türkiye's and Israel's rival lines about rockets hidden in villages and on ridges?
- Should Israel vs Lebanon skirmish stay featured while the south is still occupied and struck near-daily?
- Add a fibre-tethered FPV variant (real 2026 signature) on top of the radio-link FPV Team already built?
- If route 1: is the owner happy for Lebanon to become a "rebuilder" faction (zone control, demining) rather than a
  pure ambush faction?

## The bar

From the faction audit of 6 Dec 2026. Tick an item when the game has it.

- [ ] Fantasy pillar:
- [x] Damage superweapon: Ridge Barrage, in the game since RTSAI-Mod b70ec2d (6 Dec 2026).
- [ ] Hero units with a voice:
- [ ] Distinct art:
- [ ] Voice pack:
- [ ] Own sound palette:
- [ ] An enemy and a grudge:
- [ ] Story with conviction:
- [x] Research dossier: 16 sources, checked 2026-12-06.

## In the game today

From the catalog (RTSAI-Mod/catalog/factions.json), seeded 6 Dec 2026. The catalog stays the source of what the game shows.

- **Title**: Cedar Guard
- **Tagline**: Few fighters. Many rockets. Small drones.
- **Playstyle**: Field a small core of veteran fighters, cover them with cheap rocket volleys and launch FPV drones from concealment. Fight from rough ground, keep drone teams inside their link and move launchers after each volley.
- **Strengths**: Veteran infantry from the first minute, cheap rocket volume and regenerating micro-drones that cannons and artillery cannot hit.
- **Counterplay**: Anti-air and small arms down FPV drones; kill the operator or leave the link. Close the rocket minimum range and use splash and detection against fewer, costlier fighters.
- **Motto**: Patience is our armor. The hills are our walls.
- **Own units in RA2 mode (19)**: Line Fighter, Ridge Missile Team, FPV Team, Field Spotter, Cedar Scout, Cedar Technical, Recoilless Technical, Escort Gun Truck, Rail Technical, Mobile Rocket Battery, Loiter Drone, Attack Skiff, Coastal Missile Boat, Coastal Survey Boat, Concealed Bunker, Short-Range AA Nest, Coastal Missile Emplacement, Signal Post, Field Workshop

### Its own voice

We are sons and daughters of the cedar mountains, raised among olive groves, stone villages and harbours older than any empire that claimed them. Our country is small, and patience has outlasted stronger armies. We have no fleets of jets, so we mastered what is simple, small and many: basic rockets, drones that fit in two hands, and hidden positions in every fold of the ridge. Our best soldiers train for years, and each of them carries the trust of a whole village. We do not fight for conquest; we fight so the villages behind us wake up free.

## Audit

Source: faction audit of 6 Dec 2026 (read-only, main of RTSAI-Mod, RTSAI-WebGame and RTSAI-Art).

- Title: Cedar Guard. Roster: 15 actors. Signature mechanic: FPV drones inside a link, cheap rocket volleys, veteran infantry.
- English voice clips: 28. Missions: Relay Under Siege (labelled training exercise only).
- The most complete kit, and its identity writing is the strongest. The campaign is locked to an unnamed exercise by story rule 7. The art bible is 12 lines.
- Shares the generic base kit with every new faction: Strategic Uplink (renamed Chronosphere) and EW Array (renamed Iron Curtain). Nuclear Silo and Weather Control are disabled for it, so it has no damage superweapon.
- Art: image-to-3D renders in the shared ivory finish with red player panels, bulk-approved on 6 Oct 2026. Blocky, and hard to tell from other factions' units at 60 px.
- Voice: one select line and one action line per unit class (TTS), in English plus the native language. Weapon sounds come from a set of about 25 shared by all seven factions.
- Story rules: no flags or insignia on art, and it never fights another real nation in new content. In-game text is hedged with disclaimers.

Missing to reach the bar: one fantasy pillar of its own, a damage superweapon, three voiced hero units, distinct art, its own sound palette, a rival in play, and story text without disclaimers.
