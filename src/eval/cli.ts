import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { runEval } from './run.js';
import { toMarkdown } from './report.js';
import { corpus } from './corpus.js';
import { createOpenAIClient, PROMPT_VERSION } from '../llm/openai.js';

async function main(): Promise<void> {
	const apiKey = process.env.OPENAI_API_KEY;
	if (!apiKey) {
		console.error('OPENAI_API_KEY not set. The eval harness scores a real model. (Tests use a fake and need no key.)');
		process.exit(2);
	}
	const model = process.env.OPENAI_MODEL ?? 'gpt-4o-mini';
	const baseUrl = process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1';
	const client = createOpenAIClient({ apiKey, baseUrl, model });

	console.log(`Running ${corpus.length} eval cases against ${model}...`);
	const report = await runEval(corpus, client, { model, baseUrl, promptVersion: PROMPT_VERSION });

	const dir = join(process.cwd(), 'evals', 'reports');
	mkdirSync(dir, { recursive: true });
	const stamp = report.meta.timestamp.replace(/[:.]/g, '-');
	const jsonPath = join(dir, `${stamp}.json`);
	const mdPath = join(dir, `${stamp}.md`);
	writeFileSync(jsonPath, JSON.stringify(report, null, 2));
	writeFileSync(mdPath, toMarkdown(report));

	console.log(toMarkdown(report));
	console.log(`\nSaved: ${jsonPath}\n       ${mdPath}`);
}

void main();