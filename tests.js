/* tests.js - runs the requests, fake AI replies, and regression checks.
   Owner: Member 4 (language and testing). tests.html shows the result. */
(function (root) {
  var BR = root.BR = root.BR || {};

  function hay(p) { return BR.normalize(p.meaning + ' | ' + (p.quotes || []).join(' | ')); }
  function find(points, e) {
    return points.filter(function (p) { return p.category === e.cat && hay(p).indexOf(BR.normalize(e.has)) !== -1; });
  }

  /* One request: build the view the same way the screen does, then compare with the hand-written expectations. */
  BR.runRequest = function (req) {
    var review = BR.review(req.text), view = BR.makeView(review, {}), checks = [], wrongConfirmed = 0;
    (req.expect || []).forEach(function (e) {
      var hits = find(view.points, e), label = 'Found ' + e.cat + ' “' + e.has + '”' + (e.status ? ' as ' + e.status : '');
      if (!hits.length) { checks.push({ ok: false, label: label, detail: 'not found' }); return; }
      if (e.status && !hits.some(function (p) { return p.status === e.status; })) {
        if (e.status !== 'confirmed' && hits.some(function (p) { return p.status === 'confirmed'; })) wrongConfirmed++;
        checks.push({ ok: false, label: label, detail: 'found, but it is ' + hits[0].status });
        return;
      }
      checks.push({ ok: true, label: label });
    });
    (req.not || []).forEach(function (e) {
      var hits = find(view.points, e);
      if (hits.some(function (p) { return p.status === 'confirmed'; })) wrongConfirmed++;
      checks.push({ ok: !hits.length, label: 'No ' + e.cat + ' “' + e.has + '”', detail: hits.length ? 'it was found: ' + hits[0].meaning : '' });
    });
    Object.keys(req.checklist || {}).forEach(function (k) {
      var want = req.checklist[k], got = view.checklist.filter(function (r) { return r.key === k; })[0];
      var actual = got ? got.status : null;
      if (want !== 'confirmed' && actual === 'confirmed') wrongConfirmed++;
      checks.push({ ok: actual === want, label: 'Checklist ' + k + ' is ' + (want || 'not shown'), detail: actual === want ? '' : 'it is ' + (actual || 'not shown') });
    });
    var nu = view.notUnderstood.map(function (c) { return c.text; });
    var wantNu = req.notUnderstood || [];
    var missed = wantNu.filter(function (w) { return !nu.some(function (t) { return BR.normalize(t).indexOf(BR.normalize(w)) !== -1; }); });
    var extra = nu.filter(function (t) { return !wantNu.some(function (w) { return BR.normalize(t).indexOf(BR.normalize(w)) !== -1; }); });
    checks.push({ ok: !missed.length && !extra.length, label: 'Not understood: ' + (wantNu.length ? wantNu.map(function (w) { return '“' + w + '”'; }).join(', ') : 'none'),
      detail: (missed.length ? 'missing: ' + missed.join(', ') + '. ' : '') + (extra.length ? 'unexpected: ' + extra.join(', ') : '') });
    var passed = checks.filter(function (c) { return c.ok; }).length;
    return { id: req.id, lang: req.lang, set: req.set, text: req.text, checks: checks, passed: passed, total: checks.length, ok: passed === checks.length, wrongConfirmed: wrongConfirmed };
  };

  BR.runRequestTests = function (reqs) {
    var results = (reqs || BR.TEST_REQUESTS).map(BR.runRequest);
    var sum = { results: results, checks: 0, passed: 0, requestsOk: 0, wrongConfirmed: 0, byLang: {} };
    results.forEach(function (r) {
      sum.checks += r.total; sum.passed += r.passed; sum.wrongConfirmed += r.wrongConfirmed; if (r.ok) sum.requestsOk++;
      var b = sum.byLang[r.lang] = sum.byLang[r.lang] || { requests: 0, ok: 0 };
      b.requests++; if (r.ok) b.ok++;
    });
    return sum;
  };

  /* One fake AI reply: it must be thrown out whole, or have exactly the expected points thrown out. */
  BR.runFakeAi = function (c) {
    var parsed = BR.parseAiReply(c.raw), out = { id: c.id, name: c.name };
    if (!parsed.ok) {
      out.ok = c.expect === 'reply'; out.what = 'Whole reply thrown away: ' + parsed.error;
      return out;
    }
    var review = BR.review(c.text, parsed.points);
    var rej = review.rejected.length, acc = review.points.length;
    out.ok = c.expect === 'points' && rej === c.rejected && acc === c.accepted;
    if (out.ok && c.status) out.ok = review.points[0] && review.points[0].status === c.status;
    out.what = rej + ' point(s) rejected' + (rej ? ' (' + review.rejected.map(function (r) { return r.reason; }).join('; ') + ')' : '') + ', ' + acc + ' accepted'
      + (review.points[0] ? ' and labelled ' + review.points[0].status : '');
    return out;
  };
  BR.runFakeAiTests = function (cases) {
    var results = (cases || BR.FAKE_AI).map(BR.runFakeAi);
    return { results: results, passed: results.filter(function (r) { return r.ok; }).length, total: results.length };
  };

  /* Regression checks covering the audit fixes (hallucinated meaning, clause merge, mixed negation, redaction, conflict clearing, question priority, answers). */
  BR.runRegressionTests = function () {
    var out = [];
    function check(id, name, fn) {
      try {
        var r = fn();
        out.push({ id: id, name: name, ok: !!r.ok, detail: r.detail || '' });
      } catch (e) {
        out.push({ id: id, name: name, ok: false, detail: 'Error: ' + e.message });
      }
    }

    check('R01', 'Rejects invented AI features attached to a real quote', function () {
      var rev = BR.review('Build a website for my bakery.', [
        { clause: 1, category: 'deliverable', meaning: 'Website with online payments and delivery tracking', quotes: ['website'], source: 'ai' }
      ]);
      return { ok: rev.rejected.length === 1 && rev.points.length === 0, detail: rev.rejected[0] ? rev.rejected[0].reason : 'accepted unexpectedly' };
    });

    check('R02', 'Holds ungrounded AI paraphrase as Unclear until human confirms', function () {
      var pts = [{ clause: 1, category: 'deliverable', meaning: 'Website with gradients', quotes: ['website'], source: 'ai' }];
      var rev = BR.review('Build a website for my bakery.', pts);
      var unclearFirst = rev.points.length === 1 && rev.points[0].status === 'unclear' && rev.points[0].needsApproval;
      var approvedView = BR.makeView(rev, { approved: { [rev.points[0].id]: true } });
      var confirmedAfter = approvedView.points[0].status === 'confirmed';
      return { ok: unclearFirst && confirmedAfter, detail: 'before=' + (rev.points[0] && rev.points[0].status) + ', after=' + (approvedView.points[0] && approvedView.points[0].status) };
    });

    check('R03', 'Merges remaining local-rule points when AI covers only one point in a clause', function () {
      if (!BR.AI || !BR.AI.mergeCodeFlags) return { ok: false, detail: 'api.js not loaded' };
      var clauses = BR.splitClauses('Menu page, contact form, and Rs 5000 budget by Friday.');
      var merged = BR.AI.mergeCodeFlags([{ clause: 2, category: 'feature', meaning: 'Contact form', quotes: ['contact form'], source: 'ai' }], clauses);
      var cats = merged.map(function (p) { return p.category + ':' + p.meaning; });
      var hasBudget = merged.some(function (p) { return p.category === 'budget'; });
      var hasDate = merged.some(function (p) { return p.category === 'date'; });
      return { ok: hasBudget && hasDate, detail: cats.join(' | ') };
    });

    check('R04', 'Handles mixed-intent additive negation ("Not only a homepage, we also need a contact form")', function () {
      var rev = BR.review('Not only a homepage, we also need a contact form.');
      var hasHome = rev.points.some(function (p) { return p.category === 'feature' && /home page/i.test(p.meaning) && p.status === 'confirmed'; });
      var hasForm = rev.points.some(function (p) { return p.category === 'feature' && /contact form/i.test(p.meaning) && p.status === 'confirmed'; });
      return { ok: hasHome && hasForm && rev.rejected.length === 0, detail: rev.points.map(function (p) { return p.meaning + ':' + p.status; }).join(', ') };
    });

    check('R05', 'Masks URLs with semicolons/queries and API keys before splitting clauses', function () {
      var clauses = BR.splitClauses('Visit https://example.com/a?x=1;y=2 and key AIzaSyD1234567890123456789012 for website.');
      var singleClause = clauses.length === 1;
      var masked = clauses[0] && clauses[0].redacted.indexOf('[LINK]') !== -1 && clauses[0].redacted.indexOf('[SECRET]') !== -1;
      return { ok: singleClause && masked, detail: clauses.map(function (c) { return c.redacted; }).join(' / ') };
    });

    check('R06', 'Clears conflict status when the conflicting point is rejected', function () {
      var rev = BR.review('Need a simple site by Friday, launch can be Monday.');
      var mon = rev.points.filter(function (p) { return p.quotes && p.quotes[0] && p.quotes[0].toLowerCase().indexOf('monday') !== -1; })[0];
      var rem = {}; rem[mon.id] = true;
      var view = BR.makeView(rev, { removed: rem });
      var fri = view.points.filter(function (p) { return p.item === 'deadline'; })[0];
      return { ok: !!(fri && fri.status === 'confirmed'), detail: fri ? fri.status + ' (' + fri.reasons.join('; ') + ')' : 'no deadline' };
    });

    check('R07', '6-dimension checklist includes Required features and calculates readiness', function () {
      var rev = BR.review('Build a website with a menu page and a contact form. Budget is Rs 10000.');
      var hasFeatures = rev.checklist.some(function (r) { return r.key === 'features' && r.status === 'confirmed'; });
      var hasPages = rev.checklist.some(function (r) { return r.key === 'pages' && r.status === 'confirmed'; });
      var okScore = rev.readiness && rev.readiness.total === 6 && rev.readiness.confirmed === 3 && rev.readiness.percent === 50;
      return { ok: hasFeatures && hasPages && okScore, detail: JSON.stringify(rev.readiness) };
    });

    check('R08', 'Prioritizes critical questions and applies client answers to update readiness', function () {
      var rev = BR.review('Build a website.');
      var view = BR.makeView(rev, {});
      var qs = BR.buildQuestions(view);
      var topKeys = qs.slice(0, 4).map(function (q) { return q.key; });
      var applied = BR.applyClientAnswers(view, '1B, 2A, 3 Rs 15000', 1);
      var nextView = BR.makeView(rev, { added: applied.added });
      check('R09', 'The same requirement written in several sentences is shown once (rules mode)', function () {
      var rev = BR.review('I need a website. The website must look modern. Please make the website fast.');
      var view = BR.makeView(rev, {});
      var sites = view.points.filter(function (p) { return p.category === 'deliverable' && /website/i.test(p.meaning); });
      var cov = view.coverage.filter(function (c) { return c.state === 'not-understood'; }).length;
      return { ok: sites.length === 1 && sites[0].repeats === 3 && cov === 0, detail: sites.length + ' website card(s), repeats=' + (sites[0] && sites[0].repeats) + ', not-understood clauses=' + cov };
    });

    check('R10', 'Repeated AI points collapse to one card; rejecting it removes all of them; vague words stay separate', function () {
      var T = 'I need a website. The website must look simple. Also a modern website.';
      var mk = function (clause) { return { clause: clause, category: 'deliverable', meaning: 'Website', quotes: ['website'], source: 'ai' }; };
      var rev = BR.review(T, [mk(1), mk(2), mk(3)]);
      var v1 = BR.makeView(rev, {});
      var one = v1.points.filter(function (p) { return p.category === 'deliverable'; });
      var removed = {}; removed[one[0].id] = true;
      var v2 = BR.makeView(rev, { removed: removed });
      var vague = BR.makeView(BR.review(T), {}).points.filter(function (p) { return p.category === 'vague'; }).length;
      return { ok: one.length === 1 && one[0].repeats === 3 && v2.points.filter(function (p) { return p.category === 'deliverable'; }).length === 0 && vague === 2, detail: 'cards=' + one.length + ', vague=' + vague };
    });

    return {
        ok: topKeys.indexOf('pages') !== -1 && topKeys.indexOf('budget') !== -1 && nextView.readiness.confirmed > view.readiness.confirmed,
        detail: 'top=' + topKeys.join(',') + ' readiness=' + view.readiness.percent + '%->' + nextView.readiness.percent + '%'
      };
    });

    return { results: out, passed: out.filter(function (r) { return r.ok; }).length, total: out.length };
  };
})(typeof window !== 'undefined' ? window : globalThis);
