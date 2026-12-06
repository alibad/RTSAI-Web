---
id: storytelling-framework
kind: framework
researched: 2026-12-06
inputs: RTSAI-Mod catalog/factions.json (schema in file, 7 factions, 49 units), docs/story-bible.md (draft 2), docs/lebanon-doctrine.md, mods/rtsai rules and audio, web research (sources at the end)
---

# Why the classic countries feel legit and the modern factions feel dry, and how to fix it

The owner's verdict: the new modern factions are "dry and ugly" and only the original countries feel legit. This
document explains why, using the catalog and the mod's rules, and compares them with RTS games that handled real
factions well or badly. It then proposes a storytelling framework, a one-line fantasy for each current and candidate
faction, a roster plan, and a research-to-review workflow for the admin tools.

Scope note: the web search budget for this session ran out partway through. The game-design findings below are
sourced. The real-world facts inside the fantasy lines are high-level leads, marked *(verify in dossier)* where the
per-faction dossiers in `factions/` should confirm them with dated sources.

---

## 1. Diagnosis

### 1.1 The classic countries carry almost no writing, and they still feel legit

The nine historical countries (America, Germany, England, France, Korea; Cuba, Libya, Iraq, Russia) get exactly one
line of description each in `mods/rtsai/languages/rules/en.ftl`, for example `Russia / Special Vehicle: Tesla Tank`
and `France / Special Building: Grand Cannon`. They have no motto, no identity paragraph and no rival views.

So **prose doesn't make a faction feel legit.** What the classic countries do have:

1. **A deep shared tech tree under each bloc.** Allies and Soviets each have a full Westwood roster with a clear bloc
   fantasy: Allied technology and finesse against Soviet mass and heavy armour [S1].
2. **One exaggerated signature per country**, such as the Tesla Tank, the Desolator, the Grand Cannon or the Black
   Eagle. Each is a single toy that changes how a mirror match plays [S2].
3. **Hand-made art, sound and voice** with 25 years of cultural memory: many unit voice lines, distinct silhouettes and
   FMV characters [S1].
4. **A confident alternate-history tone.** No unit card apologises for existing.

### 1.2 The modern factions are thin where players look, and hedged where they read

Specific findings from `catalog/factions.json` (revision as checked out, Nov 24 2026 commit):

**a) The public catalog shows almost nothing of most rosters.** Five of the seven factions list 2 units: Iran (Karrar,
Raad), Türkiye (Bozkir, Kuzgun), Saudi Arabia (M1A2S, National Guard) and Yemen (Technical, Samad). China lists 4.
Israel and Lebanon list 18 and 19. In the game, the RA2-mode roster files define far more actors:

| Faction | Units in the catalog | Actors in `*-roster.yaml` (incl. husks/sub-actors) |
|---|---:|---:|
| china | 4 | 20 (Redspear, ZBD, PHL, Skyspear, Luyang, Kunlun, Jiaolong, Skyshield, Spectrum, ...) |
| iran | 2 | 17 (Basij, Toophan, Shadow One, Mohajer, Toufan, Azar, Peykaap, Ghadir, ...) |
| turkey | 2 | 17 (Grey Wolf, Aras, Gökkalkan, Turna, Şahin, Marmara, Ege, Poyraz, Hisar, Boran, ...) |
| saudi-arabia | 2 | 15 (F-15SA, AH-64, Riyadh, Jubail, Patriot, ...) |
| yemen | 2 | 12 (Wadi Ghost, Hodeidah, Sahaab, Mokha, ...) |
| israel | 18 | 17 |
| lebanon | 19 | 16 |

The website, the Faction Studio, the loading tips and the web game all read the catalog. A player who meets Iran on
rtsai.net meets a tank and an AA truck. **Part of the dryness is a pipeline gap rather than a design gap:** units exist
in the game but have no story.

**b) Every faction's signature is the same shape.** The three thinnest playable identities are each "a battle tank plus
something": Iran is a tank plus AA, Türkiye a tank plus a recon drone, and Saudi Arabia a tank plus infantry. China's
Cloud and Türkiye's Kuzgun share the role text word for word: "Reconnaissance with light strike". None of the seven
has a Tesla Tank: one unit you'd recognise from across the room and build a strategy around.

**c) The text is defensive, generic and hedged.**
- The word "fictional" appears in all 7 faction entries. The descriptions say things like "Its statistics and abilities
  are game abstractions" (Israel) and "It depicts gameplay roles, not real-world capability or operational doctrine"
  (Lebanon). A legal note belongs in the `narrative.framing` field, which already exists. On the unit card it reads as
  an apology.
- The taglines are management-speak: "Coordination is your strongest weapon." "Make every approach a difficult
  choice." "Keep the initiative. Keep moving." "Protect the formation. Coordinate the strike." Any faction could say
  any of them.
