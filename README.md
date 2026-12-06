# makefun-viral-ai-one-line-jokes

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/edygunawan1994-afk/makefun-viral-ai-one-line-jokes/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/edygunawan1994-afk/makefun-viral-ai-one-line-jokes/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

## Aurelia Drift — a space exploration game

Chart nine original worlds, recover three relic shards, and bring the ship
home to Haven Spire. Fly with thrust and real drift, set a course with the
mouse, hold **E** to scan a planet until the ring answers, then press **F**
to land and drive the rover across its surface to glowing sites. Haul alloy,
volatiles and survey data back to the station to refuel, repair and buy five
stacking upgrades — while asteroid belts, solar storms and gravity wells
make every route a decision. Fuel and hull are finite: run either dry and
the expedition is lost. A discovery log and sector chart track everything
you find, and all art and sound are generated in code (canvas + WebAudio),
so the game runs fully offline with no assets to load.

### Controls

- **WASD / arrows** thrust · **Shift** boost · **Space** brake
- **Mouse click** set a course · **E** (hold) scan · **F** land / dock / launch
- On the surface, **WASD** drives the rover to the glowing sites
- **C** star chart · **H** help · **P** pause · **M** mute · **R** new expedition

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Hand-in (Node 22, standard library only):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library in `vendor/`.
