// Token Launch Radar — model.
//
// Question answered: if a pre-token protocol issued a token and the market valued it the way it
// already values live-token peers in the same snapshot, what would that token be worth, how much
// should a reader trust the number, and what exactly should they do to farm it?
//
// Implied value is calibrated from the snapshot itself, not asserted:
//   peer_multiple  median mcap/TVL of live-token protocols in the same category, shrunk toward
//                  the global median by sample size (a category with one wild peer cannot
//                  dominate), clamped to [0.02, 1.50]
//   momentum       1 + 0.30 * tanh(change_7d / 30)        bounded, so one hot week cannot fake size
//   maturity       0.55 + 0.45 * (1 - exp(-age_days/540))  young protocols are discounted, smoothly
//   breadth        1 + min(0.16, 0.04 * log2(chains))     multi-chain distribution is worth a little
//   implied        TVL * peer_multiple * momentum * maturity * breadth
//
// Every row also carries a 0-100 confidence score (peer sample, age, data completeness, momentum
// stability, scale), a risk label with named flags, bear/base/bull scenarios from the peer
// quartiles, and a category-specific farm plan. No protocol name is ever special-cased.

export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

export interface PeerStats {
  category: string;
  peers: number;
  median: number;
  p25: number;
  p75: number;
  multiple: number; // shrunk + clamped value actually used
  examples: { name: string; symbol: string | null; ratio: number }[];
}

export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  on_watchlist: boolean;
  age_days: number | null;
  implied_value_usd: number;
  scenario_usd: { bear: number; base: number; bull: number };
  confidence: number;
  farm_priority: number;
  risk_adjusted_value_usd: number;
  category_rank: number;
  risk: 'Low' | 'Medium' | 'High';
  risk_flags: string[];
  tier: 'Prime' | 'Strong' | 'Watch' | 'Early';
  rationale: string[];
  model: {
    peer_multiple: number;
    peer_count: number;
    momentum_multiplier: number;
    maturity_multiplier: number;
    breadth_multiplier: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model_version: string;
  scanned: number;
  live_peers: number;
  global_multiple: number;
  watchlist_size: number;
  watchlist_covered: number;
  total_risk_adjusted_usd: number;
  board_size: number;
  total_implied_usd: number;
  categories: { name: string; count: number }[];
  chains: { name: string; count: number }[];
  peer_table: PeerStats[];
  rows: BoardRow[];
}

export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

export const MODEL_VERSION = 'radar-3 farm-priority';
const DAY_MS = 86_400_000;
const SHRINK_K = 4; // pseudo-peers of global median blended into every category
const MULT_MIN = 0.02;
const MULT_MAX = 1.5;

const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));
const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (pos - lo);
}

/** Live-token peers: a traded token with both a market cap and TVL to divide by. */
function isLivePeer(p: SnapshotProtocol): boolean {
  return p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0 && p.category !== 'CEX';
}

