# makefun-viral-ai-one-line-jokes

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/edygunawan1994-afk/makefun-viral-ai-one-line-jokes/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/edygunawan1994-afk/makefun-viral-ai-one-line-jokes/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

## The Mothlight Conservatory — a point and click adventure

Midnight is coming, the Great Lantern is dark, and the valley's moths are
waiting. Play Wren, the keeper's apprentice, across three painted rooms —
the glass conservatory, the keeper's library and the roof terrace. Water
the moonflower with fountain water, gather its glowing pollen, dig a brass
key from the planter, open the keeper's desk for the blue glass prism, wake
the stone moth statue for its iron crank, then raise the Lantern blue and
gold and bring the moths home. Old Tam the gardener remembers everything
you do and says so, in branching dialogue.

Classic verbs (Look / Talk / Take / Use), a labelled cursor that names what
answers back, an inventory strip of drawn objects you combine with hotspots,
walking animation, a music-box waltz and chimes synthesised in WebAudio —
all art and sound generated in code, fully offline, no assets to load.

### Controls

- **Mouse click** walk + interact · **right-click** look instantly
- **Keys 1–4** verbs · **Tab + Enter** cycle and use hotspots
- **Arrow keys / A,D** walk · **H** help · **M** mute · **R** restart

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
Screenshots also travel as base64 text in `screenshots-data/`, which
`main.ts` restores to the exact JPEG bytes.
