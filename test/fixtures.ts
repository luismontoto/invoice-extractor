import type { Invoice } from '../src/domain/schema.js';

/** A consistent invoice. Override fields to build discriminating cases. */
export function makeInvoice(overrides: Partial<Invoice> = {}): Invoice {
	return {
		invoiceNumber: 'INV-001',
		issuer: 'Acme SL',
		issueDate: '2026-01-15',
		currency: 'EUR',
		lineItems: [{ description: 'Widget', quantity: 2, unitPrice: 50, amount: 100 }],
		subtotal: 100,
		taxRate: 0.21,
		taxAmount: 21,
		total: 121,
		...overrides,
	};
}