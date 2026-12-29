# Test plan — grow from 29 to 50+

Goal: a **discriminating** set. Each case must distinguish a correct implementation from a plausible-but-wrong one. A test that passes for any implementation proves nothing.

Current: 22 base + 7 worked examples (`test/growth.test.ts`) = **29**. Implement the cases below (your block), run `npm run gates`, commit. Tick them off as you go.

Pattern: build with `makeInvoice({ ... })` and `line(desc, qty, price)` from `test/fixtures.ts`. Assert on `validateInvoice(...)` codes, `invoiceSchema.safeParse(...).success`, or `extractInvoice(text, new FakeClient(payload))`.

## A. Schema edges → `SCHEMA_ERROR` / `safeParse` false
- [ ] missing `invoiceNumber`
- [ ] missing `issuer`
- [ ] missing `issueDate`
- [ ] missing `currency`
- [ ] missing `lineItems`
- [ ] missing `subtotal`
- [ ] missing `taxRate`
- [ ] missing `taxAmount`
- [ ] empty `invoiceNumber` (`''`)
- [ ] empty `issuer` (`''`)
- [ ] empty line-item `description` (`''`)
- [ ] currency with 2 letters (`'EU'`)
- [ ] currency with 4 letters (`'EURO'`)
- [ ] date `'2026/01/15'` (wrong separator)
- [ ] date with time `'2026-01-15T10:00:00Z'`
- [ ] `quantity` = 0
- [ ] negative `unitPrice`
- [ ] negative `amount`
- [ ] negative `taxRate`
- [ ] negative `subtotal`
- [ ] `lineItems` is an object, not an array
- [ ] `taxRate` exactly 1 → **valid** edge
- [ ] `taxRate` exactly 0 → **valid** edge

## B. Business-rule boundaries & combinations
- [ ] line `amount` off by 0.01 → passes; off by 0.02 → `LINE_AMOUNT_MISMATCH` (tolerance per line)
- [ ] `subtotal` off by 0.01 → passes (boundary)
- [ ] `taxAmount` off by 0.02 → `TAX_MISMATCH`
- [ ] two lines, one correct one wrong → only the wrong line flagged (check `path`)
- [ ] all four mismatches at once → ≥4 issues, all codes present
- [ ] large amounts (1e6) still consistent → no issues
- [ ] ten correct lines → sum matches subtotal
- [ ] rounding: `line('x', 3, 0.333)` → amount 1.0; keep totals consistent → no issues

## C. Orchestration / client behavior
- [ ] client returns `null` → `SCHEMA_ERROR`, `ok:false`
- [ ] client returns a number → `SCHEMA_ERROR`
- [ ] client returns an array → `SCHEMA_ERROR`
- [ ] valid JSON string with leading/trailing whitespace → `ok:true`
- [ ] object with extra nested unknown fields → stripped, `ok:true`
- [ ] confidence is `'high'` only with zero issues; `'low'` when any error
- [ ] `data` preserved even when `ok:false` (business mismatch)
- [ ] issues carry the right `path` (`'total'`, `'lineItems[0].amount'`, …)

## D. Realistic / multi-currency
- [ ] USD invoice, consistent → `ok:true`
- [ ] GBP invoice, consistent → `ok:true`
- [ ] tax-exempt invoice: `total == subtotal`, `taxRate 0`
- [ ] single free item, all zeros → `ok:true`

## Design decision (discuss before coding)
- [ ] **Credit notes / refunds** need negative totals. The current schema forbids negatives. Decide: extend the schema (allow negatives for a `kind: 'credit-note'`) or keep a separate schema? This is a design choice, not just a test — write down your decision first.

## Definition of done for this block
- `npm run gates` green (tests + types + lint).
- ≥50 tests total.
- Each new test has a one-line comment saying **what wrong implementation it catches**.
- Commit with a message like `test: grow discriminating set to 50 (schema edges, boundaries, orchestration)`.