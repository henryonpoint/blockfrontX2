# Blockfront X2

This independent [X2 copy](https://github.com/henryonpoint/blockfrontX2) keeps its saves and settings separate from Blockfront X. Use the same X2 build on all peers for matching equipment and terrain.

Run `npm ci` and `node tools/offline.mjs`, then open `out/Blockfront-X2.html` in a desktop browser with WebGL 2. This standalone build includes Three.js. Multiplayer still requires a connection.

Try creative mode in the Far East. Press **K**, zoom into Lumen Bay and select **Lantern Peak**. Press **V** in a vehicle to cycle the chase, cockpit and open views.

Blockfront X2 is ASHLAR, a photoreal voxel sandbox, crossed with Blockfront. You get one continent of areas from different eras, plus the Moon. You can build, fight, drive, fly, cheat and play online with friends. Everything runs from one HTML file, and the only library it loads is three.js.

## Areas

| Area | Era | What is there |
| --- | --- | --- |
| Heartlands | Frontier | Forests, rivers, mountains, caves, an airfield and a rocket launch site |
| Harbor City | Modern | Towers, streets, a park, a canal, a highway and a port. Rain at night |
| Iron Coast | 1944 | A landing beach, bunkers, trenches, hedgerows, a ruined town and an airstrip |
| The Atoll | 1943 | Islands, reefs, jungle, a runway, hangars and coastal guns |
| The Sun Dynasty | Ancient | A pyramid being built, temples, a quarry and a river port |
| Frostspire | Cold War | Snow peaks, a great dam, a cable car and a fortress |
| The Far East | Ancient and Modern | Kiyoshan markets, Lumen Bay and Lantern Peak |
| Selene Base | The Moon | Craters, domes, a mine, low gravity and the Earth in the sky |

To reach the Moon, fly the Skyward rocket up from the Heartlands launch site, or type `moon` in the cheat console.

## Modes

- **Sandbox survival** and **Sandbox creative**: you start with weapons and vehicles that fit the era of your area.
- **Conquest**: capture and hold flags, with tickets, AI squads and vehicles at each base.
- **Team Deathmatch**.
- **Build and Battle**: a timed build phase where each side fortifies its half, then Conquest through what you built.
- **Horde**: co-op waves of night creatures and enemy soldiers, with build breaks between waves.

## Controls

**On foot**

| Key | Action |
| --- | --- |
| W A S D | Move (one block steps are climbed automatically) |
| Space | Jump (about two blocks) |
| Shift | Sprint |
| C or Ctrl | Crouch |
| Mouse | Look |
| Left click | Fire, swing or mine |
| Right click | Aim down sights, or place a block |
| R | Reload |
| 1 to 9 or wheel | Hotbar |

**Menus**

| Key | Action |
| --- | --- |
| Backquote (the key left of 1) | Cheat console |
| B | Shop |
| Tab | Scoreboard in battles |
| Enter or T | Chat online |
| N | Skip the build phase or start the next horde wave |
| F3 | FPS, frame time, render scale and debug info |
| Esc | Pause and settings |

**Vehicles**

| Key | Action |
| --- | --- |
| E | Get in or out of the nearest vehicle |
| H | Vehicle menu (in creative or with cheats on); also hides the control hints while driving |
| V | Cycle chase view, cockpit view and open view |
| W S | Throttle and brake |
| A D | Steer |
| Arrow keys | Steer and pitch |
| Mouse | Aim; planes steer toward the aim point |
| Left click | Fire |
| Space and Shift | Climb and sink in helicopters |
| M | Switch planes between easy and realistic flying |
| L | Lights, and the light bar on the patrol interceptor |
| 1 to 9 | Switch seats |

## Cheats

Open the console with Backquote. It has toggles for god mode, endless ammo and endless money; weapon and vehicle lists from every era (so you can drop a jet into the Sun Dynasty); teleports to every area; and time, weather, speed, jump and gravity controls. You can also type commands:

`god`, `ammo`, `money [n]`, `give <weapon>`, `allweapons [all]`, `bots <n> [team]`, `battle [conquest|tdm]`, `endbattle`, `difficulty <easy|normal|hard|veteran>`, `bigboom`, `nuke`, `airstrike`, `army <n>`, `rift <n>`, `moon`, `tiny`, `giant`, `normal`

Online, the host decides whether cheats are allowed.

## Playing online

1. Press **Play online** on the title screen.
2. **Host** a game (pick the area, match type and whether cheats are allowed), or **join** with a 4 character code.
3. To invite someone, send a link ending in `?join=CODE`.

## Quick links

These skip the menus. Change `area` to `heartlands`, `harbor`, `ironcoast`, `atoll`, `dynasty`, `frostspire`, `fareast` or `moon`. Change `match` to `sandbox`, `conquest`, `tdm`, `buildbattle` or `horde`.

- Conquest on Iron Coast: `?play=survival&area=ironcoast&match=conquest`
- Creative in Harbor City: `?play=creative&area=harbor`
- Build and Battle in the Heartlands: `?play=survival&area=heartlands&match=buildbattle`
- The Moon: `?play=creative&area=moon`

## For developers

Read `CLAUDE.md` and `docs/TEAM.md`. Sources are in `src/`. Run `node build.mjs` to write `frontlines.html` and `index.html`. Publish by copying `index.html` to the `gh-pages` branch. `prompt.md` holds the full vision.


### X2 checks

Run these after building. Set `BROWSER` to the path of a Chromium executable for the browser checks. Look for any `SCRIPT ERROR` in the browser log.

```sh
node tools/tests/x2_terrain.mjs
node tools/play.mjs tools/tests/x2_models.mjs --w 640 --h 360
node tools/play.mjs tools/tests/x2_sync.mjs --w 640 --h 360
```
