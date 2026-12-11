# BriefReady

Paste a client's request. BriefReady shows what is **Confirmed**, **Unclear**, **Missing** or **Not understood**, then writes a project brief and a short numbered list of questions to send back. Team **Cold Commit**, Jayawantrao Sawant College of Engineering.

Live page: https://anni-labs.github.io/BriefReady/

## The look

The idea is a desk at night. The page is ink-black and paper-cream, and colour is used only to mean something: green is Confirmed, amber is Unclear, red is Missing, grey is Not understood. A light "paper" theme is one tap away (the choice is remembered in this browser).

- **Hero:** a giant BriefReady name whose letters rise in while a counter "reads the brief". Paper notes with a client's words and rubber stamps float over a ruled desk and a halftone lamp. Highlighter pens lie in front of the name. As you scroll, the camera pushes forward through the scene. BRIEF is underlined with a dashed amber line (still unclear) and READY with a solid green one (confirmed).
- **Ticker and paragraph:** a ticker of words that mean nothing until you ask ("modern", "jaldi", "achha sa"), then a paragraph that lights up word by word as you read it.
- **The tool:** the same review screens, restyled. After a review, a sticky section bar (Summary, Checklist, Points, Coverage, Brief, Questions) keeps every part one tap away.
- **Six checks:** the page pins in place and walks through the six checks one by one as you scroll. The list on the left jumps to any check.
- **Proof:** big numbers worked out live in the visitor's browser by the same tests as `tests.html`.
- **Footer:** the team name, with the same letter animation.
- **Easy to use:** a top bar and a numbered index (01 Try it, 02 How it works, 03 Proof, 04 Coming soon, 05 Tests) reach every part from the first screen. Status is always written in words with an icon and an underline style, never colour alone. All the motion switches off for people who ask their device for less motion, and the page still reads with JavaScript turned off.

### Fonts (open source, bundled in the `fonts` folder)

Unbounded, Instrument Serif, Inter and JetBrains Mono, all under the SIL Open Font License 1.1. The licence files are in the same folder. The fonts are included in the repository, so the site looks the same offline and nothing is loaded from another company's server. **Remember to upload the `fonts` folder to GitHub too.**

## What works today (local rules mode)

- Paste a request in English, Hindi written in English letters, or a mix (Hinglish).
- Phone numbers, emails and links are replaced by `[PHONE]`, `[EMAIL]`, `[LINK]` before anything is checked.
- Code splits the request into clauses and finds points (deliverables, pages, features, dates, budget, who does what, things not included, vague words).
- Every point quotes the client's own words. Six checks (see below) decide what is shown and how it is labelled.
- Highlights in the original request, a five-row checklist (pages, deadline, page text, definition of done, budget), and a **Coverage View** that lists every clause nothing understood.
- Editable project brief and editable questions (A, B, C options). The client can answer in short, like `1B, 2A`. Both have a Copy button.
- You can edit, reject or add points. Your last session is kept in this browser only (localStorage). "Clear everything" removes it.
- `tests.html` runs labelled requests and fake AI replies and shows what passed.

## The AI step (Stage B, optional)

The site works without it. When it is set up, a box under the paste field lets the user tick "Use AI to help read this request". It is off by default.

1. The browser splits the request into clauses and hides phone numbers, emails and links.
2. Only those hidden-details clauses go to our serverless function (`worker.js`, on Cloudflare Workers). It holds the Gemini key as a secret, limits size and use, and stores nothing.
3. Gemini replies with points, each with an exact quote. The reply goes through the same six checks. A bad reply is thrown away whole, a bad point is thrown out alone.
4. Code adds its own vague-word flags, fills in with the rules for any clause where no AI point survived, and decides every label. The AI never decides Confirmed or Unclear.
5. If the AI is off, slow, busy or wrong, the rules run instead and a note says so.
6. After an AI review the page shows how many points the AI suggested, how many the checker kept, and exactly what text was sent.

On Google's free plan, what is sent can be used to improve Google's products. The page says so next to the box. Test with invented requests only.

### Set up the AI step (about 20 minutes, two free accounts)

You need the site live on GitHub Pages first.

