// Vercel serverless proxy: admin page -> yeh function -> bot server (Railway).
// Bot URL: env BOT_URLS (comma separated) ya, na ho to, site ki servers.json ka "url".
const ROUTES = {
  metrics:  { path: '/api/panel/metrics',  method: 'GET' },
  logs:     { path: '/api/panel/logs',     method: 'GET' },
  ownercmds: { path: '/api/panel/owner-commands', method: 'GET' },
  account:  { path: '/api/panel/account', method: 'POST' },
  mymsglist: { path: '/api/panel/my-messages', method: 'GET' },
  mymsgcfg:  { path: '/api/panel/my-messages', method: 'POST' },
  schedlist: { path: '/api/panel/schedule', method: 'GET' },
  schedcfg:  { path: '/api/panel/schedule', method: 'POST' },
  settings: { path: '/api/panel/settings', method: ['GET', 'POST'] },
  reset:    { path: '/api/panel/reset',    method: 'POST' },
  follow:   { path: '/api/panel/follow-now', method: 'POST' },
  users:     { path: '/api/panel/users',     method: 'GET' },
  user:      { path: '/api/panel/user',      method: 'POST' },
  broadcast: { path: '/api/panel/broadcast', method: 'POST' }
};
const dns = require('dns').promises, net = require('net');
const clean = s => String(s || '').trim().replace(/\/+$/, '');

// Panel se add kiya hua custom server: sirf https domain, private/internal address nahi (SSRF se bachav)
function privIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  const x = ip.toLowerCase();
  if (x.startsWith('::ffff:')) return privIp(x.slice(7));
  return x === '::' || x === '::1' || x.startsWith('fc') || x.startsWith('fd') || x.startsWith('fe8') || x.startsWith('fe9') || x.startsWith('fea') || x.startsWith('feb');
}
async function safeBase(raw) {
  let u; try { u = new URL(clean(raw)); } catch (_) { return null; }
  if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash || (u.pathname && u.pathname !== '/')) return null;
  if (u.port && u.port !== '443') return null;
  const h = u.hostname;
  if (net.isIP(h) || h === 'localhost' || !h.includes('.')) return null;
  try { const a = await dns.lookup(h, { all: true }); if (!a.length || a.some(x => privIp(x.address))) return null; } catch (_) { return null; }
  return u.origin;
}

async function botUrls(req) {
  const env = String(process.env.BOT_URLS || process.env.BOT_URL || '').split(',').map(clean).filter(Boolean);
  if (env.length) return env;
  try {
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const r = await fetch(`https://${host}/servers.json`, { cache: 'no-store' });
    const j = await r.json();
    const urls = [].concat(j.urls || j.url || []).map(clean).filter(u => /^https?:\/\//.test(u));
    return urls;
  } catch (_) { return []; }
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const urls = await botUrls(req);
  if (!urls.length && !(req.query || {}).base && (req.query || {}).what !== 'servers') return res.status(500).json({ error: 'Bot URL nahi mila. servers.json mein "url" daalo ya Vercel mein BOT_URLS set karo.' });

  const q = req.query || {};
  const what = q.what || 'metrics';
  if (what === 'servers') return res.json({ servers: urls.map((u, i) => ({ id: i, host: new URL(u).host })) });

  const route = ROUTES[what];
  let base;
  if (q.base) {
    if (!req.headers['x-panel-token']) return res.status(401).json({ error: 'Token chahiye' });
    base = await safeBase(q.base);
    if (!base) return res.status(400).json({ error: 'Server URL sahi nahi — https://domain.com chahiye (IP/localhost/path allowed nahi)' });
  } else base = urls[Number(q.server || 0)];
  if (!route || !base || ![].concat(route.method).includes(req.method)) return res.status(400).json({ error: 'Bad request' });

  const qs = what === 'logs' ? `?limit=${Math.min(100, Number(q.limit) || 50)}`
    : what === 'ownercmds' ? `?since=${Math.max(0, Math.floor(Number(q.since) || 0))}`
    : what === 'mymsglist' ? '?' + new URLSearchParams(Object.entries(q || {}).filter(([k]) => ['view', 'before', 'limit', 'chat', 'q', 'from', 'to'].includes(k)).map(([k, v]) => [k, String(v)])).toString() : '';
  const headers = { 'x-panel-token': req.headers['x-panel-token'] || '' };
  const opts = { method: req.method, headers, redirect: 'manual' };
  if (req.method === 'POST') { headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(req.body || {}); }
  try {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 14000); opts.signal = ctrl.signal;
    const r = await fetch(base + route.path + qs, opts);
    clearTimeout(t);
    res.status(r.status).setHeader('Content-Type', 'application/json').send(await r.text());
  } catch (e) {
    res.status(502).json({ error: 'Bot server tak nahi pahunch saka: ' + (e.name === 'AbortError' ? 'timeout' : e.message) });
  }
};
