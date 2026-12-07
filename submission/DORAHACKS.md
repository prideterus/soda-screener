# DoraHacks submission — Soda Screener

**Hackathon:** Build with CMC: API Hackathon (Round 2)
**Track:** Dashboards
**Repo:** https://github.com/prideterus/soda-screener
**Live demo:** https://prideterus.github.io/soda-screener/
**Demo video:** (link after upload — see demo/soda-screener-demo.mp4)
**X post:** (URL after Safar posts — see X_POST_DRAFT.md)

## Project description

Soda Screener is a fast, free crypto dashboard and screener running on live
CoinMarketCap data. It shows the top 100 coins by market cap with live prices,
global market stats, and one-click screening — gainers, losers, high-volume
coins — plus a detail view with price-change bars across six time windows.
No signup, no API key: the demo calls CMC's Keyless Public API straight from
the browser, so anyone can open the link and see live data.

## CMC API endpoints used (explicit)

1. `GET /v1/cryptocurrency/listings/latest?limit=100&convert=USD`
   — top-100 table, screener filters, coin detail.
2. `GET /v1/global-metrics/quotes/latest`
   — global stats strip (total market cap, 24h volume, BTC/ETH dominance,
   active cryptocurrencies).

Both are Keyless Public API endpoints (no key required). Raw responses with
timestamps are in the repo under `evidence/` — visible proof of real API calls.

## What the API made possible

The Keyless Public API removed all signup friction: the demo works for anyone
with zero setup and real live data. `listings/latest` returns every field the
dashboard needs in one call, so the whole app runs on two requests per refresh.

## Where the API got in the way

- `quotes/latest` is not in the keyless subset (error 1005, key required), so
  coin detail is built from the listings payload instead of a dedicated call.
- OHLCV history is keyed-only, so the detail chart shows period-change bars
  rather than a price line.
- The old sandbox host is unreachable from some networks; the keyless API is
  the reliable test path.

## How to run

Static site, no build step:
`python3 -m http.server 8000` in the repo root, then open http://localhost:8000
— or just open the live demo link above. Optional `server.js` proxies keyed
Pro API calls server-side when `CMC_API_KEY` is set in `.env` (never committed).
