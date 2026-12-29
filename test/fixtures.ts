import type { Invoice, LineItem } from '../src/domain/schema.js';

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

/** Build a correct line item: amount = quantity x unitPrice, rounded to cents. */
export function line(description: string, quantity: number, unitPrice: number): LineItem {
	return { description, quantity, unitPrice, amount: Math.round(quantity * unitPrice * 100) / 100 };
}