import { extractInvoice, type LlmClient } from '../domain/extract.js';
import type { Issue } from '../domain/validate.js';
import type { EvalCase, EvalReport, CaseResult, FieldResult } from './types.js';
import { scoreFields } from './score.js';

export interface RunOptions {
	model: string;
	baseUrl: string;
	promptVersion: string;
}

const BUSINESS_CODES = new Set(['LINE_AMOUNT_MISMATCH', 'SUBTOTAL_MISMATCH', 'TAX_MISMATCH', 'TOTAL_MISMATCH']);
const isBusiness = (i: Issue): boolean => BUSINESS_CODES.has(i.code);

/** Run every case through the real extraction pipeline and score against ground truth. */
export async function runEval(cases: EvalCase[], client: LlmClient, opts: RunOptions): Promise<EvalReport> {
	const results: CaseResult[] = [];

	for (const c of cases) {
		const start = Date.now();
		const base: CaseResult = {
			id: c.id,
			category: c.category,
			ok: false,
			schemaValid: false,
			businessIssues: 0,
			confidence: 'low',
			exactMatch: false,
			fields: [] as FieldResult[],
			fieldAccuracy: 0,
			latencyMs: 0,
		};
		try {
			const r = await extractInvoice(c.input, client);
			base.latencyMs = Date.now() - start;
			base.ok = r.ok;
			base.confidence = r.confidence;
			base.businessIssues = r.issues.filter(isBusiness).length;
			if (r.data) {
				base.schemaValid = true;
				base.fields = scoreFields(r.data, c.expected);
				const matched = base.fields.filter((f) => f.match).length;
				base.fieldAccuracy = base.fields.length > 0 ? matched / base.fields.length : 0;
				base.exactMatch = base.fields.length > 0 && matched === base.fields.length;
			} else {
				base.error = r.issues.map((i) => i.code).join(',');
			}
		} catch (err) {
			base.latencyMs = Date.now() - start;
			base.error = String(err);
		}
		results.push(base);
	}

	return aggregate(results, opts, cases.length);
}

function aggregate(results: CaseResult[], opts: RunOptions, corpusSize: number): EvalReport {
	const n = results.length;
	const exact = results.filter((r) => r.exactMatch).length;
	const gatePass = results.filter((r) => r.ok).length;
	const bizOk = results.filter((r) => r.schemaValid && r.businessIssues === 0).length;
	const errors = results.filter((r) => r.error !== undefined).length;
	const fieldAccuracy = n > 0 ? results.reduce((a, r) => a + r.fieldAccuracy, 0) / n : 0;
	const avgLatencyMs = n > 0 ? results.reduce((a, r) => a + r.latencyMs, 0) / n : 0;

	const perField: Record<string, { m: number; t: number }> = {};
	for (const r of results) {
		for (const f of r.fields) {
			const e = perField[f.field] ?? { m: 0, t: 0 };
			e.t += 1;
			if (f.match) e.m += 1;
			perField[f.field] = e;
		}
	}
	const perFieldAccuracy: Record<string, number> = {};
	for (const [k, v] of Object.entries(perField)) perFieldAccuracy[k] = v.t > 0 ? v.m / v.t : 0;

	return {
		meta: { timestamp: new Date().toISOString(), model: opts.model, baseUrl: opts.baseUrl, promptVersion: opts.promptVersion, corpusSize },
		metrics: { cases: n, exactMatchRate: n > 0 ? exact / n : 0, fieldAccuracy, gatePassRate: n > 0 ? gatePass / n : 0, businessConsistencyRate: n > 0 ? bizOk / n : 0, avgLatencyMs, errors, perFieldAccuracy },
		results,
	};
}