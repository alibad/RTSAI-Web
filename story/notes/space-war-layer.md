---
id: space-war-layer
name: The Orbital Layer (design proposal)
status: proposed
side: space
researched: 2026-12-06
---

# The Orbital Layer: a grounded, original space war for RTS AI

**What this is.** A design proposal for a near-future orbital layer on top of RTS AI's OpenRA battles. Every mechanic comes from something real that militaries are doing in 2024-2026 (sources below, and in the three dossiers `factions/us-space-force.md`, `factions/china-space.md`, `factions/russia-space.md`). StarCraft is only inspiration for two things: **strong asymmetry** between doctrines and **readable silhouettes**. No races, units, resources or terms are borrowed.

**The one-line pitch.** *Above every battlefield is a second one you cannot see, made of pictures, signals and timing. Win it and your army sees, talks and strikes. Break it carelessly and nobody gets to use it again.*

This fits the story bible exactly: the Obsidian Directorate is a sensor broker that sells and edits every army's picture of the world. The orbital layer is where that picture comes from.

---

## 1. Design pillars

1. **Space is support, not a second army.** Orbit changes what the ground war knows and can do; it never replaces tanks and infantry. Real militaries frame space the same way: "no satellite, no fight" (PLA) [S2] and "space superiority" as a precondition for the joint force (USSF) [S1].
2. **Every advantage is fragile.** Satellites are expensive and slow to replace (CBO assumes interceptors need replacing roughly every five years) [S3]; the player must protect the network, not just use it.
3. **Reversible beats destructive, until it doesn't.** In real conflicts only non-destructive counterspace (jamming, dazzling) has been used so far [S4]. The game rewards the same restraint: destructive moves exist but cost everyone.
4. **Deterrence, not a nuke button.** Strategic weapons feed a shared escalation meter. The win condition is to coerce, never to fire.
5. **Readable at a glance.** Three shapes, three colours, one panel; a player should read the orbital state in two seconds.

---

## 2. The core mechanics (each grounded)

### 2.1 Orbital ISR reveals shroud
- **Real basis.** China fields >510 ISR satellites (DIA, Jul 2026) [S5]; the US is proliferating reconnaissance satellites with the NRO and SDA tracking layers [S6][S7]. Imaging satellites pass on schedules; radar satellites see through cloud; tracking layers follow moving targets.
- **Mechanic.** Each player's **ISR constellation** produces **passes**: a strip of the map is revealed for N seconds every M seconds. Three flavours:
  - *Optical pass*: reveals everything in a narrow strip, but blocked by night/weather and dazzle fields.
  - *Radar pass*: wider strip, reveals vehicles, ships and structures, not infantry.
  - *Tracking layer*: shows moving units only as dots (like OpenRA's GPS dots), continuous but low detail.
- **Player choice.** Spend on more satellites (more passes) or on better ones (longer reveals). A **pass timer** in the panel lets both sides see when the other's next pass is due, so hiding before a pass becomes a skill (real militaries time movements around satellite overpasses; Russia's Peresvet lasers exist to hide mobile launchers from imaging satellites [S8]).

### 2.2 GPS / comms jamming degrades precision units
- **Real basis.** Russia's large-scale GPS jamming and spoofing affects aviation and Starlink [S4]; Russia jammed Starlink-controlled Ukrainian drones in 2026 [S9]; the US Meadowlands jammer denies satellite communications [S10]; and GPS III's M-code (8x more jam-resistant) and the X-37B's quantum inertial sensor exist to beat jamming [S11][S12].
- **Mechanic.** A **Jammer** (truck or site) projects a zone where:
  - *Precision-guided* weapons lose accuracy (scatter increases) and long-range missiles may miss;
  - *Satellite-linked drones* lose control range (they return or loiter);
  - the *AI co-commander* in that zone gets delayed, noisy reports (a lovely RTS AI-specific hook).
- **Counterplay.** Units with an **Assured Navigation** upgrade (M-code-like) take reduced penalties; jammers are loud: their emission reveals their own position for a few seconds on each cycle (real jammers are detectable emitters). Ground raids on jammers are the main counter, which is exactly what Ukrainian drone crews reported doing [S9].