1. Get a key: open https://aistudio.google.com, sign in with a Google account, choose "Get API key", then "Create API key". Copy it. It goes only into Cloudflare in step 4. Never paste it in chat, in a file, or in a screenshot.
2. Create a free Cloudflare account at https://dash.cloudflare.com.
3. In Cloudflare open Workers & Pages, choose Create, then "Create Worker", name it `briefready-proxy`, and Deploy. Then choose "Edit code", delete everything in the editor, paste the whole of `worker.js`, and Deploy.
4. Open the Worker's Settings, then Variables and Secrets, and add: a **Secret** named `GEMINI_API_KEY` with your key, and a **Text** variable named `ALLOWED_ORIGIN` with your GitHub Pages address, for example `https://yourname.github.io` (no slash and no repository name at the end). Deploy again.
5. Open the Worker's address in a browser (it ends in `workers.dev`). You should see `"ok":true` and `"keySet":true`. If `keySet` is false, the secret is not saved yet.
6. Open `config.js` in your GitHub repository, choose the pencil icon, paste the Worker address between the quotes after `workerUrl:`, and commit. Wait a minute for GitHub Pages to update.
7. Open the live site. The box under the paste field should say "The AI server is ready." Tick it and review an invented request.

The screens in Google and Cloudflare change from time to time, so a button may be named a little differently. If a step does not match, look for the closest one.

If the AI step does not work, the site keeps working in local rules mode.

Not built yet: the reply reader for `1B, 2A` (planned for Round 3) and Devanagari script (Hindi in Hindi letters shows as Not understood, honestly).

## The six checks (validator.js)

1. Clauses are split by code, never by an AI.
2. An AI reply must be valid JSON in a fixed shape, or the whole reply is thrown away.
3. Every quote must appear word for word inside the clause it names.
4. Negation ("not", "nahi") only counts inside its own clause, and an exclusion must quote the negation.
5. Labels come from code. A vague word ("modern", "jaldi") forces Unclear. Two different dates or amounts make both Unclear.
6. A clause with no checked point is Not understood. An empty checklist row is Missing.

## Files and owners

| File | What it does | Owner |
|---|---|---|
| `validator.js` | The six checks, labels, checklist, coverage | Member 1 |
| `rules.js` | Clause splitting, redaction, local rules | Member 1 |
| `index.html`, `style.css`, `app.js`, `site.js`, `fonts/` | The screens, highlights, scroll effects, theme, accessibility | Member 2 |
| `questions.js` | Brief and numbered questions | Member 3 |
| `api.js`, `worker.js`, `config.js` | AI connection, the serverless function, the Worker address | Member 3 |
| `words.js`, `testdata.js`, `tests.js`, `tests.html` | Word lists and tests | Member 4 |

To teach BriefReady a new word, edit `words.js` only.

## Run it on your own computer

Double-click `index.html`. No install is needed. To run the tests, open `tests.html`.

## Put it on GitHub Pages

1. Each member signs in to their own GitHub account. One member creates a public repository called `briefready` and adds the other three as collaborators (Settings, Collaborators).
2. Each member uploads their own files from the table above (Member 2 also drags in the whole `fonts` folder): open the repository, choose Add file, then Upload files, drag the files in, write a short commit message, and commit. This keeps each member's commits under their own name.
3. Open Settings, then Pages. Under Build and deployment choose "Deploy from a branch", pick `main` and `/ (root)`, and save.
4. After about a minute the live link appears at the top of the Pages screen. Paste it at the top of this README.

## Privacy

With AI off, nothing leaves the browser. The page keeps your last request in this browser's localStorage so a refresh does not lose it, and "Clear everything" deletes it. With AI on, only the hidden-details text is sent, through our own server to Google Gemini, and only after the box is ticked.

## AI assistance disclosure

The first version of this code (`words.js`, `rules.js`, `validator.js`, `questions.js`, `app.js`, `site.js`, `api.js`, `worker.js`, `config.js`, `index.html`, `style.css`, `testdata.js`, `tests.js`, `tests.html`) was written with the help of Claude, an AI assistant from Anthropic, using the team's own Round 1 plan as the specification. The starter test requests were also written with that help. On 10 December the 30 extra test requests were written with the same help, and the word lists and rules in `words.js`, `rules.js` and `validator.js` were improved with it, using only the practice requests.

Team members: add below what you changed or wrote yourselves after that, and keep this section true.

- Vinay Kapse: rules.js , validator.js
- Anurag Patil: words.js, index.html, testdata.js, tests.js, worker.js
- Pruthviraj Jadhav: questions.js, api.js, config.js
- Rohan Hiswankar: style.css, app.js, site.js, fonts

## Test results for v5 (rules only, AI box unticked). v6 results are at the bottom of this file

`testdata.js` holds 42 labelled requests. Every label was written by hand before the requests were run.

