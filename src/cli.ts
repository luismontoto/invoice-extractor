import { readFileSync } from 'node:fs';
import { extractInvoice } from './domain/extract.js';
import { createOpenAIClient } from './llm/openai.js';

async function main(): Promise<void> {
	const file = process.argv[2];
	if (!file) {
		console.error('usage: npm run extract -- <invoice.txt>');
		process.exit(2);
	}
	const apiKey = process.env.OPENAI_API_KEY;
	if (!apiKey) {
		console.error('OPENAI_API_KEY not set (see README). Tests do not need it.');
		process.exit(2);
	}

	const text = readFileSync(file, 'utf8');
	const client = createOpenAIClient({
		apiKey,
		baseUrl: process.env.OPENAI_BASE_URL,
		model: process.env.OPENAI_MODEL,
	});

	const result = await extractInvoice(text, client);
	console.log(JSON.stringify(result, null, 2));
	process.exit(result.ok ? 0 : 1);
}

void main();