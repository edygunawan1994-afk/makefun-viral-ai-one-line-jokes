# Strategy

Score is `final BTC * (1 - worst drawdown)`, trades cost 0.3% each and
must be at least 20% of total holdings. That scoring punishes variance
twice — a dip lowers final BTC and multiplies the whole result by
`(1 - drawdown)` — so this bot trades small and rarely instead of
chasing every 15-minute move.

## Rules

1. **Core position.** On the first ETH candle, buy 20% of holdings
   (the minimum size) in ETH, the least volatile of ETH/SOL/RAY quoted
   in BTC in the practice window. This guarantees a filled trade and
   gives some participation if alts outperform BTC, while a bad window
   can only hurt through one fifth of the portfolio.
2. **Conditional adds.** Every 4 hours, from step 96 to step 224, an
   asset not currently held is bought at 20% only if it is up more
   than 2.5% against BTC over the last 96 candles (24 hours) **and**
   ranks in the top 2 of the three assets by that return. Planned
   exposure never exceeds 80%.
3. **Exits.** Any position is sold in full (100%) when its close falls
   2% below the close at which the position was first seen held, or
   3% below its highest close since entry (trailing stop).
4. **Cooldown.** An asset stopped out is not re-entered for 48 steps
   (12 hours), and then only through the same conditional-add rule.
5. **Everything else is hold.** No new positions in the final 16
   hours; positions still open at the end are closed by the harness
   at the latest close, the same fee as selling.

The bot tracks its own cash, quantities and pending orders (an order
fills at the next candle's open, and is discarded if that candle is
missing), so its exposure estimate stays honest without any balance
feed. It is deterministic: no randomness, no clock, no network.

## Why these parameters

Parameters were chosen on the kit's practice window plus block-bootstrap
resamples of it (joint 15-minute returns across the three assets,
resampled in 3-hour blocks, under the practice drift, zero drift,
reversed drift, and 1.5x volatility), favouring the median score
across all scenarios over the practice score alone, to avoid fitting
one 72-hour window. In those tests:

- a candle-by-candle momentum bot (the kit baseline shape) scored
  about 0.62 on the practice window — fees and drawdown destroy it;
- holding a 60% basket scored best when alts rallied (about 1.033 on
  the practice window) but fell to about 0.89 median when the drift
  was reversed;
- this bot scored 1.007 on the practice window (final BTC 1.0136,
  worst drawdown 0.65%, 3 filled trades) and kept a median around
  0.98–1.01 across the resampled scenarios, the shallowest drawdown
  profile of the variants that still participate in a rally.