- The unit stories describe roles, not fantasies: "The armored element of a dispersed combined-arms defense" (Karrar).
  "Heavy armor anchors Saudi formations in the Red Sea theatre" (M1A2S). "The ground-holding infantry element of the
  Red Sea force" (National Guard). Compare "Tesla Tank".
- **Every identity story is the same story:** a small or patient people defending home. "Patience" appears in 4 of 7
  entries (China, Iran, Yemen, Lebanon), "protect" in 5 and "we fight so..." in 4. China "fight[s] so that the sea
  brings trade", Israel "so that our children can sleep", and Lebanon "so the villages behind us wake up free". When
  everybody is the noble defender, nobody has a personality. RA2 countries are allowed to be smug, brutal, flashy or
  absurd.

**d) The role labels are sometimes wrong.** "Line infantry" is the role for the Sentry Emplacement, the Concealed
Bunker, the Cedar Technical and the Recon Specialist (Israel's hero). The two richest rosters reuse generic names such
as Rifle Team, Anti-Armor Team, Field Workshop, Coordination Relay and Field Service Station, so even the deep
factions read like a spreadsheet.

**e) The colours don't separate the factions.** Saudi Arabia `#d7af79`, Yemen `#c8c78b` and Lebanon `#b3b881` are
three adjacent sand and olive tones. China `#cb4c3b` and Türkiye `#d27768` are two close reds. StarCraft's art
director boils each race down to one opposed colour and shape language (gold curves, grey boxes, brown spikes) so the
races are "diametrically opposed" at a glance [S5]. Our palette groups the factions by region instead of opposing them.

**f) The production values are thin where the classics are thick.**
- **Voice.** Each modern faction has 20 to 56 voice files in `modern-factions/audio`, split across about 5 voice
  classes and two languages. That is roughly one select line and one action line per class. China's infantry,
  vehicles, aircraft and ships all say the same few lines.
- **Art.** Unit sprites are renders of image-to-3D meshes (TRELLIS.2) painted in Blender (`ART-PROVENANCE.json`). That
  is legitimate and license-clean, but silhouettes come out soft and generic unless someone art-directs the concept
  picture for a readable silhouette first.
- **Heroes and superweapons.** No modern faction has a named hero character or a faction-specific superweapon fantasy.
  Lebanon's "hero" is a "Cedar Scout" and Israel's is a "Recon Specialist". Generals made each of its nine sub-factions
  memorable through a general who would "talk to, taunt and insult the player" (Dr. Thrax, "Pinpoint" Townes) [S3].

**g) The factions are grouped by region, not by fantasy.** Six of the seven are Middle Eastern or Red Sea forces, and
three (Yemen, Lebanon and Iran) play the same idea: light, dispersed, rockets and drones. The roster also leans on
non-state actors under national labels. Lebanon's actors are prefixed `hz` (`hzrifle`, `hzfpv`), and the doctrine
describes a Hezbollah-like force while the faction "shows Lebanon's national flag" (lebanon-doctrine.md). "Yemen" plays
as the Houthis (Ansar Allah), not the internationally recognised government. That is a credibility problem in both
directions: it reads as wrong to people who know the region, and as evasive to people who don't. It needs an owner
decision (see section 4.4).

