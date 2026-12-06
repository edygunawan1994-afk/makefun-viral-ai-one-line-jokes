# makefun-viral-ai-one-line-jokes

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/edygunawan1994-afk/makefun-viral-ai-one-line-jokes/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/edygunawan1994-afk/makefun-viral-ai-one-line-jokes/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

## Bloomword — plant the seed letter, grow the garden

A 90-second word game on a 6×6 letter garden. Click neighbouring tiles (or
type letters) to spell a word, press Enter to grow it — and the tiles you
used bloom and are replanted with fresh letters, so the board never drains
and no two minutes play the same. The twist is the **seed letter**: words
containing the glowing seed plant it, three plantings bloom a flower, gain
+10 seconds and level the garden up with a new seed. Golden tiles double a
word, fast words build a combo multiplier, long words earn time, and a
built-in hint search finds a hidden word when you are stuck. Every board is
seeded with real planted words, the 3,600-word dictionary ships in the game,
and all sound is synthesized with WebAudio — fully offline, no assets.

### Controls

- **Click / drag** neighbouring tiles, or **type letters** to spell
- **Enter** (or click the last tile) grow the word · **⌫** undo · **Esc** clear
- Buttons for **Hint**, **Shuffle**, **Pause** and a new garden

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
