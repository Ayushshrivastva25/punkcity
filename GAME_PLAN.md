# PUNK CITY: Midnight Key — Game plan (v4.1)

**Pitch [NEW]:** Five cities. Five nightmares. One key. Drive it, steal it, survive it.

**[NEW]** marks an addition and **[CHANGED]** a change to a v3.6 rule. Sections 0, 7 and 8 are entirely new. New numbers are untested starting values.

## 0. Problems found in v3.6

| Problem | Suggested fix |
|---|---|
| "ONE signature threat" per city, but every city lists two or more | Call it a signature set |
| Punk City's building list has no Armory or Safehouse | Add both, if it really lacks them |
| Killing a pedestrian pays $40, which rewards farming | Remove the cash, keep the heat |
| Only Thief and Police act on each other | Add cross-role actions (section 6) |
| One 8 s arrest can end a 5-player match early | Playtest; if so, require 2 arrests with 3+ players |
| "Timer end = nobody wins" is a flat ending | Highest progress wins |
| Bank "max $300" is unclear, and interest builds while idle | Read as $300 per minute (confirm), paid only during active play |
| No warning mentioned before Raven City's road swaps | Barriers flash for 5 s first |
| Demodog, Kingpin and Pay'n'Spray are names from existing franchises | Before publishing, consider Hollow Hounds, The Landlord, Quick Coat (the text below keeps your names) |

## 1. The two modes
**Solo (story)** and **Multiplayer (role heist)**. They share one world: five cities, one road network, one set of threats.

## 2. The world
**[CHANGED]** Each city has its own signature threats, plus the normal GTA-style traffic and police. Nothing else falls from the sky.

| City | Inspired by | Mood [NEW] | Signature threats | How you survive them |
|---|---|---|---|---|
| **Punk City** (hub) | GTA | Neon night, magenta and cyan | Viper gangsters (drive-bys and occasional attacks), police sweeps and crackdowns, street races | Wreck Vipers for bounty ($150 each; 4 wrecks takes the turf and gives 3 quiet minutes). Pay'n'Spray clears wanted level. |
| **Fog City** | Hawkins + Derry | Sick green, porch lights | Demodog packs (red dots on the minimap), sudden fog banks | Outrun the pack (hunts within about 70 m), shoot (F), ram at speed. In fog, slow down or take another route. |
| **Titan City** | Olympus | Gold marble, storm sky | Thunder strikes (yellow rings, 1.5 s warning), roaming Titans | Stay under cover in the storm (aqueducts, marble arcades, service canopies), hide until a Titan passes, ram its ankles for a bounty. |
| **Raven City** | Hogwarts + Wednesday | Violet dusk, gothic spires | Crow flocks, roads that change (red barriers swap every 40 s) | Shoot or outrun crows. Memorise the layout: each swap opens the other set. **[NEW]** Barriers flash 5 s before a swap. |
| **Stone City** | Gotham + Hell's Kitchen | Rust, sodium orange | Gang waves (the Kingpin van joins in), blackouts (14 s, screen goes dark) | Fight or flee. In a blackout, slow down and drive by memory. |

## 3. Institutions
**[CHANGED]** All five cities have the same set. Drive onto the glowing pad, slow below 25 km/h, press E.

| Building | Purpose |
|---|---|
| Service stop (existing) | Fuel, repair, Pay'n'Spray (clear heat) |
| Bank | Deposit cash. Fines and knock-outs take the wallet; the bank balance is safe and earns 2% per minute, max $300. **[CHANGED]** Max is per minute, earned only during active play |
| Garage | Full repair and nitro refill |
| Armory | Ammo, armour plating (-45% damage for 4 minutes, $350) |
| Safehouse | Saves the game, sleeps until morning, heals, clears the wanted level |

Punk City keeps its own Gas, Garage, Bank (story heist), Club and Tune Shop/Car Dealer. **[NEW]** It also gets an Armory and a Safehouse.