**h) The story bible's safety rules filter out the drama.** Rules 2 and 3 (no real nation as villain, no two real
nations on one battlefield) are wise for campaign content. Their side effect is that the catalog's rival views became
the only place where factions have edges, and those are muted to the point of blandness. RA2 and Generals put the
drama in characters and in a fictional villain (Yuri, Kane, the GLA's Dr. Thrax). We already have that villain,
Orlov's Obsidian Directorate, and it isn't playable.

### 1.3 What the research says about real-world factions

- **Generals (2003) is the cautionary tale and the model at once.** Its three sides (high-tech USA, industrial-mass
  China, "dirty" scavenging GLA) are among the most memorable in RTS history [S3]. China banned the game for
  "smearing the image of China and the Chinese army" [S4]. The retrospective cites a "heavy-handed depiction" and a
  nuclear terror attack in Tiananmen Square in the opening, and notes that Germany listed the game, so EA shipped an
  edited version [S3]. Lesson: archetypes can be loud as long as they aren't insults, and the GLA worked because it was
  a **fictional** organisation that could be as villainous as the game needed.
- **Zero Hour's generals are the sub-faction template.** Each of the three sides has three generals with one obsession:
  Air Force, Superweapon and Laser (USA); Infantry, Nuke and Tank (China); Toxin, Demolition and Stealth (GLA) [S6].
  Sub-factions are a cheap way to give each a distinct identity because they "save on the need for additional art
  assets" [S2].
- **Company of Heroes 3** builds a faction in four layers: a shared theatre toolbox, a place on a mobile-to-static
  spectrum, theming and authenticity, and doctrine "battlegroups" [S7]. Relic's campaign lead said "We don't want to
  lionise the Afrika Korps" after the backlash over CoH2's portrayal of Soviet forces [S8]. Real-history factions need
  explicit care in campaign writing.
- **WARNO and Broken Arrow** draw identity from orders of battle: real divisions and battlegroups, each with its own
  specialisation [S9], or 100+ unit national arsenals with deep loadout customisation [S10]. Their realism is the
  fantasy. That works for wargames but isn't Red Alert's register. Take the specialisation idea from them, not the
  unit count.
- **Tempest Rising (2025)** is the closest modern C&C-like. A NATO-like GDF and an Eastern-bloc "Tempest Dynasty" are
  made fictional on purpose, with a third alien faction, a single Specialist unit per faction, Dynasty "Plans" as
  switchable doctrines, and superweapons added later [S11]. It got the RA feel without naming a real country.
- **Red Alert 3** gave its third faction (Japan's Empire of the Rising Sun) an unapologetic pop-culture fantasy, with
  mechs from "Macross and Gundam", while being "mindful of not changing the core mechanics of the Allies and
  Soviets" [S12]. The tone is the product.
- **StarCraft:** three races with distinct "aesthetics, play style, story and personality", plus named characters
  "front and center" [S13]. Readability comes from opposed shape language and colour [S5].
- **World in Conflict** made its Soviet campaign land through one human-scale character, a colonel writing home from a
  captured American farm. Its weakness was that the units felt nearly identical across sides [S14].
- **Live wars are a trap.** In 2025 a Russian-made RTS about the Ukraine war, claiming military endorsement, was
  labelled propaganda by Ukraine's disinformation centre. Its own developer said most studios avoid recent or real
  conflicts [S15]. Our dossiers on Russia and Ukraine should be read with that in mind.

### 1.4 The diagnosis in one paragraph

The classic countries are legit because they are **one loud idea on top of a deep, well-made bloc**. Our modern
factions are **many quiet ideas without a bloc**: hedged prose, look-alike signatures, two-unit public rosters, the same
noble-defender story seven times, region-clustered colours, two voice lines per class, and no hero, superweapon or
villain to play against. The safety rules are right. What failed is where the drama went: we removed it from nations
and never put it into characters, toys and a playable fictional enemy.

---

## 2. What legit factions have: a checklist

Score each faction 0-2 per row (0 = missing, 1 = present but generic, 2 = iconic). A faction worth shipping scores 14+
of 20. The admin workspace can compute rows 1, 4, 6 and 8 automatically from the catalog and the rules.

| # | Ingredient | The test | Classic example |
|---|---|---|---|
| 1 | **A fantasy in one line** | A 12-year-old can repeat it after one match. | "Tesla everything" (Russia) |
| 2 | **One signature toy** | One unit or power you'd recognise across the room and build a strategy around. | Grand Cannon, Desolator, Black Eagle |
| 3 | **A bloc underneath** | It shares a deep, solid tech tree, so the signature is a twist, not the whole army. | Allied / Soviet tree |
| 4 | **Silhouette and colour** | Distinct at 1x zoom in the fog; the accent is not within 10% hue of another faction's. | Protoss gold curves vs Terran grey boxes [S5] |
| 5 | **A face** | A named hero or commander with a voice who taunts or encourages. | Tanya, Yuri, Dr. Thrax [S3] |
| 6 | **A voice pack with personality** | At least 6 distinct select, move and attack lines per signature unit, written in character, not in role. | "Kirov reporting" |
| 7 | **A strategic flourish** | A superweapon or support power that expresses the fantasy, not a generic nuke. | Iron Curtain, Chronosphere, Particle Cannon |
| 8 | **Distinct names** | Unit names are proper nouns or vivid nouns, never "Rifle Team" or "Support Structure". | Rhino, Prism, Kirov |
| 9 | **An edge** | One flaw, appetite or vanity the rival can mock and the faction owns ("we are loud and we like it"). | GLA "dirty" war; Allied smugness |
| 10 | **A real-world anchor** | One true, current, public fact the fantasy grows from, cited in the dossier. | RA2 uses Cold War fears; we use 2025-26 drone and missile wars |

Rough current scores (my read of the catalog and the game, out of 20):

| Faction | Score | What is missing first |
|---|---:|---|
| Lebanon | 11 | Name tension (`hz`), a hero with a face, distinct colour |
| Israel | 10 | Iconic names, signature toy (a laser air defence fits), hero |
| China | 8 | Catalog shows 4 of 20 units; one-line fantasy; colour clash with Türkiye |
| Türkiye | 6 | Drone-superpower fantasy is right there and unused |
| Iran | 6 | Missile fantasy; the catalog shows a tank and an AA truck |
| Saudi Arabia | 5 | Any fantasy beyond "heavy armour"; overlaps Israel's precision role |
| Yemen | 5 | Overlaps Lebanon; naming of the actor; colour |

---

## 3. A fantasy in one line, per faction

Format: **fantasy** / signature toy / face (hero or commander archetype; never a real person) / strategic flourish /
edge. The real-world anchors are high-level public facts and leads for the dossiers, not claims made by this file.

### Current catalog factions

- **China: "The Builder of the Long Game."** It out-produces and out-waits you, then opens the sky. *Toy:* a drone
  mothership that unloads a swarm mid-air (anchor: China showed large drone-carrier aircraft in 2025 *(verify in
  dossier)*). *Face:* a taikonaut-turned-commander. *Flourish:* a space station that grants a reveal and a launch
  window. *Edge:* everything is planned five-year-style; the AI voice quotes quotas. China is the obvious anchor of the
  space layer (refuelling satellites in GEO and close-approach clusters are reported in 2025 [S16]).
- **Iran: "Missile Mountain."** Cities of missiles carved into rock, and the sky full of cheap one-way drones.
  *Toy:* a hidden missile-city structure that pops up, salvoes and sinks back. *Face:* a quiet missile engineer (story
  bible's Colonel Tavakoli already fits). *Flourish:* a saturation salvo where only some missiles are real (decoys must
  be sorted). *Edge:* it spends quantity to buy quality. The game's Shahed-style loiter drone and ballistic missiles are
  the publicly documented core; the 2025 Israel-Iran exchange is the context *(verify in dossier)*.
- **Türkiye: "The Drone Superpower."** It builds everything at home and fights with its own wings. *Toy:* a
  drone-carrier ship that launches its own drone jets. *Face:* a test pilot turned drone squadron commander.
  *Flourish:* drone carrier waves. *Edge:* proud, loud, flags its export sales; rivals mock it as an arms bazaar. The
  current "Bozkir tank plus recon drone" undersells it.
- **Saudi Arabia: "The Fortress of Wealth."** Whatever money can buy, layered and gold-plated, guarding a lifeline.
  *Toy:* a mega air-defence and early-warning complex that also lights up enemy drones for allies. *Face:* Colonel
  Badr Al-Shammari (already in the story bible). *Flourish:* a "buy-in" power that calls an air package for credits.
  *Edge:* expensive and fragile without supply; it pays to win. Differentiate from Israel: Saudi = quantity of premium
  imported kit and logistics; Israel = the home-grown layered shield.
- **Yemen (Houthis / Ansar Allah, see 4.4): "Mountain Pirates of the Strait."** Ragged mountain fighters who shut a
  world sea lane with cheap missiles and boats. *Toy:* the coast-hugging anti-ship launcher and the drone boat.
  *Face:* Captain Nabil Haidar (story bible), whose story is rescue, not raids. *Flourish:* closing a sea lane (a
  map-wide naval toll). *Edge:* reckless, theatrical. Its gameplay must split clearly from Lebanon's: Yemen = **sea**
  denial, Lebanon = **ridge** denial.
- **Israel: "The Layered Shield."** Every threat is met at its own altitude, and when the shield holds, the hammer
  falls. *Toy:* a laser air-defence emitter (anchor: the Iron Beam laser, reported entering service around 2025
  *(verify in dossier)*), the RA-style "Prism Tower" moment of the modern roster. *Face:* Lt. Col. Maya Ronen (story
  bible). *Flourish:* a shield dome power that intercepts everything in an area for N seconds. *Edge:* trusts nothing
  it hasn't seen twice; the paranoid perfectionist. Rename the generic units.
- **Lebanon (Hezbollah-like doctrine, see 4.4): "The Ridge Remembers."** Few fighters, many rockets, small drones; the
  hills fight for them. *Toy:* the FPV team, already built and good. *Face:* the Cedar Scout, given a name and a voice.
  *Flourish:* "the hills wake up", revealing every concealed position at once for a salvo. *Edge:* stubborn and dug-in.
  The current doctrine is the best-written in the catalog; it needs a face and a colour, not a rewrite.

### Candidate factions

- **United States: "The Kill Chain from Orbit."** It sees everything, strikes anything, and pays for it. *Toy:* a
  space-based interceptor layer (anchor: Golden Dome, with at least 12 space-based interceptor contracts and initial
  capability targeted for 2028 [S16]) or the X-37B-style spaceplane [S16]. *Face:* a Space Force orbital-warfare
  officer. *Flourish:* orbital interceptor shield vs China's satellite-blinding. *Edge:* the most expensive army; blind
  without satellites. This pairs with China as the **space race** pair the owner wants. The classic "America" country
  (paratroopers) already exists, so the modern US must be clearly 2026, not 1950s.
- **Russia: "Old Steel, Endless Winter."** Mass artillery, glide bombs and attrition, with a nuclear shadow over every
  map. *Toy:* the glide bomb from a stand-off bomber, or a fibre-optic FPV that can't be jammed *(verify in dossier)*.
  *Face:* a grizzled artillery colonel. *Flourish:* a deterrence power that freezes enemy superweapons (posture, not
  use). *Edge:* it accepts losses others won't. The classic "Russia" country (Tesla Tank) already exists; the modern
  one must not collide with it in naming or colour. Space anchor: inspector satellites and a reported nuclear-ASAT
  programme [S16].
- **Ukraine: "The Garage Air Force."** Engineers in sheds who turned drones into an air force and sea drones into a
  navy. *Toy:* the sea drone that hunts warships; the truck that unfolds into a drone launcher deep behind lines
  (anchor: the 2025 long-range drone operation against bomber bases *(verify in dossier)*). *Face:* a volunteer drone
  engineer. *Flourish:* "Spiderweb", hidden launchers that wake up across the map. *Edge:* everything is improvised and
  breaks; brilliant and exhausted. Ongoing war with real victims: see 4.3.
- **North Korea: "The Hermit Fortress."** A mountain fortress whose answer to everything is another launch. *Toy:* a
  tunnel network that moves artillery between hidden firing doors; a road-mobile missile launcher. *Face:* a fortress
  commander, never a leader caricature. *Flourish:* a missile test that terrifies (a "launch scare" that forces enemies
  into cover). *Edge:* isolated, paranoid, outdated hardware in enormous quantity. Avoid the Homefront-style caricature;
  public reporting of its troops fighting for Russia in 2024-25 *(verify in dossier)* is a story-bible problem (rule
  3), not a hook.
- **Europe: "Many Flags, One Shield."** A coalition rearming at speed: precision artillery, cruise missiles and
  stubborn cooperation. *Toy:* a truck-mounted precision howitzer and a long-range cruise missile. *Face:* a
  multinational brigade commander. *Flourish:* "Article Five", a coalition reinforcement call. *Edge:* debates before
  acting, then acts all at once. The classic England, France and Germany countries already exist; the modern Europe
  could be their **bloc** with country bonuses (France: artillery; UK: special forces; Germany: armour; Poland: mass
  rearmament), exactly as RA2 did.
- **India: "The Two-Front Giant."** A continental power with homegrown missiles, a huge army and its own ASAT test in
  2019 [S16]. *Toy:* a supersonic cruise missile battery. *Face:* a mountain-division commander. *Flourish:*
  indigenous satellite reconnaissance. *Edge:* bureaucratic, slow to mobilise, then immense. Sensitive: see 4.3.
- **Pakistan: "Sharp Teeth, Short Budget."** A smaller force that bets on missiles, imported jets and nuclear
  deterrence. Strongly recommend **park** (4.3).
- **Taiwan: "The Porcupine."** An island that makes itself impossible to swallow: mobile missiles, mines, drones and
  submarines. Strongly recommend **park** or keep as a fictional defensive scenario (4.3).

### The missing faction: the playable villain

- **Obsidian Directorate / Orion Group: "The Retouchers."** A stateless sensor broker that edits what every army sees.
  *Toys:* phantoms (fake contacts), black-glass masts, a battlefield that edits itself behind you (the Part II hook),
  and Chronosphere coils. *Face:* the Broker (Orlov), always offering. *Flourish:* a "Red Alert" that paints a false
  attack on every enemy screen. *Edge:* everything. This is our Yuri / GLA / Veti. Being fictional, it can carry the
  StarCraft-scale sci-fi (space, time, mind games) that the owner wants, with no real-world sensitivity.

---

## 4. Recommended roster plan

### 4.1 Principle: blocs are doctrine families, not alliances

RA2 had two blocs with country bonuses; Generals had three sides with three generals each; CoH3 has theatre toolboxes
plus battlegroups [S6][S7]. We have 9 classic countries and 7 modern factions, and the owner wants more. Building a full
20-unit roster per nation doesn't scale (it took a full doctrine project for Lebanon alone), and a political alliance
grouping (an "Axis" vs a "West") would make real nations villains and pick sides in live wars.

**Recommendation: three modern doctrine families plus one fictional antagonist.** Each family is a shared tech tree of
about 15 units with a clear bloc fantasy. Each nation inside it is a **sub-faction** with 2-4 signature units, a face,
a voice pack, a colour and one support power. Families group by *how they fight*, never by *who they're friends with*.

| Family (working names) | Bloc fantasy | Shared tree | Sub-factions (country bonuses) |
|---|---|---|---|
| **Sky** (precision and networks) | See first, strike first, at a premium | Expensive precision armour, air defence, aircraft, satellites | United States, Israel, Europe (France, UK, Germany, Poland bonuses), Saudi Arabia, later India |
| **Steel** (mass and missiles) | Out-produce, out-range, out-wait | Massed artillery, missiles, heavy armour, hardened bases | China, Russia, North Korea, Iran |
| **Swarm** (cheap, dispersed, improvised) | Many cheap things beat one expensive thing | Drones, technicals, concealment, rockets, sea drones | Ukraine, Türkiye (drone-superpower bonus), Lebanon, Yemen |
| **The Directorate** (fictional, playable) | Edit the picture | Phantoms, black glass, sensor theft, time-echo tech | One side; the villain of every campaign |

Why this works:
- It mirrors the **RA2 feel** (a deep bloc with a country twist) and the CoH3 layers [S7].
- Real-world pairs that are at war land in **different families or the same one** without the family implying a moral
  side. Ukraine is in Swarm because its war made it the drone innovator, not because of whom it fights.
- Each new nation costs 2-4 units, a voice pack and a dossier, not a 20-unit roster.
- Existing work survives. China, Israel and Lebanon's rosters become the seeds of the Steel, Sky and Swarm trees; Iran,
  Türkiye, Saudi Arabia and Yemen contribute their best units as signatures.
- The classic Allies and Soviets stay exactly as they are: the "Classic" bloc pair, the legit core.

### 4.2 Deepen, add, merge, park

| Action | Faction | Why |
|---|---|---|
| **Deepen first** | China | The anchor of Steel and of the space layer; 20 actors already exist, but the catalog shows 4. |
| **Add first** | United States (modern) | The other half of the space race, and the anchor of Sky. |
| **Deepen** | Israel | Rename the generic units; give it the laser shield toy and Maya Ronen's face. |
| **Deepen** | Lebanon | Keep the doctrine; fix the name question (4.4); add a face and a colour. |
| **Deepen** | Iran | Turn it into Missile Mountain; its actors exist (Toufan, Azar, Shadow One). |
| **Deepen** | Türkiye | Make it the drone superpower; Swarm's high-end sub-faction. |
| **Merge as sub-faction** | Saudi Arabia → Sky | On its own it only has "heavy armour"; as Sky's logistics-and-air-defence sub-faction it gets a clear niche. |
| **Merge as sub-faction** | Yemen → Swarm | Too close to Lebanon on its own; as Swarm's **sea-denial** sub-faction it's distinct. |
| **Add (owner decision)** | Russia, Ukraine | Strongest real-world material, highest sensitivity (4.3). |
| **Add later** | Europe (as Sky's bloc with country bonuses), North Korea (Steel) | Good fantasies; lower priority. |
| **Make playable** | Obsidian Directorate | The villain; the home for sci-fi, space and time weirdness. |
| **Park** | Pakistan, Taiwan, India (for now) | Sensitivity and market risk (4.3); India could return later in Sky. |

### 4.3 Sensitivities that change the plan

- **Ongoing wars (Russia, Ukraine, Israel, Iran, Lebanon, Yemen).** The story bible's rules 2 and 3 already prevent
  the worst outcomes in campaign content. Skirmish lets any pair meet; that is a sandbox, as in every RTS, but the
  **marketing, clips and loading tips must never stage a live-war pairing** as a showcase (no "Russia vs Ukraine"
  trailer). The 2025 Squad 22 controversy shows how fast a game set in a live war becomes a propaganda story [S15].
- **China.** Generals was banned for depicting the PLA [S4]. If the China market matters, avoid insulting archetypes
  and Taiwan scenarios. Making China the dignified rival in a space race is both safer and more exciting.
- **India and Pakistan.** A nuclear-armed pair with a 2025 clash *(verify in dossier)*, huge player communities and
  intense online politics. Don't ship them as a pair. Park Pakistan; India only later and only within Sky.
- **Taiwan.** A playable Taiwan next to a playable China invites exactly the scenario that rules 2 and 3 forbid, and
  carries market risk. Park it. If the porcupine fantasy is wanted, make it a fictional island scenario in a
  Directorate campaign.
- **North Korea.** Avoid leader caricature (rule 5 already forbids real living leaders). The "hermit fortress" is the
  fantasy, not the regime's propaganda or its crimes.

### 4.4 The name question (owner decision)

Lebanon's actors are prefixed `hz`, and its doctrine is "few fighters, many rockets, small drones" with veteran
fighters who conceal themselves in villages and ridges: a Hezbollah-like force under Lebanon's national flag. "Yemen"
plays the Houthis while Saudi Arabia fights "Yemen". Options:

1. **Keep national labels** and accept the inaccuracy (the current state). Weakest: experts read it as wrong, and it
   implicitly makes the state and the armed group the same thing.
2. **Fictional names with a stated inspiration**, like Generals' GLA: for example "Cedar Guard" (already the title)
   with no national flag, and "Red Sea Resistance" for Yemen. The faction keeps its doctrine and drops the flag.
3. **Name them accurately.** This makes a real non-state armed group a playable faction and puts us inside the
   designation debate. Not recommended.

Recommendation: option 2, with the nation names kept only as **country of origin** in the dossier's research section.
Both factions then move into the Swarm family as fictional sub-factions.

---

## 5. How research and storytelling live in the admin tools

### 5.1 The pipeline

```
research ──► dossier ──► owner review ──► catalog fields ──► units ──► clips (Review inbox)
 (web)        (md)        (voice/look)      (factions.json)   (rules+art)   (/admin/review)
```

A `/admin/story` workspace is being built that reads one markdown file per faction (the dossiers in
`research/faction-dossiers-2026-12/factions/<id>.md`, in the brief's shape). Suggested design:

**One file, one stage field.** Add to each dossier's front matter:
```
stage: researched | drafted | reviewed | in-catalog | in-game | clipped
family: sky | steel | swarm | directorate | classic
fantasy: "<the one line>"
score: <0-20, from the checklist>
review: <review inbox clip or card id, once sent>
```
The workspace shows a board of factions by stage, so the owner sees at a glance which factions are still research and
which are in the game.

**Per-faction page, four panels:**
1. **Dossier.** The markdown rendered with its sources. Show a stale warning when `researched` is more than 90 days old
   for factions in active wars.
2. **Legit checklist.** The ten rows from section 2. Rows 1, 4, 6 and 8 fill in automatically from the catalog and
   rules: unit count in catalog vs roster files, accent hue distance to every other faction, voice files per unit
   class, and generic-name detection ("Team", "Station", "Structure", "Emplacement" without a proper noun). The other
   rows are the owner's judgement.
3. **Catalog diff.** A proposed patch to `RTSAI-Mod/catalog/factions.json` (tagline, motto, story, voiceIdeas, unit
   names and stories), generated from the dossier's "Identity and storytelling" and "Gameplay translation" sections.
   It's a view, not a writer: a session applies it in RTSAI-Mod and runs `python tools/sync-faction-catalog.py`. Names
   still come only from the catalog.
4. **Rule guard.** A lint over the dossier's story hooks: flags two real nations in one hook (rule 3), a real nation
   as the villain (rule 2), any living leader's name (rule 5) and civilian harm as spectacle (rule 6). It surfaces,
   never blocks. The owner may bend a rule deliberately.

**Owner review uses the Review inbox, not a new menu.** Per AGENTS.md, owner judgement happens at `/admin/review` with
Looks good, Skip or a voice note. For story work, the "clip" is a 20-40 second film. That could be a concept still with
the fantasy line as a caption and two voice lines read by a local voice, or later the faction's signature unit in the
Battle simulator. Each dossier sends **one** clip: "Does this feel like a faction?" The voice note's transcript comes
back into the dossier under `## Owner notes`, and the stage moves to `reviewed`. Keep clips few, as the inbox rules
require.

**Then the normal chain.** Catalog fields first (cheap, reaches the website and loading tips), then signature units
(rules, art with a silhouette-first concept, voice pack), then a battle clip of the signature toy in the Review inbox.

### 5.2 Running it as parallel sessions

The owner has a lot of token budget and is fine with many sessions. A sensible split:

1. **Research sessions**, one per faction, write dossiers (the current brief), followed by one synthesis session
   (this file).
2. **A story session** turns reviewed dossiers into catalog diffs: one-liners, names, voice ideas and rival views with
   real edges.
3. **A family-design session** drafts the Sky, Steel and Swarm shared trees from the existing China, Israel and
   Lebanon rosters, and the Directorate's playable roster.
4. **Art direction**, one session per signature toy: silhouette sketch first, then the TRELLIS mesh.
5. **A voice session** writes six or more in-character lines per signature unit and renders them with local voices.
6. **A tooling session** builds `/admin/story` (stage board, checklist, catalog diff, rule guard).

### 5.3 First three moves

1. Owner decisions: (a) adopt the doctrine families with sub-factions? (b) the Lebanon and Yemen naming option?
   (c) are Russia and Ukraine in, given 4.3? (d) is the Directorate playable?
2. Close the catalog gap: give the 60-odd in-game units of China, Iran, Türkiye, Saudi Arabia and Yemen catalog
   entries with real names and stories, and drop "fictional" from every unit card (keep it in `narrative.framing`).
3. Prototype one flagship: China vs the modern United States as the space race. Each gets one signature toy, a face, a
   voice pack and an orbital power, plus one clip in the Review inbox.

---

## Sources

- [S1] [Command & Conquer: Red Alert 2](https://en.wikipedia.org/wiki/Command_%26_Conquer:_Red_Alert_2): Wikipedia. Bloc design (Soviet heavy armour vs Allied mobility), country special units, FMV cast, release October 2000.
- [S2] [Have it your way: a case for sub-factions in strategy games](https://www.gamedeveloper.com/design/have-it-your-way-a-case-for-sub-factions-in-strategy-games): Brandon Casteel, Game Developer, 25 Feb 2021. RA2 country units vary mirror matches; sub-factions "save on the need for additional art assets".
- [S3] [Command and Conquer: Generals, a retrospective](https://ramblingsnerd.substack.com/p/command-and-conquer-generals-a-retrospective): Rambling Snerd (Substack). Faction identities, the China ban and German indexing, generals who "talk to, taunt and insult the player".
- [S4] [List of banned video games](https://en.wikipedia.org/wiki/List_of_banned_video_games): Wikipedia. Generals banned in China for "smearing the image of China and the Chinese army".
- [S5] [How Blizzard makes the StarCraft 2 races so iconic](https://www.engadget.com/2011/10/25/how-blizzard-makes-the-starcraft-2-races-so-iconic/): Engadget, 25 Oct 2011. Samwise Didier on shape language and colour.
- [S6] [Command & Conquer: Generals – Zero Hour: The Generals](https://cncnz.com/games/zero-hour/the-generals/): CNCNZ. The nine generals and their specialities.
- [S7] [Factions have layers, or how Company of Heroes 3 builds their faction identities](https://waywardstrategy.com/2026/03/16/factions-have-layers-or-how-company-of-heroes-3-builds-their-faction-identities/): Felipe Eduardo Gonzalez Argañaras, Wayward Strategy, 16 Mar 2026.
- [S8] [Company of Heroes 3 campaign takes "special care" with wartime history](https://www.pcgamesn.com/company-of-heroes-3/campaign-north-africa): PCGamesN. "We don't want to lionise the Afrika Korps."
- [S9] [WARNO](https://en.wikipedia.org/wiki/Warno_(video_game)): Wikipedia. Battlegroups modelled on 1989 orders of battle, each with a specialisation; full release 23 May 2024.
- [S10] [Broken Arrow is a convincing attempt at a modern warfare RTS](https://www.pcgamer.com/broken-arrow-is-a-convincing-attempt-at-a-modern-warfare-rts): PC Gamer. US and Russia with 100+ units each, deep loadout customisation.
- [S11] [Tempest Rising](https://en.wikipedia.org/wiki/Tempest_Rising): Wikipedia. GDF, Tempest Dynasty and Veti; Specialist units; Dynasty Plans; superweapons added December 2025; released 17 April 2025.
- [S12] [Red Alert 3 Q&A: Empire of the Rising Sun](https://www.gamespot.com/articles/command-and-conquer-red-alert-3-qanda-empire-of-the-rising-sun/1100-6198107/): GameSpot. Amer Ajami on Macross and Gundam influence and on keeping Allied and Soviet core mechanics.
- [S13] [More than 'Orcs in Space': devs measure the enduring influence of StarCraft](https://www.gamedeveloper.com/business/more-than-orcs-in-space-devs-measure-the-enduring-influence-of-i-starcraft-i-): Game Developer, 30 Mar 2018.
- [S14] [World in Conflict: Soviet Assault review](https://www.gamesradar.com/world-in-conflict-soviet-assault-review): GamesRadar+. A human-scale colonel; units feel nearly identical across sides.
- [S15] [A game claiming the backing of Russia's military just popped up on Steam](https://www.pcgamer.com/games/strategy/a-game-claiming-the-backing-of-russias-military-just-popped-up-on-steam-i-understand-ukrainian-players-dont-like-us): PC Gamer, 2025. Squad 22: ZOV and the propaganda controversy.
- [S16] [What are the biggest space threats in 2026?](https://www.csis.org/analysis/what-are-biggest-space-threats-2026): CSIS, 2026. Chinese GEO refuelling and close approaches, Russian inspector satellites and a reported nuclear-ASAT programme, US GSSAP and X-37B, Golden Dome (12+ SBI contracts, IOC target 2028, CBO estimate over $1 trillion), destructive ASAT tests by the US, Russia, China and India.
- [S17] [2025 Global Counterspace Capabilities Report](https://swfound.org/publications-and-reports/2025-global-counterspace-capabilities-report): Secure World Foundation, April 2025. Background for the space layer (not fetched in full this session).

Local sources: `RTSAI-Mod/catalog/factions.json`; `RTSAI-Mod/docs/story-bible.md` (Rules 1-8, cast);
`RTSAI-Mod/docs/lebanon-doctrine.md`; `RTSAI-Mod/mods/rtsai/languages/rules/en.ftl` (classic country descriptions);
`RTSAI-Mod/mods/rtsai/modern-factions/*-roster.yaml`, `audio/`, `ART-PROVENANCE.json`, `doctrines.yaml`;
`RTSAI-Mod/mods/rtsai/campaigns/countries.yaml` (Allied/Soviet random pools already place China, Türkiye, Saudi Arabia
and Israel with the Allies, and Iran, Yemen and Lebanon with the Soviets).