export function peerCalibration(snapshot: Snapshot): { global: PeerStats; byCategory: Map<string, PeerStats> } {
  const peers = snapshot.protocols.filter(isLivePeer);
  const ratios = peers.map((p) => p.mcap_usd! / p.tvl_usd).sort((a, b) => a - b);
  const globalMedian = quantile(ratios, 0.5) || 0.2;
  const global: PeerStats = {
    category: 'All live-token peers',
    peers: peers.length,
    median: round4(globalMedian),
    p25: round4(quantile(ratios, 0.25)),
    p75: round4(quantile(ratios, 0.75)),
    multiple: round4(clamp(globalMedian, MULT_MIN, MULT_MAX)),
    examples: [],
  };
  const grouped = new Map<string, SnapshotProtocol[]>();
  for (const p of peers) {
    const key = p.category ?? 'Uncategorised';
    const list = grouped.get(key) ?? [];
    list.push(p);
    grouped.set(key, list);
  }
  const byCategory = new Map<string, PeerStats>();
  for (const [category, list] of grouped) {
    const rs = list.map((p) => p.mcap_usd! / p.tvl_usd).sort((a, b) => a - b);
    const median = quantile(rs, 0.5);
    // Geometric shrinkage: n real peers vs SHRINK_K pseudo-peers at the global median.
    const shrunk = Math.exp((list.length * Math.log(Math.max(median, 1e-6)) + SHRINK_K * Math.log(globalMedian)) / (list.length + SHRINK_K));
    byCategory.set(category, {
      category,
      peers: list.length,
      median: round4(median),
      p25: round4(quantile(rs, 0.25)),
      p75: round4(quantile(rs, 0.75)),
      multiple: round4(clamp(shrunk, MULT_MIN, MULT_MAX)),
      examples: [...list]
        .sort((a, b) => b.mcap_usd! - a.mcap_usd!)
        .slice(0, 4)
        .map((p) => ({ name: p.name, symbol: p.symbol, ratio: round4(p.mcap_usd! / p.tvl_usd) })),
    });
  }
  return { global, byCategory };
}

const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
const PRODUCT_WORD = /\b(wrapped|staked|staking)\b/i;
const EXCHANGE_PREFIX = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/;
const PRODUCT_CATEGORIES = new Set(['CEX', 'Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC']);

export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Rankable = genuinely pre-token, not a wrapped/staked/bridged product of a token that trades. */
export function isRankable(p: SnapshotProtocol): boolean {
  return (
    isPreToken(p) &&
    !PRODUCT_CATEGORIES.has(p.category ?? '') &&
    !VERSIONED.test(p.name) &&
    !PRODUCT_WORD.test(p.name) &&
    !EXCHANGE_PREFIX.test(p.name)
  );
}

interface Scored {
  implied: number;
  bear: number;
  bull: number;
  confidence: number;
  farm_priority: number;
  risk_adjusted_value_usd: number;
  category_rank: number;
  risk: BoardRow['risk'];
  flags: string[];
  rationale: string[];
  peer: PeerStats;
  momentum: number;
  maturity: number;
  breadth: number;
  age: number | null;
}

const money = (n: number): string =>
  n >= 1e9 ? `$${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(0)}K` : `$${Math.round(n)}`;

