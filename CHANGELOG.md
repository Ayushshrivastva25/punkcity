# Changelog

## v4.1 — Plan v4.1 build
- Multiplayer: cross-role abilities on Q (thief jams a ping, police roadblock, merchant spike strip, queen false marker, man gang wave), leader heat stars on the minimap, midnight phase, time up = highest percent wins (tie = draw).
- Solo: style meter (x1 to x5), shard powers on keys 1 to 4, Punk City Armory and Safehouse, no cash for pedestrian kills, minimap hides far enemies unless Sight is active.
- Auto graphics downgrade when FPS stays under 45 for 5 s.
- `GAME_PLAN.md` is now the v4.1 plan with an implementation status section.

## v3.6 — Each city its own threat, institutions, pedestrians
- Threats now match the design: Fog City demodog packs (roam, shown on the minimap) + fog banks; Titan City thunder + Titans; Raven City crows + changing roads; Stone City gangs + blackouts. Only Titan City has strikes now.
- Bank, Garage, Armory and Safehouse in every outer city (deposit with interest, repair, ammo and armour, save and sleep).
- Pedestrians in the outer cities, hitting them works like in Punk City.
- Minimap shows hounds and gang cars. New `GAME_PLAN.md`.

## v3.5 — Playability pass
- Threat rates rebalanced: Titan City strikes about 3x rarer, Raven storms and Fog City rifts about 2x rarer, Fog City fog halved. Punk City now has a drive-by, police sweep or street race every 16-32 s.
- Storm shelters: strikes cannot hit you under viaducts, aqueducts, new marble arcades (Titan City) and service-station canopies (every city).
- Vipers have a purpose: wrecking a Viper soldier pays $150; every 4 wrecks takes the turf ($400 and 3 quiet minutes).
- Solo opening briefing: who you are, who Razor and NOVA are, what each city threatens, the controls and your first job.
- Removed the Punk City perimeter wall and the Fog City lab fence.
- Bay Bridge cables and towers now sit on the deck rails and anchor to the road.

## v3.4 — On foot, story NPCs, login + saves, role-heist multiplayer
- **On foot:** leave the car with E, walk, punch, talk to NPCs (story + ambient rumours), 6 new walking missions (27 total).
- **Login + saves:** username/password accounts on the server (scrypt, signed tokens), guest play, CONTINUE, autosave, pause-menu save.
- **Dealer + gun:** buy cars at the Tune Shop counter (menu car picker removed); F fires, ammo sold at gas/garage/services.
- **Look:** wet reflective roads, rain per city, purple storm sky for Fog City, bright day for Titan City.
- **Menu:** only Solo and Multiplayer. Old race / chase / story-race modes removed from the UI.
- **Multiplayer:** 2-5 player role heist (thief, police, merchant, queen, man) with a 15 min timer, hidden-thief ping system, per-city threats (crackdown, fog, thunder+titans, crows+moving roads, gangs+blackouts). New `heist.js`, `heist_client.js`, `test/heist.test.js`.
- Server env: `USERS_FILE`, `AUTH_SECRET`.

## v3.3 — Reference-art pass: city landmarks + WEDGE hypercar
- New `public/js/landmarks2.js`, built from your reference images:
  - **Punk City:** brick arch viaducts with graffiti trains, graffiti walls, neon signs, hanging tyres/boots/banners, burning barrels, fire escapes, neon holo-strips, patrol drones.
  - **Fog City:** town-hall clock tower, water tower with legs and roof, hill mansion, purple lightning over the lab, autumn tree ring, marquee neon.
  - **Stone City:** steel viaducts with trains, cathedral spires, red neon, steam vents, fire escapes.
  - **Raven City:** stone arch tram viaduct with overhead wire, two gothic clock towers, circling ravens, purple lamps.
  - **Titan City:** marble aqueducts with flowing water, golden rotundas, winged statues, stepped cascade fountain, drifting clouds.
- New car **WEDGE** (menu card + 3D): angular low wedge body, scissor doors (swing up when you step out), big rear wing, amber nose DRL, quad exhaust, aero wheels.

## v3.2 — Inspired threats + connected missions
- **Fog City: Walkers.** Shambling zombie hordes (new `public/js/threats2.js`). Ram them above 25 km/h; stop and they claw. Runners join in later.
- **Titan City: the Titan.** A 40 m colossus that stomps (ground rings), hurls boulders and speeds up as it is hurt. Ram its ankles six times to topple it. Ambient Titans also wade ashore in the meteor events.
- **Stone City: the Night Warden.** Armoured black vigilante car with an amber visor. At 3+ wanted stars he hunts you and fires an EMP pulse that kills your nitro and stutters the engine.
- **3 new story missions (21 total):** THE NIGHT WARDEN (ch. 2), OUTBREAK (ch. 3), TITANFALL (ch. 5), each handing you to the next city (Warden -> "Fog City is leaking" -> lab logs tie back to Viper -> Titan hunts the Key).
- Smoke test plays all 21 missions to WIN.

