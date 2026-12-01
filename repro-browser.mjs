// Usage: npm run repro:browser   (needs Google Chrome; set CHROME_PATH if it is not found)
// Builds the site with CSP on and with CSP off, serves dist/, and submits the form in Chrome
// once after hydration and once before it (the island's JavaScript is held back 2.5 s).
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

function serve(dir) {
	const server = createServer(async (req, res) => {
		const url = new URL(req.url, 'http://x');
		const file = path.join(dir, url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname);
		try {
			const body = await readFile(file);
			res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
			res.end(body);
		} catch {
			res.writeHead(404).end();
		}
	});
	return new Promise((resolve) => server.listen(0, () => resolve(server)));
}

async function submit(browser, base, { beforeHydration }) {
	const page = await browser.newPage();
	const errors = [];
	page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 90) + '...'));
	if (beforeHydration) {
		await page.route(/\/_astro\/.*\.js$/, async (route) => {
			await new Promise((r) => setTimeout(r, 2500));
			await route.continue();
		});
	}
	await page.goto(base, { waitUntil: 'domcontentloaded' });
	if (!beforeHydration) await page.waitForSelector('astro-island:not([ssr])');
	await page.click('button');
	await page.waitForSelector('astro-island:not([ssr])', { timeout: 15000 });
	await page.waitForTimeout(1000);
	const sent = await page.textContent('#sent');
	await page.close();
	return { sent, errors };
}

const browser = await chromium.launch(
	process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
for (const mode of ['on', 'off']) {
	execFileSync('npx', ['astro', 'build'], {
		stdio: ['ignore', 'ignore', 'inherit'],
		env: { ...process.env, CSP: mode === 'off' ? 'off' : '' },
	});
	const server = await serve(path.resolve('dist'));
	const base = `http://localhost:${server.address().port}/`;
	console.log(`\nsecurity.csp ${mode}`);
	for (const beforeHydration of [false, true]) {
		const { sent, errors } = await submit(browser, base, { beforeHydration });
		console.log(`  submit ${beforeHydration ? 'before' : 'after '} hydration: Sent: ${sent}`);
		for (const e of errors) console.log(`    console error: ${e}`);
	}
	server.close();
}
await browser.close();
