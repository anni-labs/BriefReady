# BriefReady V9 · Test Results & Cross-Dataset Evidence

**Release:** `9.0.0` · **Run Date:** 2026-12-16  
**Environment:** Windows, Node `v26.15.0`, Google Chrome `158.0.8127.109` via Playwright (`BR_BROWSER=chrome`, `BR_AXE=1`).  
**Captured Result JSONs:** [V9 Cross-Dataset JSON](qa/v9-eval-result.json), [V8 Holdout JSON](qa/v8-eval-result.json), [Rules Benchmark JSON](qa/rules-result.json).

---

## 1. Unified Cross-Dataset Comparison (`qa/v9-cross-eval.cjs`)

Original V8.3 fixtures (`testdata.js`, `tests.js`, `qa/frozen.json`) remain SHA-256 unchanged (`qa/fixtures.sha.json`). Read-only Round3 fixtures (`68` requests, `22` Fake AI) are stored separately under `qa/round3/`.

| Engine | Dataset | Requests Passed | Checks / Labels Passed | Unsupported Confirmed | Notes |
| --- | --- | --- | --- | ---: | --- |
| **V8.3 Baseline** | V8.3 Starter (`testdata.js`) | `42 / 42` | `509 / 509` | `0` | `21/21` English, `21/21` Hinglish |
| **V8.3 Baseline** | Round3 (`68` requests) | `47 / 68` | `692 / 748` | `3` | Missed Round3 preservation, offline, ceiling, colour patterns |
| **Round3 Baseline** | V8.3 Holdout (`qa/v8-eval.json`) | — | `35 / 47` labels | `2` | Missed SaaS, booking, auth, budget ranges, roles |
| **V9 Combined** | V8.3 Starter (`testdata.js`) | **`42 / 42` (`100%`)** | **`509 / 509` (`100%`)** | **`0`** | `14/14` Fake AI + `16` negatives + `6/6` audits |
| **V9 Combined** | V8.3 Frozen (`qa/frozen.json`) | **`12 / 12` (`100%`)** | **`37 / 37` (`100%`)** | **`0`** | Verified against SHA-256 fixture lock |
| **V9 Combined** | V8 Holdout (`qa/v8-eval.json`) | **`10 / 10` (`100%`)** | **`46 / 46` (`100%`)** | **`0`** | `48/48` spans, `15/15` replies, `3/3` scope deltas |
| **V9 Combined** | Round3 (`68` requests, raw) | **`67 / 68` (`98.5%`)** | **`747 / 748` (`99.9%`)** | **`0`** | Only delta: `R3-01` checks legacy aggregate `checklist.features` |
| **V9 Combined** | Round3 (`68` requests, adapted) | **`68 / 68` (`100%`)** | **`748 / 748` (`100%`)** | **`0`** | Documented adapter maps `checklist.features` -> dynamic `payments` conflict row |
| **V9 Combined** | Round3 Fake AI (`22` cases) | `15/22` exact / **`22/22` zero unsafe** | **`0` unsupported Confirmed** | **`0`** | `F15–F22` held conservatively as `unclear` under V8/V9 rule `R02` |

*Note:* Regression tests verify deterministic logic on synthetic examples and do not claim real-world accuracy on unseen client dialects.

---

## 2. Full CI Suite Verification (`npm.cmd run ci`)

| Suite | Scope Covered & Observed Outcome |
| --- | --- |
| `qa/core.cjs` | Original `42` Hinglish/English requests (`509/509`), `14/14` Fake AI, `6/6` audit regressions, `16` negative AI cases, `37/37` frozen labels — **Passed**. |
| `qa/product.cjs` | Project classification, readiness math, conflicts, exclusions, numbered/natural replies, deltas, redaction — **Passed**. |
| `qa/v8-logic.cjs` & `qa/v81-logic.cjs` | Calendar/budget/conditional/alternative/conflict reply rules + `70/70` independent validation/range/redaction/scope checks — **Passed**. |
| `qa/v8-eval.cjs` | Unseen 10-request synthetic holdout + 15 replies + 3 scope changes — **Passed (`100%` precision & recall, `0` unsupported Confirmed)**. |
| `qa/v9-cross-eval.cjs` | Cross-dataset comparison across V8.3 + Frozen + Holdout + Round3 (`68` requests + `22` Fake AI) — **Passed (`0` unsupported Confirmed)**. |
| `qa/v9-features.cjs` | `62/62` V9 unit/security assertions covering 5 templates, English/Hinglish preservation/offline/booking/payment/ceiling cues, `Blue`/`123 bananas`/`Bananas` invalid reply fixes, MoSCoW priorities without readiness inflation, Protection Guide & Markdown separation, untrusted Team Share JSON validation (`__proto__`, `>1MB`, bad schema, fake AI/inflated readiness recalculation, PII redaction) — **Passed (`62/62`)**. |
| `qa/worker.mjs` & `qa/v81-worker.mjs` | `31` HTTP status assertions, DO quota rollover, `no-referrer`, Turnstile hostname validation, upstream timeout/error sanitization — **Passed (test doubles)**. |
| `qa/release.cjs` | HTML href/src & duplicate ID audit, exact `pdf-lib` hash parity, zero `innerHTML =`/`document.write`/`eval` across `app/workspace/projects/api/scope/site/pdf`, zero Worker `console.`, unchanged SHA-256 fixture hashes — **Passed**. |
| `qa/smoke.cjs`, `qa/browser.cjs`, `qa/v81-browser.cjs` | File:// & `/briefready/` routing, judge demo, editing/detachment, invalid reply non-inflation, PDF bounds (`demo`, `long 3-page`, `unicode` via `pdfjs-dist`), quota error warning, private multi-tab isolation, `tests.html` — **Passed (`30/30` V8.1 checks, `0` errors)**. |
| `qa/security.cjs` & `qa/v81-layout.cjs` | XSS escaping, consent reset, AI fallback + **78 workspace layout checks (`13` tabs × `2` themes × `1440`/`768`/`375`) + `axe-core` WCAG 2.0/2.1 A/AA** — **Passed (`0` overflow, `0` axe violations)**. |
| `qa/v83-scroll.cjs` | Cinematic desk intro (`0–100%`), split wordmarks, mouse parallax, Hero -> Manifesto -> Workspace immediate flow + navigation past Workspace restoring `.nav` for Capabilities/Trust Engine/Proof, reverse scroll preservation, Back/Forward, deep links, reduced motion, 5 viewports dark & light + axe — **Passed**. |
| `qa/v9-browser.cjs` | Chrome E2E covering Manifesto-to-Workspace order, Proof numbers, all 5 templates, Judge Demo 18-step flow, MoSCoW prioritization/filtering/sorting, `123 bananas` + `Bananas` + `-5000` invalid reply blocking, valid reply `100%` readiness, Protection Guide toggle/edit, PDF multi-page parse confirming commercial disclaimer, Markdown (`.md`) download, Print Dev Spec DOM verification, multi-project reload persistence + switch confirmation, Team Share `.json` redacted export + `__proto__` rejection + XSS/fake-AI revalidation — **Passed (`0` console/page errors)**. |

---

## 3. Pending External Items

- **Live Gemini API benchmark**: **Pending** — deferred cleanly until authorized Worker URL & eligible API credentials are configured (`0` live Gemini calls executed).
- **Live Cloudflare Worker deployment & Turnstile**: Tested locally with doubles; production deployment & dashboard secrets deferred.
- **Outside-user study**: Protocol documented in `EVALUATION.md`; participant sessions pending.
