/* questions.js - turns the checked points into a view, a project brief, a prioritized question list, and answer processing.
   Owner: Member 3 (AI connection and questions).
   Nothing here calls an AI. It only reads points that already passed validator.js. */
(function (root) {
  var BR = root.BR = root.BR || {};

  BR.MAX_QUESTIONS = 5;
  BR.STATUS_WORD = { confirmed: 'Confirmed', unclear: 'Unclear', missing: 'Missing', 'not-understood': 'Not understood' };
  BR.CATEGORY_WORD = {
    deliverable: 'Deliverable', feature: 'Feature or page', constraint: 'Limit or condition', date: 'Date',
    budget: 'Budget', responsibility: 'Who does what', exclusion: 'Not included', done: 'Definition of done',
    vague: 'Vague wording', other: 'Other'
  };

  function clonePoint(p) {
    var c = Object.assign({}, p);
    if (Array.isArray(p.quotes)) c.quotes = p.quotes.slice();
    if (Array.isArray(p.reasons)) c.reasons = p.reasons.slice();
    if (Array.isArray(p.locs)) c.locs = p.locs.slice();
    return c;
  }

  /* ---------- the view: the checked points, plus whatever the person changed by hand ----------
     edits = { removed: {pointId: true}, meanings: {pointId: 'new text'}, approved: {pointId: true}, added: [point, ...] }
     Added points are marked source 'user' and are never shown as something the client said. */
  /* Two points that say the same thing (the client wrote "website" in three sentences) are one requirement.
     Vague words keep their own cards, because "simple" and "modern" are two different things to ask about. */
  BR.dedupeKey = function (p) {
    var m = BR.normalize(p.meaning).replace(/[^a-z0-9\u0900-\u097f ]+/g, ' ').replace(/\s+/g, ' ').trim();
    var k = p.category + '|' + m;
    if (p.category === 'vague') k += '|' + (p.quotes || []).map(BR.normalize).join('+');
    return k;
  };

  BR.makeView = function (review, edits) {
    edits = edits || {};
    var removed = edits.removed || {}, meanings = edits.meanings || {}, approved = edits.approved || {}, added = edits.added || [];
    var points = [], removedPoints = [], hiddenRepeats = [];
    // group repeats; the card we keep is the one that needs no approval, then the first in the request
    var groups = {}, order = [];
    review.points.forEach(function (p, i) {
      var k = BR.dedupeKey(p);
      if (!groups[k]) { groups[k] = []; order.push(k); }
      groups[k].push({ p: p, i: i });
    });
    var repOf = {}, repeatsOf = {};
    order.forEach(function (k) {
      var g = groups[k].slice().sort(function (a, b) { return (a.p.needsApproval ? 1 : 0) - (b.p.needsApproval ? 1 : 0) || a.i - b.i; });
      g.forEach(function (x) { repOf[x.p.id] = g[0].p.id; });
      repeatsOf[g[0].p.id] = g.slice(1).map(function (x) { return x.p; });
    });
    review.points.forEach(function (p) {
      var rep = repOf[p.id];
      if (rep !== p.id) { // a repeat: it follows its card (hidden when that card is rejected) but still counts for clause coverage
        if (!removed[rep]) hiddenRepeats.push(clonePoint(p));
        return;
      }
      if (removed[p.id]) { removedPoints.push(clonePoint(p)); return; }
      var q = clonePoint(p);
      var more = repeatsOf[p.id] || [];
      if (more.length) { q.repeats = more.length + 1; q.alsoClauses = more.map(function (x) { return x.clause; }); }
      if (typeof meanings[p.id] === 'string' && meanings[p.id].trim() && meanings[p.id] !== p.meaning) {
        q.meaning = meanings[p.id].trim();
        q.edited = true;
        q.needsApproval = false;
      }
      if (approved[p.id]) {
        q.approvedByUser = true;
      }
      points.push(q);
    });
    added.forEach(function (a) { points.push(clonePoint(a)); });

    // Recalculate status, conflicts, and checklist whenever the user adds, edits, approves, or rejects points
    BR.label(points, review.clauses || [], approved);

    var webish = BR.isWebish(points);
    var coverage = BR.coverage(review.clauses || [], points.concat(hiddenRepeats));
    var checklist = BR.checklist(points, webish);
    return {
      mode: review.mode, text: review.text, clauses: review.clauses || [], points: points, removedPoints: removedPoints,
      rejected: review.rejected || [], webish: webish, checklist: checklist,
      readiness: BR.readinessScore ? BR.readinessScore(checklist) : null,
      coverage: coverage,
      notUnderstood: coverage.filter(function (c) { return c.state === 'not-understood'; }).map(function (c) { return c.clause; })
    };
  };

  /* ---------- small helpers ---------- */
  function value(p) { return p.meaning.replace(/^(?:deadline|budget|definition of done|date mentioned)\s*:\s*/i, ''); }
  function said(points) {
    var out = [];
    points.forEach(function (p) {
      var s = p.quotes && p.quotes.length ? p.quotes.map(function (q) { return '“' + q + '”'; }).join(' ') : p.meaning;
      if (out.indexOf(s) === -1) out.push(s);
    });
    return out.join(', ');
  }
  function row(view, key) {
    for (var i = 0; i < view.checklist.length; i++) { if (view.checklist[i].key === key) return view.checklist[i]; }
    return null;
  }
  function pointsFor(view, key) { return view.points.filter(function (p) { return p.item === key; }); }
  function conflicts(pts) { return pts.some(function (p) { return (p.reasons || []).some(function (r) { return /conflicts/.test(r); }); }); }
  function letter(i) { return String.fromCharCode(65 + i); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  BR.projectNoun = function (view) {
    var d = view.points.filter(function (p) { return p.category === 'deliverable'; })[0];
    return d ? d.meaning.split(' for ')[0].toLowerCase() : 'project';
  };

  /* What the checklist row found, in one short line. Used by the screen. */
  BR.describeRow = function (view, r) {
    var pts = pointsFor(view, r.key);
    if (r.status === 'confirmed') return pts.filter(function (p) { return p.status === 'confirmed'; }).map(value).join('; ');
    if (r.status === 'unclear') return conflicts(pts) ? 'Two different values: ' + said(pts) : 'Not clear yet. The client wrote ' + said(pts) + '.';
    return 'Nothing in the request about this.';
  };

  /* ---------- the project brief ---------- */
  BR.buildBrief = function (view) {
    var L = [];
    function mark(p) { return p.meaning + (p.status === 'unclear' ? '  [to confirm]' : '') + (p.source === 'user' ? '  (added by you)' : ''); }
    function section(title, cats) {
      var items = view.points.filter(function (p) { return cats.indexOf(p.category) !== -1; }), seen = {}, lines = [];
      items.forEach(function (p) { var m = mark(p); if (!seen[m]) { seen[m] = true; lines.push(m); } });
      if (!lines.length) return;
      L.push(title);
      lines.forEach(function (m) { L.push('- ' + m); });
      L.push('');
    }
    L.push('PROJECT BRIEF (draft)');
    if (view.readiness) {
      L.push('Readiness: ' + view.readiness.percent + '% (' + view.readiness.confirmed + ' of ' + view.readiness.total + ' key decisions confirmed)');
    }
    L.push('Made from the client’s request. Anything marked [to confirm] is not settled yet.');
    L.push('');
    section('DELIVERABLES', ['deliverable']);
    section('FEATURES AND PAGES', ['feature']);
    section('LIMITS AND CONDITIONS', ['constraint']);
    section('WHO DOES WHAT', ['responsibility']);
    section('NOT INCLUDED', ['exclusion']);
    section('OTHER NOTES', ['other']);

    L.push('KEY DETAILS');
    view.checklist.forEach(function (r) {
      var pts = pointsFor(view, r.key), v;
      if (r.status === 'confirmed') v = pts.filter(function (p) { return p.status === 'confirmed'; }).map(value).join('; ');
      else if (r.status === 'unclear') v = 'To be confirmed (client wrote ' + said(pts) + (conflicts(pts) ? '; these conflict' : '') + ')';
      else v = 'To be confirmed (not mentioned in the request)';
      L.push(r.label + ': ' + v);
    });
    L.push('');

    var open = [];
    view.points.forEach(function (p) {
      if (p.category === 'vague' && !p.item) {
        var w = (p.quotes && p.quotes[0]) || p.meaning;
        open.push({ style: 'Visual style: what does “' + w + '” mean?', amount: 'Amount: how many is “' + w + '”?', quality: '“' + w + '”: what does it mean here?' }[p.group] || p.meaning);
      } else if (p.status === 'unclear' && !p.item && p.category !== 'vague') {
        open.push(p.meaning + ': ' + ((p.reasons && p.reasons[0]) || 'not clear'));
      } else if (p.category === 'date' && !p.item && p.source !== 'user') {
        open.push(p.meaning + ' (is this the deadline?)');
      }
    });
    view.notUnderstood.forEach(function (c) { open.push('Not understood: “' + c.redacted + '”'); });
    open = open.filter(function (o, i) { return open.indexOf(o) === i; });
    if (open.length) {
      L.push('TO CONFIRM WITH THE CLIENT');
      open.forEach(function (o) { L.push('- ' + o); });
      L.push('');
    }

    var todo = [];
    view.points.forEach(function (p) { if ((p.category === 'deliverable' || p.category === 'feature') && todo.indexOf(p.meaning) === -1) todo.push(p.meaning); });
    if (todo.length) {
      L.push('DELIVERABLES CHECKLIST');
      todo.forEach(function (m) { L.push('[ ] ' + m); });
      L.push('');
    }
    return L.join('\n').replace(/\n+$/, '\n');
  };

  /* ---------- prioritized clarification questions (ranked by urgency, scope uncertainty, and business impact) ---------- */
  BR.buildQuestions = function (view) {
    var noun = BR.projectNoun(view), qs = [];
    function add(key, text, options, priority, meta) {
      qs.push({ key: key, text: text, options: options, priority: priority, idx: qs.length, meta: meta || null });
    }

    function valueQuestion(key, what, ready, fallbackOptions, basePriority) {
      var r = row(view, key);
      if (!r || r.status === 'confirmed') return;
      var pts = pointsFor(view, key), dated = pts.filter(function (p) { return p.category !== 'vague'; });
      if (conflicts(pts) && dated.length >= 2) {
        var opts = dated.slice(0, 3).map(function (p) { return cap(p.quotes && p.quotes.length ? p.quotes.join(' ') : value(p)); });
        opts.push('Another value (please write it)');
        add(key, 'You mentioned more than one ' + what + ' (' + said(dated.slice(0, 3)) + '). Which one is correct?', opts, 100 + basePriority / 100);
      } else {
        add(key, ready + (pts.length ? ' You wrote ' + said(pts) + '.' : ''), fallbackOptions, basePriority + (pts.length ? 4 : 0));
      }
    }

    var pages = row(view, 'pages');
    if (pages && pages.status !== 'confirmed') {
      add('pages', 'Which pages do you need?',
        ['Just one page', '3 to 5 pages (for example Home, About, Contact)', '6 or more pages', 'Not sure, please suggest'], 86);
    }

    var features = row(view, 'features');
    if (features && features.status !== 'confirmed') {
      add('features', 'Which features does the ' + noun + ' need?',
        ['Contact form only', 'Online payments or ordering', 'Login or booking system', 'No extra features needed'], 82);
    }

    view.notUnderstood.slice(0, 2).forEach(function (c) {
      add('clause', 'Could you say this in other words: “' + c.redacted + '”?',
        ['Let me explain in my own words', 'It was just a note, please ignore it'], 76, { clauseId: c.id });
    });

    valueQuestion('budget', 'amount', 'What is your budget for this?',
      ['A fixed amount (please write it)', 'A range (please write it)', 'Not decided yet, please suggest one'], 74);

    valueQuestion('deadline', 'date', 'When must the ' + noun + ' be ready?',
      ['Within 2 weeks', 'Within a month', 'On a fixed date (please write it)'], 72);

    var content = row(view, 'content');
    if (content && content.status !== 'confirmed') {
      add('content', 'Who will write the text for the pages?', ['We will send it to you', 'Please write it for us', 'Some of each'], 60);
    }

    var done = row(view, 'done');
    if (done && done.status !== 'confirmed') {
      add('done', 'How will we know the work is finished?',
        ['When you approve the final version', 'After one round of changes from you', 'Something else (please write it)'], 55);
    }

    var vague = view.points.filter(function (p) { return p.category === 'vague'; });
    var amount = vague.filter(function (p) { return p.group === 'amount'; })[0];
    if (amount) add('amount', 'You wrote “' + amount.quotes[0] + '”. How many do you need?', ['Up to 3', '4 to 6', '7 or more'], 42);
    var style = vague.filter(function (p) { return p.group === 'style'; })[0];
    if (style) {
      add('style', 'What does “' + style.quotes[0] + '” mean to you for the ' + noun + '?',
        ['Clean and plain', 'Bright and bold', 'Like an example I will share with you'], 36);
    }
    var quality = vague.filter(function (p) { return p.group === 'quality'; })[0];
    if (quality) {
      add('quality', 'What should “' + quality.quotes[0] + '” mean here?',
        ['I will send an example', 'I will describe it in words', 'Not sure, please suggest'], 30);
    }

    view.points.filter(function (p) { return p.category === 'exclusion' && /for now$/.test(p.meaning); }).slice(0, 1).forEach(function (p) {
      add('later', 'You said “' + p.quotes[0] + '”. Do you want it added later?', ['Yes, in a later phase', 'No, we do not need it'], 20);
    });

    qs.sort(function (a, b) { return b.priority - a.priority || a.idx - b.idx; });
    return qs;
  };

  BR.questionMessage = function (view, max) {
    var qs = BR.buildQuestions(view), extra = Math.max(0, qs.length - (max || BR.MAX_QUESTIONS));
    qs = qs.slice(0, max || BR.MAX_QUESTIONS);
    if (!qs.length) return { text: '', count: 0, extra: 0, questions: [] };
    var L = ['Hi! I have a few quick questions about your ' + BR.projectNoun(view) + ' so I can start without guessing:', ''];
    qs.forEach(function (q, i) {
      L.push((i + 1) + '. ' + q.text);
      q.options.forEach(function (o, j) { L.push('   ' + letter(j) + ') ' + o); });
      L.push('');
    });
    var demo = qs.slice(0, 3).map(function (q, i) { var l = ['B', 'A', 'C'][i]; return (i + 1) + (l.charCodeAt(0) - 65 < q.options.length ? l : 'A'); });
    L.push('You can reply in short, like this: ' + demo.join(', ') + '. If none of the options fit, write your own answer after the number.');
    L.push('Thank you!');
    return { text: L.join('\n'), count: qs.length, extra: extra, questions: qs };
  };

  /* ---------- client answer parsing & iterative brief update ---------- */
  BR.parseClientAnswers = function (questions, replyText) {
    var text = String(replyText || '').trim();
    if (!text || !questions || !questions.length) return [];
    var entries = [];
    // Match "1B", "1. B", "1) Rs 15000", or "2: We will send it"
    var re = /(?:^|[\n,;]+)\s*(\d{1,2})\s*[.):\-]?\s*([^\n,;]+)/g, m;
    while ((m = re.exec(text))) {
      var num = parseInt(m[1], 10);
      var rawAns = m[2].trim();
      if (num < 1 || num > questions.length || !rawAns) continue;
      var q = questions[num - 1];
      var chosen = rawAns;
      var optMatch = /^([A-Da-d])(?:\b|[).:\s]+(.*)$)/.exec(rawAns);
      if (optMatch) {
        var idx = optMatch[1].toUpperCase().charCodeAt(0) - 65;
        if (idx >= 0 && idx < q.options.length) {
          var optText = q.options[idx];
          var tail = (optMatch[2] || '').trim();
          chosen = /\(please write it\)/i.test(optText) && tail ? tail : (tail ? optText + ' (' + tail + ')' : optText);
        }
      }
      entries.push({ num: num, key: q.key, question: q, raw: rawAns, answer: chosen });
    }
    return entries;
  };

  var ANSWER_SPEC = {
    pages: { cat: 'feature', item: 'pages', prefix: 'Pages: ' },
    features: { cat: 'feature', item: 'features', prefix: '' },
    content: { cat: 'responsibility', item: 'content', prefix: 'Page text: ' },
    deadline: { cat: 'date', item: 'deadline', prefix: 'Deadline: ' },
    budget: { cat: 'budget', item: 'budget', prefix: 'Budget: ' },
    done: { cat: 'done', item: 'done', prefix: 'Definition of done: ' },
    style: { cat: 'constraint', item: null, prefix: 'Visual style: ' },
    amount: { cat: 'constraint', item: null, prefix: 'Amount: ' },
    quality: { cat: 'constraint', item: null, prefix: 'Quality expectation: ' },
    later: { cat: 'other', item: null, prefix: 'Later phase: ' },
    clause: { cat: 'other', item: null, prefix: 'Clarified note: ' }
  };

  BR.applyClientAnswers = function (view, replyText, nextAddStart) {
    var msg = BR.questionMessage(view);
    var parsed = BR.parseClientAnswers(msg.questions || [], replyText);
    var added = [], nextId = nextAddStart || 1;
    var removeConflictingIds = [];
    parsed.forEach(function (e) {
      var spec = ANSWER_SPEC[e.key] || { cat: 'other', item: null, prefix: '' };
      if (e.key === 'deadline' || e.key === 'budget') {
        // Resolve existing conflicting/unclear points on this item when the client clarifies
        view.points.forEach(function (p) {
          if (p.item === e.key && p.status === 'unclear') removeConflictingIds.push(p.id);
        });
      }
      var cleanAns = e.answer.replace(/\s*\(please write it\)/i, '').trim();
      var meaning = spec.prefix && cleanAns.toLowerCase().indexOf(spec.prefix.toLowerCase().trim()) !== 0 ? spec.prefix + cleanAns : cleanAns;
      added.push({
        id: 'u' + nextId++,
        clause: e.question.meta && e.question.meta.clauseId ? e.question.meta.clauseId : 0,
        category: spec.cat,
        meaning: meaning,
        quotes: [],
        source: 'user',
        status: 'confirmed',
        item: spec.item,
        reasons: ['Added from client reply'],
        locs: [],
        pos: 1e9
      });
    });
    return { added: added, removeIds: removeConflictingIds, nextAdd: nextId, appliedCount: added.length };
  };
})(typeof window !== 'undefined' ? window : globalThis);
