# Contributing

1. Run the tests before and after every change: open `tests.html`, or run `node scripts/ci-test.js`.
2. These must always pass: starter and practice requests, every fake AI reply, every regression check, and Wrong Confirmed = 0. The CI workflow enforces this.
3. Teach the tool a new word in `words.js` only. Add a labelled request to `testdata-v2.js` (or a new file) BEFORE you run it, so the label is honest.
4. Never change words or rules to make the held-back or unseen (W) requests pass. If one fails, write down why and add a fresh request instead.
5. Do not store secrets in the repository.
