# makefun-token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/edygunawan1994-afk/makefun-viral-ai-one-line-jokes/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/edygunawan1994-afk/makefun-viral-ai-one-line-jokes/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar: every pre-token protocol in the sealed DefiLlama snapshot, priced the way
the market already prices its live-token peers, ranked by implied value, risk-flagged, and given
a concrete farm plan.

## The model

Implied value is calibrated from the snapshot itself, not asserted:

```
implied = TVL × peer_multiple × momentum × maturity × breadth
```

- **Peer multiple** — median market-cap/TVL of live-token protocols in the same category,
  geometrically shrunk toward the global median by sample size (4 pseudo-peers), clamped to
  [0.02, 1.50]. One wild peer cannot price a whole category.
- **Momentum** — `1 + 0.30·tanh(change_7d / 30)`: bounded, so one hot week cannot fake size.
- **Maturity** — `0.55 + 0.45·(1 − exp(−age_days/540))`: young protocols are discounted smoothly.
- **Breadth** — `1 + min(0.16, 0.04·log2(chains))`.

Every row also carries a **farm priority** (0–100: log-scaled implied size, confidence and risk — where a farmer's next hour earns most), a **risk-adjusted value** (implied × confidence), its rank inside its category, and a 0–100 **confidence** score (peer sample, age, momentum calm, scale,
chain breadth), named **risk flags**, bear/base/bull scenarios from the peer quartiles, and a
six-step category-specific **farm plan** with capital, gas and time costs. Wrapped, staked,
bridged and exchange products are excluded — their token already exists. The $50M watchlist is
covered in full and treated as a floor, never a ceiling: smaller pre-token protocols are ranked
too and flagged Early.

Implied value is this entry's own claim about what a token would be worth *if* issued; it does
not predict whether or when a token is issued, and it is not financial advice.

## Run it

Node 22, standard library only, no install:

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts --input /path/to/snapshot.json
# then open out/dashboard/index.html
```

In the grader's container it reads `/input/snapshot.json` and writes `/output/board.json`,
`/output/data.js`, `dashboard/`, `screenshots/` and `/output/dossier.json` (via the vendored
`vendor/makefun-board.ts`, copied unchanged from the kit).

The dashboard is a static page with no network access: a ranked board with search, category,
chain, tier and risk filters, five sort orders, a watchlist toggle, and a detail view per
protocol (`#/p/<slug>`) showing the scenario range, factor breakdown, rationale, risk flags,
live peers and the farm plan. Filter state can be seeded from the URL
(e.g. `?category=RWA&sort=value`).

## Layout

- `main.ts` — runner: snapshot in, board + dashboard + dossier out
- `lib/model.ts` — peer calibration, scoring, confidence, farm plans
- `dashboard/` — `index.html`, `app.css`, `app.js` (no network, no framework)
- `screenshots/` — board, detail and filtered views, rendered from the real dashboard
- `vendor/makefun-board.ts` — make.fun's dossier library, unchanged

## License

MIT — see `LICENSE`.
