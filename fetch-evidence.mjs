// fetch-evidence.mjs — records REAL CoinMarketCap API responses as submission evidence.
// Calls the Keyless Public API (no key) and, if ../.env has CMC_API_KEY, the keyed Pro API too.
// Saves raw responses (never the key) to evidence/ with timestamps.
// Usage: node fetch-evidence.mjs
import { writeFileSync, mkdirSync } from 'fs';
import { readFileSync, existsSync } from 'fs';

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
mkdirSync(new URL('./evidence/', import.meta.url), { recursive: true });

let key = '';
try {
  const env = readFileSync(new URL('../.env', import.meta.url), 'utf8');
  const m = env.match(/^CMC_API_KEY=(.+)$/m);
  if (m) key = m[1].trim();
} catch { /* no .env — keyless only */ }

async function call(name, url, headers = {}) {
  const t0 = Date.now();
  const res = await fetch(url, { headers: { Accept: 'application/json', ...headers } });
  const text = await res.text();
  const ms = Date.now() - t0;
  const file = `evidence/${stamp}-${name}.json`;
  writeFileSync(new URL(file, import.meta.url), text);
  let summary = '';
  try { const j = JSON.parse(text); summary = `status=${JSON.stringify(j.status)} data_items=${Array.isArray(j.data) ? j.data.length : typeof j.data}`; } catch { summary = 'unparseable body'; }
  console.log(`${name}: HTTP ${res.status} in ${ms}ms → ${file} (${summary})`);
}

await call('keyless-listings', 'https://pro-api.coinmarketcap.com/public-api/v1/cryptocurrency/listings/latest?limit=5&convert=USD');
await call('keyless-global-metrics', 'https://pro-api.coinmarketcap.com/public-api/v1/global-metrics/quotes/latest');
if (key) {
  await call('keyed-listings', 'https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest?limit=5&convert=USD', { 'X-CMC_PRO_API_KEY': key });
  console.log('Keyed mode: key present (not printed), live Pro API evidence recorded.');
} else {
  console.log('No CMC_API_KEY in ../.env — keyless evidence only. Add the key later and re-run to record keyed evidence.');
}
