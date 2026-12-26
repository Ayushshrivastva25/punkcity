# PUNK CITY

Multiplayer open-city driving game (Three.js + Node/Socket.IO). `npm install && npm start` → http://localhost:3000

## Controls
| | Keyboard | Touch |
|---|---|---|
| Drive | W/S gas·brake-reverse, A/D steer, SPACE handbrake, SHIFT nitro | left pad = steer, GAS / BRAKE / NOS / HAND buttons |
| On foot (bank, club, tune shop) | WASD move (camera-relative), mouse-drag camera, SHIFT run | left pad = move, drag right side = camera, RUN |
| Interact | E | ACT button (label changes with context) |
| Map / Missions / Pause / Unstuck | M / J / P / R | tap minimap, MAP, MISSIONS, ❚❚ |

## Rules
* Crashes below **30 km/h do no damage**; above that damage scales with impact speed (ARMOR upgrade −40%).
* Buildings, walls, pumps and props are exact-size rigid colliders; the car is a real oriented box (no phasing).
* Inside the bank / club / tune shop the city is hidden and frozen — nothing can hit you, the camera stays in the room.
* 10 story missions (fuel → rampage → shake the cops → garage → delivery → street race → bank heist → lay low → upgrade → ring-road lap) + 4 bonus challenges. First to finish all 10 wins in multiplayer.

## Story
Three characters talk to you through a comm box at the top of the screen: **Razor** (your fixer, phone), **Maya** (mechanic at the garage) and rival gang boss **Viper**. Every mission has an intro and outro line, plus one-off reactive lines (low fuel, car smoking, cops on your tail).
Viper races you in two missions — the street race (mission 6) and the final Ring Road lap (mission 10). He appears when you cross the start line; if he finishes first the run resets and you try again. He also rams, so watch your health. His driver AI is `Core.driveRoute` (unit-tested to lap both courses without hard crashes).

## Modes: Solo and Multiplayer (v3.4)
**Solo** is the story campaign (27 missions). You can leave the car (E) and walk, talk to NPCs, fight and do missions on foot. Cars are bought at the dealer counter in the Tune Shop (no car picker in the menu). Log in (username + password, or play as guest) and use **CONTINUE** to resume from the last checkpoint; the game also autosaves every 40 s. A checkpoint restarts the current mission, mid-mission progress is not saved.

**Multiplayer: Role Heist, 2 to 5 players, 15-minute timer.** Roles are assigned by player count, every role starts in a different city, and each has its own goal:
| Players | Role | Goal |
|---|---|---|
| 2+ | Thief | Rob banks (+$2,000, one per city) and shops (+$450) across all 5 cities until $12,000 |
| 2+ | Police | Stay within 32 m of the thief for 8 s total. The thief is hidden, shown to you only on a radio ping (every 25 s) or when he trips an alarm |
| 3+ | Merchant | Pick up parcels and deliver them across the map until $9,000 |
| 4+ | Queen | Find all 12 hidden gems in the 5 cities |
| 5+ | The Man | Bounty hunter: wreck 5 boss convoys (one per city, a new contract every 35 s) |
First to finish their own goal wins. If the timer runs out the highest percentage of goal wins (an exact tie is a draw). Press **Q** for your role ability. Anyone past 70% shows as a star on every minimap, and the last 3 minutes are the midnight phase. Sub-tasks: fuel at gas stations, repair at the garage, ammo (F to shoot) at gas stations, garages and services, paid from your $600 wallet.
City threats everybody faces: **Punk City** police crackdown (wanted level spikes), **Fog City** demodogs + sudden fog banks, **Titan City** lightning + roaming Titans, **Raven City** crow flocks + roads that move (barriers swap every 40 s), **Stone City** gangs + blackouts. Rules live in `heist.js` (server) and are unit-tested in `test/heist.test.js`; client in `public/js/heist_client.js`.

Server env vars: `PORT`, `USERS_FILE` (default `data/users.json`), `AUTH_SECRET` (set this in production, it signs login tokens).

## Dev tools
**F3** debug overlay (fps, frame/sim ms, draw calls, triangles, colliders, cops, peds) · **F4** cycle graphics quality low/medium/high (pixel ratio, view distance, fog, pedestrian count; saved in localStorage). Code: `public/js/devtools.js`.

