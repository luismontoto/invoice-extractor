# invoice-extractor

Extract structured invoice data from raw text with an LLM — **validated by schema + business rules, never trusted blindly.** TDD, test-gated, human-reviewed.

> Proyecto 1 of my AI engineering plan. The point is not "call a model"; it's **guaranteeing what the model produces** with independent gates. Same philosophy as my [coding-agent workflow](https://luismontoto.dev/blog/how-i-work-with-coding-agents).

## Problem

LLMs can read an invoice and emit JSON, but they hallucinate numbers, drop fields, and break arithmetic. A demo that "works once" is not a product. This extractor treats model output as **untrusted input** and verifies it.

## Design

```
raw text ──> LlmClient (boundary) ──> parse JSON ──> Zod schema ──> business rules ──> ExtractionResult
                                          │              │               │
                                       PARSE_ERROR   SCHEMA_ERROR   *_MISMATCH issues
```

- **Pure domain** (`src/domain/`): schema, validation, orchestration. No network, no framework.
- **`LlmClient` interface**: tests inject a `FakeClient` (test double); production injects a real OpenAI-compatible client (`src/llm/openai.ts`, via `fetch`, no SDK).
- **Three independent gates** on the output: JSON parse → Zod schema → business rules (money must add up).
- **Graceful failure**: bad output becomes a structured `{ ok, confidence, data, issues }`, never a thrown exception or a silent pass.

## Run

```bash
npm install
npm run gates        # test + typecheck + lint  (no API key needed)
```

Real extraction (needs a key):

```bash
export OPENAI_API_KEY=sk-...
# optional: OPENAI_BASE_URL (OpenRouter/local), OPENAI_MODEL (default gpt-4o-mini)
npm run extract -- examples/sample-invoice.txt
```

## Test philosophy: discriminating cases

A test that passes for *any* implementation proves nothing. The set is built to **distinguish** correct from plausible-but-wrong code:

- `quantity = 3` with `amount = unitPrice` → an implementation that ignores quantity must fail (`LINE_AMOUNT_MISMATCH`).
- `0.1 + 0.2` → tolerance must accept correct rounding, not reject it.
- Wrong `total` with everything else right → must flag `TOTAL_MISMATCH` and still return the data.
- Malformed JSON / client throws → must fail gracefully, not crash.

Current: ~24 cases. **Roadmap: grow to 50+**, then add an eval harness (score the real model against this set, regression-run on every prompt/model change).

## Gates

| Gate | Command | Claim |
|---|---|---|
| Tests | `npm test` | behaviour is correct |
| Types | `npm run typecheck` | the code is well-typed |
| Lint | `npm run lint` | conventions hold |

One green checkmark is not evidence. All three must pass.

## Roadmap

- [x] Pure domain + schema + business validation
- [x] Fake client + discriminating test set (~24)
- [x] Real OpenAI-compatible client + CLI
- [ ] Grow test set to 50+ (more currencies, multi-page, credit notes, missing fields)
- [x] Eval harness scaffold (`npm run eval`, `npm run eval:compare`) — grow corpus to 50
- [ ] PDF input (pdf-parse) → same domain
- [ ] Tracing + cost logging

## License

MIT (tooling). Part of my open career ledger: https://github.com/luismontoto/career-ledger