## v3.1 — City names + 3D mesh upgrade
- Cities renamed (ids unchanged): Fog City, Stone City, Raven City, Titan City (+ Punk City hub).
- New `public/js/meshes.js`: Titan City golden colossus, Raven City castle (walls, keep, towers, gatehouse), Fog City working Ferris wheel (cabins stay upright), instanced rooftop clutter (AC units, tanks, antennas, cornices), redesigned Hollow Hound.
- Car model: fender flares, round lamp lenses, fog lights, vents, hood scoop, mirror stalks, diffuser, brake calipers, antenna.

## v3.0 – One connected story: SHARDS OF THE NIGHT
- Solo Story is now an 18-mission campaign in 6 chapters that binds all five cities (multiplayer keeps the original 10-mission list):
  1. Punk City: cash grab, Razor's sprint (street race)
  2. Stone City: tail the courier, the Kingpin's stash (treasure hunt, shard 1), take down the Kingpin, getaway
  3. Fog City: Hollow Hound hunt, the Jester's game (treasure hunt, shard 2), armoured truck
  4. Raven City: the Crow's riddles (treasure hunt, shard 3), tunnel rally
  5. Titan City: stunt jumps, hold the temple (survive the Wrath), the Oracle's trials (treasure hunt, shard 4)
  6. Punk City: the vault heist with the whole Midnight Key, lay low, Bay Bridge chase, Grand Circuit
- New file `public/js/story.js`: narrator cards, guide dialogue with choices, NOVA hints (H key or NOVA button), city-discovery bonuses, shard tracker on the HUD, two endings.
- Choices: QUIET (free hints) or LOUD (+25% cash, hints cost $50); who gets the Key (Razor or yourself).
- Treasure hunts: clue riddle, search area on the map, metal-detector bars and beeps, stop to dig.
- Threats: Punk City (GTA): police heat, rival gang drive-bys, street-race challenges. Fog City: rifts spawn fast Hollow Hounds, the Jester floats balloons (pop one for a random prank or a prize) and sends clown-car goons. Tests: `NOSTORY=true` skips cutscenes in the smoke test.

## v2.3 – Car UI, headlights, tougher threats
- Headlights: the night beam was drawn backwards (bright end away from the car). It now starts at the lamps and widens ahead, plus lamp flares.
- Driving HUD: numbered segmented health/fuel/nitro bars, gauge with tick marks and redline, location badge (city name in its colour) and car name above the speedometer.
- Menu CAR tab: cards with a colour-matched car drawing instead of plain chips.
- Threats rebuilt (`city_themes.js`); they escalate the longer you stay in a city, with a big set-piece every 30-45 s:
  - Fog City: rifts now pull your car in and hurt more; Shadow Stalkers hunt you; "Upside Down" event rings you with rifts.
  - Stone City: gang waves of 3, up to 5 cars, plus the Kingpin armored van ($800).
  - Raven City: lightning barrages, gale-force side winds, screen flashes.
  - Titan City: meteor showers, bigger and longer burning ground, Titan stomp shockwaves.

## v2.2 – Each city looks different
- Own architecture per city (`LOOKS` in `openworld_build.js`): Fog City brick houses with hipped roofs, Stone City dark art-deco towers with setbacks and spires, Raven City gothic stone with glowing pointed-arch windows and witch-hat roofs, Titan City cream marble with teal shutters, domes and terracotta roofs.
- Own window glow, street lamp colour, pavement and road tint, cypress trees in Titan City.
- Own sky and lighting (`theme.sky`, applied in `updateSky` through `W.skyTint`): red dusk, cold overcast, violet storm, golden hour. Blends smoothly when you drive in and out.
- Raven City is now a village (no tank farms).

## v2.1 – Menu and city identities
- Title screen is now SOLO PLAY / MENU / CREATE ROOM / JOIN ROOM. Car, game mode and street-race track choosers moved into MENU (tabs CAR, MODE, CITIES); a one-line summary of the current choice sits under the title.
- CITIES tab is a guide: each city's look and its threat (no spawn choice).
- Four cities now have their own identity (`OW.CITIES[i].theme`, `public/js/city_themes.js`):
  - FOG CITY – 1980s small-town mystery. Threat: THE RIFT (red draining zones, hidden by fog).
  - STONE CITY – gothic crime metropolis. Threat: GANG AMBUSH (gang cruisers chase you; wreck them for cash).
  - RAVEN CITY – gothic academy and witch village. Threat: CURSED STORM (lightning strikes with warning rings).
  - TITAN CITY – mythic coast of the old gods. Threat: WRATH OF THE TITANS (fireballs plus burning ground).