function score(p: SnapshotProtocol, snapshot: Snapshot, global: PeerStats, byCategory: Map<string, PeerStats>): Scored {
  const peer = byCategory.get(p.category ?? 'Uncategorised') ?? global;
  const age = ageDays(snapshot.as_of, p.listed_at);
  const momentum = 1 + 0.3 * Math.tanh((p.change_7d ?? 0) / 30);
  const maturity = 0.55 + 0.45 * (1 - Math.exp(-(age ?? 365) / 540));
  const breadth = 1 + Math.min(0.16, 0.04 * Math.log2(Math.max(1, p.chains.length)));
  const shape = momentum * maturity * breadth;
  const implied = Math.max(1, Math.round(p.tvl_usd * peer.multiple * shape));
  // Scenarios blend the category quartiles with the global quartiles by the same sample weight,
  // so a one-peer category gets a honestly wide range instead of bear = base = bull.
  const blendQ = (catQ: number, globalQ: number): number =>
    clamp(Math.exp((peer.peers * Math.log(Math.max(catQ, 1e-6)) + SHRINK_K * Math.log(Math.max(globalQ, 1e-6))) / (peer.peers + SHRINK_K)), MULT_MIN, MULT_MAX);
  const bear = Math.min(implied, Math.max(1, Math.round(p.tvl_usd * blendQ(peer.p25, global.p25) * shape)));
  const bull = Math.max(implied, Math.round(p.tvl_usd * blendQ(peer.p75, global.p75) * shape));

  // Confidence: can a reader trust this number? Five auditable ingredients, 0-100.
  let confidence = 0;
  confidence += Math.min(30, peer.peers * 4); // peer sample behind the multiple
  confidence += age === null ? 6 : Math.min(25, (age / 730) * 25); // track record
  confidence += p.change_7d === null ? 0 : Math.max(0, 15 - Math.abs(p.change_7d) / 4); // calm momentum
  confidence += Math.min(15, Math.max(0, (Math.log10(Math.max(p.tvl_usd, 1)) - 6.7) * 7.5)); // scale
  confidence += Math.min(15, p.chains.length * 3); // distribution breadth
  confidence = Math.round(clamp(confidence, 1, 99));

  const flags: string[] = [];
  if (age === null) flags.push('No listing date in the snapshot — age is assumed, not known.');
  else if (age < 180) flags.push(`Only ${age} days tracked — a short record for a token claim.`);
  if (peer.peers < 3) flags.push(`Thin peer set: ${peer.peers} live ${p.category ?? 'uncategorised'} peer(s) price the multiple.`);
  if (p.change_7d !== null && p.change_7d < -10) flags.push(`TVL fell ${Math.abs(p.change_7d).toFixed(1)}% in 7 days — capital is leaving.`);
  if (p.change_7d !== null && p.change_7d > 40) flags.push(`TVL jumped ${p.change_7d.toFixed(0)}% in 7 days — possibly rented, mercenary capital.`);
  if (p.chains.length <= 1) flags.push('Single-chain: one chain outage or incentive end hits the whole position.');
  if (p.tvl_usd < snapshot.floor_usd) flags.push('Below the $50M watchlist floor — early, and easier to move or abandon.');
  const risk: BoardRow['risk'] = confidence >= 68 && flags.length <= 1 ? 'Low' : confidence >= 45 ? 'Medium' : 'High';

  const rationale: string[] = [
    `${money(p.tvl_usd)} TVL × ${peer.multiple.toFixed(2)} peer multiple (${peer.peers} live ${p.category ?? 'uncategorised'} peers, median ${peer.median.toFixed(2)}× mcap/TVL, shrunk to the global ${global.median.toFixed(2)}×).`,
    p.change_7d === null
      ? 'No 7-day TVL change reported, so momentum is neutral (×1.00) and confidence is docked.'
      : `7-day TVL ${p.change_7d >= 0 ? '+' : ''}${p.change_7d.toFixed(1)}% → momentum ×${momentum.toFixed(2)} (bounded, so one week cannot fake size).`,
    `${age === null ? 'Unknown age (365d assumed)' : `${age} days tracked`} → maturity ×${maturity.toFixed(2)}; ${p.chains.length} chain${p.chains.length === 1 ? '' : 's'} → breadth ×${breadth.toFixed(2)}.`,
  ];
  return { implied, bear, bull, confidence, risk, flags, rationale, peer, momentum, maturity, breadth, age };
}

// ---------------------------------------------------------------- farm plans

/** Cheapest sensible chain the protocol already runs on, for gas. */
const CHEAP_CHAINS = ['Base', 'Arbitrum', 'Optimism', 'Polygon', 'Avalanche', 'Binance', 'Solana', 'Hyperliquid L1', 'Monad', 'Ethereum'];
function farmChain(p: SnapshotProtocol): string {
  for (const c of CHEAP_CHAINS) if (p.chains.includes(c)) return c;
  return p.chains[0] ?? 'its main chain';
}

function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 1e9) return 250;
  if (p.tvl_usd >= 2.5e8) return 150;
  if (p.tvl_usd >= 5e7) return 100;
  return 50;
}

