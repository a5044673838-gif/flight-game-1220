# flight-game-1220
[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/a5044673838-gif/flight-game-1220/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/a5044673838-gif/flight-game-1220/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Aurora Survey** is an original polar seaplane flight game. At aurora-lit
dawn you pilot a teal-and-white survey floatplane over fjords, glaciers, pine
islands, a lighthouse and a coastal town, flying glowing survey rings in
order to chart the coast. Spiral thermal updrafts lift you and recharge your
battery, crosswind and gusts push you off line, and wind turbines, bird
flocks and iceberg masts punish careless flying. Manage fuel, battery and
hull, mind the stall, then splash down slow and low on the lit water strip.

## How to play

Pick a mission on the title screen (keys 1/2/3 or click), then press Enter.
Fly through each numbered ring in order — the HUD shows the next ring's
bearing and range, plus altitude, speed, heading, vertical speed, fuel,
hull and battery on lit gauges. Centred ring passes score more. Riding a
thermal column scores, restores battery and sips fuel back. After the last
ring, land on the lit water strip below 132 kt with wings near level.
You lose if the hull reaches zero, the timer runs out, or you settle onto
the water out of fuel.

## Controls

| Input | Action |
| --- | --- |
| Left / Right or A / D | Bank and turn |
| Up / Down or W / S | Climb / descend |
| Mouse position | Steer toward the pointer side |
| Shift / Ctrl | Throttle up / down |
| Space | Battery boost |
| P | Pause |
| H | Help |
| M | Mute |
| R | Restart mission |
| Esc | Mission select |

## Missions

1. **Dawn Chart** — 6 wide rings, light wind, generous fuel.
2. **Glacier Line** — 9 tighter rings past the glacier front, real crosswind.
3. **Aurora Run** — 12 small rings in gusting polar night, thin fuel.

## Run it

Play locally (Node 22, no dependencies, no network):

```sh
node serve.ts
# then open http://localhost:8080
```

Build the hand-in output (`game/`, `screenshots/`, `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Deterministic screenshot scenes: `?shot=flight`, `?shot=title`,
`?shot=thermal`, `?shot=landing` (see `shots.json`).

## Screenshots

- `screenshots/1-flight.jpg` — chase view, next survey ring ahead, full HUD.
- `screenshots/2-title.jpg` — title and mission select over the fjord.
- `screenshots/3-thermal.jpg` — banking through a thermal column.
- `screenshots/4-landing.jpg` — final approach to the lit water strip.

## Layout

- `game/index.html`, `game/style.css` — page shell and styling.
- `game/src/world.js` — seeded coast, missions, rings, thermals, hazards.
- `game/src/flight.js` — flight model: throttle, bank, stall, wind, damage.
- `game/src/render.js` — aurora sky, terrain, seaplane, rings, instruments.
- `game/src/audio.js` — generated WebAudio engine and effects.
- `game/src/main.js` — game loop, input, rules, screenshot scenes.
- `main.ts` — copies `game/` and `screenshots/` out, writes `dossier.json`.
- `serve.ts` — tiny static server for local play.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see `LICENSE`.
