/* Soda Screener — live crypto dashboard on the CoinMarketCap Keyless Public API.
 * Endpoints used (no key required, real production data):
 *   GET /v1/cryptocurrency/listings/latest?limit=100&convert=USD
 *   GET /v1/global-metrics/quotes/latest
 * If a CMC_API_KEY is provided, server.js (optional local proxy) switches to the
 * keyed Pro API. The static demo always uses the keyless public API.
 */
const API_BASE = 'https://pro-api.coinmarketcap.com/public-api';
const REFRESH_MS = 60_000;

const $ = (id) => document.getElementById(id);
const els = {
  badge: $('liveBadge'), updated: $('updatedAt'), refresh: $('refreshBtn'),
  status: $('statusLine'), body: $('coinBody'),
  search: $('searchInput'), move: $('moveFilter'), mcap: $('mcapFilter'),
  sort: $('sortSelect'), limit: $('limitSelect'),
  statMcap: $('statMcap'), statVol: $('statVol'), statBtcDom: $('statBtcDom'),
  statEthDom: $('statEthDom'), statActive: $('statActive'),
  detail: $('detail'), detailClose: $('detailClose'),
  detailTitle: $('detailTitle'), detailPrice: $('detailPrice'),
  detailMcap: $('detailMcap'), detailVol: $('detailVol'),
  detailSupply: $('detailSupply'), detailRank: $('detailRank'),
  detailUpdated: $('detailUpdated'), periodBars: $('periodBars'),
};

let coins = [];
let lastFetch = null;
let refreshTimer = null;
let countdownTimer = null;

const fmtUSD = (n, digits = 2) => n == null ? '—' :
  '$' + n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const fmtCompact = (n) => n == null ? '—' :
  '$' + Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(n);
const fmtNum = (n) => n == null ? '—' : n.toLocaleString('en-US');
const fmtPct = (n) => n == null ? '—' :
  (n > 0 ? '+' : '') + n.toFixed(2) + '%';
const pctClass = (n) => n == null ? '' : (n >= 0 ? 'pos' : 'neg');

async function fetchJSON(url, attempt = 1) {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (res.status === 429 && attempt <= 3) {
    await new Promise(r => setTimeout(r, 1500 * attempt));
    return fetchJSON(url, attempt + 1);
  }
  if (!res.ok) throw new Error('CMC API returned HTTP ' + res.status);
  return res.json();
}

async function loadData() {
  els.status.textContent = 'Fetching live data from CoinMarketCap…';
  els.status.classList.remove('error');
  try {
    const [listings, global] = await Promise.all([
      fetchJSON(`${API_BASE}/v1/cryptocurrency/listings/latest?limit=100&convert=USD`),
      fetchJSON(`${API_BASE}/v1/global-metrics/quotes/latest`),
    ]);
    if (!listings.data || !Array.isArray(listings.data)) throw new Error('Unexpected listings response');
    coins = listings.data;
    lastFetch = new Date();
    renderGlobal(global.data);
    renderTable();
    els.badge.textContent = '● LIVE · CMC Keyless API';
    els.badge.classList.remove('error');
    els.status.textContent = `${coins.length} coins loaded. Click any row for details. Data refreshes automatically every 60 seconds.`;
    scheduleRefresh();
  } catch (err) {
    console.error(err);
    els.badge.textContent = '● OFFLINE — could not reach CMC API';
    els.badge.classList.add('error');
    els.status.textContent = 'Could not reach the CoinMarketCap API (' + err.message + '). Check your connection and press Refresh to retry.';
    els.status.classList.add('error');
  }
}

function renderGlobal(d) {
  if (!d || !d.quote || !d.quote.USD) return;
  const q = d.quote.USD;
  els.statMcap.textContent = fmtCompact(q.total_market_cap);
  els.statVol.textContent = fmtCompact(q.total_volume_24h);
  els.statBtcDom.textContent = q.btc_dominance != null ? q.btc_dominance.toFixed(1) + '%' : '—';
  els.statEthDom.textContent = q.eth_dominance != null ? q.eth_dominance.toFixed(1) + '%' : '—';
  els.statActive.textContent = fmtNum(d.active_cryptocurrencies);
}

