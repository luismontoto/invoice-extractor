import { describe, it, expect } from 'vitest';
import { validateInvoice } from '../src/domain/validate.js';
import type { Invoice } from '../src/domain/schema.js';
import { makeInvoice } from './fixtures.js';

const codes = (inv: Invoice): string[] => validateInvoice(inv).map((i) => i.code);

describe('validateInvoice (business rules)', () => {
	it('passes a consistent invoice', () => {
		expect(validateInvoice(makeInvoice())).toEqual([]);
	});

	// Discriminating: quantity = 3. An implementation that ignores quantity
	// (amount == unitPrice) passes qty=1 cases but MUST fail here.
	it('flags a line amount that ignores quantity', () => {
		const inv = makeInvoice({
			lineItems: [{ description: 'Widget', quantity: 3, unitPrice: 10, amount: 10 }],
			subtotal: 10,
			taxRate: 0,
			taxAmount: 0,
			total: 10,
		});
		expect(codes(inv)).toContain('LINE_AMOUNT_MISMATCH');
	});

	it('accepts a correct multi-quantity line', () => {
		const inv = makeInvoice({
			lineItems: [{ description: 'Widget', quantity: 3, unitPrice: 10, amount: 30 }],
			subtotal: 30,
			taxRate: 0,
			taxAmount: 0,
			total: 30,
		});
		expect(validateInvoice(inv)).toEqual([]);
	});

	it('flags a subtotal that does not match the sum of lines', () => {
		expect(codes(makeInvoice({ subtotal: 90 }))).toContain('SUBTOTAL_MISMATCH');
	});
	it('flags tax that does not match subtotal * rate', () => {
		expect(codes(makeInvoice({ taxAmount: 20 }))).toContain('TAX_MISMATCH');
	});
	it('flags a total that does not match subtotal + tax', () => {
		expect(codes(makeInvoice({ total: 120 }))).toContain('TOTAL_MISMATCH');
	});
	it('tolerates floating point rounding (0.1 + 0.2)', () => {
		const inv = makeInvoice({
			lineItems: [
				{ description: 'a', quantity: 1, unitPrice: 0.1, amount: 0.1 },
				{ description: 'b', quantity: 1, unitPrice: 0.2, amount: 0.2 },
			],
			subtotal: 0.3,
			taxRate: 0,
			taxAmount: 0,
			total: 0.3,
		});
		expect(validateInvoice(inv)).toEqual([]);
	});
	it('reports multiple independent issues at once', () => {
		const c = codes(makeInvoice({ subtotal: 90, taxAmount: 20, total: 120 }));
		expect(c).toEqual(expect.arrayContaining(['SUBTOTAL_MISMATCH', 'TAX_MISMATCH', 'TOTAL_MISMATCH']));
	});
});