function coreAction(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const n = p.name;
  if (c.includes('curator') || c.includes('allocator')) return `Deposit $${capital} of USDC into a ${n} vault on ${chain}; vault shares are the position a future points snapshot can see, so keep them in the farming wallet.`;
  if (c.includes('rwa')) return `Mint $${capital} of ${n}'s yield-bearing asset on ${chain} and hold it in the farming wallet; do not wrap or bridge it away, the held balance is the signal.`;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral') || c.includes('stable')) return `Supply $${capital} of USDC to ${n} on ${chain}, then borrow a small amount against it and repay — two-sided usage is what lending snapshots usually reward.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged')) return `Provide $${capital} of liquidity to ${n}'s deepest stable pool on ${chain} and leave the LP position open; stable pairs avoid impermanent loss while you wait.`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis')) return `Deposit $${capital} of USDC as margin on ${n} (${chain}) and run one small delta-neutral hedge; volume plus open interest is the usual qualifying pair, keep leverage at 1-2x.`;
  if (c.includes('restak') || c.includes('staking')) return `Stake $${capital} of the staking asset through ${n} on ${chain} and keep the receipt token unstaked-from-anything-else in the farming wallet.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover through ${n} on ${chain} and keep the policy active for its full term; an expired policy usually drops out of snapshots.`;
  if (c.includes('payment')) return `Route $${capital} through ${n} on ${chain} as a real payment-sized transfer and keep a small working balance there.`;
  if (c.includes('chain')) return `Bridge $${capital} of USDC onto ${n}, make one swap and one deposit in its largest app, and leave the balance on-chain.`;
  return `Deposit $${capital} of USDC into ${n} on ${chain} through its own app and keep the position open in the farming wallet.`;
}

export function farmSteps(p: SnapshotProtocol, age: number | null, risk: BoardRow['risk']): string[] {
  const chain = farmChain(p);
  const capital = capitalFor(p);
  const hold = age === null ? 45 : age < 180 ? 60 : age < 365 ? 45 : 30;
  const steps = [
    `Set up one fresh wallet used only for ${p.name}; fund it with $${capital} plus gas on ${chain} and keep the seed phrase offline. Cost: under $3 of gas. Time: 5 minutes.`,
    `${coreAction(p, capital, chain)} Cost: $${capital} of capital, about $${chain === 'Ethereum' ? 12 : 2} of gas. Time: 15 minutes.`,
    `Repeat one genuine action every week — a top-up, swap, borrow/repay or vote — so activity spans several snapshots instead of one burst. Cost: about $1-2 of gas a week. Time: 10 minutes a week.`,
    `Hold the position at least ${hold} days${risk === 'High' ? ', but re-check weekly: this row is flagged high risk' : ''}; if TVL drops more than 30% from ${money(p.tvl_usd)} or the app stops publishing updates, unwind and keep the gas. Cost: the $${capital} stays deployed. Time: ${hold} days.`,
    `Watch only ${p.name}'s own site and docs for a points or claim page; claim from the link it publishes, never from a search ad or DM, and never pay a fee to claim. Cost: no fee to check. Time: 10 minutes.`,
    `Log the wallet, dates, amounts and transaction hashes; if a token launches, that log is how you prove the position and repeat or exit it cleanly. Cost: nothing but the log. Time: 5 minutes.`,
  ];
  return steps.map((s) => (s.length > 600 ? `${s.slice(0, 596)}...` : s));
}

// ---------------------------------------------------------------- board

