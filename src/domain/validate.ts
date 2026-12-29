import type { Invoice } from './schema.js';

export type IssueCode =
	| 'LINE_AMOUNT_MISMATCH'
	| 'SUBTOTAL_MISMATCH'
	| 'TAX_MISMATCH'
	| 'TOTAL_MISMATCH'
	| 'PARSE_ERROR'
	| 'SCHEMA_ERROR'
	| 'CLIENT_ERROR';

export interface Issue {
	code: IssueCode;
	severity: 'error' | 'warning';
	message: string;
	path?: string;
}

const round2 = (n: number): number => Math.round(n * 100) / 100;
// Compare money in integer cents to avoid float noise at the tolerance boundary
// (e.g. 121.01 - 121 === 0.010000000000005116 in IEEE-754). 1 cent of tolerance.
const cents = (n: number): number => Math.round(n * 100);
const eq = (a: number, b: number): boolean => Math.abs(cents(a) - cents(b)) <= 1;

/**
 * Business rules the schema cannot express: the money must add up.
 * These are the "evals" of the extraction — independent of how the model produced the numbers.
 */
export function validateInvoice(inv: Invoice): Issue[] {
	const issues: Issue[] = [];

	inv.lineItems.forEach((li, i) => {
		if (!eq(li.amount, li.quantity * li.unitPrice)) {
			issues.push({
				code: 'LINE_AMOUNT_MISMATCH',
				severity: 'error',
				message: `line ${i}: amount ${li.amount} != quantity ${li.quantity} x unitPrice ${li.unitPrice}`,
				path: `lineItems[${i}].amount`,
			});
		}
	});

	const sum = round2(inv.lineItems.reduce((acc, li) => acc + li.amount, 0));
	if (!eq(sum, inv.subtotal)) {
		issues.push({ code: 'SUBTOTAL_MISMATCH', severity: 'error', message: `sum of line amounts ${sum} != subtotal ${inv.subtotal}`, path: 'subtotal' });
	}
	if (!eq(inv.taxAmount, inv.subtotal * inv.taxRate)) {
		issues.push({ code: 'TAX_MISMATCH', severity: 'error', message: `taxAmount ${inv.taxAmount} != subtotal ${inv.subtotal} x taxRate ${inv.taxRate}`, path: 'taxAmount' });
	}
	if (!eq(inv.total, inv.subtotal + inv.taxAmount)) {
		issues.push({ code: 'TOTAL_MISMATCH', severity: 'error', message: `total ${inv.total} != subtotal ${inv.subtotal} + taxAmount ${inv.taxAmount}`, path: 'total' });
	}

	return issues;
}