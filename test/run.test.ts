import { describe, it, expect } from 'vitest';
import { runEval } from '../src/eval/run.js';
import { FakeClient } from '../src/llm/fake.js';
import { makeInvoice } from './fixtures.js';
import type { EvalCase } from '../src/eval/types.js';
import type { Invoice } from '../src/domain/schema.js';

const opts = { model: 'fake', baseUrl: 'local', promptVersion: 'test' };
const caseOf = (expected: Invoice): EvalCase[] => [{ id: 'c1', input: 'text', expected }];

describe('runEval (fake client)', () => {
	it('scores a perfect extraction as exact match', async () => {
		const inv = makeInvoice();
		const report = await runEval(caseOf(inv), new FakeClient(inv), opts);
		expect(report.metrics.exactMatchRate).toBe(1);
		expect(report.metrics.gatePassRate).toBe(1);
		expect(report.metrics.fieldAccuracy).toBe(1);
	});
	it('counts a business-inconsistent extraction as not exact and gate-failed', async () => {
		const report = await runEval(caseOf(makeInvoice()), new FakeClient(makeInvoice({ total: 999 })), opts);
		expect(report.metrics.exactMatchRate).toBe(0);
		expect(report.metrics.gatePassRate).toBe(0);
		expect(report.results[0]?.businessIssues).toBeGreaterThan(0);
	});
	it('counts client errors gracefully', async () => {
		const report = await runEval(caseOf(makeInvoice()), new FakeClient(null, true), opts);
		expect(report.metrics.errors).toBe(1);
		expect(report.metrics.gatePassRate).toBe(0);
	});
	it('marks schema-invalid output without crashing', async () => {
		const report = await runEval(caseOf(makeInvoice()), new FakeClient('{bad'), opts);
		expect(report.results[0]?.schemaValid).toBe(false);
		expect(report.metrics.exactMatchRate).toBe(0);
	});
});