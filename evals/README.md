# Evals

Measure how well the **real model** extracts invoices, against a labeled corpus. Deterministic scoring (we know the ground truth — no LLM-as-judge needed for structured fields).

## Run

```bash
export OPENAI_API_KEY=sk-...
# optional: OPENAI_MODEL (default gpt-4o-mini), OPENAI_BASE_URL (OpenRouter/local)
npm run eval                       # runs the corpus, writes evals/reports/<timestamp>.json + .md
npm run eval:compare -- evals/reports/<before>.json evals/reports/<after>.json
```

Tests for the harness itself need **no key** (they use `FakeClient`): `npm test`.

## Metrics

| Metric | Meaning |
|---|---|
| **Exact match** | all fields correct |
| **Field accuracy** | fraction of fields correct (money within 1 cent) |
| **Gate pass (ok)** | passed schema + business gates |
| **Business consistency** | schema-valid and zero arithmetic issues |
| **Per-field accuracy** | which fields the model gets wrong |
| **Avg latency / errors** | cost/robustness signals |

## The before/after workflow (this is the point)

1. Run `npm run eval` → baseline report.
2. Change **one thing** (prompt, model, chunking, temperature).
3. Run again → new report.
4. `npm run eval:compare` → measured delta. That delta is your evidence, and your blog post.

> Evals are TDD for non-deterministic systems: a regression suite for model behavior.

## Grow the corpus

`src/eval/corpus.ts` starts with 6 cases. Mirror `TEST_PLAN.md` categories and grow to 50+. Each case = realistic input text + ground-truth invoice. Add nasty cases: missing fields, ambiguous totals, multi-currency, prose emails, credit notes (after the schema decision).

## Structure

```
src/eval/
├── types.ts       EvalCase, CaseResult, EvalReport
├── score.ts       pure ground-truth scoring (money in cents)
├── run.ts         runner: extraction pipeline + aggregation
├── report.ts      Markdown + before/after diff
├── corpus.ts      labeled cases (grow this)
├── cli.ts         npm run eval
└── compare-cli.ts npm run eval:compare
```