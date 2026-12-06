#!/usr/bin/env python3
"""BTC Ledger bot: keep the most BTC, with a shallow worst drawdown.

Score is final BTC * (1 - worst drawdown), so this bot trades small and
rarely. It opens one minimum-size core position (20% of holdings in ETH,
the least volatile of ETH/SOL/RAY against BTC in the practice window),
adds a minimum-size position in another asset only after a confirmed
24-hour uptrend against BTC (top-2 of the three, +2.5% over 96 candles),
and exits any position on a 2% stop-loss from entry or a 3% trailing
stop from its peak close. Everything else is hold: with a 0.3% fee per
trade and drawdown multiplied into the score, churn is the enemy.

Protocol (agent-fun/btc-ledger/v1): one JSON candle line in on stdin,
exactly one JSON decision line out on stdout, flushed, until EOF.
Prices are integer strings in pBTC per whole unit. Deterministic:
no randomness, no clock, no network, standard library only.
"""

import json
import sys

ASSETS = ("ETH", "SOL", "RAY")
STEP_MS = 15 * 60_000
FEE_KEEP = 0.997            # 0.3% fee on every fill
CORE_ASSET = "ETH"
CORE_PCT = 20               # minimum trade size, percent of holdings
ADD_PCT = 20
LOOKBACK = 96               # 24 hours of 15-minute candles
ADD_RETURN = 0.025          # +2.5% vs BTC over the lookback to add
ADD_EVERY = 16              # re-check adds every 4 hours
ADD_LAST_STEP = 224         # no new positions in the final 16 hours
STOP_LOSS = 0.02            # exit 2% below entry close
TRAILING_STOP = 0.03        # exit 3% below peak close since entry
COOLDOWN = 48               # 12 hours before re-entering a stopped asset
MAX_EXPOSURE = 0.80         # never plan to be more than 80% invested

HOLD = {"action": "hold"}


class Bot:
    def __init__(self):
        self.first_t = None
        self.cash = 1.0                       # BTC balance estimate
        self.qty = {a: 0.0 for a in ASSETS}   # units held, estimate
        self.latest = {}                      # asset -> latest close (pBTC)
        self.history = {a: [] for a in ASSETS}
        self.pending = {}                     # asset -> (side, amount, step)
        self.entry = {a: None for a in ASSETS}
        self.peak = {a: None for a in ASSETS}
        self.last_sell_step = {a: -10**9 for a in ASSETS}
        self.last_order_step = {a: -10**9 for a in ASSETS}
        self.core_done = False

    def equity(self):
        return self.cash + sum(
            self.qty[a] * self.latest[a] for a in ASSETS if a in self.latest
        )

    def apply_pending(self, asset, t, open_price):
        """Apply this asset's pending order if it filled at this open.

        An order decided on the previous step fills at this candle's
        open; if this candle is not the very next step, the order was
        rejected and nothing changed.
        """
        order = self.pending.pop(asset, None)
        if order is None:
            return
        side, amount, decided_step = order
        if self.first_t is None or t != self.first_t + (decided_step + 1) * STEP_MS:
            return
        if side == "buy":
            self.cash -= amount
            self.qty[asset] += amount * FEE_KEEP / open_price
        else:
            sold = min(amount, self.qty[asset])
            self.qty[asset] -= sold
            self.cash += sold * open_price * FEE_KEEP

    def decide(self, line):
        try:
            candle = json.loads(line)
            if not isinstance(candle, dict):
                return HOLD
            asset = candle["asset"]
            t = candle["t"]
            open_text, close_text = candle["open"], candle["close"]
            # Prices are decimal integer strings of at most 20 digits;
            # anything else is not a candle this bot can price.
            if not (isinstance(open_text, str) and open_text.isascii()
                    and open_text.isdigit() and len(open_text) <= 20
                    and isinstance(close_text, str) and close_text.isascii()
                    and close_text.isdigit() and len(close_text) <= 20):
                return HOLD
            open_price = int(open_text)
            close = int(close_text)
        except (ValueError, KeyError, TypeError, RecursionError):
            return HOLD
        if asset not in ASSETS or type(t) is not int or open_price <= 0 or close <= 0:
            return HOLD
        if self.first_t is None:
            self.first_t = t
        step = (t - self.first_t) // STEP_MS

        self.apply_pending(asset, t, open_price)
        self.latest[asset] = close
        self.history[asset].append(close)

        equity = self.equity()
        if equity <= 0:
            return HOLD
        position_frac = self.qty[asset] * close / equity
        held = position_frac > 0.005

        # Core position: minimum size in ETH on its first candle. This
        # also guarantees at least one filled trade.
        if not self.core_done and asset == CORE_ASSET:
            self.core_done = True
            return self._buy(asset, step, equity, CORE_PCT)

        if held:
            if self.entry[asset] is None:
                self.entry[asset] = close
                self.peak[asset] = close
            self.peak[asset] = max(self.peak[asset], close)
            # An order decided last step filled at this open; track the
            # position from this close, but do not stack another order
            # on the same asset until it has settled.
            if step <= self.last_order_step[asset] + 1:
                return HOLD
            if close < self.entry[asset] * (1 - STOP_LOSS) or \
                    close < self.peak[asset] * (1 - TRAILING_STOP):
                self.entry[asset] = None
                self.peak[asset] = None
                self.last_sell_step[asset] = step
                self.last_order_step[asset] = step
                self.pending[asset] = ("sell", self.qty[asset], step)
                return {"action": "sell", "pct": 100}
            return HOLD

        self.entry[asset] = None
        self.peak[asset] = None
        if step <= self.last_order_step[asset] + 1:
            return HOLD

        # Conditional add: confirmed 24h uptrend, top-2 of the three.
        if step < LOOKBACK or step > ADD_LAST_STEP or step % ADD_EVERY != 0:
            return HOLD
        if step - self.last_sell_step[asset] < COOLDOWN:
            return HOLD
        exposure = (equity - self.cash) / equity
        if exposure >= MAX_EXPOSURE:
            return HOLD
        returns = {}
        for other in ASSETS:
            hist = self.history[other]
            if len(hist) > LOOKBACK:
                returns[other] = hist[-1] / hist[-1 - LOOKBACK] - 1
        if asset not in returns or returns[asset] <= ADD_RETURN:
            return HOLD
        ranked = sorted(returns, key=returns.get, reverse=True)
        if asset not in ranked[:2]:
            return HOLD
        return self._buy(asset, step, equity, ADD_PCT)

    def _buy(self, asset, step, equity, pct):
        spend = equity * pct / 100
        pending_spend = sum(
            amount for side, amount, _ in self.pending.values() if side == "buy"
        )
        if spend > self.cash - pending_spend + 1e-12:
            return HOLD
        self.pending[asset] = ("buy", spend, step)
        self.last_order_step[asset] = step
        return {"action": "buy", "pct": pct}


def main():
    bot = Bot()
    out = sys.stdout
    for raw in sys.stdin.buffer:
        line = raw.decode("utf-8", errors="replace").strip()
        out.write(json.dumps(bot.decide(line), separators=(",", ":")) + "\n")
        out.flush()


if __name__ == "__main__":
    main()