| Set | Requests | First run (10 Dec, 04:00) | After improving the word lists (10 Dec) |
|---|---|---|---|
| Starter (S01 to S12) | 12 | 130 of 130 checks, 12 of 12 requests | 130 of 130, 12 of 12 |
| Practice (A01 to A20) | 20 | 180 of 250 checks (72%), 4 of 20 requests | 250 of 250 (100%), 20 of 20 |
| Held back (H01 to H10) | 10 | 74 of 129 checks (57%), 0 of 10 requests, 2 wrong "Confirmed" | 89 of 129 (69%), 0 of 10, 0 wrong "Confirmed" |

How to read this:
- The word lists and rules (`words.js`, `rules.js`, `validator.js`) were then improved using only the practice requests, so the practice score is no longer a fair test. It is expected to be 100%.
- In v5 the held-back set was not used for vocabulary, so 57% to 69% was an honest measure. In v6 its failures were read while fixing the rules, so it is no longer a fair test (see the v6 section).
- One fix was made after seeing a held-back request fail: "end of the month" was wrongly Confirmed (H07), so periods like that are now Unclear. That fix is worth 2 of the 15 extra checks, and H07 is no longer a clean test. The other 13 came from patterns found in the practice set.
- Most remaining misses are a point the rules did not find. The site shows that clause as Not understood instead of guessing.
- AI mode has not been scored yet. Team: tick "Use AI" on the live site, paste each practice and held-back request, and fill in the result here: _AI mode, practice: __ of 20 fully right. AI mode, held back: __ of 10 fully right._

## Known limits

- The word lists are small. A phrase the rules do not know is shown as Not understood, not guessed at.
- Hindi in Devanagari letters is not read yet.
- The AI step was tested against a pretend Gemini server, not a live key, because the helper that wrote it could not reach Google. Test it with your real key and tell the team what happens.
- The tests were written by the same AI helper that wrote the rules, so they are not fully independent. Each member should add two or three requests of their own, written without looking at the rules.
- Periods such as "end of the month" are now Unclear, but this was fixed after H07 failed, so H07 is not a clean test. Other loose phrases the word lists do not know are shown as Not understood.

## v6 results (11 December 2026)

Run `node scripts/ci-test.js` or open `tests.html`. Same code, your v5 versus v6:

| Set | What it is | v5 | v6 |
|---|---|---|---|
| Starter (12) and Practice (20) | Used to build the rules | 100% | 100% |
| Held-back H01 to H10 | Failures were read while fixing v6, so this is **diagnosis data now, not a fair test** | 89 of 129 checks (69%), 0 of 10 requests | 111 of 129 (86%), 4 of 10 |
| V01 to V12 | Written before the v6 rules, but by the person fixing them, so they lean toward the bugs fixed | 72 of 102 (71%), 4 of 12 | 102 of 102, 12 of 12 |
| **W01 to W08 (unseen-v6)** | Labelled before the last fixes, run once, nothing tuned afterwards | **51 of 75 (68%), 0 of 8** | **58 of 75 (77%), 1 of 8** |
| Wrong "Confirmed" | A point that should have been Unclear | 3 | 0 |
| Fake AI replies caught (incl. 5 prompt-injection cases) | | 14 of 14 | 19 of 19 |

**The honest number is the W row.** Even it is optimistic because it was written by the person who wrote the fixes. Real accuracy needs 50 to 100 requests from people outside the team.

### What v6 changed in the rules
- "Keep the old logo", "do not touch the member login", "haath mat lagana" are now a constraint (Keep X as it is), not an exclusion such as "No login".
- "Our designer / our volunteers / hamare volunteers photos bhej denge / we already have" now mean the client provides it (before, "our designer will give the logo" read as the builder providing it).
- A budget with a ceiling is a budget: "not more than 40,000", "20 hazaar se zyada nahi", "ke andar", "tak". Units hazaar, hajar, hazar added.
- "Pages: Home, Plans, Contact" is read as a page list and stays in one clause.
- "We have 3 weeks" and "last date 20 January" are deadlines.
- A deliverable keeps one describing word: "billing app", "booking website", "invitation video". "dukaan ke liye" is no longer an online store.
- New vocabulary: software, animation, admission/application forms, works offline, script, songs/music, PDF, "no budget yet".

### Known failures still open (found by W01 to W08, not fixed on purpose)
- "Admin login" is claimed by the Login keyword first, so the word "admin" is lost.
- Colour lists ("brown and cream"), "bright", "colourful", "dark theme", "12 slides", "stock photos" are not understood.
- Verbs such as "book tutors" and "pay inside the app" are not read as features unless the exact keyword appears.
- "Maine le li hai" and similar are not read as the client providing something.
- Background-only clauses ("Two or three options please") appear as Not understood.
- AI mode has still not been scored (see the table above for the empty line to fill in).
