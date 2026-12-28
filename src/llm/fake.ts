import type { LlmClient } from '../domain/extract.js';

/** Test double: returns a canned payload (object, JSON string, or malformed) or throws. */
export class FakeClient implements LlmClient {
	constructor(
		private readonly payload: unknown,
		private readonly shouldThrow = false,
	) {}

	async extractInvoice(): Promise<unknown> {
		if (this.shouldThrow) throw new Error('fake network failure');
		return this.payload;
	}
}