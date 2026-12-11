/* scripts/ci-test.js - runs the BriefReady tests in Node (no browser needed). Used by .github/workflows/test.yml.
   Fails (exit 1) when something that must never break does: starter and practice requests, fake AI replies, regression checks, wrong Confirmed.
   The held-back, V and W sets are only reported, because they are expected to have failures while the rules are still growing. */
var fs = require('fs'), vm = require('vm'), path = require('path');
var dir = ['.', 'briefready'].filter(function (d) { return fs.existsSync(path.join(d, 'words.js')); })[0];
if (!dir) { console.error('Cannot find words.js. Run this from the repository root.'); process.exit(2); }
var ctx = { console: console }; ctx.globalThis = ctx; vm.createContext(ctx);
['words', 'rules', 'validator', 'questions', 'api', 'testdata', 'testdata-v2', 'testdata-v3', 'tests'].forEach(function (f) {
  var p = path.join(dir, f + '.js'); if (!fs.existsSync(p)) return;
  vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: p });
});
var BR = ctx.BR, bad = [];
var run = BR.runRequestTests(), sets = {};
run.results.forEach(function (r) { var s = sets[r.set] = sets[r.set] || { n: 0, ok: 0, c: 0, p: 0 }; s.n++; s.c += r.total; s.p += r.passed; if (r.ok) s.ok++; });
Object.keys(sets).forEach(function (k) { var s = sets[k]; console.log(k.padEnd(12) + 'requests ' + s.ok + '/' + s.n + '   checks ' + s.p + '/' + s.c + ' (' + Math.round(100 * s.p / s.c) + '%)'); });
['starter', 'practice'].forEach(function (k) { if (sets[k] && sets[k].ok !== sets[k].n) bad.push(k + ' requests are no longer all right'); });
if (run.wrongConfirmed > 0) bad.push('wrong Confirmed is ' + run.wrongConfirmed + ' (must be 0)');
var fa = BR.runFakeAiTests(); console.log('fake AI replies caught: ' + fa.passed + '/' + fa.total);
if (fa.passed !== fa.total) bad.push('a fake AI reply got through: ' + fa.results.filter(function (r) { return !r.ok; }).map(function (r) { return r.id; }).join(', '));
var rg = BR.runRegressionTests ? BR.runRegressionTests() : { passed: 0, total: 0, results: [] }; console.log('regression checks: ' + rg.passed + '/' + rg.total);
if (rg.passed !== rg.total) bad.push('regression failed: ' + rg.results.filter(function (r) { return !r.ok; }).map(function (r) { return r.id; }).join(', '));
if (bad.length) { console.error('\nFAILED:\n - ' + bad.join('\n - ')); process.exit(1); }
console.log('\nAll must-pass checks are fine.');