## Engine-style improvements (see CHANGELOG.md)
Frame-rate independent game logic (≤20 ms sub-steps), GPU geometry freed for removed cars, escaped player names, and a hardened server (`netguard.js`: payload validation, rate limiting, crash-proof handlers).

## New in round 2
City dressing (`city_detail.js`), driving effects (`fx.js`), arc speedometer + synthwave title, collider grid. See CHANGELOG.md.

## Layout
`public/js/core.js` pure logic (collision, physics, road graph) · `world.js` city · `entities.js` car/human meshes · `interiors.js` rooms · `game.js` loop/input/cops/peds · `missions.js` · `foot.js` on-foot gameplay · `hud.js` HUD & maps · `mp.js` multiplayer.

`npm test` runs physics unit tests and a headless smoke test of the whole game with a stubbed THREE.

## Story: Shards of the Night
Solo Story is one campaign across all five cities (see CHANGELOG v3.0 for the chapter list). Narrator cards and the guide NOVA talk to you (SPACE or tap to continue, 1/2 to choose). Press H or tap NOVA for a hint. Treasure hunts: follow the clue to the search area, watch the detector bars, stop on the spot to dig. Code: `public/js/story.js` (CAMPAIGN list, `makeTreasure`, hounds, balloons, Punk City events).

## Menu and city identities
Title screen: SOLO PLAY, MENU, CREATE ROOM, JOIN ROOM. MENU has CAR, MODE and CITIES tabs (`public/js/menu.js`). Each non-hub city has a `theme` in `OW.CITIES` (tag, vibe, threat, fog, reach) used by `public/js/city_themes.js`, the guide and the world builder:
Fog City (the Rift), Stone City (gang ambush), Raven City (cursed storm), Titan City (wrath of the titans).

## Open world (v2)

The game is now an open world (±2600 units): Punk City in the centre plus four cities (**Fog City** harbour, **Stone City** downtown, **Raven City** industrial, **Titan City**), mountains with snow caps, forests (~3000 trees), a river, a bay and an ocean. Expressways link everything, with 3 bridges (Bay Bridge suspension, Riverside truss, Gorge arch), 2 mountain tunnels (Raven City, Eagle Hill), roadside outposts (fuel + diner) and 6 stunt jumps.

* `public/js/openworld.js` – pure data/maths (terrain height, roads, routing, tracks, ad slots). Shared by client, server and tests.
* `public/js/openworld_build.js` – Three.js builders (chunked terrain, road ribbons, bridges, tunnels, cities, map layer).
* `public/js/openworld_play.js` – mission actors (foes, pickups), stunt jumps, fuel stops, Pay'n'Spray.
* Off-road is slower (grass/sand/rock), water puts you back on the nearest road, fuel burns at half rate. **R** returns you to the nearest road, the tow truck takes you to the nearest fuel stop.

## Selling ads (billboards)

Every billboard is an *ad slot* with a stable id (e.g. `PC-HIG-007`) and a zone (`downtown`, `highway`, `forest`, `mountain`, `tunnel`, `bridge`, `port`, `chrome`, `iron`, `sunset`). There are ~120 slots: rooftops and facades in every city, highway/forest/mountain billboards, tunnel portal boards, bridge gantries. Unsold slots show **YOUR AD HERE**.

To book a sponsor edit `public/ads.json` (no rebuild; players get it on the next page load):

```json
{
  "contact": "ads@yourgame.example",
  "zones": { "highway": { "text": "NITRO COLA", "sub": "TASTE THE SPEED", "bg": "#c0392b", "fg": "#ffffff" } },
  "slots": { "PC-DOW-001": { "image": "ads/acme-banner.png", "sponsor": "ACME" } }
}
```
A slot entry beats a zone entry, which beats `default`. Put images under `public/ads/`. `Ads.slots.map(s => s.slot.id)` in the browser console lists all slot ids.

**Reporting.** The client batches seconds-in-view and view counts per slot and POSTs them to `/api/ads/impressions` every 30 s (payload is validated and rate-limited). Set the environment variable `ADS_ADMIN_KEY` (min. 8 chars) and read totals per slot / sponsor / zone from `GET /api/ads/report?key=<ADS_ADMIN_KEY>`. Stats are written to `data/ads-stats.json` (override with `ADS_STATS_FILE`); on hosts with an ephemeral disk (e.g. Render free tier) mount a disk or export the report regularly.
