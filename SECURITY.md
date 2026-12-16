# Security and Privacy (BriefReady V9 Final)

## Local-First Processing & Multi-Project Isolation

Extraction, requirement filtering, priority assignment, reply validation, scope comparison, version history, Team Share import validation, Markdown generation, and A4 PDF generation run strictly inside the browser. `config.js` leaves `workerUrl` empty (`Local-only` mode).

By default, active drafts store locally in `localStorage` under `briefready.v7` (V9 schema format) and saved multi-project snapshots under `briefready.projects.v9`. Browser `localStorage` is unencrypted and accessible to scripts on the same origin.

### Private Session & Separate Clear Controls
1. Open **Settings and privacy** (`#/workspace/settings`) and uncheck **Remember active draft and versions in localStorage**.
2. BriefReady immediately clears `briefready.v7` and `briefready.v1` and switches active drafting, template testing, project saves, and Team Share imports into **strict RAM-only mode** (`privateProjects` in memory — never written to `localStorage` or `sessionStorage`). Existing ordinary saved projects stay untouched unless explicitly deleted.
3. **Clear active workspace** resets only the current draft without destroying saved projects; **Clear all saved projects** requires explicit modal confirmation before wiping the persistent library.
4. Multi-tab `storage` monitoring tracks both `briefready.v7` and `briefready.projects.v9` so stale tabs pause rather than resurrecting deleted projects or private drafts.
5. Switching projects immediately cancels pending asynchronous analysis (`activeProjectToken` + `reviewSeq` + `BR.AI.cancel()`) so slow responses cannot overwrite another project.

## Team Share (`.json`) Security (`projects.js`)

Team Share uses static file-based `.json` transfer only (no cloud sync, remote accounts, or real-time sharing):
- **Untrusted input validation**: `BR.Projects.validateImport()` enforces a `1 MB` size cap, `<= 50` projects per file, exact `format === "briefready-workspace"` and `schemaVersion === 1`, recursive `Object.getOwnPropertyNames` rejection of `__proto__`, `constructor`, and `prototype` keys, field type/length limits, and ID collision checks.
- **Evidence & Confirmed revalidation**: Imported project snapshots never bypass local verification. BriefReady re-runs deterministic `BR.review()` and `BR.scope()` locally, prevents ungrounded AI items from claiming `Confirmed`, recalculates derived readiness and blockers, and marks imported baselines as `Imported baseline record`.
- **No credentials & optional redaction**: API keys, secrets, and `workerUrl` are never stored inside snapshots. Enabling **Mask phone numbers, emails, links, and custom sensitive terms before export** applies `BR.redactText()` across project titles, intake text, replies, edits, and quotes before download.

## Optional Gemini Worker & Pre-Export Checks

- **Reply validation & comparisons stay local**: Client replies and scope changes never leave the browser.
- **One-time redacted AI consent**: Requires HTTPS `workerUrl`, manual opt-in checkbox, masked JSON payload preview, and single-use consent invalidated on any input change. `AI.verifyConnection()` queries the Worker via `GET` before reporting connection state.
- **Zero unsafe DOM sinks**: All untrusted client strings, imported JSON fields, quotes, and print specifications render exclusively through DOM text nodes (`textContent`) or `.value` properties, verified by `qa/release.cjs` (`innerHTML =`, `document.write(`, `eval(` blocked across all scripts).

## Verification Scope & Final Security Hardening (`V9-Upgraded`)

- **Strict Content Security Policy & Referrer Control**: `index.html` and `tests.html` enforce `<meta http-equiv="Content-Security-Policy" ... script-src 'self' https://challenges.cloudflare.com; ... object-src 'none'; base-uri 'self'; form-action 'self';>` with zero inline `<script>` tags (`theme-init.js`, `tests-runner.js`) and `<meta name="referrer" content="no-referrer">`.
- **Deep Redaction & Allowlisted Import Schema**: `projects.js` applies `BR.redactText()` across nested `extra.rounds`, `extra.replies`, `extra.versions`, `extra.baseline.points`, `extra.criteria`, `edits.added`, and `edits.meanings` during redacted exports, replaces arbitrary key spreading (`Object.assign`) with strict allowlists in `sanitizeEdits()` and `sanitizeExtra.versions`, and applies `hasForbiddenKey()` checks on `localStorage` loads as well as JSON imports.
- **Expanded PII / Secret / DB URI / Card Masking (`privacy.js`)**: Masks PEM private key headers, `sk-proj-` / `sk-ant-` / `xai-` / `gsk_` / `hf_` / `xox*` tokens, DB connection URIs (`postgres://`, `mongodb+srv://`, `redis://`, `mysql://`), padded JWTs, and 16-digit payment card patterns.
- **Worker & URL Boundary (`worker.js`, `api.js`)**: `BR.AI.configured()` validates `workerUrl` with `new URL()` (rejecting embedded userinfo credentials and non-HTTPS schemes); `worker.js` normalizes CORS origin casing safely via URL parsing, lowercases `content-type`, bounds negative/malformed `Content-Length`, and computes salted full SHA-256 hex visitor hashes (`env.RATE_SALT`).
- **Demo Workspace Sign-In Gate (`index.html`, `site.js`)**: Local session gate (`judge@briefready.dev` / `ColdCommit2026`, `sessionStorage`-scoped) sets background landmarks `.inert = true` while locked, throttles consecutive failed attempts, and cancels pending analyses on Sign Out.

`qa/v9-security-audit.cjs`, `qa/v9-features.cjs`, `qa/security.cjs`, `qa/worker.mjs`, `qa/v81-worker.mjs`, and `qa/v9-browser.cjs` verified prototype-pollution JSON rejection, deep export redaction, strict CSP, DOM XSS immunity, private-session RAM isolation, and Worker protections via test doubles. Live Cloudflare deployment and Turnstile activation remain deferred.
