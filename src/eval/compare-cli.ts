import { readFileSync } from 'node:fs';
import { compareReports } from './report.js';
import type { EvalReport } from './types.js';

const [a, b] = process.argv.slice(2);
if (!a || !b) {
	console.error('usage: npm run eval:compare -- <before.json> <after.json>');
	process.exit(2);
}
const before = JSON.parse(readFileSync(a, 'utf8')) as EvalReport;
const after = JSON.parse(readFileSync(b, 'utf8')) as EvalReport;
console.log(compareReports(before, after));