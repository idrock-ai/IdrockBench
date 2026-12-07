import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** The raw results file, served where the old site served it. */
export function GET() {
  return new Response(readFileSync(resolve(process.cwd(), 'results.json'), 'utf8'), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