### 2.3 ASAT creates a debris field that denies a lane for everyone (Kessler risk)
- **Real basis.** China's 2007 Fengyun-1C test left ~3,500 trackable pieces [S13]; Russia's 2021 Nudol test left >1,500 and put the ISS crew at risk [S14]. Debris is indiscriminate and lasts decades; enough of it can cascade (the Kessler syndrome).
- **Mechanic.** Orbit is divided into **3-4 lanes** (e.g. Low, Polar, Medium, High; or simply A-D). Each orbital asset lives in a lane.
  - A **destructive ASAT** (ground battery or co-orbital interceptor) kills one asset instantly **and** adds **Debris** to that lane.
  - Debris damages every asset in the lane over time, *both sides*. Above a threshold the lane becomes **Closed**: no launches, everything inside slowly dies.
  - If two lanes close, a **cascade warning** starts: a global timer after which all orbital assets degrade. This is the shared "everyone loses the sky" outcome.
- **Non-destructive alternatives** (jam, dazzle, cyber) disable an asset temporarily and create no debris. The real-world norm, and the US unilateral moratorium on destructive direct-ascent ASAT testing (2022), make this a meaningful moral and tactical choice.

### 2.4 Space-based interceptors counter ballistic superweapons
- **Real basis.** Golden Dome plans thousands of space-based interceptors (CBO: ~7,800 for a full system) costing ~60% of a $1.2 trillion estimate [S3]; 12 contractors passed the first milestone in Aug 2026, with flight tests in 2027 [S15].
- **Mechanic.** An **Interceptor Shell** in a lane gives a **coverage** percentage over your territory. When an enemy ballistic or glide strike is launched, each covering shell has a chance to intercept; each interception consumes a charge, and charges regenerate slowly. Saturation (more incoming than charges) gets through. Interceptors are the most expensive item in the layer, mirroring the real cost debate.
- **Design note.** This creates the classic RA tension (Iron Curtain vs Chronosphere) in a grounded form: shield vs spear, with cost as the balancing lever.

### 2.5 Hypersonic glide strikes
- **Real basis.** China's reported 27 Jul 2021 test of a glide vehicle that partly orbited the Earth before descending (contested; China called it a spacecraft test) [S16]; fractional-orbital paths can approach from directions where early-warning radar is weakest [S16].
- **Mechanic.** A **Glide Strike** is a strategic support power: shorter warning than a ballistic strike, and it can enter from **any map edge** (the attacker picks), so a defender's coverage must be all-round. Interceptors have a lower hit chance against it. It is always gated by the deterrence meter (2.7).

### 2.6 Launch sites as capturable structures
- **Real basis.** Real launch infrastructure is scarce and strategic: the PLA Aerospace Force controls Jiuquan, Taiyuan, Xichang and Wenchang through numbered bases [S2]; Russia has no super-heavy rocket and depends on partners for its lunar plans [S17].
- **Mechanic.** **Launch Pads** are neutral map structures (like RA oil derricks or tech buildings). Capturing one with engineers lets you place satellites; each pad has a **launch window** timer (one payload per window). Holding two pads doubles cadence. Losing your last pad does not destroy your constellation but freezes replacements, so ground control of pads is how the ground war feeds the orbital one.
- A faction can also build its own **Uplink** (ground station). Uplinks keep assets controllable; killing them makes enemy assets "drift" (lower effectiveness), which is a ground-raid target that does not create debris.

### 2.7 A nuclear-escalation / deterrence meter, not a nuke button
- **Real basis.** Fractional-orbital and hypersonic systems are discussed as threats to strategic stability [S16]; US officials say Russia is developing a satellite designed to carry a nuclear weapon whose detonation could disable thousands of spacecraft and leave radiation belts for years [S18]; Golden Dome's stated priority is defending against "coercive decapitation" [S15].
- **Mechanic.** A single **Escalation meter** shared by all players (top of the orbital panel), with 5 named states, e.g. *Calm, Watch, Alert, Crisis, Brink*.
  - **Raises it:** destructive ASAT, glide strikes, strikes near enemy uplinks/HQ, shadowing an enemy's early-warning asset, moving strategic launchers into the open.
  - **Lowers it:** time without escalatory acts, hotline/de-escalation actions (spend resources or give up a strike), withdrawing shadows.
  - **What it gates:** higher states unlock stronger strategic options *and* apply **global penalties** (markets drop: lower income for everyone; civilian evacuation zones appear that no one may fire into; AI co-commander warnings intensify).
  - **Brink is a shared loss state, not a weapon.** If the meter hits the top, the match ends in a **mutual loss** ("Nobody won tonight"). No mushroom clouds, no city strikes. The *threat* to push the meter is what coerces the opponent. Deterrence becomes gameplay: you win by making the other player blink.
- This respects the story bible (civilians never spectacle; no nation fires a nuclear weapon) while making nuclear posture a real, felt pressure.

---

## 3. Doctrines (asymmetry without copying StarCraft)

Each doctrine is a playstyle anchored in a real-world pattern, not a race. They could attach to existing catalog factions or be chosen at match start.

