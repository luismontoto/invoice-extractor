import type { EvalReport } from './types.js';

const pct = (x: number): string => `${(x * 100).toFixed(1)}%`;

export function toMarkdown(r: EvalReport): string {
	const m = r.metrics;
	const L: string[] = [];
	L.push(`# Eval report — ${r.meta.model}`);
	L.push('');
	L.push(`_${r.meta.timestamp} · prompt ${r.meta.promptVersion} · ${m.cases} cases_`);
	L.push('');
	L.push('| Metric | Value |');
	L.push('|---|---|');
	L.push(`| Exact match | ${pct(m.exactMatchRate)} |`);
	L.push(`| Field accuracy | ${pct(m.fieldAccuracy)} |`);
	L.push(`| Gate pass (ok) | ${pct(m.gatePassRate)} |`);
	L.push(`| Business consistency | ${pct(m.businessConsistencyRate)} |`);
	L.push(`| Avg latency | ${m.avgLatencyMs.toFixed(0)} ms |`);
	L.push(`| Errors | ${m.errors} |`);
	L.push('');
	L.push('## Per-field accuracy');
	L.push('');
	L.push('| Field | Accuracy |');
	L.push('|---|---|');
	for (const [f, v] of Object.entries(m.perFieldAccuracy)) L.push(`| ${f} | ${pct(v)} |`);
	L.push('');
	L.push('## Cases');
	L.push('');
	L.push('| Case | ok | exact | field acc | issues | latency |');
	L.push('|---|---|---|---|---|---|');
	for (const c of r.results) L.push(`| ${c.id} | ${c.ok ? '✓' : '✗'} | ${c.exactMatch ? '✓' : '✗'} | ${pct(c.fieldAccuracy)} | ${c.businessIssues} | ${c.latencyMs} ms |`);
	L.push('');
	return L.join('\n');
}

export function compareReports(before: EvalReport, after: EvalReport): string {
	const keys = ['exactMatchRate', 'fieldAccuracy', 'gatePassRate', 'businessConsistencyRate'] as const;
	const L: string[] = [];
	L.push('# Before / After');
	L.push('');
	L.push(`before: ${before.meta.model} (${before.meta.timestamp})`);
	L.push(`after:  ${after.meta.model} (${after.meta.timestamp})`);
	L.push('');
	L.push('| Metric | Before | After | Δ |');
	L.push('|---|---|---|---|');
	for (const k of keys) {
		const b = before.metrics[k];
		const a = after.metrics[k];
		const d = a - b;
		const sign = d > 0 ? '+' : '';
		L.push(`| ${k} | ${pct(b)} | ${pct(a)} | ${sign}${(d * 100).toFixed(1)} pp |`);
	}
	L.push('');
	return L.join('\n');
}