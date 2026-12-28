import { describe, it, expect } from 'vitest';
import { invoiceSchema } from '../src/domain/schema.js';
import { makeInvoice } from './fixtures.js';

describe('invoiceSchema', () => {
	it('accepts a valid invoice', () => {
		expect(invoiceSchema.safeParse(makeInvoice()).success).toBe(true);
	});
	it('rejects empty lineItems', () => {
		expect(invoiceSchema.safeParse(makeInvoice({ lineItems: [] })).success).toBe(false);
	});
	it('rejects negative quantity', () => {
		const inv = makeInvoice({ lineItems: [{ description: 'x', quantity: -1, unitPrice: 10, amount: -10 }] });
		expect(invoiceSchema.safeParse(inv).success).toBe(false);
	});
	it('rejects lowercase currency', () => {
		expect(invoiceSchema.safeParse(makeInvoice({ currency: 'eur' })).success).toBe(false);
	});
	it('rejects a non-ISO date', () => {
		expect(invoiceSchema.safeParse(makeInvoice({ issueDate: '15/01/2026' })).success).toBe(false);
	});
	it('rejects taxRate above 1', () => {
		expect(invoiceSchema.safeParse(makeInvoice({ taxRate: 21 })).success).toBe(false);
	});
});