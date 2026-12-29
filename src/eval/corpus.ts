import type { EvalCase } from './types.js';
import type { Invoice, LineItem } from '../domain/schema.js';

const li = (description: string, quantity: number, unitPrice: number): LineItem => ({
	description,
	quantity,
	unitPrice,
	amount: Math.round(quantity * unitPrice * 100) / 100,
});
const sum = (xs: LineItem[]): number => Math.round(xs.reduce((a, x) => a + x.amount, 0) * 100) / 100;

/** Build a business-consistent expected invoice from lines + tax rate. */
function invoice(p: { invoiceNumber: string; issuer: string; issueDate: string; currency: string; lineItems: LineItem[]; taxRate: number }): Invoice {
	const subtotal = sum(p.lineItems);
	const taxAmount = Math.round(subtotal * p.taxRate * 100) / 100;
	const total = Math.round((subtotal + taxAmount) * 100) / 100;
	return { ...p, subtotal, taxAmount, total };
}

/** Starter corpus (6). Grow to 50+ — mirror TEST_PLAN.md categories. Each case needs realistic input text + ground truth. */
export const corpus: EvalCase[] = [
	{
		id: 'simple-eur',
		category: 'valid',
		input: 'INVOICE INV-2026-0142\nFrom: Talleres Garcia SL\nDate: 2026-02-03\nCurrency: EUR\nItems:\n- 2 x Brake pad set @ 45.00 = 90.00\n- 1 x Oil filter @ 12.50 = 12.50\nSubtotal: 102.50\nVAT (21%): 21.53\nTotal: 124.03',
		expected: invoice({ invoiceNumber: 'INV-2026-0142', issuer: 'Talleres Garcia SL', issueDate: '2026-02-03', currency: 'EUR', lineItems: [li('Brake pad set', 2, 45), li('Oil filter', 1, 12.5)], taxRate: 0.21 }),
	},
	{
		id: 'zero-tax',
		category: 'valid',
		input: 'INVOICE INV-0007\nFrom: Consulting Norte\nDate: 2026-01-10\nCurrency: EUR\n- 1 x Advisory session @ 200.00 = 200.00\nSubtotal: 200.00\nVAT (0%): 0.00\nTotal: 200.00',
		expected: invoice({ invoiceNumber: 'INV-0007', issuer: 'Consulting Norte', issueDate: '2026-01-10', currency: 'EUR', lineItems: [li('Advisory session', 1, 200)], taxRate: 0 }),
	},
	{
		id: 'multi-line',
		category: 'valid',
		input: 'Invoice INV-0310\nIssuer: Studio Sur\nDate: 2026-04-02\nCurrency: EUR\n10 x Design @ 60.00 = 600.00\n1 x Hosting @ 15.00 = 15.00\n3 x Support @ 25.00 = 75.00\nSubtotal: 690.00\nVAT 21%: 144.90\nTotal: 834.90',
		expected: invoice({ invoiceNumber: 'INV-0310', issuer: 'Studio Sur', issueDate: '2026-04-02', currency: 'EUR', lineItems: [li('Design', 10, 60), li('Hosting', 1, 15), li('Support', 3, 25)], taxRate: 0.21 }),
	},
	{
		id: 'free-item',
		category: 'edge',
		input: 'INVOICE INV-0450\nFrom: Shop East\nDate: 2026-05-15\nCurrency: EUR\n- 2 x Paid widget @ 30.00 = 60.00\n- 1 x Free sticker @ 0.00 = 0.00\nSubtotal: 60.00\nVAT 21%: 12.60\nTotal: 72.60',
		expected: invoice({ invoiceNumber: 'INV-0450', issuer: 'Shop East', issueDate: '2026-05-15', currency: 'EUR', lineItems: [li('Paid widget', 2, 30), li('Free sticker', 1, 0)], taxRate: 0.21 }),
	},
	{
		id: 'rounding',
		category: 'edge',
		input: 'Invoice INV-0501\nIssuer: Gadget Co\nDate: 2026-06-01\nCurrency: EUR\n3 x Gadget @ 19.99 = 59.97\nSubtotal: 59.97\nVAT 21%: 12.59\nTotal: 72.56',
		expected: invoice({ invoiceNumber: 'INV-0501', issuer: 'Gadget Co', issueDate: '2026-06-01', currency: 'EUR', lineItems: [li('Gadget', 3, 19.99)], taxRate: 0.21 }),
	},
	{
		id: 'prose-email',
		category: 'noisy',
		input: 'Hi! Please find our invoice INV-0099 from Acme SL dated 2026-03-01 (EUR). We billed 1 x Setup @ 150.00. Subtotal 150.00, VAT 21% = 31.50, Total 181.50. Thanks!',
		expected: invoice({ invoiceNumber: 'INV-0099', issuer: 'Acme SL', issueDate: '2026-03-01', currency: 'EUR', lineItems: [li('Setup', 1, 150)], taxRate: 0.21 }),
	},
];