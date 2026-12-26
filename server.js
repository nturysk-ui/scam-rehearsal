import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { TACTIC_IDS } from './public/engine.js';
import { pickFromLibrary } from './lib/library.js';
import { aiReady, generate } from './lib/ai.js';

const FILES = { '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/engine.js': ['engine.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'] };

// A global cap protects your API credit if the link gets shared around.
const LIMIT = Number(process.env.AI_PER_HOUR) || 200;
let windowStart = Date.now(), used = 0;
function allowAi() {
  if (Date.now() - windowStart > 3600e3) { windowStart = Date.now(); used = 0; }
  return used < LIMIT && ++used;
}

// Only fixed choices are accepted. No visitor text ever reaches the model, so this
// can't be steered into writing a scam about a real person or company.
export function parsePlan(b) {
  if (typeof b?.isScam !== 'boolean' || !TACTIC_IDS.includes(b.tactic) || ![1, 2, 3].includes(b.difficulty)) return null;
  return { isScam: b.isScam, tactic: b.tactic, difficulty: b.difficulty };
}

export const server = http.createServer(async (req, res) => {
  const send = (code, type, body) => { res.writeHead(code, { 'content-type': type + '; charset=utf-8', 'x-content-type-options': 'nosniff' }); res.end(body); };
  const json = (code, v) => send(code, 'application/json', JSON.stringify(v));
  try {
    const path = new URL(req.url, 'http://x').pathname;
    if (req.method === 'POST' && path === '/api/next') {
      let raw = '';
      for await (const c of req) { raw += c; if (raw.length > 20000) return json(413, { error: 'Request too large' }); }
      let body; try { body = JSON.parse(raw); } catch { return json(400, { error: 'Invalid JSON' }); }
      const plan = parsePlan(body);
      if (!plan) return json(400, { error: 'Invalid plan' });
      const seen = Array.isArray(body.seen) ? body.seen.slice(-100) : [];
      const made = aiReady() && allowAi() ? await generate(plan, { log: e => console.log(JSON.stringify(e)) }) : null;
      return json(200, made ?? pickFromLibrary(plan, seen));
    }
    const f = FILES[path];
    if (!f || req.method !== 'GET') return send(404, 'text/plain', 'Not found');
    send(200, f[1], await readFile(new URL('./public/' + f[0], import.meta.url)));
  } catch (e) { console.error(e); if (!res.headersSent) json(500, { error: 'Server error' }); }
});

if (process.argv[1] === import.meta.filename) {
  const port = process.env.PORT || 3000;
  server.listen(port, () => console.log(`Scam Rehearsal: http://localhost:${port} (${aiReady() ? 'AI on' : 'AI off, using built-in messages'})`));
}
