import { describe, it, expect } from 'vitest';
import { toMarkdown, compareReports } from '../src/eval/report.js';
import { runEval } from '../src/eval/run.js';
import { FakeClient } from '../src/llm/fake.js';
import { makeInvoice } from './fixtures.js';

const opts = { model: 'fake', baseUrl: 'local', promptVersion: 'test' };

describe('report', () => {
	it('renders metrics to markdown', async () => {
		const inv = makeInvoice();
		const r = await runEval([{ id: 'c1', input: 't', expected: inv }], new FakeClient(inv), opts);
		const md = toMarkdown(r);
		expect(md).toContain('Exact match');
		expect(md).toContain('100.0%');
	});
	it('compares before/after with deltas', async () => {
		const inv = makeInvoice();
		const before = await runEval([{ id: 'c1', input: 't', expected: inv }], new FakeClient(makeInvoice({ total: 999 })), opts);
		const after = await runEval([{ id: 'c1', input: 't', expected: inv }], new FakeClient(inv), opts);
		const diff = compareReports(before, after);
		expect(diff).toContain('Before / After');
		expect(diff).toContain('+100.0 pp');
	});
});