/* validator.js - the trust boundary. Nothing becomes a point in the brief until it passes these checks.
   Owner: Member 1 (team lead and validator).

   The six checks:
   1. Clauses are split by code (rules.js), never by an AI.
   2. Format: an AI reply must be valid JSON in our fixed shape, or the whole reply is thrown away.
   3. Quote: every quote must appear word for word inside the clause it names.
   4. Negation: "not", "nahi" and friends only count inside their own clause, and an exclusion must quote the negation too.
   5. Labels come from code: a vague word forces Unclear, and two different values for one item are both Unclear.
   6. Coverage and gaps by code: a clause with no verified point is "Not understood"; empty checklist items are "Missing". */
(function (root) {
  var BR = root.BR = root.BR || {};

  BR.CATEGORIES = ['deliverable', 'feature', 'constraint', 'date', 'budget', 'responsibility', 'exclusion', 'done', 'vague', 'other'];
  var NEGATION_CHECKED = ['deliverable', 'feature', 'constraint', 'responsibility'];

  BR.normalize = function (s) {
    var t = String(s);
    if (t.normalize) t = t.normalize('NFC');
    return t.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();
  };
  BR.quoteIn = function (quote, clauseText) {
    var q = BR.normalize(quote);
    return q.length >= 2 && BR.normalize(clauseText).indexOf(q) !== -1;
  };

  /* ----- check 2: the shape of an AI reply ----- */
  BR.parseAiReply = function (raw) {
    var data = raw;
    if (typeof raw === 'string') {
      var s = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
      try { data = JSON.parse(s); } catch (e) { return { ok: false, error: 'reply is not valid JSON' }; }
    }
    if (!data || typeof data !== 'object' || !Array.isArray(data.points)) return { ok: false, error: 'reply has no points list' };
    if (data.points.length > 60) return { ok: false, error: 'too many points' };
    var points = [];
    for (var i = 0; i < data.points.length; i++) {
      var p = data.points[i];
      if (!p || typeof p !== 'object') return { ok: false, error: 'point ' + (i + 1) + ' is not an object' };
      if (typeof p.clause !== 'number' || Math.floor(p.clause) !== p.clause) return { ok: false, error: 'point ' + (i + 1) + ' has no clause number' };
      if (typeof p.category !== 'string' || BR.CATEGORIES.indexOf(p.category) === -1) return { ok: false, error: 'point ' + (i + 1) + ' has an unknown category' };
      if (typeof p.meaning !== 'string' || !p.meaning.trim() || p.meaning.length > 200) return { ok: false, error: 'point ' + (i + 1) + ' has no usable meaning' };
      if (typeof p.quote !== 'string' || !p.quote.trim() || p.quote.length > 300) return { ok: false, error: 'point ' + (i + 1) + ' has no usable quote' };
      points.push({ clause: p.clause, category: p.category, meaning: p.meaning.trim(), quotes: [p.quote], source: 'ai' });
    }
    return { ok: true, points: points };
  };

  /* ----- checks 3 and 4, one point at a time. Returns a reason if the point must be dropped. ----- */
  function whyReject(clauses, p) {
    var cl = clauses[p.clause - 1];
    if (!cl) return 'clause ' + p.clause + ' does not exist';
    if (BR.isFiller(cl.text)) return 'clause ' + p.clause + ' is only a greeting';
    if (BR.CATEGORIES.indexOf(p.category) === -1) return 'unknown category';
    if (!p.meaning || !String(p.meaning).trim()) return 'no meaning';
    if (!p.quotes || !p.quotes.length) return 'no quote';
    for (var i = 0; i < p.quotes.length; i++) {
      if (typeof p.quotes[i] !== 'string' || !BR.quoteIn(p.quotes[i], cl.redacted)) {
        return 'quote "' + p.quotes[i] + '" is not word for word inside clause ' + p.clause;
      }
    }
    var quoteNeg = p.quotes.some(function (q) { return BR.hasNegation(q); });
    var clauseNeg = BR.hasNegation(cl.redacted);
    if (p.category === 'exclusion' && !quoteNeg) return 'an exclusion must quote the negation as well';
    if (NEGATION_CHECKED.indexOf(p.category) !== -1) {
      if (quoteNeg) return 'a negated quote cannot be a requirement';
      if (clauseNeg) return 'the clause is negated but the quote leaves the negation out';
    }
    return null;
  }

  BR.validate = function (clauses, points) {
    var verified = [], rejected = [], seen = {};
    points.forEach(function (p) {
      var reason = whyReject(clauses, p);
      if (reason) { rejected.push({ point: p, reason: reason }); return; }
      var key = p.clause + '|' + p.category + '|' + BR.normalize(p.meaning) + '|' + p.quotes.map(BR.normalize).join('|'); // same point twice in one clause is dropped; the same thing said in two clauses is kept
      if (seen[key]) return;
      seen[key] = true;
      verified.push(p);
    });
    return { verified: verified, rejected: rejected };
  };

  /* ----- check 5: which checklist item does a point speak to, and is it Confirmed or Unclear? ----- */
  BR.itemOf = function (p, clauseText) {
    var q = p.quotes.join(' ');
    if (p.category === 'budget') return 'budget';
    if (p.category === 'done') return 'done';
    if (p.category === 'vague') {
      var g = p.group || (BR.findVague(q)[0] || {}).group;
      return g === 'time' ? 'deadline' : (g === 'budget' ? 'budget' : null);
    }
    if (p.category === 'date') return BR.DEADLINE_CUE_RE.test(clauseText) ? 'deadline' : null;
    if (p.category === 'responsibility' && BR.ITEMS.text.re.test(p.meaning)) return 'content';
    if ((p.category === 'feature' || p.category === 'deliverable' || p.category === 'constraint') && BR.isPageText(q)) return 'pages';
    return null;
  };

  BR.label = function (points, clauses) {
    points.forEach(function (p) {
      var cl = clauses[p.clause - 1];
      p.item = BR.itemOf(p, cl.redacted);
      p.status = 'confirmed';
      p.reasons = [];
      var vague = [];
      p.quotes.forEach(function (q) { BR.findVague(q).forEach(function (v) { vague.push(v.word); }); });
      if (p.category === 'vague') { p.status = 'unclear'; p.reasons.push('vague wording: the client did not say what they mean'); }
      else if (vague.length) { p.status = 'unclear'; p.reasons.push('contains the vague word “' + vague[0] + '”'); }
      if (p.category === 'date' && p.status === 'confirmed' && BR.FUZZY_DATE_RE.test(p.quotes.join(' '))) {
        p.status = 'unclear'; p.reasons.push('a period, not a fixed date: the client did not say which day');
      }
      if (p.category === 'date' && !p.item && p.status === 'confirmed') p.reasons.push('a date was mentioned, but it is not clear that it is the deadline');
    });
    // two different values for one item (two deadlines, two budgets) make both Unclear
    ['deadline', 'budget'].forEach(function (item) {
      var group = points.filter(function (p) { return p.item === item && p.status === 'confirmed' && p.category !== 'vague'; });
      var values = {};
      group.forEach(function (p) { values[BR.normalize(p.quotes.join(' ')).replace(/^(by|before|till|until|within|in|on|from)\s+/, '')] = true; });
      if (Object.keys(values).length > 1) {
        group.forEach(function (p) { p.status = 'unclear'; p.reasons.push('conflicts with another value for the same item'); });
      }
    });
    return points;
  };

  /* ----- check 6: the checklist and the clause coverage ----- */
  BR.CHECKLIST = [
    { key: 'pages', label: 'Pages', web: true },
    { key: 'deadline', label: 'Deadline' },
    { key: 'content', label: 'Page text', web: true },
    { key: 'done', label: 'Definition of done' },
    { key: 'budget', label: 'Budget' }
  ];
  BR.isWebish = function (points) {
    var deliverables = points.filter(function (p) { return p.category === 'deliverable'; });
    if (!deliverables.length) return true;
    return deliverables.some(function (p) {
      return p.web || /\b(site|web|app|store|landing|portal|page)\b/i.test(p.meaning + ' ' + p.quotes.join(' '));
    });
  };
  BR.checklist = function (points, webish) {
    return BR.CHECKLIST.filter(function (i) { return !i.web || webish; }).map(function (i) {
      var related = points.filter(function (p) { return p.item === i.key; });
      var status = related.some(function (p) { return p.status === 'confirmed'; }) ? 'confirmed' : (related.length ? 'unclear' : 'missing');
      return { key: i.key, label: i.label, status: status, pointIds: related.map(function (p) { return p.id; }) };
    });
  };
  BR.coverage = function (clauses, points) {
    return clauses.map(function (cl) {
      var n = points.filter(function (p) { return p.clause === cl.id; }).length;
      var state = BR.isFiller(cl.text) ? 'skipped' : (n ? 'understood' : 'not-understood');
      return { clause: cl, state: state, count: n };
    });
  };

  /* ----- the whole pipeline ----- */
  BR.review = function (text, aiPoints) {
    var clauses = BR.splitClauses(text);
    var mode = aiPoints ? 'ai' : 'rules';
    var raw = aiPoints ? aiPoints : BR.localPoints(clauses);
    var res = BR.validate(clauses, raw);
    var points = res.verified;
    points.forEach(function (p) {
      var cl = clauses[p.clause - 1];
      p.locs = p.quotes.map(function (q) { return BR.locate(cl, q); });
      p.pos = Math.min.apply(null, p.locs.map(function (l) { return l.start; }));
    });
    BR.label(points, clauses);
    points.sort(function (a, b) { return a.pos - b.pos || a.clause - b.clause; });
    points.forEach(function (p, i) { p.id = 'p' + (i + 1); });
    var webish = BR.isWebish(points);
    var cov = BR.coverage(clauses, points);
    return {
      mode: mode, text: text, clauses: clauses, points: points, rejected: res.rejected, webish: webish,
      checklist: BR.checklist(points, webish), coverage: cov,
      notUnderstood: cov.filter(function (c) { return c.state === 'not-understood'; }).map(function (c) { return c.clause; })
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