- Per-city fog, entry banner, and landmark props (lab/funfair wheel, gargoyles/searchlights, castle, temple/colossus).
- Threats run in Story mode on wheels only.
- Cities renamed with original names: Port Mirage -> Fog City, Chrome Heights -> Stone City, Iron Ridge -> Raven City, Sunset Beach -> Titan City.

## v2 – Open world
- Open world with 5 cities, mountains, forests, river, bay/ocean, expressways, 3 bridges, 2 tunnels, roadside outposts, terrain height/pitch for every car.
- All three modes have new objectives (10 new story missions, 3 street-race tracks, Cops vs Robber loot + safehouse).
- Walk paths: street trees cut from ~1190 to 49.
- Sponsor billboard system (`ads.js`, `public/ads.json`, impression reporting endpoints).
- Fuel burn halved, fuel stops and Pay'n'Spray in every city, nearest-road unstuck and tow.
- New tests: `test/openworld.test.js`, extended modes tests, smoke test drives all 10 missions.

# Changelog

## Round 2 — world, 3D and UI upgrade
**World (`city_detail.js`, one instanced layer, ~14 draw calls)**
- Skyline ring of 100+ distant towers, a bay on the south side with quay and lit piers, animated water, drifting clouds (day only).
- Tiered tower crowns with neon bands, roof AC units, water tanks and antenna masts.
- Neon shop signs + awnings on street faces (dim by day, blazing at night).
- 1,188 street trees with trunk colliders; working traffic lights (16 s cycle, never both green) at all intersections; zebra crossings at every intersection (3,080 stripes).
- Placement is pure and unit-tested (`Core.treeSpots / crosswalkStripes / signalPoles / signalPhase`); verified no tree on a road, inside a building, or within 3 m of any mission/spawn coordinate.

**Cars / feel (`fx.js`)**
- Pooled skid marks (600), tyre smoke, nitro flames, red hit-flash vignette, speed vignette; neon underglow at night (cyan player, purple rival, none on police).

**UI**
- Arc speedometer with colour zones, gear indicator and nitro mode; glass-style panels with glow; health bar pulses when low; icons on bars.
- Synthwave title screen (sun, scrolling grid, flicker); refreshed overlays; GRAPHICS button in the pause menu (also F4). `prefers-reduced-motion` respected.

**Performance**
- Collider spatial grid (`Core.near`): `pointBlocked`, `segFirstHit` and `resolveCar` only test nearby colliders. Lists < 64 stay brute-force. Tests prove identical results to brute force on 400 random queries and identical car trajectories.
- Low quality hides the cloud layer.

## Improvements based on the engine-less racing-game study
**Reliability / security**
- Server: every socket handler now goes through `on()` — payload coerced to an object, per-socket token-bucket rate limit, exceptions contained. Previously `socket.emit('createRoom')` with no payload threw inside a destructuring parameter and could take the process down.
- `netguard.js`: `sanitizeName` (letters/digits/space/_ . -, max 12), `sanitizeCode`, `cleanMove` (NaN/Infinity/huge values clamped), `makeLimiter`. Rooms use a prototype-less object (`__proto__` room codes). Score/money from clients clamped.
- Client: player names are HTML-escaped (`Core.escapeHtml`) everywhere they reach `innerHTML` (waiting room, race/story HUD, results).
- `CORS_ORIGIN` env var to restrict origins in production (default unchanged: `*`).

**Simulation**
- Game loop runs AI, missions, cops, peds and car-car collisions in equal sub-steps of at most 20 ms (`Core.substeps`): 60 fps = 1 step, 30 fps = 2, 20 fps = 3. Behaviour no longer depends on frame rate.
- Car physics already sub-stepped internally; unchanged (measured 3.5 µs/step with 400 colliders — a spatial grid is not needed at this scale).

**Resources**
- `disposeCarMesh` frees per-car geometry when cops / rival are removed (shared wheel parts and cached materials are kept).

**Tooling**
- `devtools.js`: F3 stats overlay, F4 quality presets persisted in localStorage.
- Tests: `test/netguard.test.js` (names, codes, payloads, rate limiter, substeps, escaping); smoke test loads `devtools.js`.
