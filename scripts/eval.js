// Measures the generator: npm run eval -- 20
import { aiReady, generate } from '../lib/ai.js';
import { TACTIC_IDS } from '../public/engine.js';
if (!aiReady()) { console.error('Set AI_BASE_URL, AI_API_KEY and AI_MODEL in .env first.'); process.exit(1); }
const n = Number(process.argv[2]) || 14, count = {};
let first = 0, ok = 0;
for (let i = 0; i < n; i++) {
  const plan = { isScam: i % 3 !== 2, tactic: TACTIC_IDS[i % TACTIC_IDS.length], difficulty: 1 + (i % 3) };
  if (i) await new Promise(r => setTimeout(r, 30000)); const s = await generate(plan, { log: e => { count[e.stage] = (count[e.stage] ?? 0) + 1; if (e.stage === 'accepted' && e.attempt === 1) first++; } });
  if (s) ok++;
  console.log(`${i + 1}/${n}`, JSON.stringify(plan), s ? 'accepted' : 'fell back to library');
}
console.log(`\nUsable: ${ok}/${n}. Accepted first time: ${first}/${n}. Attempts by outcome:`, count);
