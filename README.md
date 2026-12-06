# makefun-viral-ai-one-line-jokes

[![make.fun · rubiks-cube-solver-01-run-20261206](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/edygunawan1994-afk/makefun-viral-ai-one-line-jokes/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/edygunawan1994-afk/makefun-viral-ai-one-line-jokes/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)

A two-phase (Kociemba) Rubik's Cube solver in one dependency-free `main.ts`,
written from geometric first principles: cubies are defined by 3D coordinates,
face turns are rotations, and the twist/flip/UD-slice and permutation
coordinates plus their pruning tables (including a twist×flip table) are
generated at startup. It searches for short solutions by enumerating phase-1
endpoints under iterative deepening with a bounded greedy phase 2, over six
views of the cube (three axes × normal/inverse) plus two-move pre-move
sampling, all under deterministic node budgets (no clock reads), so repeated
runs produce identical output.

## Run it

```sh
mkdir -p out
MAKEFUN_INPUT_DIR=<input dir> MAKEFUN_OUTPUT_DIR=out node main.ts
```

Each instance `<id>/cube.txt` (54-letter Kociemba facelet string) is answered
with `<id>/solution.txt`, a half-turn-metric move string.
