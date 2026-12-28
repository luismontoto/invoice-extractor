import { invoiceSchema, type Invoice } from './schema.js';
import { validateInvoice, type Issue } from './validate.js';

/** Boundary to the model. Tests inject a fake; production injects a real API client. */
export interface LlmClient {
	extractInvoice(text: string): Promise<unknown>;
}

export interface ExtractionResult {
	ok: boolean;
	confidence: 'high' | 'medium' | 'low';
	data: Invoice | null;
	issues: Issue[];
}

/**
 * Never trusts the model. Parse -> schema -> business rules, each an independent gate.
 * Bad output becomes a structured failure, never a thrown exception or a silent pass.
 */
export async function extractInvoice(text: string, client: LlmClient): Promise<ExtractionResult> {
	let raw: unknown;
	try {
		raw = await client.extractInvoice(text);
	} catch (err) {
		return fail([{ code: 'CLIENT_ERROR', severity: 'error', message: `LLM client failed: ${String(err)}` }]);
	}

	let parsed: unknown = raw;
	if (typeof raw === 'string') {
		try {
			parsed = JSON.parse(raw);
		} catch {
			return fail([{ code: 'PARSE_ERROR', severity: 'error', message: 'Model output is not valid JSON' }]);
		}
	}

	const result = invoiceSchema.safeParse(parsed);
	if (!result.success) {
		return fail([
			{
				code: 'SCHEMA_ERROR',
				severity: 'error',
				message: result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
			},
		]);
	}

	const issues = validateInvoice(result.data);
	const hasError = issues.some((i) => i.severity === 'error');
	return {
		ok: !hasError,
		confidence: hasError ? 'low' : issues.length > 0 ? 'medium' : 'high',
		data: result.data,
		issues,
	};
}

function fail(issues: Issue[]): ExtractionResult {
	return { ok: false, confidence: 'low', data: null, issues };
}