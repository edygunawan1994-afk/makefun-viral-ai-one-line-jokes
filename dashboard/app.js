'use strict';
/* Token Launch Radar dashboard. Static, no network: reads window.RADAR from ../data.js,
   which main.ts writes from the sealed snapshot. Board + filters + per-protocol detail. */
const D = window.RADAR;
const app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) =>
  n >= 1e9 ? '$' + (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? '$' + (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? '$' + (n / 1e3).toFixed(0) + 'K' : '$' + Math.round(n);
const pct = (n) => (n === null ? '—' : (n >= 0 ? '+' : '') + n.toFixed(1) + '%');
const pctClass = (n) => (n === null ? 'flat' : n > 0.5 ? 'up' : n < -0.5 ? 'down' : 'flat');

if (!D) {
  app.innerHTML = '<div class="empty">No data yet — run <b>node main.ts</b> first; it writes data.js beside this page.</div>';
  throw new Error('window.RADAR missing');
}

/* Header KPIs + methodology note, all from the snapshot itself. */
document.getElementById('kpis').innerHTML = [
  [D.scanned, 'protocols scanned', ''],
  [D.board_size, 'pre-token ranked', 'hot'],
  [(D.watchlist_covered ?? D.watchlist_size) + '/' + D.watchlist_size, 'watchlist covered', ''],
  [D.live_peers, 'live peers pricing it', ''],
  [money(D.total_implied_usd), 'total implied value', 'hot'],
].map(([v, l, c]) => `<div class="kpi ${c}"><b>${v}</b><span>${l}</span></div>`).join('');
document.getElementById('radar-label').textContent = 'SNAPSHOT ' + D.as_of;
document.getElementById('method-note').textContent =
  `Calibrated, not asserted: ${D.live_peers} protocols in this snapshot already trade a token, and their median ` +
  `market-cap-to-TVL is ${D.global_multiple.toFixed(2)}×. Each category's multiple is that median for its own peers, ` +
  `shrunk toward the global figure so one wild peer cannot price a whole category. Wrapped, staked, bridged and ` +
  `exchange products are excluded — their token already exists. The $${(D.floor_usd / 1e6).toFixed(0)}M watchlist is the floor, never the ceiling: ` +
  `smaller pre-token protocols are ranked too, flagged Early.`;

/* Filter state, seeded from the URL so a view can be linked (and screenshotted) exactly. */
const params = new URLSearchParams(location.search);
const state = {
  q: params.get('q') || '',
  category: params.get('category') || '',
  chain: params.get('chain') || '',
  tier: params.get('tier') || '',
  risk: params.get('risk') || '',
  sort: params.get('sort') || 'implied',
  watchlistOnly: params.get('watchlist') === '1',
  shown: 60,
};
const maxImplied = Math.max(...D.rows.map((r) => r.implied_value_usd));

function filtered() {
  let rows = D.rows.filter((r) =>
    (!state.q || (r.name + ' ' + r.slug + ' ' + (r.category || '')).toLowerCase().includes(state.q.toLowerCase())) &&
    (!state.category || (r.category || 'Uncategorised') === state.category) &&
    (!state.chain || r.chains.includes(state.chain)) &&
    (!state.tier || r.tier === state.tier) &&
    (!state.risk || r.risk === state.risk) &&
    (!state.watchlistOnly || r.on_watchlist));
  const by = {
    implied: (a, b) => b.implied_value_usd - a.implied_value_usd,
    confidence: (a, b) => b.confidence - a.confidence || b.implied_value_usd - a.implied_value_usd,
    tvl: (a, b) => b.tvl_usd - a.tvl_usd,
    momentum: (a, b) => (b.change_7d ?? -999) - (a.change_7d ?? -999),
    value: (a, b) => b.implied_value_usd * b.confidence - a.implied_value_usd * a.confidence,
    priority: (a, b) => (b.farm_priority ?? 0) - (a.farm_priority ?? 0) || b.implied_value_usd - a.implied_value_usd,
  }[state.sort];
  return rows.sort(by);
}

const options = (items, current, allLabel) =>
  `<option value="">${allLabel}</option>` +
  items.map((i) => `<option value="${esc(i.name)}" ${i.name === current ? 'selected' : ''}>${esc(i.name)} (${i.count})</option>`).join('');

function podium() {
  return `<section class="podium" aria-label="Top three">` + D.rows.slice(0, 3).map((r, i) => `
    <button class="card ${i === 0 ? 'first' : ''}" data-open="${esc(r.slug)}">
      <span class="rank">#${r.rank} · ${esc(r.tier).toUpperCase()} SIGNAL</span>
      <h3>${esc(r.name)}</h3>
      <div class="cat">${esc(r.category || 'Uncategorised')} · ${r.chains.length} chain${r.chains.length === 1 ? '' : 's'} · confidence ${r.confidence}/100</div>
      <div class="big">${money(r.implied_value_usd)}</div>
      <div class="sub">implied value on ${money(r.tvl_usd)} TVL (${r.model.peer_multiple.toFixed(2)}× peer multiple) ·
      bear ${money(r.scenario_usd.bear)} – bull ${money(r.scenario_usd.bull)} · <span class="risk-${r.risk}">${r.risk} risk</span></div>
    </button>`).join('') + `</section>`;
}

function controls(count) {
  return `<form class="controls" id="controls">
    <input type="search" id="f-q" placeholder="Search name, slug or category…" value="${esc(state.q)}" aria-label="Search">
    <select id="f-category" aria-label="Category">${options(D.categories, state.category, 'All categories')}</select>
    <select id="f-chain" aria-label="Chain">${options(D.chains, state.chain, 'All chains')}</select>
    <select id="f-tier" aria-label="Tier">${options(['Prime', 'Strong', 'Watch', 'Early'].map((name) => ({ name, count: D.rows.filter((r) => r.tier === name).length })), state.tier, 'All tiers')}</select>
    <select id="f-risk" aria-label="Risk">${options(['Low', 'Medium', 'High'].map((name) => ({ name, count: D.rows.filter((r) => r.risk === name).length })), state.risk, 'Any risk')}</select>
    <select id="f-sort" aria-label="Sort">
      ${[['implied', 'Sort: implied value'], ['value', 'Sort: value × confidence'], ['priority', 'Sort: farm priority'], ['confidence', 'Sort: confidence'], ['tvl', 'Sort: TVL'], ['momentum', 'Sort: 7-day momentum']]
        .map(([v, l]) => `<option value="${v}" ${state.sort === v ? 'selected' : ''}>${l}</option>`).join('')}
    </select>
    <label><input type="checkbox" id="f-watch" ${state.watchlistOnly ? 'checked' : ''}> Watchlist only</label>
    <button type="button" class="btn" id="f-reset">Reset</button>
    <span class="count">${count} of ${D.board_size} shown</span>
  </form>`;
}

function rowHtml(r) {
  const barW = Math.max(2, Math.round((Math.log10(r.implied_value_usd) / Math.log10(maxImplied)) * 100));
  return `<button class="row" data-open="${esc(r.slug)}">
    <span class="rk ${r.rank <= 3 ? 'top' : ''}">${r.rank}</span>
    <span><span class="name">${esc(r.name)}</span>
      <span class="meta"><span class="chip">${esc(r.category || 'Uncategorised')}</span>${r.on_watchlist ? '<span class="chip watch">watchlist</span>' : ''}<span class="chip">farm priority ${r.farm_priority ?? '—'}</span>${esc(r.chains.slice(0, 3).join(' · '))}${r.chains.length > 3 ? ' +' + (r.chains.length - 3) : ''}</span></span>
    <span class="num hide-m">${money(r.tvl_usd)}<small>TVL</small></span>
    <span class="num hide-m ${pctClass(r.change_7d)}">${pct(r.change_7d)}<small>7-day TVL</small></span>
    <span class="num">${money(r.implied_value_usd)}<small>implied · ${r.model.peer_multiple.toFixed(2)}× peers</small><span class="bar"><i style="width:${barW}%"></i></span></span>
    <span class="conf hide-m"><span class="bar"><i style="width:${r.confidence}%"></i></span><span class="num">${r.confidence}</span></span>
    <span class="badge tier-${r.tier}">${r.tier}</span>
  </button>`;
}

function renderBoard() {
  const rows = filtered();
  const visible = rows.slice(0, state.shown);
  const unfiltered = !state.q && !state.category && !state.chain && !state.tier && !state.risk && !state.watchlistOnly;
  app.innerHTML = (unfiltered ? podium() : '') + controls(rows.length) +
    `<section class="board" aria-label="Ranked board">
       <div class="row head"><span>#</span><span>Protocol</span><span class="hide-m">TVL</span><span class="hide-m">7-day</span><span>Implied value</span><span class="hide-m">Confidence</span><span>Tier</span></div>
       ${visible.map(rowHtml).join('') || '<div class="empty">Nothing matches those filters. <b>Reset</b> to see the whole board.</div>'}
     </section>` +
    (rows.length > visible.length ? `<button class="btn more" id="more">Show all ${rows.length} protocols</button>` : '');
  wireBoard();
}

function wireBoard() {
  app.querySelectorAll('[data-open]').forEach((el) => el.addEventListener('click', () => { location.hash = '#/p/' + el.dataset.open; }));
  const on = (id, key, parse) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => { state[key] = parse ? parse(el) : el.value; state.shown = 60; renderBoard(); restoreFocus(id); });
  };
  on('f-q', 'q'); on('f-category', 'category'); on('f-chain', 'chain'); on('f-tier', 'tier'); on('f-risk', 'risk'); on('f-sort', 'sort');
  on('f-watch', 'watchlistOnly', (el) => el.checked);
  const reset = document.getElementById('f-reset');
  if (reset) reset.addEventListener('click', () => { Object.assign(state, { q: '', category: '', chain: '', tier: '', risk: '', sort: 'implied', watchlistOnly: false, shown: 60 }); renderBoard(); });
  const more = document.getElementById('more');
  if (more) more.addEventListener('click', () => { state.shown = 10000; renderBoard(); });
}
function restoreFocus(id) {
  const el = document.getElementById(id);
  if (el && id === 'f-q') { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
}

/* Detail view: why it ranks, what could be wrong, and the exact farm plan. */
function renderDetail(slug) {
  const r = D.rows.find((x) => x.slug === slug);
  if (!r) { app.innerHTML = '<div class="empty">Unknown protocol. <a href="#/">Back to the board</a></div>'; return; }
  const peer = D.peer_table.find((p) => p.category === (r.category || 'Uncategorised'));
  const lo = Math.log10(Math.max(1, r.scenario_usd.bear)), hi = Math.log10(Math.max(10, r.scenario_usd.bull));
  const dot = Math.min(98, Math.max(2, ((Math.log10(r.implied_value_usd) - lo) / (hi - lo || 1)) * 100));
  const factor = (label, mult, note) => `
    <div class="factor"><span>${label}</span><span class="bar"><i style="width:${Math.min(100, mult * 55)}%"></i></span>
    <span class="val">×${mult.toFixed(2)}</span></div><div class="meta" style="margin:-4px 0 6px 140px">${note}</div>`;
  app.innerHTML = `
  <div class="detail-head">
    <div>
      <a class="back" href="#/">← BACK TO BOARD</a>
      <h2>${esc(r.name)}</h2>
      <div><span class="chip">${esc(r.category || 'Uncategorised')}</span>${r.on_watchlist ? '<span class="chip watch">watchlist</span>' : '<span class="chip">early radar</span>'}
      <span class="badge tier-${r.tier}">${r.tier} signal</span>
      <span class="meta"> rank #${r.rank} of ${D.board_size} · <span class="risk-${r.risk}">${r.risk} risk</span> · confidence ${r.confidence}/100</span></div>
    </div>
    <div><div class="meta">IMPLIED TOKEN VALUE IF IT ISSUED TODAY</div><div class="implied-big">${money(r.implied_value_usd)}</div></div>
  </div>
  <div class="detail-grid">
    <div>
      <section class="panel"><h3>Scenario range — peer quartiles</h3>
        <div class="scenario"><div class="scen-track"><span class="scen-dot" style="left:${dot}%"></span></div>
        <div class="scen-labels"><span>BEAR<b>${money(r.scenario_usd.bear)}</b></span><span style="text-align:center">BASE<b>${money(r.scenario_usd.base)}</b></span><span style="text-align:right">BULL<b>${money(r.scenario_usd.bull)}</b></span></div></div>
        <p class="meta">Bear and bull swap the shrunk multiple for the peer set's lower and upper quartiles.
        The width of this range is the honest part of the estimate: narrow means peers agree, wide means they do not.</p>
      </section>
      <section class="panel"><h3>Why it ranks #${r.rank}</h3>
        ${factor('Peer multiple', r.model.peer_multiple, `${r.model.peer_count} live ${esc(r.category || 'uncategorised')} peers price this`)}
        ${factor('Momentum', r.model.momentum_multiplier, `7-day TVL ${pct(r.change_7d)}, bounded so one week cannot fake size`)}
        ${factor('Maturity', r.model.maturity_multiplier, r.age_days === null ? 'listing date unknown, 365 days assumed' : r.age_days + ' days tracked')}
        ${factor('Breadth', r.model.breadth_multiplier, r.chains.length + ' chain' + (r.chains.length === 1 ? '' : 's') + ': ' + esc(r.chains.join(', ')))}
        <ul class="tight">${r.rationale.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      </section>
      <section class="panel"><h3>Farm plan — what to actually do</h3>
        <ol class="farm">${r.farm_steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      </section>
    </div>
    <div>
      <section class="panel"><h3>Risk flags</h3>
        ${r.risk_flags.length ? r.risk_flags.map((f) => `<div class="flag">${esc(f)}</div>`).join('') : '<div class="flag ok">No structural flags: known age, a real peer set, calm momentum, multi-chain.</div>'}
        <p class="meta">Confidence ${r.confidence}/100 blends peer sample, age, momentum calm, scale and chain breadth.
        A high implied value with low confidence is a lottery ticket, not a position.</p>
      </section>
      <section class="panel"><h3>Facts from the snapshot</h3>
        <dl class="facts">
          <div><dt>TVL</dt><dd>${money(r.tvl_usd)}</dd></div>
          <div><dt>7-day change</dt><dd class="${pctClass(r.change_7d)}">${pct(r.change_7d)}</dd></div>
          <div><dt>Tracked since</dt><dd>${esc(r.listed_at || 'unknown')}</dd></div>
          <div><dt>Age</dt><dd>${r.age_days === null ? 'unknown' : r.age_days + ' days'}</dd></div>
          <div><dt>Token</dt><dd>none recorded</dd></div>
          <div><dt>Farm priority</dt><dd>${r.farm_priority ?? '—'}/100</dd></div>
          <div><dt>Risk-adjusted value</dt><dd>${money(r.risk_adjusted_value_usd ?? r.implied_value_usd)}</dd></div>
          <div><dt>Category rank</dt><dd>#${r.category_rank ?? '—'} in ${esc(r.category || 'Uncategorised')}</dd></div>
          <div><dt>Chains</dt><dd>${r.chains.length}</dd></div>
        </dl>
      </section>
      <section class="panel"><h3>Priced by these live peers</h3>
        ${peer && peer.examples.length
          ? peer.examples.map((e) => `<div class="peer"><b>${esc(e.name)}${e.symbol ? ' (' + esc(e.symbol) + ')' : ''}</b><span>${e.ratio.toFixed(2)}× mcap/TVL</span></div>`).join('') +
            `<p class="meta">${peer.peers} live ${esc(peer.category)} peers, median ${peer.median.toFixed(2)}×, quartiles ${peer.p25.toFixed(2)}×–${peer.p75.toFixed(2)}×, shrunk to ${peer.multiple.toFixed(2)}× for this board.</p>`
          : `<p class="meta">No live peers in this category, so the global median ${D.global_multiple.toFixed(2)}× prices it — treat the number as a placeholder.</p>`}
      </section>
    </div>
  </div>`;
  window.scrollTo(0, 0);
}

function route() {
  const m = location.hash.match(/^#\/p\/(.+)$/);
  if (m) renderDetail(decodeURIComponent(m[1]));
  else renderBoard();
}
window.addEventListener('hashchange', route);
route();