function getFiltered() {
  const q = els.search.value.trim().toLowerCase();
  const move = els.move.value;
  const minMcap = Number(els.mcap.value);
  const limit = Number(els.limit.value);
  let list = coins.filter(c => {
    const quote = c.quote && c.quote.USD;
    if (!quote) return false;
    if (q && !(c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q))) return false;
    if (quote.market_cap < minMcap) return false;
    if (move === 'gainers' && !(quote.percent_change_24h > 5)) return false;
    if (move === 'losers' && !(quote.percent_change_24h < -5)) return false;
    if (move === 'hot' && !(quote.volume_24h > 1_000_000_000)) return false;
    return true;
  });
  const key = els.sort.value;
  const by = {
    'rank': (a, b) => a.cmc_rank - b.cmc_rank,
    'price-desc': (a, b) => b.quote.USD.price - a.quote.USD.price,
    'change-desc': (a, b) => b.quote.USD.percent_change_24h - a.quote.USD.percent_change_24h,
    'change-asc': (a, b) => a.quote.USD.percent_change_24h - b.quote.USD.percent_change_24h,
    'volume-desc': (a, b) => b.quote.USD.volume_24h - a.quote.USD.volume_24h,
    'mcap-desc': (a, b) => b.quote.USD.market_cap - a.quote.USD.market_cap,
  }[key] || ((a, b) => a.cmc_rank - b.cmc_rank);
  list.sort(by);
  return list.slice(0, limit);
}

function renderTable() {
  const list = getFiltered();
  if (!list.length) {
    els.body.innerHTML = '<tr><td colspan="8">No coins match your filters. Try clearing the search or choosing “All moves”.</td></tr>';
    return;
  }
  els.body.innerHTML = list.map(c => {
    const q = c.quote.USD;
    return `<tr data-id="${c.id}">
      <td class="num">${c.cmc_rank}</td>
      <td><span class="coinname">${escapeHtml(c.name)}</span><span class="coinsym">${escapeHtml(c.symbol)}</span></td>
      <td class="num">${fmtUSD(q.price, q.price < 1 ? 4 : 2)}</td>
      <td class="num ${pctClass(q.percent_change_1h)}">${fmtPct(q.percent_change_1h)}</td>
      <td class="num ${pctClass(q.percent_change_24h)}">${fmtPct(q.percent_change_24h)}</td>
      <td class="num ${pctClass(q.percent_change_7d)}">${fmtPct(q.percent_change_7d)}</td>
      <td class="num">${fmtCompact(q.market_cap)}</td>
      <td class="num">${fmtCompact(q.volume_24h)}</td>
    </tr>`;
  }).join('');
  els.body.querySelectorAll('tr[data-id]').forEach(tr => {
    tr.addEventListener('click', () => showDetail(Number(tr.dataset.id)));
  });
}

function showDetail(id) {
  const c = coins.find(x => x.id === id);
  if (!c) return;
  const q = c.quote.USD;
  els.detailTitle.textContent = `${c.name} (${c.symbol}) — Rank #${c.cmc_rank}`;
  els.detailPrice.textContent = fmtUSD(q.price, q.price < 1 ? 4 : 2);
  els.detailMcap.textContent = fmtCompact(q.market_cap);
  els.detailVol.textContent = fmtCompact(q.volume_24h);
  els.detailSupply.textContent = fmtNum(c.circulating_supply) + ' ' + c.symbol;
  els.detailRank.textContent = '#' + c.cmc_rank;
  els.detailUpdated.textContent = c.last_updated ? new Date(c.last_updated).toLocaleString() : '—';
  const periods = [
    ['1h', q.percent_change_1h], ['24h', q.percent_change_24h], ['7d', q.percent_change_7d],
    ['30d', q.percent_change_30d], ['60d', q.percent_change_60d], ['90d', q.percent_change_90d],
  ];
  const max = Math.max(1, ...periods.map(([, v]) => Math.abs(v || 0)));
  els.periodBars.innerHTML = periods.map(([label, v]) => {
    const w = v == null ? 0 : Math.max(2, Math.abs(v) / max * 100);
    return `<div class="bar-row"><span>${label}</span>
      <div class="bar-track"><div class="bar-fill ${pctClass(v)}" style="width:${w}%"></div></div>
      <span class="bar-val ${pctClass(v)}">${fmtPct(v)}</span></div>`;
  }).join('');
  els.detail.classList.remove('hidden');
  els.detail.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function scheduleRefresh() {
  clearTimeout(refreshTimer);
  clearInterval(countdownTimer);
  refreshTimer = setTimeout(loadData, REFRESH_MS);
  const tick = () => {
    if (!lastFetch) return;
    const secs = Math.max(0, Math.round((REFRESH_MS - (Date.now() - lastFetch)) / 1000));
    els.updated.textContent = 'Updated ' + lastFetch.toLocaleTimeString() + ' · next refresh in ' + secs + 's';
  };
  tick();
  countdownTimer = setInterval(tick, 1000);
}

['search', 'move', 'mcap', 'sort', 'limit'].forEach(id => {
  els[id === 'search' ? 'search' : id].addEventListener(id === 'search' ? 'input' : 'change', renderTable);
});
els.refresh.addEventListener('click', loadData);
els.detailClose.addEventListener('click', () => els.detail.classList.add('hidden'));

loadData();
