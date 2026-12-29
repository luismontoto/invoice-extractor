import type { LlmClient } from '../domain/extract.js';

export const PROMPT_VERSION = 'v1';

const SYSTEM_PROMPT = `You extract structured invoice data from raw text.
Return ONLY a JSON object with exactly these fields:
- invoiceNumber: string
- issuer: string
- issueDate: string, ISO YYYY-MM-DD
- currency: string, 3 uppercase letters (e.g. EUR)
- lineItems: array of { description: string, quantity: number > 0, unitPrice: number >= 0, amount: number >= 0 }
- subtotal: number >= 0
- taxRate: number between 0 and 1
- taxAmount: number >= 0
- total: number >= 0
The numbers must be consistent: amount = quantity * unitPrice; subtotal = sum(amounts); taxAmount = subtotal * taxRate; total = subtotal + taxAmount.
If a value is unknown, make your best estimate but keep the arithmetic consistent.`;

export interface OpenAIClientOptions {
	apiKey: string;
	baseUrl?: string;
	model?: string;
}

/** Minimal OpenAI-compatible client via fetch (works with OpenAI, OpenRouter, local servers). No SDK dependency. */
export function createOpenAIClient(opts: OpenAIClientOptions): LlmClient {
	const baseUrl = opts.baseUrl ?? 'https://api.openai.com/v1';
	const model = opts.model ?? 'gpt-4o-mini';

	return {
		async extractInvoice(text: string): Promise<unknown> {
			const res = await fetch(`${baseUrl}/chat/completions`, {
				method: 'POST',
				headers: { 'content-type': 'application/json', authorization: `Bearer ${opts.apiKey}` },
				body: JSON.stringify({
					model,
					temperature: 0,
					response_format: { type: 'json_object' },
					messages: [
						{ role: 'system', content: SYSTEM_PROMPT },
						{ role: 'user', content: text },
					],
				}),
			});
			if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`);
			const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
			const content = json.choices?.[0]?.message?.content;
			if (typeof content !== 'string') throw new Error('No content in API response');
			return content;
		},
	};
}