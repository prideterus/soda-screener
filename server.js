// Soda Screener — optional local server (keyed mode).
// Serves the static demo AND proxies CMC calls server-side when a real
// CMC_API_KEY is present in ../.env (never committed, never sent to the browser).
// Without a key it serves the static files only; the frontend then uses the
// public Keyless API directly (no key needed).
//   CMC_API_KEY=... node server.js   →  http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const KEY = process.env.CMC_API_KEY || loadEnvKey();
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };

function loadEnvKey() {
  try {
    const env = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8');
    const m = env.match(/^CMC_API_KEY=(.+)$/m);
    return m ? m[1].trim() : '';
  } catch { return ''; }
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.url.startsWith('/api/')) {
      // /api/listings?limit=100  → keyed Pro API (server-side key only)
      if (!KEY) { res.writeHead(503, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: 'No CMC_API_KEY configured — use the keyless public API from the browser instead.' })); }
      const target = 'https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest' + (req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '?limit=100&convert=USD');
      const r = await fetch(target, { headers: { 'X-CMC_PRO_API_KEY': KEY, Accept: 'application/json' } });
      const body = await r.text();
      res.writeHead(r.status, { 'Content-Type': 'application/json' });
      return res.end(body);
    }
    let file = req.url === '/' ? 'index.html' : req.url.split('?')[0].slice(1);
    file = path.join(__dirname, file);
    if (!file.startsWith(__dirname) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  } catch (e) { res.writeHead(500); res.end(String(e)); }
});

server.listen(PORT, () => console.log(`Soda Screener at http://localhost:${PORT} (keyed mode: ${KEY ? 'ON' : 'OFF — keyless in browser'})`));
