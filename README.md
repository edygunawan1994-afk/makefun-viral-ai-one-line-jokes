# makefun-viral-ai-one-line-jokes

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/edygunawan1994-afk/makefun-viral-ai-one-line-jokes/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/edygunawan1994-afk/makefun-viral-ai-one-line-jokes/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

## Emerald Derby — Kite Rovers v Ember United

A complete seven-a-side soccer game under floodlights, played from static
files with no network request. Shape the move rather than chase the ball:
pass into lanes with the mouse aim, press and tackle to win it back, watch
your stamina before you sprint, and hold the shot to lift it past a keeper
who tracks the ball and dives. Teammates push up and offer lanes, Ember
press in pairs, and the crowd in both stands bounces harder as the danger
grows — then confetti falls when the net ripples. Corners, goal kicks,
throw-ins, free kicks, shots off the post, a scoreboard, a 90-minute clock
and a full-time result are all in. Three difficulties, three match lengths,
and every pixel and sound is generated in code (canvas + WebAudio), so the
game runs fully offline with no assets to load.

### Controls

- **WASD / arrows** move · **Shift** sprint (drains stamina)
- **Space / J / click** pass toward the mouse, or tackle when defending
- **Hold K / L** charge a shot, release to shoot at the mouse aim
- **Q** switch player · **P** pause · **M** mute · **R** restart
- Menu: **1/2/3** difficulty · **T** match length · **Enter** kick off

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Hand-in (Node 22, standard library only):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library in `vendor/`. On GitHub
the screenshots also travel as base64 text in `screenshots-data/`, which
`main.ts` decodes back to the exact image bytes.
