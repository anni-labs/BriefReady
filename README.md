# BriefReady V9 Final Combined Edition

**9.0.0 · Cold Commit**

See [V9_FINAL_AUDIT.md](V9_FINAL_AUDIT.md), [TEST_RESULTS.md](TEST_RESULTS.md), and [ROUND3_FINAL_REPORT.md](ROUND3_FINAL_REPORT.md) for measured V9 cross-dataset verification and external boundaries. BriefReady V9 combines **V8.3**'s security architecture, semantic Trust Engine, modern multi-tab SaaS workspace, and cinematic desk homepage with **Round3**'s earlier Hero-to-Workspace flow (immediately after the Manifesto), multi-project library management, 5 starter project templates, expanded English/Hinglish extraction, MoSCoW requirement prioritization, static Team Share (`.json`), Markdown (`.md`), Print-Friendly A4 Development Specification, and optional Freelancer Protection Guide.

Live Cloudflare Worker deployment and Gemini API activation remain cleanly deferred (`config.js` defaults to `Local-only` mode).

Open **index.html** in any modern browser with zero build step, backend, or login required. To run the 18-step judge walkthrough, click **Explore demo** or scroll past the Manifesto straight into the Workspace and follow [DEMO_SCRIPT.md](DEMO_SCRIPT.md).

## Product Architecture

- **Continuous Homepage-to-Workspace Flow (`index.html`, `style.css`, `site.js`)**:
  `Hero intro + wordmark` -> `Marquee ticker` -> `Manifesto` -> **`Application Workspace`** -> `Capabilities` -> `Trust Engine` -> `Proof` -> `Privacy` -> `Footer` (with reverse-scroll state retention, smooth `.nav-away` topbar handoff, optional `Open workspace` / `Explore demo` / direct `#/workspace/...` shortcuts).
- **Multi-Tab Workspace (`#/workspace/...`)**:
  - **Projects**: **Projects** (saved multi-project library with independent drafts/baselines/histories, search/sort, rename/duplicate/delete, switch warnings, async cancellation, RAM-only private isolation, plus **5 Starter Project Templates**).
  - **Workspace**: **Overview** (intake, readiness, next action, blockers), **Requirements** (search, status/category/source/priority filters, 6 sort modes, inline MoSCoW priority controls, compact/detailed view), **Evidence** (synchronized span inspector), and **Clarification** (prioritized questions, immutable rounds, validated replies with side-by-side proposals).
  - **Scope Management**: **Scope** (6-group decision checklist with N/A collapsed), **Acceptance criteria** (requirement-grouped approve/reject/edit), **Changes** (visual before-and-after diff + explicit removals + quantity math), and **Version history** (chronological timeline + `<dialog>` confirm + 1-click Undo).
  - **Delivery**: **Final brief** (document preview, local baseline approval, optional **Freelancer Protection Guide** clearly separated under *"Suggested commercial terms — subject to agreement"*), **Export** (offline A4 PDF via bundled `pdf-lib`, **Markdown (`.md`)**, **Print A4 Dev Spec** `@media print`, plain-text copy, sensitivity warnings), and **Team Share** (validated `.json` export/import with optional redaction, schema/size/prototype-key checks, quote/readiness revalidation, zero credentials).
  - **Preferences**: **Settings and privacy** (private RAM-only mode toggle, separate Clear Active Workspace vs Clear All Saved Projects controls, theme switch, genuine Worker health check, redacted AI consent gate).

## Local Modules

| Module | Responsibility |
| --- | --- |
| Extraction (`words.js`, `rules.js`, `privacy.js`) | Deterministic clause splitting, English/Hinglish preservation/offline/colour/booking/payment/ceiling recognition, calendar checks, budget bounds, and redaction. |
| Trust & Validation (`validator.js`, `trust.js`) | Strict JSON/quotation lock, conservative semantic verification, duplicate/conflict aggregation, provenance tracking. |
| Workspace & Replies (`questions.js`, `scope.js`, `replies.js`) | Project types, MoSCoW priority suggestions/overrides, 6-group scope readiness, category-aware reply validation (`pages`, `done`, `budget`, `deadline`, etc.), change deltas, Markdown brief builder. |
| Multi-Project & Sharing (`projects.js`) | `5` sample templates, `7` optional protection clauses, project snapshot serialization/redaction, untrusted `.json` schema/key/size validator with quote & readiness revalidation. |
| UI, PDF & Worker (`index.html`, `style.css`, `site.js`, `app.js`, `workspace.js`, `pdf.js`, `api.js`, `config.js`, `worker.js`) | Workspace orchestration, A4 `pdf-lib` & `@media print` Dev Spec generators, rate-limited Cloudflare DO proxy template. |

## Verification Commands

Requires Node 24+ and npm. From the repository root:

```powershell
npm.cmd ci --offline
$env:BR_BROWSER = 'chrome'
npm.cmd run ci
npm.cmd run benchmark
```

Open **tests.html** in any browser to view starter regression results interactively.
