# Scam Rehearsal

Practice on fake scams before a real one finds you. Read a message, highlight what feels wrong, and decide whether to trust it. The app learns which tricks get past you and trains you on those.

Built for ForgeHacks December 2026, AI + Cybersecurity track.

## Run it

You need Node 22.9 or later. There is nothing to install.

```
npm start        # open http://localhost:3000
npm test
```

It works without an AI key, using 14 built-in messages. To turn AI on, copy `env.example` to `.env` and fill in the address, key and model name from any provider with an OpenAI-compatible chat API.

## How it works

1. **Learner model** (`public/engine.js`). Bayesian knowledge tracing estimates your skill at spotting each of seven manipulation tactics. Highlighting everything earns little credit, because the model treats those hits as probable luck.
2. **Planner** (`public/engine.js`). Picks the next tactic and difficulty from your weak spots. If you distrust genuine messages, it sends you more of them.
3. **Writer** (`lib/ai.js`). A language model writes a new message for that plan and labels its own warning signs with exact quotes.
4. **Rule check** (`lib/ai.js`). Code rejects messages with listed real brands, real web addresses, phone-like numbers, or quotes that aren't in the text.
5. **Blind check** (`lib/ai.js`). A second AI call sees only what the learner sees. If it can't reach the intended answer, the message is rejected and rewritten.
6. **Fallback** (`lib/library.js`). After three failed attempts, a built-in message is used.

## Safety

- All organisations are invented, and all addresses use the reserved `.example` domain.
- Visitors can't type instructions to the AI. The server accepts only a tactic, a difficulty, and scam or genuine.
- No accounts. Progress stays in the browser.

## Measure the AI

`npm run eval -- 20` generates 20 messages and reports how many pass the checks, and how many pass first time.

Results (Dec 26, 2026, writer openai/gpt-oss-120b, checker openai/gpt-oss-20b): 9 of 12 messages passed every check, 6 on the first draft. The checks rejected 12 drafts: 11 by the rules and 1 by the blind check. Rounds that fail three times use a built-in message.

## Limits

- Skill estimates use hand-set parameters and haven't been validated in a study.
- The brand filter is a fixed list, so it can't catch every real name.
- Messages are in English only.

## Built with

Node, plain HTML, CSS and JavaScript. Claude was used as a coding assistant.