| Doctrine | Real anchor | Feel | Strength | Weakness | Silhouette |
|---|---|---|---|---|---|
| **Network** | USSF proliferated tranches, GPS III, Golden Dome [S1][S6][S11][S3] | Fewer, smarter assets in a resilient mesh | Vision, precision, shield | Very expensive; network integrity can be drained | Flat rectangles with long solar panels, cyan |
| **Formation** | PLA Aerospace Force, megaconstellations, synchronised manoeuvres, GEO refuelling [S2][S5][S19][S20] | Mass, cadence, patience | Numbers, cheap replacement, refuel instead of relaunch | Individually fragile; ground links are a bottleneck | Clusters of three small cubes, red-gold |
| **Denial** | Russian counterspace: inspectors, lasers, jamming, Nudol [S8][S14][S21][S9] | Can't own the sky, so spoil it | Cheap disruption, stealth bubbles | Little vision of its own; strongest tools hurt itself | Tall lens towers and trailers on the ground, dark violet in orbit |

**Recommendation:** in the game, **Denial is the Obsidian Directorate/Orion Group's doctrine**, not Russia's, which keeps rule 2 intact (no real modern nation as villain).

**Readable silhouettes (the StarCraft lesson).** Each orbital asset is shown on the orbital panel as one of three shapes per doctrine plus a role glyph: **eye** (ISR), **wave** (comms/navigation), **shield** (interceptor), **hook** (inspector/ASAT). Debris is a grey speckle that covers a lane. Escalation is a single coloured bar. That's it.

---

## 4. How to prototype it in OpenRA

The engine already has most of the parts. Three options, cheapest first:

### Option A: Support powers only (cheapest, days)
Everything becomes support powers granted by structures; no new layer.
- **Orbital ISR pass**: a `SpawnActorPower` that spawns a short-lived invisible actor with `RevealsShroud` in a strip (or a camera actor), or reuse the Cnc `GpsPower` for "tracking layer" dots (`GpsWatcher`, `GpsDot`, `FrozenUnderFogUpdatedByGps` already exist in `OpenRA.Mods.Cnc/Traits`).
- **Jamming**: a jammer unit with `ProximityExternalCondition` granting a `jammed` condition; precision weapons use conditional `Armament` variants with higher `Inaccuracy`; drones get a condition that reduces range. `JamsMissiles` already exists in `OpenRA.Mods.Common/Traits`.
- **Comms blackout**: `GrantExternalConditionPower` on an area to disable radar/minimap (`ProvidesRadar` is a `ConditionalTrait`).
- **Interceptor shield**: a "dome" structure with a conditional charge; strategic strikes check for it (needs a small trait or Lua).
- **Glide/ballistic strike**: `NukePower` variant with a small non-nuclear warhead and edge-chosen entry, or `AirstrikePower`.
- **Launch pads**: neutral capturable tech building with `ProduceActorPower`/prerequisite unlocking the powers.
- **Escalation meter**: a Lua script (map/mission) or a small `PlayerResources`-like world trait; display via a custom widget or simply text.

### Option B: Off-map orbital panel (recommended, 2-4 weeks)
A dedicated side panel (like a second production tab) showing **lanes, assets, debris, pass timers and the escalation bar**. Satellites are real OpenRA actors that live off the playable map (or in a hidden corner) so they get health, ownership and traits, and the panel is their UI.
- Lanes = actor types or a lane condition; debris = a world trait storing per-lane debris that damages actors with that lane condition.
- Effects on the ground stay as conditions and support powers from Option A.
- This keeps the ground map untouched and makes the layer **map-independent**, which suits both Classic/top-down and isometric modes.

### Option C: A true second map layer (expensive, later)
OpenRA supports custom layers (e.g. subterranean/tunnel layers via `GrantConditionOnSubterraneanLayer`, `GrantConditionOnTunnelLayer`) and aircraft altitude. An orbital layer the camera can switch to is possible but is a large engine/UI change and would fight the "keep engine changes minimal" rule. Only worth it if Option B proves the layer is fun.

---

## 5. Minimum viable slice

One skirmish map, two players, Option A + a minimal panel:
1. **One neutral Launch Pad** in the middle of the map (capture with engineers).
2. **Three orbital assets** buildable only while holding a pad: *ISR satellite* (strip reveal every 60s), *Navigation satellite* (precision bonus to guided units), *Interceptor shell* (one intercept charge, slow regen).
3. **Two counters**: *Jammer truck* (non-destructive, area penalty) and *ASAT battery* (kills one asset, adds debris to its lane; two lanes only).
4. **One strategic strike** (conventional glide strike), gated by the escalation meter at *Alert* or above.
5. **Escalation meter** with three states and the mutual-loss Brink.
6. **One AI co-commander line set** reacting to passes ("their satellite is overhead in 20 seconds, pull the column under the trees").