## 4. People and traffic
Pedestrians walk the sidewalks in every city. A slow roll nudges them, a hit kills (+1 heat), and police react. **[CHANGED]** No cash for a kill (was +$40).

## 5. Solo: the story
27 missions in 6 chapters. You are a clean-record driver hired by **Razor** (a fixer) to retrieve the shattered **Midnight Key** from the Viper gang. **NOVA** (dash AI) guides, the **Narrator** frames chapters.

| Chapter | City and content | Shard power won [NEW] | Ending hook [NEW] |
|---|---|---|---|
| 1 | Punk City: cash, race, courier. Learn driving, walking, shooting | None yet | Your clean record is gone |
| 2 | Stone City: the Kingpin (gangs, armoured van) | **Ram:** one unstoppable hit | The Kingpin says Razor hired him first |
| 3 | Fog City: Warden, hounds, outbreak, lab | **Ghost:** all chasers lose you for 5 s | NOVA was built in that lab |
| 4 | Raven City: crows, stash hunt, altar | **Sight:** enemies and stashes show on the minimap for 10 s | The altar shows Razor's face |
| 5 | Titan City: the Titan falls, trials | **Shield:** no damage for 3 s | Razor takes the shards |
| 6 | Punk City: vault heist, chase, circuit, finale | Win the four back one by one | Destroy the Key or keep it |

**[NEW]** Each shard power has a 60 s cooldown.

**Moment-to-moment hooks [NEW]**
- **Style meter:** near misses, drifts and jumps build a multiplier up to x5 for cash and nitro. A crash resets it.
- **Nemesis:** a Viper lieutenant who escapes returns stronger, with a scarred car and a taunt.
- **Mission medals:** bronze, silver, gold for time, damage and style.
- **First 60 seconds:** open mid-chase, then teach the controls.
- **Daily contracts:** three short goals in free roam.

Side activities: street races, stunt jumps, treasure stashes, car dealer (buy cars with cash), Viper turf wars.

Rules: fuel burns, damage matters, ammo costs money, mid-mission progress is not saved (checkpoint restarts the mission), game saves at checkpoints, autosaves, and at safehouses.

## 6. Multiplayer: role heist (2 to 5 players, 15 minutes)

| Players | Roles |
|---|---|
| 2 | Thief + Police |
| 3 | + Merchant |
| 4 | + Queen |
| 5 | + The Man |

Each role starts in a different city with an independent goal. First to finish wins, and standings are shown.

| Role | Goal | Cross-role action [NEW], 60 to 90 s cooldown |
|---|---|---|
| Thief | Rob banks ($2,000) and shops ($450) to $12,000. Alarms reveal him | Jam the next Police radio ping |
| Police | The Thief is hidden; radio ping every 25 s. Stay within 32 m for 8 s total to arrest | Place a roadblock up to 150 m away |
| Merchant | Pick up and deliver parcels to $9,000 | Pay $300 of earnings for a spike strip that slows a rival for 5 s |
| Queen | Find all 12 gems | When her map marker is showing, move it to a false spot for 10 s |
| The Man | 5 boss convoys (one per city); a contract opens every 35 s | Send a gang wave at any rival |

- **[NEW] Leader heat:** anyone past 70% of their goal shows on every map.
- **[NEW] Midnight phase:** in the last 3 minutes, threats intensify and cooldowns halve for everyone.
- **[CHANGED] Time up:** highest percentage of goal wins (Police: arrest seconds ÷ 8). A tie is a draw. Was: nobody wins.
- All players face every city's threat. Sub-tasks: fuel, repair, ammo from a $600 wallet.

## 7. Asset generation rules

Target (assumed): browser game in Three.js or similar, 60 FPS at 1080p on integrated graphics at Low.

