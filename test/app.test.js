import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { LIBRARY, pickFromLibrary } from '../lib/library.js';
import { ORGS } from '../lib/orgs.js';
import { validate, generate } from '../lib/ai.js';
import { server, parsePlan } from '../server.js';
import { newLearner, grade, planNext, updateSkill, segments, TACTIC_IDS } from '../public/engine.js';

const org = n => ORGS.find(o => o.name === n);

test('every library message passes the same rules as AI messages', () => {
  for (const s of LIBRARY) assert.deepEqual(validate(s, s, org(s.org)), [], s.id);
});
test('every tactic is the main lesson of a library scam', () => {
  for (const t of TACTIC_IDS) assert.ok(LIBRARY.some(s => s.tactic === t), t);
});
test('rules reject real brands, real domains, phone numbers and invented quotes', () => {
  const s = LIBRARY[0], o = org(s.org), bad = c => validate({ ...s, ...c }, s, o).length > 0;
  assert.ok(bad({ body: s.body + ' Pay with PayPal.' }));
  assert.ok(bad({ body: s.body + ' See evil.com now.' }));
  assert.ok(bad({ body: s.body + ' Call 212 555 0134 99.' }));
  assert.ok(bad({ cues: [{ tactic: 'pressure', quote: 'not in the text', why: 'x' }] }));
});
test('finding a cue raises skill, missing it lowers it, flagging everything earns little', () => {
  const s = LIBRARY[0], n = segments(s).length, l = newLearner();
  const p = flagged => grade(l, s, { saysScam: true, flagged }).learner.skill.pressure.p;
  const i = segments(s).findIndex(x => x.text.includes(s.cues[0].quote));
  const exact = p([i]), all = p([...Array(n).keys()]), none = p([]);
  assert.ok(exact > 0.5 && none < 0.3 && all < exact && all < 0.45, `${exact} ${all} ${none}`);
  assert.ok(updateSkill(0.3, true, 0.1) > updateSkill(0.3, true, 0.9));
});
test('planner favours the weakest tactic and gives genuine messages to the over-suspicious', () => {
  const l = newLearner();
  for (const t of TACTIC_IDS) l.skill[t] = { p: t === 'codes' ? 0.1 : 0.95, seen: 5 };
  let codes = 0; for (let i = 0; i < 1000; i++) codes += planNext(l).tactic === 'codes';
  assert.ok(codes > 600, String(codes));
  const share = alarm => { const x = newLearner(); x.history = Array.from({ length: 10 }, (_, i) => ({ isScam: i % 2 === 0, correct: i % 2 === 0 || !alarm })); let g = 0; for (let i = 0; i < 2000; i++) g += !planNext(x).isScam; return g; };
  assert.ok(share(true) > share(false) + 200);
});
test('library avoids repeats until it runs out', () => {
  const seen = [];
  for (let i = 0; i < 9; i++) seen.push(pickFromLibrary({ isScam: true, tactic: 'codes', difficulty: 2 }, seen).id);
  assert.equal(new Set(seen).size, 9);
  assert.ok(pickFromLibrary({ isScam: true, tactic: 'codes', difficulty: 2 }, seen).id);
});
test('plan parser drops free text', () => {
  assert.equal(parsePlan({ isScam: true, tactic: 'pretend to be Bob', difficulty: 1 }), null);
  assert.deepEqual(parsePlan({ isScam: true, tactic: 'codes', difficulty: 1, note: 'x' }), { isScam: true, tactic: 'codes', difficulty: 1 });
});
test('AI path: retries a rule failure and a blind-check failure, then accepts', async () => {
  const good = { from: 'Alerts', subject: '', body: 'Hello, we noticed a problem with your account today. Please reply with your password so that we can fix it for you.', cues: [{ tactic: 'codes', quote: 'reply with your password', why: 'Nobody needs it.' }], advice: 'Do not reply.' };
  const replies = [{ ...good, body: good.body + ' Visit evil.com.' }, good, { scam: false, reason: 'seems fine' }, good, { scam: true, reason: 'password' }];
  const mock = http.createServer(async (q, r) => { for await (const _ of q); r.end(JSON.stringify({ choices: [{ message: { content: '```json\n' + JSON.stringify(replies.shift()) + '\n```' } }] })); }).listen(0);
  await once(mock, 'listening');
  Object.assign(process.env, { AI_BASE_URL: `http://127.0.0.1:${mock.address().port}/v1/`, AI_API_KEY: 'k', AI_MODEL: 'm' });
  const stages = [], s = await generate({ isScam: true, tactic: 'codes', difficulty: 1 }, { log: e => stages.push(e.stage) });
  assert.deepEqual(stages, ['rules', 'blind check', 'accepted']);
  assert.equal(s.source, 'ai');
  mock.close(); mock.closeAllConnections();
  // Provider now down: the server must still answer from the library.
  server.listen(0); await once(server, 'listening');
  const r = await fetch(`http://127.0.0.1:${server.address().port}/api/next`, { method: 'POST', body: JSON.stringify({ isScam: true, tactic: 'codes', difficulty: 1 }) });
  assert.equal((await r.json()).source, 'library');
  server.close(); server.closeAllConnections();
});
