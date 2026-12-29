import type { Invoice } from '../domain/schema.js';

export interface EvalCase {
	id: string;
	input: string;
	expected: Invoice;
	category?: string;
	notes?: string;
}

export interface FieldResult {
	field: string;
	expected: unknown;
	actual: unknown;
	match: boolean;
}

export interface CaseResult {
	id: string;
	category?: string;
	ok: boolean;
	schemaValid: boolean;
	businessIssues: number;
	confidence: string;
	exactMatch: boolean;
	fields: FieldResult[];
	fieldAccuracy: number;
	latencyMs: number;
	error?: string;
}

export interface EvalReport {
	meta: {
		timestamp: string;
		model: string;
		baseUrl: string;
		promptVersion: string;
		corpusSize: number;
	};
	metrics: {
		cases: number;
		exactMatchRate: number;
		fieldAccuracy: number;
		gatePassRate: number;
		businessConsistencyRate: number;
		avgLatencyMs: number;
		errors: number;
		perFieldAccuracy: Record<string, number>;
	};
	results: CaseResult[];
}