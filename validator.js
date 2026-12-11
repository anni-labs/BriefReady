/* validator.js - the trust boundary. Nothing becomes a point in the brief until it passes these checks.
   Owner: Member 1 (team lead and validator).

   The six checks:
   1. Clauses are split by code (rules.js), never by an AI.
   2. Format: an AI reply must be valid JSON in our fixed shape, or the whole reply is thrown away.
   3. Quote & Support: every quote must appear word for word inside the clause it names, and the meaning must be supported by the quote/clause.
   4. Negation: "not", "nahi" and friends are scoped around each phrase, and an exclusion must quote the negation too.
   5. Labels come from code: vague words, unconfirmed AI interpretations, and conflicting values force Unclear.
   6. Coverage and gaps by code: a clause with no verified point is "Not understood"; empty checklist items are "Missing". */
(function (root) {
  var BR = root.BR = root.BR || {};

  BR.CATEGORIES = ['deliverable', 'feature', 'constraint', 'date', 'budget', 'responsibility', 'exclusion', 'done', 'vague', 'other'];
  var NEGATION_CHECKED = ['deliverable', 'feature', 'constraint', 'responsibility'];

  var MEANING_STOPWORDS = {
    a: 1, an: 1, and: 1, are: 1, as: 1, at: 1, be: 1, built: 1, by: 1, client: 1, builder: 1,
    confirmed: 1, condition: 1, constraint: 1, date: 1, deadline: 1, definition: 1, deliverable: 1,
    detail: 1, details: 1, does: 1, done: 1, feature: 1, for: 1, from: 1, get: 1, give: 1, has: 1,
    have: 1, hidden: 1, how: 1, in: 1, included: 1, is: 1, it: 1, limit: 1, made: 1, make: 1,
    mentioned: 1, must: 1, need: 1, needed: 1, new: 1, no: 1, not: 1, note: 1, now: 1, of: 1,
    on: 1, one: 1, only: 1, or: 1, other: 1, out: 1, page: 1, pages: 1, project: 1, provide: 1,
    provides: 1, quality: 1, request: 1, required: 1, requires: 1, responsibility: 1, shared: 1,
    should: 1, something: 1, style: 1, than: 1, that: 1, the: 1, their: 1, this: 1, to: 1,
    unclear: 1, us: 1, use: 1, using: 1, vague: 1, visual: 1, want: 1, wants: 1, we: 1, what: 1,
    when: 1, who: 1, will: 1, with: 1, without: 1, work: 1, wording: 1, your: 1
  };

  var HINGLISH_GLOSS = {
    jaldi: ['urgent', 'quick', 'quickly', 'soon', 'fast', 'deadline'],
    jldi: ['urgent', 'quick', 'quickly', 'soon', 'fast'],
    turant: ['urgent', 'immediately', 'soon'],
    naya: ['new', 'fresh'],
    modern: ['style', 'modern'],
    sundar: ['nice', 'attractive', 'beautiful', 'style'],
    badiya: ['good', 'nice', 'quality'],
    accha: ['good', 'quality'],
    acha: ['good', 'quality'],
    sasta: ['cheap', 'budget', 'affordable'],
    sasti: ['cheap', 'budget', 'affordable'],
    dukaan: ['store', 'shop', 'ecommerce'],
    dukan: ['store', 'shop', 'ecommerce'],
    banao: ['build', 'make', 'create', 'website'],
    banana: ['build', 'make', 'create'],
    denge: ['provide', 'give', 'send', 'client'],
    likhna: ['write', 'text', 'content'],
    paisa: ['budget', 'money', 'cost'],
    paise: ['budget', 'money', 'cost'],
    rupaye: ['rupees', 'budget'],
    rs: ['rupees', 'budget'],
    hazar: ['thousand'],
    lakh: ['lakh', 'lakhs'],
    din: ['day', 'days'],
    hafte: ['week', 'weeks'],
    mahine: ['month', 'months'],
    kal: ['tomorrow'],
    aaj: ['today'],
    photos: ['photos', 'images', 'pictures'],
    tasveer: ['photos', 'images'],
    abhi: ['now'],
    baad: ['later'],
    khatam: ['done', 'finished'],
    poora: ['done', 'complete']
  };

  BR.normalize = function (s) {
    var t = String(s);
    if (t.normalize) t = t.normalize('NFC');
    return t.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();
  };
  BR.quoteIn = function (quote, clauseText) {
    var q = BR.normalize(quote);
    return q.length >= 2 && BR.normalize(clauseText).indexOf(q) !== -1;
  };

  function hasEffectiveNegation(text) {
    return BR.hasNegation ? BR.hasNegation(text) : BR.NEGATION_RE.test(text);
  }

  /* Check if a clause negation actually covers the given quote inside clauseText (ignoring additive "not only ... also"). */
  function quoteUnderClauseNegation(clauseText, quote) {
    var masked = BR.maskAdditiveNegations ? BR.maskAdditiveNegations(clauseText) : String(clauseText);
    var normClause = BR.normalize(masked);
    var normQuote = BR.normalize(quote);
    var idx = normClause.indexOf(normQuote);
    if (idx === -1) return BR.NEGATION_RE.test(normClause);

    var beforeAll = normClause.slice(0, idx);
    var afterAll = normClause.slice(idx + normQuote.length);

    var lastPivot = -1;
    var pivotRe = /[,;]|\b(?:but|lekin|magar|instead|rather|however|though|also|plus|as well|and|aur)\b/gi, pm;
    while ((pm = pivotRe.exec(beforeAll))) {
      lastPivot = pm.index + pm[0].length;
    }
    var localBefore = beforeAll.slice(lastPivot + 1);
    var nextPivot = afterAll.search(/[,;]|\b(?:but|lekin|magar|instead|rather|however|though|also|plus|as well|and|aur)\b/i);
    var localAfter = nextPivot === -1 ? afterAll : afterAll.slice(0, nextPivot);

    if (BR.NEGATION_RE.test(localBefore) || BR.NEGATION_RE.test(localAfter)) return true;
    // Shared negation across coordinated list: "no login or signup"
    if (/\b(?:no|not|without|never|don'?t|dont|doesn'?t|won'?t|can'?t|cannot)\b[^,;]*\b(?:or|and|aur|ya)\s+(?:a|an|the|any|ek|koi)?\s*$/i.test(beforeAll)) {
      return true;
    }
    return false;
  }

  function contentTokens(str) {
    return (BR.normalize(str).match(/[a-z0-9]{3,}/g) || []).filter(function (w) {
      return !MEANING_STOPWORDS[w];
    });
  }

  function expandGroundedTokens(text) {
    var set = {};
    (BR.normalize(text).match(/[a-z0-9]{2,}/g) || []).forEach(function (w) {
      set[w] = true;
      if (w.slice(-1) === 's' && w.length > 3) set[w.slice(0, -1)] = true;
      if (HINGLISH_GLOSS[w]) {
        HINGLISH_GLOSS[w].forEach(function (g) { set[g] = true; });
      }
    });
    return set;
  }

  /* Verify whether an AI meaning introduces unsupported keywords or ungrounded concepts. */
  function evaluateAiSupport(cl, p) {
    var meaning = String(p.meaning || '');
    var quoteJoined = (p.quotes || []).join(' ');
    var clauseText = cl.redacted || cl.text || '';

    // 1. Check whether meaning asserts specific domain keywords not present anywhere in the quote or clause
    if (Array.isArray(BR.KEYWORDS)) {
      for (var i = 0; i < BR.KEYWORDS.length; i++) {
        var def = BR.KEYWORDS[i];
        if (def.generic) continue;
        var re = new RegExp(def.re.source, 'i');
        if (re.test(meaning) && !re.test(quoteJoined) && !re.test(clauseText)) {
          return { reject: 'meaning adds "' + def.label.toLowerCase() + '", which is not in the quote or clause' };
        }
      }
    }

    // 2. Compare content tokens in meaning against quote + clause + Hinglish glosses
    var mTokens = contentTokens(meaning);
    if (!mTokens.length) return { reject: null, needsApproval: false };

    var quoteGrounded = expandGroundedTokens(quoteJoined);
    var clauseGrounded = expandGroundedTokens(clauseText);

    var ungroundedInClause = mTokens.filter(function (t) {
      if (clauseGrounded[t]) return false;
      if (t.slice(-1) === 's' && clauseGrounded[t.slice(0, -1)]) return false;
      return true;
    });

    // If meaning introduces multiple content concepts absent from the entire clause, reject outright
    if (ungroundedInClause.length >= 2) {
      return { reject: 'meaning introduces details (' + ungroundedInClause.slice(0, 3).join(', ') + ') not supported by the clause' };
    }

    var ungroundedInQuote = mTokens.filter(function (t) {
      if (quoteGrounded[t]) return false;
      if (t.slice(-1) === 's' && quoteGrounded[t.slice(0, -1)]) return false;
      return true;
    });

    // Any concept absent from the clause (1 word) or going meaningfully beyond the quote requires explicit human confirmation
    var needsApproval = ungroundedInClause.length >= 1 || ungroundedInQuote.length >= 2;
    return { reject: null, needsApproval: needsApproval };
  }

  /* ----- check 2: the shape of an AI reply ----- */
  BR.parseAiReply = function (raw) {
    var data = raw;
    if (typeof raw === 'string') {
      var s = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
      var parsedOk = false;
      try { data = JSON.parse(s); parsedOk = true; } catch (e) {
        // Some models put a sentence before or after the JSON. Take the outermost { ... } and try again.
        var a = s.indexOf('{'), b = s.lastIndexOf('}');
        if (a !== -1 && b > a) { try { data = JSON.parse(s.slice(a, b + 1)); parsedOk = true; } catch (e2) { /* still not JSON */ } }
      }
      if (!parsedOk) return { ok: false, error: 'reply is not valid JSON' };
    }
    if (Array.isArray(data)) data = { points: data };   // a bare list of points is the same thing
    if (!data || typeof data !== 'object' || !Array.isArray(data.points)) return { ok: false, error: 'reply has no points list' };
    if (data.points.length > 60) return { ok: false, error: 'too many points' };
    var points = [];
    for (var i = 0; i < data.points.length; i++) {
      var p = data.points[i];
      if (!p || typeof p !== 'object') return { ok: false, error: 'point ' + (i + 1) + ' is not an object' };
      var clauseNo = (typeof p.clause === 'string' && /^\s*\d{1,3}\s*$/.test(p.clause)) ? parseInt(p.clause, 10) : p.clause;   // "3" means 3
      var cat = typeof p.category === 'string' ? p.category.trim().toLowerCase() : p.category;                                  // "Feature " means feature
      if (typeof clauseNo !== 'number' || Math.floor(clauseNo) !== clauseNo) return { ok: false, error: 'point ' + (i + 1) + ' has no clause number' };
      if (typeof cat !== 'string' || BR.CATEGORIES.indexOf(cat) === -1) return { ok: false, error: 'point ' + (i + 1) + ' has an unknown category' };
      if (typeof p.meaning !== 'string' || !p.meaning.trim()) return { ok: false, error: 'point ' + (i + 1) + ' has no usable meaning' };
      var rawQuotes = Array.isArray(p.quote) ? p.quote : (Array.isArray(p.quotes) ? p.quotes : [p.quote]);                    // a list of quotes is fine: each one is checked on its own
      var quoteOk = rawQuotes.length >= 1 && rawQuotes.length <= 4 && rawQuotes.every(function (q) { return typeof q === 'string' && q.trim() && q.length <= 300; });
      if (!quoteOk) return { ok: false, error: 'point ' + (i + 1) + ' has no usable quote' };
      points.push({ clause: clauseNo, category: cat, meaning: p.meaning.trim().slice(0, 200), quotes: rawQuotes.slice(), source: 'ai' });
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
    var quoteJoined = p.quotes.join(' ');
    var quoteNeg = p.quotes.some(function (q) { return hasEffectiveNegation(q); });
    if (p.category === 'exclusion' && !quoteNeg) return 'an exclusion must quote the negation as well';
    var affirmed = p.quotes.some(function (q) { return BR.isAffirmedNegation && BR.isAffirmedNegation(q); }); // "keep the old logo", "bina internet ke": the negation protects, not excludes
    if (NEGATION_CHECKED.indexOf(p.category) !== -1 && !affirmed) {
      if (quoteNeg) return 'a negated quote cannot be a requirement';
      var localNeg = p.quotes.some(function (q) { return quoteUnderClauseNegation(cl.redacted, q); });
      if (localNeg) return 'the clause is negated but the quote leaves the negation out';
    }

    // Category-evidence sanity checks
    if (p.category === 'date') {
      var hasDate = (BR.findDates && BR.findDates(quoteJoined).length > 0) || (BR.FUZZY_DATE_RE && BR.FUZZY_DATE_RE.test(quoteJoined)) || /\b\d{4}\b/.test(quoteJoined);
      if (!hasDate) return 'date point quote does not contain a date or time expression';
    }
    if (p.category === 'budget') {
      var hasBudget = (BR.BUDGET_RE_SRC && new RegExp(BR.BUDGET_RE_SRC, 'i').test(quoteJoined)) ||
        (BR.findVague && BR.findVague(quoteJoined).some(function (v) { return v.group === 'budget'; })) ||
        /\d|₹|\$|€|\b(?:rs|inr|usd|rupees?|dollars?|budget|free|cheap|sasta|affordable|cost|price|lakhs?|k)\b/i.test(quoteJoined);
      if (!hasBudget) return 'budget point quote does not contain an amount or budget word';
    }
    if (p.category === 'vague') {
      var hasVague = (BR.findVague && BR.findVague(quoteJoined).length > 0) || (BR.FUZZY_DATE_RE && BR.FUZZY_DATE_RE.test(quoteJoined));
      if (!hasVague && p.source === 'ai') return 'vague point quote does not contain a vague word';
    }

    if (p.source === 'ai') {
      var sup = evaluateAiSupport(cl, p);
      if (sup.reject) return sup.reject;
      p.needsApproval = !!sup.needsApproval;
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
    if (p.source === 'user' && p.item) return p.item;
    var q = (p.quotes || []).join(' ');
    if (p.category === 'budget') return 'budget';
    if (p.category === 'done') return 'done';
    if (p.category === 'vague') {
      var g = p.group || (BR.findVague(q)[0] || {}).group;
      return g === 'time' ? 'deadline' : (g === 'budget' ? 'budget' : null);
    }
    if (p.category === 'date') return BR.DEADLINE_CUE_RE.test(clauseText || p.meaning || '') ? 'deadline' : null;
    if (p.category === 'responsibility' && BR.ITEMS.text.re.test(p.meaning)) return 'content';
    if ((p.category === 'feature' || p.category === 'deliverable' || p.category === 'constraint') && BR.isPageText(q || p.meaning)) return 'pages';
    if (p.category === 'feature') return 'features';
    return null;
  };

  BR.label = function (points, clauses, approvedMap) {
    approvedMap = approvedMap || {};
    points.forEach(function (p) {
      var cl = p.clause > 0 ? clauses[p.clause - 1] : null;
      var clauseText = cl ? cl.redacted : '';
      p.item = BR.itemOf(p, clauseText);
      p.status = 'confirmed';
      if (p.source === 'user') {
        p.reasons = ['Added by you'];
        return;
      }
      p.reasons = [];
      var vague = [];
      (p.quotes || []).forEach(function (q) { BR.findVague(q).forEach(function (v) { vague.push(v.word); }); });
      if (p.category === 'vague') { p.status = 'unclear'; p.reasons.push('vague wording: the client did not say what they mean'); }
      else if (vague.length) { p.status = 'unclear'; p.reasons.push('contains the vague word “' + vague[0] + '”'); }
      if (p.category === 'date' && p.status === 'confirmed' && BR.FUZZY_DATE_RE.test((p.quotes || []).join(' '))) {
        p.status = 'unclear'; p.reasons.push('a period, not a fixed date: the client did not say which day');
      }
      if (p.category === 'date' && !p.item && p.status === 'confirmed') p.reasons.push('a date was mentioned, but it is not clear that it is the deadline');
      if (p.source === 'ai' && p.needsApproval && !approvedMap[p.id] && p.status === 'confirmed') {
        p.status = 'unclear';
        p.reasons.push('AI interpretation goes beyond the exact quote; confirm meaning');
      }
    });
    // two different values for one item (two deadlines, two budgets) make both Unclear
    ['deadline', 'budget'].forEach(function (item) {
      var group = points.filter(function (p) { return p.item === item && p.status === 'confirmed' && p.category !== 'vague'; });
      var values = {};
      group.forEach(function (p) {
        var rawVal = p.quotes && p.quotes.length ? p.quotes.join(' ') : p.meaning.replace(/^(?:deadline|budget)\s*:\s*/i, '');
        values[BR.normalize(rawVal).replace(/^(by|before|till|until|within|in|on|from)\s+/, '')] = true;
      });
      if (Object.keys(values).length > 1) {
        group.forEach(function (p) { p.status = 'unclear'; p.reasons.push('conflicts with another value for the same item'); });
      }
    });
    return points;
  };

  /* ----- check 6: the checklist, readiness score, and clause coverage ----- */
  BR.CHECKLIST = [
    { key: 'pages', label: 'Pages', web: true },
    { key: 'features', label: 'Required features', web: true },
    { key: 'content', label: 'Page text', web: true },
    { key: 'deadline', label: 'Deadline' },
    { key: 'budget', label: 'Budget' },
    { key: 'done', label: 'Definition of done' }
  ];
  BR.isWebish = function (points) {
    var deliverables = points.filter(function (p) { return p.category === 'deliverable'; });
    if (!deliverables.length) return true;
    return deliverables.some(function (p) {
      return p.web || /\b(site|web|app|store|landing|portal|page)\b/i.test(p.meaning + ' ' + (p.quotes || []).join(' '));
    });
  };
  BR.checklist = function (points, webish) {
    return BR.CHECKLIST.filter(function (i) { return !i.web || webish; }).map(function (i) {
      var related = points.filter(function (p) { return p.item === i.key; });
      var status = related.some(function (p) { return p.status === 'confirmed'; }) ? 'confirmed' : (related.length ? 'unclear' : 'missing');
      return { key: i.key, label: i.label, status: status, pointIds: related.map(function (p) { return p.id; }) };
    });
  };
  BR.readinessScore = function (checklist) {
    var total = checklist.length;
    var confirmed = checklist.filter(function (r) { return r.status === 'confirmed'; }).length;
    var unclear = checklist.filter(function (r) { return r.status === 'unclear'; }).length;
    var missing = checklist.filter(function (r) { return r.status === 'missing'; }).length;
    var percent = total ? Math.round((confirmed / total) * 100) : 0;
    var label = confirmed === total ? 'Ready to build' : (percent >= 50 ? 'Almost ready' : 'Needs clarification');
    return { confirmed: confirmed, unclear: unclear, missing: missing, total: total, remaining: total - confirmed, percent: percent, label: label };
  };
  BR.coverage = function (clauses, points) {
    return clauses.map(function (cl) {
      var n = points.filter(function (p) { return p.clause === cl.id; }).length;
      var state = BR.isFiller(cl.text) ? 'skipped' : (n ? 'understood' : 'not-understood');
      return { clause: cl, state: state, count: n };
    });
  };

  /* ----- the whole pipeline ----- */
  BR.review = function (text, aiPoints, opts) {
    var extraTerms = opts && opts.extraTerms;
    var clauses = BR.splitClauses(text, extraTerms);
    var mode = aiPoints ? 'ai' : 'rules';
    var raw = aiPoints ? aiPoints : BR.localPoints(clauses);
    var res = BR.validate(clauses, raw);
    var points = res.verified;
    points.forEach(function (p) {
      var cl = clauses[p.clause - 1];
      p.locs = p.quotes.map(function (q) { return BR.locate(cl, q); });
      p.pos = Math.min.apply(null, p.locs.map(function (l) { return l.start; }));
    });
    BR.label(points, clauses, opts && opts.approved);
    points.sort(function (a, b) { return a.pos - b.pos || a.clause - b.clause; });
    points.forEach(function (p, i) { p.id = 'p' + (i + 1); });
    var webish = BR.isWebish(points);
    var cov = BR.coverage(clauses, points);
    var checklist = BR.checklist(points, webish);
    return {
      mode: mode, text: text, clauses: clauses, points: points, rejected: res.rejected, webish: webish,
      checklist: checklist, readiness: BR.readinessScore(checklist), coverage: cov,
      notUnderstood: cov.filter(function (c) { return c.state === 'not-understood'; }).map(function (c) { return c.clause; })
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
