# BriefReady V8.1 Final Release Candidate

**Independent audit · 16 December 2026 · 8.1.0-rc.1**

**Release decision — Go for the local hackathon demonstration. Hold live AI sign-off.** The offline workflow passed in Chrome. F3 still requires a live Gemini benchmark. F8 has local evidence only for hosted controls. No remote deployment, live provider traffic, real credentials, GitHub MCP or Postman were used.

## Scope and method

I read V8_AUDIT.md, ROUND3_FINAL_REPORT.md, ROUND3_PROGRESS.md, TEST_RESULTS.md and README.md, then traced the browser controllers, rule vocabulary and extraction, validation, evidence aggregation, scope, clarification, history, storage, PDF and Worker paths. I treated previous pass counts as claims to check. The supplied directory had no Git metadata, so this review covers the supplied files and the corrected working copy. The archived V8 reports describe a different run.

I ran synthetic cases through Node and Chrome 158.0.8127.109 via Playwright on Windows with Node v26.15.0. Browser runs used isolated profiles, file URLs, a loopback server under a nested path and an intercepted test origin. The Worker tests substitute storage and upstream fetch. The new tests are engineering regressions designed around failures, so their pass rates cannot estimate real client accuracy.

## Reproduced defects and repairs

| Priority | Reproduction and consequence | V8.1 correction |
| --- | --- | --- |
| Release blocker | Both original npm commands stopped at the byte-for-byte pdf-lib assertion. The checked-in copy had CRLF line endings. | Restored the exact installed distribution after verifying that only line endings differed. Added a Git attribute to prevent text conversion. SHA-256 starts with 0F9A5CAD07941F08 for both copies. Original release checks and locked fixtures remain intact. |
| High · amounts | A natural reply ending in “Budget Rs 5,000.” was parsed as Rs 5. Grouped ranges could split at a comma. “7000 ke andar” became “7000 k”. Monthly fees lost their period. | Preserved grouped digits, bound wording and currency or billing suffixes. Checked scaled ranges, descending bounds, invalid separators, percentages, zero and negative amounts. |
| High · certainty | “No deadline”, “not Friday”, “31-04-2026”, “unknown”, “Login or booking”, questions, negative counts, edited invalid options and contradictory mixed reply formats could be treated as decisions. | Strengthened calendar, amount, count, uncertainty and choice checks. Matched conflicts by decision across reply formats. Added manual amount and calendar checks. Invalid items are skipped at approval, even when selected in a batch. |
| High · trust | Partial quotes could receive full joint provenance. The merge mutated AI candidate data before persistence. A same-clause local reading could outlive a partial quotation. | Preserve clean inputs before validation and clone them on replay. Require complete local anchors for the Both badge. Retain faithful same-clause interpretations with partial supporting quotes attributed conservatively. Unsupported suggestions remain separate for review. |
| High · scope changes | Comparison showed five pages from three plus two. The handoff to clarification reverted to two. An uncertain removal could be presented as explicit. Comparing an additive item to itself could add it twice. | Carry the computed total and both sources into the proposal, link the exact earlier requirement and replace it only on approval. Skip identical comparisons and keep uncertain removals out of explicit removal actions. |
| High · approval | A changed project still showed Approved in the header and timeline. Conflicts did not prevent approval. The version badge and document lagged a save. | Use a shared approval check covering title, type, scope, approved criteria, overrides and open decisions. Record the version before drawing summaries. Block conflicting decisions. Keep the earlier baseline for comparison. |
| High · recovery | Undo replacement omitted the mode and lost the previous edits and baseline. Undo restore discarded working text. Individual approval discarded the remaining reply proposals. Compare reset the selected timeline item. | Recover decisions, AI inputs, edits, criteria, working text, reply, change draft and round context. Retain remaining proposals during individual review. Preserve selected comparison and capture saved question rounds. |
| High · privacy | Basic authorization values, client secrets and refresh tokens survived some masks. Generated questions repeated sensitive raw clauses. A stale tab could write project data back after private mode erased it. Storage quota errors still displayed Saved locally. | Expanded shared masking, removed repeated placeholder corruption and used masked unknown clauses in automatic questions. Check the stored revision and privacy preference before saving. Pause stale tabs and surface save or erase failures. Clear previous filters, rounds and residual project controls. |
| High · export | Unicode project titles caused export failure and long ASCII titles extended beyond the page. Unresolved dates could be labelled missing. The warning missed some sensitive fields. | Use wrapped title layout with local glyph rendering. Distinguish unresolved from missing. Scan title, working text, questions, criteria and quotations. Explain the separate PDF and plain-text sources. |
| Medium · UX and claims | Recent sorting put older rules first. Empty views exposed unavailable actions. The mobile header took four rows. The dark Evidence legend failed contrast checks. The short landing example showed the longer demo's score and claimed 18 holdout requests. | Fixed sorting, reset and navigation, added a guided empty state and changed-input warning, shortened the header, aligned actions and adjusted contrast. The example now computes 3/9 (33%). The interactive demo remains 5/8 (63%). The evaluation file contains ten requests. |
| Preventive · Worker | Provider responses could concatenate intermediate thought parts with final JSON. Provider calls did not explicitly reject redirects. | Filter thought parts. Reject redirects on Gemini and challenge requests. Added local tests for invalid daily limits, health headers, hostname validation, masking and output filtering. |

