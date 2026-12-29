import type { Invoice } from '../domain/schema.js';
import type { FieldResult } from './types.js';

const cents = (n: number): number => Math.round(n * 100);
const moneyEq = (a: number, b: number): boolean => Math.abs(cents(a) - cents(b)) <= 1;
const rateEq = (a: number, b: number): boolean => Math.abs(a - b) <= 0.001;
const norm = (s: string): string => s.trim().toLowerCase();

/** Deterministic, ground-truth scoring. No LLM-as-judge needed: we know the right answer. */
export function scoreFields(actual: Invoice, expected: Invoice): FieldResult[] {
	const results: FieldResult[] = [];

	for (const f of ['invoiceNumber', 'issuer', 'currency'] as const) {
		results.push({ field: f, expected: expected[f], actual: actual[f], match: norm(actual[f]) === norm(expected[f]) });
	}
	results.push({ field: 'issueDate', expected: expected.issueDate, actual: actual.issueDate, match: actual.issueDate === expected.issueDate });

	for (const f of ['subtotal', 'taxAmount', 'total'] as const) {
		results.push({ field: f, expected: expected[f], actual: actual[f], match: moneyEq(actual[f], expected[f]) });
	}
	results.push({ field: 'taxRate', expected: expected.taxRate, actual: actual.taxRate, match: rateEq(actual.taxRate, expected.taxRate) });

	results.push({ field: 'lineItems', expected: expected.lineItems, actual: actual.lineItems, match: lineItemsMatch(actual.lineItems, expected.lineItems) });

	return results;
}

function lineItemsMatch(a: Invoice['lineItems'], b: Invoice['lineItems']): boolean {
	if (a.length !== b.length) return false;
	const sort = (xs: Invoice['lineItems']): Invoice['lineItems'] => [...xs].sort((x, y) => norm(x.description).localeCompare(norm(y.description)));
	const sa = sort(a);
	const sb = sort(b);
	return sa.every((li, i) => {
		const e = sb[i];
		return e !== undefined && norm(li.description) === norm(e.description) && li.quantity === e.quantity && moneyEq(li.unitPrice, e.unitPrice) && moneyEq(li.amount, e.amount);
	});
}