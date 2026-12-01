# React 19 form actions under `security.csp`

Reproduction for an `@astrojs/react` bug: React 19 writes an inline form-replay script next to any
`<form action={fn}>`, and Astro's CSP `<meta>` does not list its hash, so the browser blocks it.

```sh
npm install
npm run repro            # builds with security.csp and checks each inline script's hash
npm run repro:browser    # needs Chrome (set CHROME_PATH if needed): submits the form in Chrome
```

`npm run repro` prints `NOT IN CSP` for the script that starts with `addEventListener("submit"`.

`npm run repro:browser`, with Astro 7.4.13, `@astrojs/react` 7.1.9 and React 19.3.1:

| | after hydration | before hydration |
|---|---|---|
| `security.csp` on | Sent: hello, plus a CSP error in the console | Sent: nothing yet (the submit is lost), plus two CSP errors |
| `security.csp` off | Sent: hello | Sent: hello (React replays the submit once hydrated) |

Workaround: add the script's hash to `security.csp.scriptDirective.hashes`; `CSP=hash npm run build`
does that for React 19.3.1. The script differs between React versions, so the hash has to be
updated with React.