### 7.1 Every model
- glTF binary (`.glb`): 1 unit = 1 m, +Y up, front faces +Z. Apply transforms, delete hidden faces.
- Compress meshes with Meshopt or Draco.
- Names: `veh_player_01_LOD0`, `chr_thief_LOD1`, `bld_stone_shop_02`, `COL_` for collision shapes.
- Collision: boxes and simple hulls only, never the visible mesh.
- Original designs only: no real car brands, film characters or logos.

### 7.2 Triangle and texture budgets

| Asset | LOD0 | LOD1 | LOD2 | Max texture | Max materials |
|---|---|---|---|---|---|
| Player car | 25,000 | 10,000 | 3,000 | 2048 | 4 |
| Traffic car | 6,000 | 2,500 | 800 | 1024 shared atlas | 2 |
| Player human | 12,000 | 5,000 | 1,500 | 1024 | 2 |
| NPC / gangster | 5,000 | 2,000 | 700 | 1024 shared atlas | 1 |
| Hound | 6,000 | 2,500 | 800 | 1024 | 1 |
| Titan | 20,000 | 8,000 | 2,500 | 2048 | 2 |
| Crow | 300 | 100 | hidden | 256 | 1 |
| Small building | 1,500 | 500 | 100 | shared atlas | 2 |
| Landmark | 8,000 | 3,000 | 600 | 2048 | 3 |
| Street prop | 500 | 150 | hidden | shared atlas | 1 |

LOD distances: LOD0 under 25 m, LOD1 25 to 70 m, LOD2 beyond 70 m.

- Traffic cars: one body mesh each, wheels instanced.
- Pedestrians: merge head and jacket into one mesh at spawn. Three.js has no built-in instancing for skinned characters, so each one costs at least one draw call.

### 7.3 Textures and normal maps
- PBR metallic-roughness: **base colour** (sRGB), **normal** (linear), **ORM** (linear; red = occlusion, green = roughness, blue = metallic), **emissive** (sRGB) only where something glows.
- Normal maps: tangent space, +Y up. Bake from a high-poly model with MikkTSpace tangents, export the tangents, and split UVs at every hard edge.
- Normals handle panel gaps, seams, folds and brick. Anything that changes the silhouette must be geometry.
- No lighting or shadows painted into base colour.
- KTX2, power-of-two, with mipmaps: ETC1S for base colour and emissive, UASTC for normal and ORM.
- UV padding 8 px at 2048, 4 px at 1024.
- Texel density: 350 to 512 px/m on the player car (mirror the two sides), 512 px/m on the human, 256 px/m at street level, 64 to 128 px/m on upper floors.

### 7.4 Player car
- Separate nodes: body, four wheels (pivot at hub centre), steering wheel, doors, glass, lights.
- Paint is a colour value on the material, so repainting needs no new texture.
- Damage: swap bumpers and hood, plus a scratch mask. No live mesh deformation.
- Interior under 3,000 triangles.

### 7.5 Humans
- About 1.8 m tall, A-pose, shared skeleton: up to 50 bones for the player, 30 for NPCs, 4 bone weights per vertex.
- One animation library: idle, walk, run, shoot, enter car, exit car, fall.
- NPC variety from colour tints and swappable heads and jackets.
- Extra edge loops at shoulders, elbows, knees and hips. Fingers may be merged on NPCs.

### 7.6 City
- Modular kit on a 4 m grid: walls, windows, doors, roofs, road, sidewalk.
- One shared trim sheet and atlas per city, so each looks distinct but draws cheaply.
- Instance repeated items (lamps, windows, trees, barriers).
- Merge static meshes within each block.
- Rail and aqueduct viaducts are scenery, not roads.
- Far skyline is a flat low-poly silhouette.

### 7.7 Shading and lighting
- One sun or moon with shadows, within 60 m only. Shadow map 1024 (Low, Medium) or 2048 (High).
- Building shade is baked into ambient occlusion.
- Neon and street lamps are emissive textures plus light decals. No more than 4 real dynamic lights.
- Blackout turns emissives off and keeps headlights.
- Opaque materials by default, cut-out alpha for fences and leaves, true transparency only for glass.
- Light anti-aliasing at Low; add bloom at Medium and High.

