import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// CSP=off builds without a policy. CSP=hash adds the hash of React 19.3.1's form-replay
// script by hand (the workaround).
const csp =
	process.env.CSP === 'off'
		? false
		: process.env.CSP === 'hash'
			? { scriptDirective: { hashes: ['sha256-CwHpiObGc0Kj6qtRFzUVGqk0apwmCrylJaQU+RajuJ0='] } }
			: true;

export default defineConfig({
	integrations: [react()],
	security: { csp },
});