## Measured test results

| Check | Starting result | Final result |
| --- | --- | --- |
| npm ci | Sandbox DNS failed. Normal npm retry installed 12 packages and reported 0 vulnerabilities. | Clean reinstall succeeded, 12 packages, 13 audited, 0 reported vulnerabilities. |
| npm test | Failed at qa/release.cjs after logic and mocked Worker suites passed. | Passed including new logic and Worker suites. |
| npm run ci | Failed at the same release assertion before browser execution. I ran the Chrome suites separately to establish a baseline. | Passed with original suites and new browser and layout checks. See [CI output](qa/v81-ci-output.txt). |
| Original labelled and frozen sets | 509/509, 42/42 requests, 37/37 frozen labels | Same. Original synthetic AI 14/14, audit 6/6 and 16 additional negatives passed. |
| Supplied V8 evaluation | 10/10 requests, 46/46 labels, 48/48 exact spans | Same, plus 15/15 replies and 3/3 deltas. Some reply cases overlap qa/v8-logic.cjs. This is a regression set. |
| [Independent logic](qa/v81-logic.cjs) | Initial 49 cases passed 10 and failed 39. | 49/49 initial cases and 70/70 after expanding coverage. |
| [Independent Chrome](qa/v81-browser.cjs) | Initial 20 checks passed 5 and failed 15. The later two-tab test reproduced a privacy regression at 28/29. | 20/20 initial and 30/30 expanded checks. |
| [Layout and accessibility](qa/v81-layout.cjs) | 66/66 demo layouts passed basic bounds. The first full same-origin axe pass found the same dark legend contrast error at each of three widths. | All 66 combinations passed the layout and axe checks. No captured console or page errors. |
| Local benchmark | Previous published results were not used as a new baseline. | 54/54 requests, 27 per language. 243/251 non-greeting clauses covered and 314/314 evidence spans exact. Live runs 0. |

The original HTTP suite ran 31 status assertions plus quota, rollover and upstream checks. [Additional Worker checks](qa/v81-worker.mjs) exercised the local Worker entry point. No external security assessment was performed.

## Browser and product review

Full-page screenshots, navigation and bounds checks covered 1440 × 900, 768 × 1024 and 375 × 812 in dark and light themes. The existing tests also covered 1280 and 1024 widths, the drawer, keyboard evidence selection, direct launch and nested hosting. The accessibility sweep used axe WCAG 2.0/2.1 A and AA tags with the demo loaded. Chrome blocks the axe stylesheet request on file URLs, so the sweep served the same files through intercepted same-origin requests. A separate file run tested direct launch. These checks do not establish full accessibility conformance.

| Workspace view | What was checked or improved |
| --- | --- |
| Overview | Intake, project type, visible readiness denominator, blockers, demo path, pending edits and approval state. |
| Requirements | Search, three filters, all six sort modes with stable IDs, recent ordering, compact view, manual additions, editing and rejection. Desktop actions now share the card row. |
| Evidence | Synchronized selection, exact quote spans, provenance, keyboard highlights, filter-safe return and dark legend contrast. |
| Clarification | Priorities, saved questions, custom choices, conflicting values, repeat rounds, retained proposals and approval gates. |
| Scope | Six groups, unresolved-first rows, N/A handling, critical blockers and small-screen action placement. |
| Acceptance criteria | Status filters, editable text, suggestion generation and approval or rejection reflected in the final document. |
| Changes | Baseline guidance, omitted vs explicit removals, refinements, quantity math, impact notices and handoff to reply review. |
| Version history | Correct snapshot selection, comparison status, chronology, confirmation, restore and undo. |
| Final brief | Current version, paper contrast, two-column wide layout, criteria, open decisions, approval and separate working text. |
| Export | Draft and approved state, privacy warning, PDF download, long titles and copy-source explanation. |
| Settings and privacy | Theme and drawer state, local-only mode, private session, storage error handling, mock health and consent lifecycle. |

