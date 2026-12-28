import { describe, it, expect } from 'vitest';
import { extractInvoice } from '../src/domain/extract.js';
import { FakeClient } from '../src/llm/fake.js';
import { makeInvoice } from './fixtures.js';

describe('extractInvoice (orchestration, fake client)', () => {
	it('returns ok + high confidence for a valid object', async () => {
		const r = await extractInvoice('text', new FakeClient(makeInvoice()));
		expect(r.ok).toBe(true);
		expect(r.confidence).toBe('high');
		expect(r.data?.total).toBe(121);
		expect(r.issues).toEqual([]);
	});
	it('accepts a valid JSON string', async () => {
		const r = await extractInvoice('text', new FakeClient(JSON.stringify(makeInvoice())));
		expect(r.ok).toBe(true);
	});
	it('fails gracefully on malformed JSON', async () => {
		const r = await extractInvoice('text', new FakeClient('{not json'));
		expect(r.ok).toBe(false);
		expect(r.data).toBeNull();
		expect(r.issues[0]?.code).toBe('PARSE_ERROR');
	});
	it('fails on a schema violation (missing total)', async () => {
		const r = await extractInvoice('text', new FakeClient({ ...makeInvoice(), total: undefined }));
		expect(r.ok).toBe(false);
		expect(r.issues[0]?.code).toBe('SCHEMA_ERROR');
	});
	it('keeps data but flags business inconsistency (wrong total)', async () => {
		const r = await extractInvoice('text', new FakeClient(makeInvoice({ total: 999 })));
		expect(r.ok).toBe(false);
		expect(r.confidence).toBe('low');
		expect(r.data).not.toBeNull();
		expect(r.issues.map((i) => i.code)).toContain('TOTAL_MISMATCH');
	});
	it('fails gracefully when the client throws', async () => {
		const r = await extractInvoice('text', new FakeClient(null, true));
		expect(r.ok).toBe(false);
		expect(r.issues[0]?.code).toBe('CLIENT_ERROR');
	});
	it('rejects empty lineItems', async () => {
		const r = await extractInvoice('text', new FakeClient(makeInvoice({ lineItems: [] })));
		expect(r.ok).toBe(false);
		expect(r.issues[0]?.code).toBe('SCHEMA_ERROR');
	});
	it('rejects an invalid currency', async () => {
		const r = await extractInvoice('text', new FakeClient(makeInvoice({ currency: 'euro' })));
		expect(r.ok).toBe(false);
	});
});