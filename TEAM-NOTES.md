# Team notes (delete this file before the final submission if you like)

Judges can ask any member to explain or demonstrate their own files. Read your file once from the top, run the page, and be able to say the lines below in your own words.

## Member 1 - validator.js and rules.js
- `BR.splitClauses` cuts the text at full stops, commas and joining words like "but" and "lekin". It splits on "and" and "aur" only when both sides mean something, so "Menu page aur contact form" becomes two clauses but "Hindi aur English" stays one.
- `BR.analyse` looks for known things in one clause with the word lists. It never guesses outside the lists.
- `whyReject` in validator.js is the trust boundary: a point is dropped if its quote is not inside its clause, or if the negation is lost.
- `BR.label` makes vague words Unclear and marks two different deadlines as both Unclear. Show this with "Need a simple site by Friday, but launch can be Monday".
- `BR.coverage` marks clauses with no point as Not understood.

## Member 2 - index.html, style.css, app.js, site.js
- Client text only goes on the page with `textContent`, so pasted HTML can never run.
- The highlight gives each character the strongest status that covers it (Unclear beats Confirmed). Status is shown with colour, an icon, a word and an underline style, so it does not depend on colour alone.
- Keyboard: every highlight and button can be reached with Tab and used with Enter. Copy and edit actions are announced to screen readers in the hidden live region.
- Saving uses localStorage inside try/catch, so the page still works if the browser blocks it.
- `site.js` handles the page itself: the theme switch (remembered in localStorage), the phone menu, the animated name, the scroll effects, the sticky section bars and the live Proof numbers, which call the same test runner as `tests.html`.
- How the scroll effects work, so you can explain them: a "track" is a tall box and a "stick" box stays pinned to the screen inside it. `site.js` works out how far through the track you are (a number from 0 to 1) and gives it to CSS as the variable `--p`. CSS then moves, scales and fades things using `--p`. That is the camera moving forward. The six checks use the same idea: the number of the check on screen is `floor(p * 6)`.
- The name animation: `<h1 data-text="BRIEF|READY">` is cut into one box per letter by `splitLetters()`. Each letter gets a delay (`--i`) so they rise one after another, and a distance from the middle (`--o`) so they spread apart as you scroll. Screen readers still get the plain text "BriefReady".
- If the device asks for reduced motion, `site.js` skips all of it: no pinning, no split words, no intro. Everything is simply visible. With JavaScript off the page also stays readable, because the effects only turn on once the script adds the `js` class.
- To change the ticker words, edit the `<span>` list inside `#mq-track` in `index.html`. To change the paragraph, edit `#m-text` (words inside `<span class="mk warn">` get the amber highlight, `mk ok` the green one).
- `style.css` keeps all colours as variables at the top, for the dark and light themes. Text and status colours were checked for at least 4.5 to 1 contrast. Animations stop when the device asks for reduced motion.

## Member 3 - questions.js (and later api.js, worker.js)
- `BR.buildBrief` writes the brief from the checked points only.
- `BR.buildQuestions` orders questions by what blocks the work most (deadline, then parts nothing understood, page text, definition of done, budget, pages, then style) and `BR.questionMessage` keeps five and numbers the options A, B, C so a client can reply "1B, 2A".
- When two dates conflict, the deadline question lists those two dates as the options.
- `worker.js` is the serverless function. It checks the request's origin, size and rate, hides phone numbers and emails again, asks Gemini, tries other free models if one is missing or full, and returns Gemini's raw reply. The key is a Cloudflare secret, never in the browser or the repo.
- `api.js` asks for consent with a checkbox (off by default), sends only the hidden-details clauses, runs the reply through `BR.parseAiReply` and `BR.review`, adds code's own vague-word flags, lets the rules cover any clause the AI left empty, and falls back to local rules with a plain note if anything fails.
- Say this to a judge: the AI is allowed to suggest, never to decide. Show F05 to F11 on `tests.html` as the proof.

## Member 4 - words.js, testdata.js, tests.js, tests.html
- Word lists: vague words, negations, filler, keywords for pages and features, owners ("hum denge"), date cues.
- `tests.html` compares the tool with labels you wrote by hand. "Wrong Confirmed" is the worst mistake, so it is counted on its own.
- The fake AI replies prove that invented quotes, flipped negation, greetings and leaked phone numbers are all rejected.
- The 30 requests are written (A01 to A20 practice, H01 to H10 held back, labelled before running). The word lists were improved from the practice misses only. Your job now: do NOT change words.js or rules.js to make H01 to H10 pass, run them in AI mode on the live site, fill in the AI scores in the README, and add 2 or 3 requests of your own. To teach a new word, add it to a list in words.js and run tests.html: the starter and practice sets must stay at 100% and the fake AI replies at 14 of 14.