**End-to-end evidence.** The studio demo stayed at 63% after invalid replies, reached 100% after valid clarification and retained approval after reload. I also exercised a separate three-page website request at 375, 768 and 1024 pixels. I confirmed a Rs 60,000 budget, 15 April 2027 deadline and completion criterion, approved the scope, added two pages, approved the revised total, reloaded and exported. The resulting brief showed five pages and both source quotes. Browser Back returned to history.

**PDF inspection.** Inspected rendered pages of the approved demo (2), 4,800-character stress draft (3), Unicode and long-title case (2) and revised five-page scope brief (2). Verified A4 bounds, headers, separators, status, numbering, readable Devanagari and rupee glyphs, linked reply evidence and final stress sentinel. Poppler reported fallback font warnings for Symbol and ArialUnicode. The inspected pages rendered legibly. PDF.js checked the original text bounds and pagination. Non-WinAnsi lines use canvas images and are not searchable text.

## Round 2 commitments

| ID | Status | Verification boundary |
| --- | --- | --- |
| F1 · Semantic validation | Pass locally | Exact quotes, negation, unsupported details, conditionality and synthetic model proposals. Local evidence rules are conservative. |
| F2 · Hybrid merging | Pass locally | Rules retained, sources and duplicate evidence checked, candidate replay and failure fallback tested with synthetic responses. |
| F3 · Live Gemini benchmark | **Open** | No configured Worker URL. Zero live attempts. Provider quality, latency and quotas are unknown. |
| F4 · Explainable readiness | Pass locally | Resolved applicable decisions divided by applicable decisions, rounded. N/A omitted. The score measures completeness only. |
| F5 · Dynamic scope | Pass locally | Eight project categories, grouped decisions, explicit exclusions, changes and quantity handling. |
| F6 · Clarification | Pass locally | Saved rounds, numbered and natural replies, corrections, typed checks and individual or batch application. |
| F7 · A4 PDF | Pass locally | Real downloads inspected for draft, approval, stress, Unicode and revised scope. |
| F8 · Privacy and API protection | Pass locally, hosted checks open | Browser consent, private storage, redaction, aborts, Worker validation and quota doubles passed. Production Durable Objects and Turnstile are unverified. |

## Remaining limitations and deployment gates

- This is a single active local project. Browser storage is unencrypted, origin-scoped and quota-limited. History retains up to 30 structured snapshots. Working text is saved with project data, and a text edit alone does not create a version. Replacement recovery and restore undo are in-memory safeguards. Reloading clears those undo buffers.
- Local approval applies to confirmed scope, explicit exclusions and approved criteria. Unresolved nonconflicting decisions may remain outside a partial baseline. Approval is an internal record. Older V8 approvals can require renewed review because the comparison key changed.
- Masking is best effort. Review the exact outgoing payload and exports. Source quotations may contain sensitive details. Use a dedicated origin and private mode for sensitive work. Human review remains necessary for idioms, implicit changes, ambiguous dates, currency, detailed acceptance tests and unfamiliar project terms.
- Chrome emulation does not replace physical-device, Safari, Firefox, screen-reader or outside-user testing. The prior human evaluation protocol still has no new participants.
- Before enabling AI, an authorized operator must configure the HTTPS Worker, exact origins, server-side credentials, model, quotas and any challenge keys. Validate production storage and challenges, then run the approved synthetic live benchmark and report failures as well as successes. Keep AI disabled until those checks are complete.

## Reproduction

Run from the directory containing package.json. The optional BR_OUTPUT setting should point to an existing directory outside the published site for local screenshots and PDFs.

```powershell
npm ci
$env:BR_BROWSER = 'chrome'
$env:BR_AXE = '1'
npm test
npm run ci
npm run benchmark
```

The package includes the static app, locked dependencies manifest, local test harnesses and Worker template. No deployment has been made.
