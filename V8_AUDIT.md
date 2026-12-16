# BriefReady V8 · Pre & Post Implementation Audit

**Date:** 2026-12-16  
**Baseline commit:** `4f811ca` (`BriefReady V7`)  
**Browser inspected:** Google Chrome `158.0.8127.109` via Playwright at `1440x900`, `1280x800`, `1024x830`, `768x1024`, and `375x812` in dark (`ink-black`) and light (`paper-cream`) themes.

---

## 1. Initial V7 Audit Findings

Visual screenshot inspection (`16` captures) and automated DOM telemetry against V7 identified the following defects:

1. **Monolithic vertical layout & forced scroll choreography:**
   - Total page height reached `17,708 px` (`1440px`), `16,885 px` (`1280px`), `20,855 px` (`768px`), and `22,847 px` (`375px`).
   - Hero track (`230vh` desktop / `200vh` mobile) + pinned Trust chapters (`520vh`) + `#results` (`14` vertically stacked cards totaling `6,997 px` desktop / `12,047 px` mobile) overwhelmed first-time users.
2. **Hero overlap & wordmark clipping (`375px` and `768px`):**
   - At `375px`, `.intro-count` (`"READING THE BRIEF 88%"`) overlapped `.hero-copy .eyebrow` (`"00 · THE REQUEST"`).
   - At `375px` and `768px`, `.wordmark` (`BRIEF`) was clipped horizontally/vertically along the bottom horizon.
3. **Mid-word character breaks inside UI metric labels (`768px`):**
   - `.stat-not-understood .lab` wrapped mid-word (`"Not understoo"` / `"d"`) due to inherited `overflow-wrap: anywhere`.
4. **Missing `/favicon.ico` console error (`1440px`):**
   - Browser static requests emitted one `404 (Not Found)` console error on load.
5. **Critical client reply confirmation bugs (`replies.js` — 13/13 reproduced):**
   - Budget answers `"1: 15 March"`, `"1: 123 bananas"`, `"1: Rs -5000"`, `"1: Rs 5000 or Rs 8000"`, and `"1: Rs 5000 if approved"` falsely became `confirmed`.
   - Inline correction `"1: Rs 5000 nahi Rs 8000"` became `exclusion` instead of non-exclusion correction.
   - Deadline answers `"2: Friday or Monday"`, `"2: 31 February"`, and `"2: Friday if possible"` falsely became `confirmed`.
   - Open `done` answers `"3: I do not know"`, `"3: not decided"`, and bare `"3: yes"` falsely became `confirmed`.
   - Duplicate question entries `"1: Rs 5000, 1: Rs 8000"` confirmed both instead of flagging a conflict.
6. **Scope change comparison blind spots (`replies.js` / `words.js` / `trust.js`):**
   - `"Remove booking."` yielded no proposed removal; `"Add two more pages."` over `"Three pages."` yielded no numeric increase; `"Admin login."` over `"Login required."` showed no link to the existing login requirement.
7. **Workspace ergonomics & visual audit catches during V8 refinement:**
   - Added dark-mode paper badge high-contrast overrides (`.doc-sheet .chip-unclear` / `.chip-confirmed`), widened `#project` and `#req-sort` controls so labels never clip, added off-canvas `visibility: hidden` + close `×` button for the mobile navigation drawer, and matched `B.changeImpact` inside `workspace.js`.

---

## 2. Architecture & Design Changes

- **Clean Two-Surface Separation (`index.html`, `style.css`, `site.js`):**
  - **Marketing Landing (`#landing-view`):** Editorial hero (`~557 px` height desktop, `~543 px` laptop) with direct `"Open workspace"` and `"Explore demo"` CTAs, live representative product preview, 4 capability cards, non-hijacked interactive 6-stage Trust Engine selector, live proof metrics, and privacy section.
  - **Dedicated Application Workspace (`#workspace-view`, `#/workspace/<tab>`):** Collapsible desktop sidebar + mobile off-canvas accessible drawer (`Escape`, close button, `inert` background), sticky status header (Project Title, Readiness Pill, Storage Pill, Verified AI Pill, Theme Toggle, New Request), and 11 single-focus workspace views (`Overview`, `Requirements`, `Evidence`, `Clarification`, `Scope`, `Acceptance criteria`, `Changes`, `Version history`, `Final brief`, `Export`, `Settings and privacy`).
- **Requirements & Synchronized Evidence (`app.js`):**
  - Search + Status/Category/Source filters + 6 sort modes (default attention-first) + Compact/Detailed density toggle without mutating requirement identities.
  - Desktop 2-column split Evidence Inspector synchronizing clicks between `<mark>` spans and structured provenance panels.
