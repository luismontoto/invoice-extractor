import { describe, it, expect } from 'vitest';
import { scoreFields } from '../src/eval/score.js';
import { makeInvoice, line } from './fixtures.js';

describe('scoreFields', () => {
	it('marks all fields matching for an identical invoice', () => {
		const inv = makeInvoice();
		expect(scoreFields(inv, inv).every((f) => f.match)).toBe(true);
	});
	it('detects a wrong total', () => {
		const fields = scoreFields(makeInvoice({ total: 999 }), makeInvoice());
		expect(fields.find((f) => f.field === 'total')?.match).toBe(false);
	});
	it('tolerates a 1-cent money difference', () => {
		const fields = scoreFields(makeInvoice({ total: 121.01 }), makeInvoice());
		expect(fields.find((f) => f.field === 'total')?.match).toBe(true);
	});
	it('matches line items regardless of order', () => {
		const a = makeInvoice({ lineItems: [line('A', 1, 10), line('B', 2, 5)], subtotal: 20, taxRate: 0, taxAmount: 0, total: 20 });
		const b = makeInvoice({ lineItems: [line('B', 2, 5), line('A', 1, 10)], subtotal: 20, taxRate: 0, taxAmount: 0, total: 20 });
		expect(scoreFields(a, b).find((f) => f.field === 'lineItems')?.match).toBe(true);
	});
	it('flags a wrong quantity in a line item', () => {
		const a = makeInvoice({ lineItems: [line('A', 3, 10)], subtotal: 30, taxRate: 0, taxAmount: 0, total: 30 });
		const b = makeInvoice({ lineItems: [line('A', 2, 10)], subtotal: 20, taxRate: 0, taxAmount: 0, total: 20 });
		expect(scoreFields(a, b).find((f) => f.field === 'lineItems')?.match).toBe(false);
	});
});