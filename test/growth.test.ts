import { describe, it, expect } from 'vitest';
import { extractInvoice } from '../src/domain/extract.js';
import { validateInvoice } from '../src/domain/validate.js';
import { FakeClient } from '../src/llm/fake.js';
import { makeInvoice, line } from './fixtures.js';

// Worked examples — the pattern to follow.
// Implement the remaining cases from TEST_PLAN.md, then delete this comment.
describe('growth: worked examples', () => {
	it('tolerance boundary: a 0.01 difference passes', () => {
		expect(validateInvoice(makeInvoice({ total: 121.01 }))).toEqual([]);
	});
	it('tolerance boundary: a 0.02 difference fails', () => {
		expect(validateInvoice(makeInvoice({ total: 121.02 })).map((i) => i.code)).toContain('TOTAL_MISMATCH');
	});
	it('accepts a zero-tax invoice', () => {
		expect(validateInvoice(makeInvoice({ taxRate: 0, taxAmount: 0, total: 100 }))).toEqual([]);
	});
	it('accepts a free line item (zero amounts)', () => {
		const inv = makeInvoice({ lineItems: [line('Free sample', 1, 0)], subtotal: 0, taxRate: 0, taxAmount: 0, total: 0 });
		expect(validateInvoice(inv)).toEqual([]);
	});
	it('accepts a correct three-line invoice', async () => {
		const items = [line('A', 2, 10), line('B', 1, 5.5), line('C', 3, 2.25)];
		const inv = makeInvoice({ lineItems: items, subtotal: 32.25, taxRate: 0.1, taxAmount: 3.23, total: 35.48 });
		const r = await extractInvoice('text', new FakeClient(inv));
		expect(r.ok).toBe(true);
	});
	it('rejects double-encoded JSON (a string inside a string)', async () => {
		const r = await extractInvoice('text', new FakeClient(JSON.stringify(JSON.stringify(makeInvoice()))));
		expect(r.ok).toBe(false);
		expect(r.issues[0]?.code).toBe('SCHEMA_ERROR');
	});
	it('strips unknown fields but stays valid', async () => {
		const r = await extractInvoice('text', new FakeClient({ ...makeInvoice(), notes: 'extra' }));
		expect(r.ok).toBe(true);
		expect(Object.keys(r.data ?? {})).not.toContain('notes');
	});
});