**Success test:** in 10 playtests, do players (a) hide from passes, (b) fight over the pad, (c) hesitate before using the ASAT? If yes, expand to Option B. Clips for the owner go through the Review inbox per AGENTS.md.

---

## 6. Fit with the story bible: the Obsidian Directorate as sensor broker

The orbital layer is the most natural home for the Directorate the bible already describes ("sells every army its picture of the world and edits that picture when it pays").
- **The Directorate owns the ground stations, not the satellites.** Orlov's network is a set of teleports and uplinks (each with a 1953 coil) that relay *everyone's* satellite pictures. That is why every army's orbital picture can be edited: the downlink is compromised.
- **Gameplay twist: phantom passes.** In campaign missions the Directorate can insert **phantom contacts** into your ISR pass (a column that isn't there; a launch that never happened). Verifying with a second source (radar pass, scout, inspector) is the counter. This mirrors the bible's rule that striking an unverified contact is the one thing a commander must never do, and its villain plan: "stage an attack that never happened". A phantom launch warning pushing the escalation meter toward Brink is the Directorate's ultimate move.
- **Orion Group as the denial doctrine.** Unmarked inspector satellites, dazzler trailers and jammer trucks (all grounded in real counterspace, see russia-space.md) give Orion an orbital face without making any real state the villain.
- **Act-level arc idea.** Restore a clean picture → discover the downlinks are all one contract → physically seize the Directorate's master teleport (a capturable "launch/uplink" structure from 2.6) before the Chronosphere-coil network edits a launch onto every screen.
- **Respecting rules 2-3.** Each commander restores *their own* constellation on a separate front, meeting only on the radio; the shared escalation meter can be the cross-front tension ("if anyone panics, everyone loses").

---

## 7. Risks

| Risk | Why it matters | Mitigation |
|---|---|---|
| **Scope creep** | A second layer can swallow months | Ship Option A slice first; Option C only on proof |
| **Readability** | Hidden off-map state confuses players | Strict three-shape silhouette system; pass timers; one bar |
| **Nuclear tone** | Glorifying nuclear use, or trivialising it | No nuke button; Brink = mutual loss; no city strikes; no detonation visuals |
| **Real-nation sensitivity** | US/China/Russia space rivalry is a live geopolitical contest; Russia's war on Ukraine is ongoing | Doctrines, not nations, in the layer; Directorate/Orion as the denial side; rule 2-3 compliance |
| **Accuracy drift** | Space programmes change monthly (Golden Dome, constellations) | Treat numbers as flavour; re-check dossiers before any marketing copy |
| **Contested claims** | "Dogfighting", FOBS, nuclear ASAT are disputed or single-sourced | Attribute in research and codex text; avoid stating as fact in game |
| **Balance** | Interceptors or ISR can become must-buys | Interceptors very expensive and saturable; ISR countered by jam/dazzle/hide |
| **Engine constraints** | Off-map actors and new panels need UI/trait work; keep engine changes minimal (AGENTS.md) | Mod-level traits and Lua first; engine change only if unavoidable |
| **AI co-commander** | Needs to read the layer | Expose pass timers, lane debris and escalation to the companion as structured state |
| **Copying StarCraft** | Legal and creative risk | No races, units, terms or resources borrowed; inspiration limited to asymmetry and silhouettes |

---

## Sources
- [S1] [USSF defines path to space superiority in first Warfighting framework](https://www.spaceforce.mil/News/Article-Display/Article/4156245/ussf-defines-path-to-space-superiority-in-first-warfighting-framework/): US Space Force, Apr 2025.
- [S2] [PLA Military Aerospace Force: On the Frontier of Innovation and Competition](https://jamestown.org/pla-military-aerospace-force-on-the-frontier-of-innovation-and-competition/): Jamestown, Jul 2025.
- [S3] [CBO Estimates Golden Dome at $1.2 Trillion](https://spacepolicyonline.com/news/cbo-estimates-golden-dome-at-1-2-trillion-space-based-interceptors-biggest-cost/): SpacePolicyOnline, May 2026.
- [S4] [Counterspace is a Growth Industry: SWF 2025 report](https://swfound.org/news/all-news/2025/05/insight-counterspace-is-a-growth-industry-details-from-swf-s-2025-counterspace-report): Secure World Foundation, May 2025.
- [S5] [DIA: China has tripled its satellite fleet since 2018](https://breakingdefense.com/2026/10/dia-china-has-tripled-its-satellite-fleet-since-2018-as-expansion-continues/): Breaking Defense, Oct 2026.
- [S6] [SDA PWSA one-pager](https://www.sda.mil/wp-content/uploads/2026/04/one-page-4.6.26.pdf): Space Development Agency, Apr 2026.
- [S7] [SpaceX launches intelligence-gathering satellites for the NRO](https://spaceflightnow.com/2026/06/18/live-coverage-spacex-to-launch-intelligence-gathering-satellites-for-the-national-reconnaissance-office-2/): Spaceflight Now, Jun 2026.
- [S8] [Peresvet: a Russian mobile laser system to dazzle enemy satellites](https://thespacereview.com/article/3967/1): The Space Review, Jun 2020.
- [S9] [Russia begins jamming Starlink to counter Ukrainian drones (Reuters)](https://meduza.io/en/news/2026/07/08/russia-begins-jamming-starlink-to-counter-ukrainian-drones-reuters-reports): Meduza, Jul 2026.
- [S10] [US Space Force declares Meadowlands operationally accepted](https://www.l3harris.com/newsroom/editorial/2026/07/us-space-force-declares-meadowlands-system-operationally-accepted): L3Harris, Jul 2026.
- [S11] [US Space Force delivers final GPS III to orbit](https://www.ssc.spaceforce.mil/Newsroom/Article/4465444/us-space-force-delivers-final-gps-iii-to-orbit-advancing-its-most-resilient-con): Space Systems Command, Apr 2026.
- [S12] [X-37B launches to demo laser comms, quantum navigation](https://spaceflightnow.com/2025/08/22/spacex-launches-space-forces-x-37b-spaceplane-to-demo-laser-communications-quantum-navigation): Spaceflight Now, Aug 2025.
- [S13] [Chinese Direct-Ascent ASAT Testing fact sheet](https://swfound.org/media/208001/fs24-09_chinese-direct-ascent-anti-satellite-testing.pdf): Secure World Foundation.
- [S14] [Russian DA-ASAT test creates significant, long-lasting space debris](https://www.spaceforce.mil/News/Article/2842957/russian-direct-ascent-anti-satellite-missile-test-creates-significant-long-last/): US Space Command, Nov 2021.
- [S15] [Golden Dome to Defend Against Decapitation, Rogue Attacks](https://www.armscontrol.org/act/2026-10/news/golden-dome-defend-against-decapitation-rogue-attacks): Arms Control Today, Oct 2026.
- [S16] [China Tested Hypersonic Capability, U.S. Says](https://www.armscontrol.org/act/2021-11/news/china-tested-hypersonic-capability-us-says): Arms Control Today, Nov 2021.
- [S17] [Russia resets lunar nuclear programme](https://www.power-technology.com/news/russia-resets-lunar-nuclear-programme/): Power Technology, Feb 2026.
- [S18] [DIA: Russian nuclear satellite program could threaten thousands of spacecraft](https://defence-industry.eu/defense-intelligence-agency-says-russian-nuclear-satellite-program-could-threaten-thousands-of-spacecraft/): Defence Industry Europe, Oct 2026.
- [S19] [China Practicing 'Dogfighting in Space'](https://www.airandspaceforces.com/china-practicing-dogfighting-space/): Air & Space Forces Magazine, Mar 2025.
- [S20] [Chinese sats appear to be attempting first-ever on-orbit refueling](https://breakingdefense.com/2025/06/chinese-sats-appear-to-be-attempting-first-ever-on-orbit-refueling-sat-tracking-firms-say/): Breaking Defense, Jun 2025.
- [S21] [Russia's new Cosmos satellite orbiting near US sat piques ASAT fears](https://breakingdefense.com/2025/05/russias-new-cosmos-satellite-orbiting-near-us-sat-piques-asat-fears/): Breaking Defense, May 2025.
- [S22] [What Are the Biggest Space Threats in 2026?](https://www.csis.org/analysis/what-are-biggest-space-threats-2026): CSIS, 2026.

## Open questions for the owner
- Doctrines (Network / Formation / Denial) or nations in the orbital layer? Recommendation: doctrines, with Denial belonging to the Directorate.
- Is "mutual loss at Brink" acceptable as the nuclear expression, or should nuclear be absent entirely?
- Option A slice first (days) or straight to the off-map panel (weeks)?
- Should the layer appear in campaign first (scripted Directorate phantom passes) or skirmish first (systemic)?
- Should this become a reusable "research desk" in the RTS admin tools (dossier files feeding codex text and unit concepts)?