export function buildRadar(snapshot: Snapshot): { board: BoardRow[]; radar: RadarData } {
  const { global, byCategory } = peerCalibration(snapshot);
  const index = new Map(snapshot.protocols.map((p) => [p.slug, p]));
  const watchlist = new Set(snapshot.watchlist);
  const chosen = new Map<string, SnapshotProtocol>();
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar: every other rankable pre-token protocol in the snapshot, not a hand list.
  for (const p of snapshot.protocols) if (!chosen.has(p.slug) && isRankable(p)) chosen.set(p.slug, p);

  const scored = [...chosen.values()].map((p) => ({ p, s: score(p, snapshot, global, byCategory) }));
  scored.sort((a, b) => b.s.implied - a.s.implied || (a.p.slug < b.p.slug ? -1 : 1));
  const maxLog = Math.log10(Math.max(...scored.map(({ s }) => s.implied)));
  const minLog = Math.log10(Math.min(...scored.map(({ s }) => s.implied)));
  const catSeen = new Map<string, number>();
  const board: BoardRow[] = scored.map(({ p, s }, i) => {
    const cat = p.category ?? 'Uncategorised';
    const categoryRank = (catSeen.get(cat) ?? 0) + 1;
    catSeen.set(cat, categoryRank);
    const sizeScore = maxLog === minLog ? 50 : ((Math.log10(s.implied) - minLog) / (maxLog - minLog)) * 100;
    const farmPriority = Math.round(clamp(0.55 * sizeScore + 0.35 * s.confidence + (s.risk === 'Low' ? 10 : s.risk === 'Medium' ? 4 : -6), 1, 99));
    return {
    rank: i + 1,
    slug: p.slug,
    name: p.name,
    category: p.category,
    chains: p.chains,
    tvl_usd: p.tvl_usd,
    change_7d: p.change_7d,
    mcap_usd: p.mcap_usd,
    listed_at: p.listed_at,
    gecko_id: p.gecko_id,
    symbol: p.symbol,
    token_status: 'pre-token',
    on_watchlist: watchlist.has(p.slug),
    age_days: s.age,
    implied_value_usd: s.implied,
    scenario_usd: { bear: s.bear, base: s.implied, bull: s.bull },
    confidence: s.confidence,
    farm_priority: farmPriority,
    risk_adjusted_value_usd: Math.round(s.implied * s.confidence / 100),
    category_rank: categoryRank,
    risk: s.risk,
    risk_flags: s.flags,
    tier: s.implied >= 2.5e8 && s.confidence >= 55 ? 'Prime' : s.implied >= 7.5e7 ? 'Strong' : s.implied >= 2e7 ? 'Watch' : 'Early',
    rationale: s.rationale,
    model: {
      peer_multiple: s.peer.multiple,
      peer_count: s.peer.peers,
      momentum_multiplier: round4(s.momentum),
      maturity_multiplier: round4(s.maturity),
      breadth_multiplier: round4(s.breadth),
      age_days: s.age,
    },
    farm_steps: farmSteps(p, s.age, s.risk),
    };
  });

  const countBy = (values: string[]): { name: string; count: number }[] => {
    const m = new Map<string, number>();
    for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
    return [...m.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : 1));
  };
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model_version: MODEL_VERSION,
    scanned: snapshot.protocols.length,
    live_peers: global.peers,
    global_multiple: global.median,
    watchlist_size: snapshot.watchlist.length,
    watchlist_covered: board.filter((r) => r.on_watchlist).length,
    total_risk_adjusted_usd: board.reduce((n, r) => n + r.risk_adjusted_value_usd, 0),
    board_size: board.length,
    total_implied_usd: board.reduce((n, r) => n + r.implied_value_usd, 0),
    categories: countBy(board.map((r) => r.category ?? 'Uncategorised')),
    chains: countBy(board.flatMap((r) => r.chains)).slice(0, 24),
    peer_table: [...byCategory.values()].sort((a, b) => b.peers - a.peers).slice(0, 14),
    rows: board,
  };
  return { board, radar };
}

export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return { as_of: o.as_of, source: o.source, floor_usd: o.floor_usd, protocols, watchlist: o.watchlist as string[] };
}

/** Why a board is not one the gate will take, or null. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  if (board.length < 100) return `the board has ${board.length} rows, under 100`;
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug(s): ${missing.slice(0, 5).join(', ')}`;
  for (let i = 0; i < board.length; i++) {
    if (board[i]!.rank !== i + 1) return `rank ${i + 1} is ${board[i]!.rank}`;
    if (i > 0 && board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
    const r = board[i]!;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
    if (r.farm_steps.length < 3 || r.farm_steps.length > 12) return `${r.slug} has ${r.farm_steps.length} farm steps`;
    for (const s of r.farm_steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
  }
  if (board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) return 'all rows share the same implied value';
  return null;
}

export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