- **Scope, Clarification, Changes, Timeline, Criteria & Brief (`workspace.js`, `scope.js`, `pdf.js`):**
  - 6-group Scope checklist with unresolved-first sorting and collapsed N/A decisions.
  - 4-step Unified Clarification workflow with side-by-side previous vs proposed values, validity classification pills, and per-item approval.
  - Chronological Version Timeline with native `<dialog>` restore confirmation, backup snapshot, and 1-click Undo restore.
  - Document-style brief preview + pre-export sensitivity warning + A4 PDF generation (`BriefReady V8`).

---

## 3. Functional & Security Fixes

- **`rules.js` & `validator.js`:** Added `BR.hasInvalidDate` (calendar day/month/leap-year check catching `31 February`, `30 Feb`, `2026-02-29`, `31/04/2026`), `BR.validateBudgetText` (rejecting dates as budgets, negative/zero amounts, and non-currency countable units like `bananas`), `BR.hasExplicitRemoval` (scoped removal directives without breaking user-capability features like `"Users can cancel bookings"`), and lengthened fuzzy period capture (`end of next month`, `next month`).
- **`replies.js`:** Enforced typed validation (`budget`, `deadline`, `done`, `isYesNoQuestion`, bare yes/no guard, uncertainty, conditionals, alternatives, inline corrections, duplicate conflict detection) on both numbered and natural-language replies; upgraded `B.compare` / `B.delta` / `B.changeImpact` for explicit removals, additive quantity math (`3 → 5 pages`), and scope refinement linking without inferring removals from omissions.
- **`words.js` & `trust.js`:** Supported spelled-out additive counts (`two more pages`), shared uncertainty/conditional/alternative regexes, prevented overlapping compound duplication (`UI/UX wireframes`, same-clause `Language`), and matched `two more pages` under `count:page`.
- **`api.js` & `worker.js`:** Added genuine `GET` Worker health check (`AI.verifyConnection`) so UI never displays Connected unless verified; added `Referrer-Policy: no-referrer` and strict `DAILY_LIMIT` health validation to `worker.js`.

---

## 4. Before vs. After Measured Metrics

| Metric | V7 Before | V8 After |
| --- | --- | --- |
| Desktop (`1440px`) total landing / workspace height | `17,708 px` total (`hero 230vh`) | `3,352 px` landing / `1,443 px` overview |
| Laptop (`1280px`) total landing / workspace height | `16,885 px` total | `3,296 px` landing / `1,468 px` overview |
| Tablet (`768px`) total landing / workspace height | `20,855 px` (`"Not understoo / d"` wrap) | `4,336 px` landing / `1,772 px` overview (`0` breaks) |
| Mobile (`375px`) total landing / workspace height | `22,847 px` (header overlap + clipped `BRIEF`) | `6,113 px` landing / `2,628 px` overview (`0` overlap) |
| Console / Page errors across all tested viewports | `1` (`404 /favicon.ico`) | `0` across dark & light modes |
| Horizontal overflow (`1440/1280/1024/768/375`) | `0` | `0` |
| Modern Web Guidance legacy scan (`38` guides) | `5` findings | `0` findings |
| Labelled V7 regression suite (`qa/core.cjs`) | `509/509` (`42/42`), `37/37` frozen | `509/509` (`42/42`), `37/37` frozen |
| Reply validation (`13` adversarial + valid cases) | `13/13` false Confirmations | `0` false Confirmations (`qa/v8-logic.cjs` + `15/15` holdout) |
| Independent V8 Holdout (`qa/v8-eval.json`) | Not present | `10/10` requests, `46/46` labels (`100%` P/R), `0` unsupported |
| Accessibility (`axe-core` WCAG 2.0/2.1 A/AA) | `0` violations (`1280`, `375`) | `0` violations (`1440` landing, `1280` & `375` workspace) |
| Dependencies audit (`npm audit`) | `0` advisories | `0` advisories |

---

## 5. Remaining Limitations & External Blockers

- **Live Gemini API:** No `workerUrl` or API credentials are configured in `config.js`. Real Gemini upstream output quality, production rate-limiting, and real-world latency remain unverified (`live: "Not run"`).
- **Cloudflare Infrastructure:** Worker controls were verified locally against storage/fetch doubles (`qa/worker.mjs`); production Durable Object persistence and live Turnstile token verification require authorized operator deployment.
- **Outside Human Evaluation:** `EVALUATION.md` remains protocol-ready with zero external human participant trials collected.
- **Natural-Language Coverage:** Unseen idioms, Devanagari Hindi script, and implicit cross-sentence paraphrases remain conservatively held under `Unclear` or `Not understood` rather than guessed.