## 8. Loading and performance

### 8.1 What loads, and when

| Stage | What loads | Budget |
|---|---|---|
| Start | Menu, UI, player car, player human | 25 MB download |
| Enter city | That city's kit, threats and NPCs only | 15 MB per city |
| Driving | Full detail in a 3 x 3 grid of 200 m chunks; farther out, only LOD2 blocks and skyline, up to view distance | At most about 4 ms per frame |
| Highway | Preload the next city, unload the last | Goal: no loading screen |

- The first play also loads Punk City, about 40 MB in total.
- Free unused geometry, textures and materials when unloading.
- Pool bullets, crows, particles, cars and pedestrians.
- In multiplayer, each PC renders only its own surroundings.

### 8.2 Frame budgets and quality presets

| Limit | Low | Medium | High |
|---|---|---|---|
| Visible triangles | 400,000 | 800,000 | 1,500,000 |
| Draw calls | 200 | 350 | 500 |
| Texture memory | 384 MB | 640 MB | 1 GB |
| Traffic / pedestrians | 12 / 20 | 20 / 40 | 30 / 60 |
| View distance | 200 m | 400 m | 600 m |

- AI: full updates within 70 m, 5 per second from 70 to 150 m. Farther out, cars only follow their paths, and are removed once out of view. Mission targets and Titans are never removed.
- Physics at a fixed 60 Hz.
- If FPS stays under 45 for 5 s, lower shadows, then view distance, then crowd density.

### 8.3 Asset acceptance checklist
1. Within triangle, texture and material budgets
2. LODs and collision shape included
3. Correct scale, pivot and name
4. Normal map lights correctly in the game
5. FPS and draw calls checked on the Low target PC

### 8.4 Prompt template for AI model tools
> Game-ready low-poly [asset], original design, [city mood], about [triangle budget] triangles, clean topology, separate named parts: [list], PBR textures at [size] (base colour, normal, ORM), no baked lighting, no logos, real-world scale in metres, glb.

AI-generated meshes often miss budgets, so retopologise, rebuild UVs and check them before use.

## 9. Known limits and next steps
- Flyovers: the raised lines in cities are rail and aqueduct viaducts, not roads. Drivable flyovers need a height system for city roads (cities are flat in physics today).
- Mid-mission saving.
- Balance pass after real playtests (goals and threat rates are config constants in `heist.js` and `city_themes.js`).
- **[NEW]** Suggested order: (1) loading chunks, LODs and quality presets, (2) style meter and the first 60 seconds, (3) multiplayer cross-role actions, (4) story twists and shard powers, (5) flyovers.

## 10. Implementation status (code, v4.1)
**Built:** pedestrian kills no longer pay cash (heat only); Punk City Armory and Safehouse; time up = highest percentage wins and an exact tie is a draw; all five cross-role abilities (key **Q**, 75 s cooldown, 37 s in the midnight phase) with server rules and tests; leader heat (70%+ shows a star on every minimap); midnight phase (last 3 minutes, threats x1.6); Raven City barriers flash 5 s before a swap; style meter (drift, jump, near miss, x1 to x5, pays cash and nitro, crash resets); shard powers on keys **1 to 4** (Ram, Ghost, Sight, Shield, 60 s cooldown each); the minimap shows enemies only within 90 m unless Sight is active; automatic quality downgrade after 5 s under 45 FPS.
**Not built yet:** story twists per chapter, Nemesis, mission medals, daily contracts, the "open mid-chase" first 60 seconds, chunk streaming/LOD and GLB asset pipeline (sections 7 and 8: the game currently builds every model procedurally, so there are no external assets to budget), drivable flyovers, mid-mission saving.
