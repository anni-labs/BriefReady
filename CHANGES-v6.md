# v6 changes (built on your v5)

## Rules (words.js, rules.js, validator.js)
- Keep-as-it-is wording becomes a constraint; the validator allows the negation word in those quotes (`BR.isAffirmedNegation`).
- Client ownership: our/my/hamare + designer/team/volunteers/photographer, "already have", "pehle se hai".
- Budget ceilings and Hinglish units; negation check no longer drops a budget that has a ceiling.
- Page lists, "we have N weeks", "last/due/final date", form types, offline, script/songs/pdf items, software, animation.
- One describing word stays in a deliverable quote ("billing app"). Contained duplicates ("invitation") are dropped.
- "no budget yet", "koi budget nahi" are now an Unclear budget.
- A shop mentioned as the client's own business ("dukaan ke liye") is not an online store.

## Tests
- testdata-v2.js (V01-V12) and testdata-v3.js (W01-W08 plus prompt-injection fake AI replies F15-F19).
- tests.js: R02 now uses "Website with gradients" instead of "animations", because "animation" is now a keyword and the checker rejects it outright (still safe, just not the "hold for approval" path the test checks).
- scripts/ci-test.js and .github/workflows/test.yml: CI fails if starter/practice, fake AI, regression, or wrong-Confirmed break. Put `.github/` at the repository root. A mutation check confirmed the CI fails when the negation guard is removed.

## Docs
- README results table (v5 versus v6), SECURITY.md, CONTRIBUTING.md.

## Not done (needs you)
- LICENSE: you must choose it (MIT, Apache-2.0 and so on).
- Live Gemini benchmark (needs a network and your Worker).
- Real client requests for testing (50 to 100).
- app.js / index.html / worker.js / api.js were not changed in v6.

## v6.1 (11 December 2026)
- Fix: the same requirement written in several sentences ("website" three times) is now one card with a "Mentioned N times" badge. Rejecting it removes every repeat, and the repeated sentences are still counted as understood. Vague words keep separate cards. Done in `makeView` (questions.js), so rules mode and AI mode both get it. Two new regression checks, R09 and R10.
- New "Coming soon" section on the landing page (nav link and hero index updated): freelancer protection guide (optional), more languages, acceptance criteria, priorities, plus a row of planned items.

## v6.2
- Removed the "Honest limits" panel from the How it works section of the landing page (and its unused CSS).

## v6.3
- Landing page proof numbers now come from all test sets (19 of 19 fake AI replies, 62 labelled requests), matching tests.html.
- README: the v5 results section is labelled as v5; index list updated.
- Checked in a real browser (desktop and phone width): review, merged repeat card, reject, restore, edit wording, brief, light theme, tests.html. No console errors. 1,500 random inputs through the engine: no crashes.
