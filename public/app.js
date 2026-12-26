import { TACTICS, TACTIC_IDS, newLearner, segments, cuesIn, grade, stats, planNext } from './engine.js';

const KEY = 'scam-rehearsal-1', $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

let learner = load(), current, flagged = new Set(), upcoming, turn = 0;

function load() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (v?.history && TACTIC_IDS.every(t => v.skill?.[t])) return v; } catch {}
  return newLearner();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(learner)); } catch {} }

async function fetchNext() {
  const plan = learner.history.length ? planNext(learner) : { isScam: true, tactic: 'pressure', difficulty: 1 };
  const r = await fetch('/api/next', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...plan, seen: learner.history.map(h => h.id) }) });
  if (!r.ok) throw new Error('Request failed');
  return r.json();
}
const prefetch = () => { upcoming = fetchNext(); upcoming.catch(() => {}); };

function segNode(seg, i, result) {
  const n = el('span', { className: 'seg' });
  if (!result) {
    n.textContent = seg.text;
    n.tabIndex = 0; n.setAttribute('role', 'button'); n.setAttribute('aria-pressed', 'false');
    const toggle = () => { flagged.has(i) ? flagged.delete(i) : flagged.add(i); n.setAttribute('aria-pressed', flagged.has(i)); };
    n.onclick = toggle;
    n.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } };
    return n;
  }
  if (flagged.has(i)) n.style.backgroundSize = '100% 82%';
  // Mark the exact words that gave the scam away.
  let rest = seg.text;
  const cues = result.cues.filter(c => cuesIn(current, seg.text).some(x => x.quote === c.quote)).sort((a, b) => seg.text.indexOf(a.quote) - seg.text.indexOf(b.quote));
  for (const c of cues) {
    const at = rest.indexOf(c.quote); if (at < 0) continue;
    n.append(rest.slice(0, at), el('mark', { className: c.found ? 'found' : 'missed', textContent: c.quote }));
    rest = rest.slice(at + c.quote.length);
  }
  n.append(rest);
  return n;
}

function drawMessage(result) {
  const box = $('message'); box.replaceChildren(); box.className = current.channel + (result ? ' done' : '');
  $('know').textContent = current.know;
  $('source').textContent = current.source === 'ai' ? 'Practice message. Written by AI for this round, then checked by a second AI.' : 'Practice message from the built-in library.';
  const head = el('dl'); box.append(head);
  let para, last = null;
  segments(current).forEach((s, i) => {
    const node = segNode(s, i, result);
    if (s.field !== 'body') return head.append(el('div', {}, el('dt', { textContent: s.field === 'from' ? 'From' : 'Subject' }), el('dd', {}, node)));
    if (s.para !== last) { para = el('p'); box.append(para); last = s.para; }
    para.append(node, ' ');
  });
}

function askPanel() {
  const first = !learner.history.length;
  $('panel').replaceChildren(
    first ? el('h1', { textContent: 'Practice on fake scams before a real one finds you' }) : el('h2', { textContent: 'Would you trust this one?' }),
    el('p', { textContent: first ? 'Read the message. Tap any part that feels wrong to highlight it, then decide. Some messages are genuine, so distrusting everything won’t work.' : 'Highlight anything that feels wrong, then decide.' }),
    el('div', { className: 'choices' },
      el('button', { textContent: 'It’s a scam', onclick: () => answer(true) }),
      el('button', { textContent: 'It’s genuine', className: 'alt', onclick: () => answer(false) })));
}

function answer(saysScam) {
  const out = grade(learner, current, { saysScam, flagged: [...flagged] });
  learner = out.learner; save(); prefetch();
  drawMessage(out.result); drawProgress();
  const { correct, cues } = out.result, missed = cues.filter(c => !c.found).length;
  const title = correct ? (current.isScam ? 'Right, it’s a scam' : 'Right, it’s genuine') : (current.isScam ? 'This one was a scam' : 'This one was genuine');
  const line = !current.isScam ? (correct ? 'Knowing what to trust matters too.' : 'Being careful is good, but real messages need answers too.')
    : missed === 0 ? 'You found every warning sign.' : `You highlighted ${cues.length - missed} of ${cues.length} warning signs.`;
  const list = el('ul', { className: 'cues' }, ...cues.map(c => el('li', {},
    el('b', {}, TACTICS[c.tactic].name + ' ', el('span', { className: 'state ' + (c.found ? 'found-t' : 'missed-t'), textContent: c.found ? '(found)' : '(missed)' })), c.why)));
  $('panel').replaceChildren(el('h2', { textContent: title }), el('p', { textContent: line }), ...(cues.length ? [list] : []),
    el('p', {}, el('strong', { textContent: current.isScam ? 'What to do: ' : 'Why you can trust it: ' }), current.advice),
    el('div', { className: 'choices' }, el('button', { textContent: 'Next message', onclick: next })));
  $('panel').focus({ preventScroll: innerWidth > 800 });
}

function drawProgress() {
  const s = stats(learner.history), box = $('score');
  box.replaceChildren(el('h2', { textContent: 'What gets past you' }));
  let t = 'Answer a few messages and this will show which tricks work on you. The next messages will focus on those.';
  if (s.rounds) t = `Scams caught: ${s.caught} of ${s.scams}. Genuine messages wrongly distrusted: ${s.falseAlarms} of ${s.real}.`;
  if (s.rounds >= 10) t += ` Your first five answers: ${s.first.right} right. Your latest five: ${s.latest.right} right.`;
  box.append(el('p', { textContent: t }));
  $('tactics').replaceChildren(...TACTIC_IDS.map(id => {
    const k = learner.skill[id], pct = k.seen ? Math.round(k.p * 100) : 0;
    const fill = el('i'); fill.style.width = pct + '%';
    return el('li', {}, el('b', { textContent: TACTICS[id].name }), el('div', { className: 'bar' }, fill),
      el('small', { textContent: !k.seen ? 'Not tested yet' : pct < 45 ? 'Still fools you' : pct < 75 ? 'Getting there' : 'You usually spot this' }));
  }));
}

async function next() {
  const mine = ++turn;
  $('panel').replaceChildren(el('h2', { textContent: 'Preparing your next message…' }));
  try {
    const s = await (upcoming ?? fetchNext()); if (mine !== turn) return;
    current = s; upcoming = null; flagged = new Set(); drawMessage(); askPanel();
    if (innerWidth <= 800) $('stage').scrollIntoView();
  } catch {
    if (mine !== turn) return; upcoming = null;
    $('panel').replaceChildren(el('h2', { textContent: 'The next message didn’t load' }), el('p', { textContent: 'Check your connection, then try again. Your progress is saved.' }),
      el('div', { className: 'choices' }, el('button', { textContent: 'Try again', onclick: next })));
  }
}
$('reset').onclick = () => { if (confirm('Clear all your progress?')) { learner = newLearner(); save(); upcoming = null; drawProgress(); next(); } };
drawProgress(); next();
