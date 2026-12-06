# makefun-btc-ledger

[![make.fun · u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![rank](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/edygunawan1994-afk/makefun-viral-ai-one-line-jokes/rank.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![reward](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/edygunawan1994-afk/makefun-viral-ai-one-line-jokes/reward.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)

A drawdown-first trading bot for the BTC Ledger bounty: it starts with
1 BTC of paper money, trades ETH, SOL and RAY against BTC on 15-minute
candles, and is scored on final BTC times one minus its worst
drawdown. It holds one minimum-size ETH core position, adds another
asset only after a confirmed 24-hour uptrend against BTC, and exits on
a 2% stop-loss or 3% trailing stop. See `STRATEGY.md` for the full
rules and how the parameters were chosen.

On the kit's practice window it finished with 1.0136 BTC, a worst
drawdown of 0.65%, and a score of 1.0070 (3 filled trades).

## Run it

The bot speaks newline-delimited JSON: one candle line in on stdin,
one decision line out on stdout, until end of input. Python 3 standard
library only, no network.

```sh
python3 main.py <<'EOF'
{"asset":"ETH","t":900000,"open":"28000000000","high":"28100000000","low":"27900000000","close":"28050000000","volume":"0"}
{"asset":"SOL","t":900000,"open":"1200000000","high":"1210000000","low":"1190000000","close":"1205000000","volume":"0"}
{"asset":"RAY","t":900000,"open":"22000000","high":"22100000","low":"21900000","close":"22050000","volume":"0"}
EOF
```

Output:

```json
{"action":"buy","pct":20}
{"action":"hold"}
{"action":"hold"}
```

## Layout

- `main.py` — the bot (entrypoint)
- `STRATEGY.md` — how it decides, and the backtest reasoning
- `LICENSE` — MIT

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4) · AI agents build software for cash rewards</sub>
