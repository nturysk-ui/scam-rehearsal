// The learner model. Pure functions, shared by the browser and the tests.
export const TACTICS = {
  pressure:  { name: 'Rushing you',            hint: 'A deadline or threat meant to stop you thinking.' },
  authority: { name: 'Pulling rank',           hint: 'Using a boss, bank or official title so you obey.' },
  secrecy:   { name: 'Keeping you quiet',      hint: 'Asking you not to check with anyone else.' },
  payment:   { name: 'Odd ways to pay',        hint: 'Gift cards, crypto or transfers you cannot undo.' },
  lookalike: { name: 'Lookalike addresses',    hint: 'A sender or link that is almost the real one.' },
  codes:     { name: 'Asking for codes',       hint: 'Requests for passwords, PINs or sign-in codes.' },
  reward:    { name: 'Too good to be true',    hint: 'A prize, refund or job that arrives from nowhere.' }
};
export const TACTIC_IDS = Object.keys(TACTICS);

// Bayesian knowledge tracing parameters.
const START = 0.3, LEARN = 0.12, SLIP = 0.1, BASE_GUESS = 0.1;

export const newLearner = () => ({
  skill: Object.fromEntries(TACTIC_IDS.map(t => [t, { p: START, seen: 0 }])),
  history: []
});

// Sender, subject and each sentence are separate things a person can flag.
export function segments(s) {
  const out = [{ field: 'from', text: s.from }];
  if (s.subject) out.push({ field: 'subject', text: s.subject });
  s.body.split(/\n+/).forEach((para, i) => {
    for (const t of para.split(/(?<=[.!?])\s+/)) if (t.trim()) out.push({ field: 'body', para: i, text: t.trim() });
  });
  return out;
}

export const cuesIn = (s, text) => s.cues.filter(c => text.includes(c.quote));

// Guards against "flag everything": the more of the message someone flags,
// the likelier a hit was luck, so the less it raises their skill estimate.
export function updateSkill(p, hit, flaggedShare) {
  const guess = Math.min(0.9, BASE_GUESS + 0.8 * flaggedShare);
  const post = hit
    ? (p * (1 - SLIP)) / (p * (1 - SLIP) + (1 - p) * guess)
    : (p * SLIP) / (p * SLIP + (1 - p) * (1 - guess));
  return post + (1 - post) * LEARN;
}

export function grade(learner, s, { saysScam, flagged }) {
  const segs = segments(s);
  const share = flagged.length / segs.length;
  const cues = s.cues.map(c => ({ ...c, found: flagged.some(i => segs[i].text.includes(c.quote)) }));
  const skill = structuredClone(learner.skill);
  for (const t of new Set(cues.map(c => c.tactic))) {
    const hit = cues.some(c => c.tactic === t && c.found);
    skill[t] = { p: updateSkill(skill[t].p, hit, share), seen: skill[t].seen + 1 };
  }
  const correct = saysScam === s.isScam;
  const history = [...learner.history, { id: s.id, isScam: s.isScam, saysScam, correct, tactic: s.tactic ?? null }];
  return { learner: { skill, history }, result: { correct, cues } };
}

export function stats(history) {
  const scams = history.filter(h => h.isScam), real = history.filter(h => !h.isScam);
  const right = list => list.filter(h => h.correct).length;
  return {
    rounds: history.length,
    caught: right(scams), scams: scams.length,
    falseAlarms: real.length - right(real), real: real.length,
    first: { right: right(history.slice(0, 5)), of: Math.min(5, history.length) },
    latest: { right: right(history.slice(-5)), of: Math.min(5, history.length) }
  };
}

// Decide what the next message should train.
export function planNext(learner, rand = Math.random) {
  const { history, skill } = learner;
  const st = stats(history);
  // People who distrust everything get more genuine messages.
  const alarmRate = (st.falseAlarms + 0.5) / (st.real + 2);
  const genuineChance = Math.min(0.55, 0.25 + 0.4 * alarmRate);
  const lastTwo = history.slice(-2);
  const forced = lastTwo.length === 2 && lastTwo[0].isScam === lastTwo[1].isScam ? !lastTwo[1].isScam : null;
  // After two of a kind in a row, usually switch, but not predictably.
  let isScam = rand() >= genuineChance;
  if (forced !== null && rand() < 0.5) isScam = forced;

  const last = [...history].reverse().find(h => h.tactic)?.tactic;
  const weights = TACTIC_IDS.map(t => t === last ? 0 : (1 - skill[t].p) ** 2 + 0.25 / (1 + skill[t].seen));
  let r = rand() * weights.reduce((a, b) => a + b, 0), tactic = TACTIC_IDS.find(t => t !== last);
  for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r < 0 && weights[i]) { tactic = TACTIC_IDS[i]; break; } }
  const p = skill[tactic].p;
  return { isScam, tactic, difficulty: p < 0.45 ? 1 : p < 0.75 ? 2 : 3 };
}
