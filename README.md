# Soda Screener

**Live crypto dashboard & screener powered by CoinMarketCap data.**

Built for the **Build with CMC: API Hackathon (Round 2)** — track: **Dashboards**. `#BuildwithCMC`

![Status](https://img.shields.io/badge/data-live%20CMC%20Keyless%20API-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

## What it does

Soda Screener shows the top 100 cryptocurrencies by market cap with live prices,
and lets you screen them in seconds:

- **Live global stats** — total market cap, 24h volume, BTC/ETH dominance, active cryptos
- **Top-100 table** — price, 1h / 24h / 7d change, market cap, 24h volume
- **Screener** — search by name/symbol, filter gainers > +5% or losers < −5% (24h),
  hot coins (volume > $1B), minimum market cap
- **Sorting** — by rank, price, 24h change, volume, or market cap
- **Coin detail** — click any row for price, supply, and a price-change bar chart
  across 1h / 24h / 7d / 30d / 60d / 90d
- **Auto-refresh** every 60 seconds with a live countdown

## Live demo

👉 **https://prideterus.github.io/soda-screener/**

No signup, no API key needed — the demo calls the CoinMarketCap **Keyless Public API**
directly from the browser (real production data, rate-limited anonymous pool).

## How it works

```
Browser ──► pro-api.coinmarketcap.com/public-api ──► live CMC data
                (no key, CORS: Access-Control-Allow-Origin: *)
```

The app is a **static site** (plain HTML/CSS/JS, no build step, no backend).
`app.js` fetches two endpoints and renders everything client-side.

### Endpoints used (named explicitly, as the hackathon requires)

| Endpoint | What it powers |
|---|---|
| `GET /v1/cryptocurrency/listings/latest?limit=100&convert=USD` | Top-100 table, screener, coin detail |
| `GET /v1/global-metrics/quotes/latest` | Global stats strip (market cap, volume, dominance) |

Both are part of CMC's **Keyless Public API** subset — no key, no account.
Proof of real calls: raw responses are in [`evidence/`](evidence/) with timestamps.

### Optional keyed mode (local only)

If you have your own CMC Pro API key, the included `server.js` proxies calls
server-side (key never reaches the browser):

```bash
# from the repo root
echo "CMC_API_KEY=your-key-here" > ../.env   # never commit this file
node server.js                                # http://localhost:3000
```

Or just open `index.html` — the static demo works keyless with no server at all.

## Run it locally

```bash
git clone https://github.com/prideterus/soda-screener.git
cd soda-screener
# Option A — static only (keyless, no server needed):
python3 -m http.server 8000   # then open http://localhost:8000
# Option B — with the keyed proxy:
node server.js                # then open http://localhost:3000
```

## What the CMC API made possible / got in the way

**Made possible:** the Keyless Public API meant zero signup friction — the demo
works for anyone, anywhere, with real live data and no key to leak or rotate.
`listings/latest` returns every field the dashboard needs in one call
(price, volume, market cap, six change windows, supply), so the whole app
runs on two requests per refresh.

**Got in the way:** `quotes/latest` is *not* in the keyless subset (error 1005,
key required), so coin detail is built from the listings payload instead of a
dedicated quote call. OHLCV history is also keyed-only, so the detail chart
shows period-change bars rather than a price line. And the old sandbox host
(`sandbox-api.coinmarketcap.com`) is unreachable from some networks, so the
keyless API is the reliable test path.

## Tech

- Vanilla HTML/CSS/JS — no framework, no build step, no dependencies
- Data: CoinMarketCap Keyless Public API (live)
- Hosting: GitHub Pages (static)

## License

MIT — see [LICENSE](LICENSE).
Not financial advice. Data is for information only; always verify before trading.
