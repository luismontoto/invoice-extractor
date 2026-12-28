# AGENTS.md

## Verification gates (all three must pass)

```
npm test            # vitest run
npm run typecheck   # tsc --noEmit
npm run lint        # oxlint
```

Or `npm run gates`. Generated code is untrusted until it passes all three.

## Principles

- Domain logic stays pure (`src/domain/`): no network, no framework, fully unit-tested.
- The model is a boundary (`LlmClient`). Tests use `FakeClient`; never hit the network in tests.
- Test data must be **discriminating**: choose values that distinguish a correct implementation from a plausible-but-wrong one (e.g. quantity != 1).
- Bad model output is a structured failure (`ok: false` + issues), never a throw or a silent pass.
- A test that can be edited to make itself pass is not a test. Fix the code, not the test.

## Style

- TypeScript strict, ESM (`NodeNext`), relative imports use `.js` extensions.
- Tabs for indentation. Zod for schema. Vitest for tests.