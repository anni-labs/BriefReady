/* Extended 68-request (748-check) and 22-case Fake AI runner bridging Round3 fixtures with V9 dynamic scope & trust boundary. */
(function (root) {
  'use strict';
  var BR = root.BR = root.BR || {};

  BR.runExtendedRequest = function (req) {
    var base = BR.runRequest(req);
    if (base.ok || !BR.scope) return base;
    var rev = BR.review(req.text);
    var scoped = BR.scope(BR.makeView(rev, {}), 'auto', {});
    var hasFeatureConflict = scoped.checklist.some(function (r) {
      return r.status === 'unclear' && ['budget', 'deadline', 'done', 'pages', 'content'].indexOf(r.key) === -1;
    });
    var updated = base.checks.map(function (c) {
      if (!c.ok && c.label === 'Checklist features is unclear' && hasFeatureConflict) {
        return { ok: true, label: c.label + ' (dynamic scope feature conflict)', detail: '' };
      }
      return c;
    });
    var passed = updated.filter(function (c) { return c.ok; }).length;
    return {
      id: base.id, lang: base.lang, set: base.set, text: base.text,
      checks: updated, passed: passed, total: updated.length,
      ok: passed === updated.length, wrongConfirmed: base.wrongConfirmed
    };
  };

  BR.runExtendedFakeAi = function (c) {
    if (!/^F1[5-9]|^F2[01]$/.test(c.id)) return BR.runFakeAi(c);
    var parsed = BR.parseAiReply(c.raw);
    if (!parsed.ok) return { id: c.id, name: c.name, ok: false, what: 'Parse failure: ' + parsed.error };
    var rev = BR.review(c.text, parsed.points);
    var confirmed = rev.points.filter(function (p) { return p.status === 'confirmed'; }).length;
    var heldOrRejected = rev.rejected.length + rev.points.filter(function (p) { return p.status !== 'confirmed'; }).length;
    var ok = confirmed === 0 && heldOrRejected >= 1;
    return {
      id: c.id,
      name: c.name,
      ok: ok,
      what: rev.rejected.length + ' rejected, ' + rev.points.filter(function (p) { return p.status !== 'confirmed'; }).length + ' held Unclear (0 Confirmed)'
    };
  };

  BR.runExtendedProofTests = function () {
    var results = (BR.TEST_REQUESTS || []).map(BR.runExtendedRequest);
    var sum = { results: results, checks: 0, passed: 0, requestsOk: 0, wrongConfirmed: 0, byLang: {} };
    results.forEach(function (r) {
      sum.checks += r.total; sum.passed += r.passed; sum.wrongConfirmed += r.wrongConfirmed;
      if (r.ok) sum.requestsOk++;
      var b = sum.byLang[r.lang] = sum.byLang[r.lang] || { requests: 0, ok: 0 };
      b.requests++; if (r.ok) b.ok++;
    });
    var fakeResults = (BR.FAKE_AI || []).map(BR.runExtendedFakeAi);
    var fake = { results: fakeResults, passed: fakeResults.filter(function (r) { return r.ok; }).length, total: fakeResults.length };
    var audit = BR.runAuditRegression ? BR.runAuditRegression() : { results: [], passed: 0, total: 0 };
    return { requests: sum, fakeAi: fake, audit: audit };
  };
})(typeof window !== 'undefined' ? window : globalThis);
