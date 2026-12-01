// Usage: node check-hashes.mjs dist/index.html
// Hashes every inline <script> in the page and says whether the page's CSP <meta> lists it.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const html = readFileSync(process.argv[2], 'utf8');
const csp = html.match(/http-equiv="content-security-policy"\s+content="([^"]*)"/i)?.[1];
if (!csp) throw new Error('No CSP <meta> in the page. Build without CSP=off.');

let missing = 0;
for (const [, attrs, body] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
	if (/\ssrc=/.test(attrs) || body.length === 0) continue;
	const hash = 'sha256-' + createHash('sha256').update(body).digest('base64');
	const listed = csp.includes(hash);
	if (!listed) missing++;
	console.log(`${listed ? 'in CSP     ' : 'NOT IN CSP '} ${hash}  ${body.slice(0, 50)}...`);
}
console.log(missing ? `\n${missing} inline script(s) will be blocked.` : '\nEvery inline script is allowed.');
