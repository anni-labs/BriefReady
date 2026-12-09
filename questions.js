/* questions.js - turns the checked points into a view, a project brief, and a short list of numbered questions.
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

  /* ---------- the view: the checked points, plus whatever the person changed by hand ----------
     edits = { removed: {pointId: true}, meanings: {pointId: 'new text'}, added: [point, ...] }
     Added points are marked source 'user' and are never shown as something the client said. */
  BR.makeView = function (review, edits) {
    edits = edits || {};
    var removed = edits.removed || {}, meanings = edits.meanings || {}, added = edits.added || [];
    var points = [], removedPoints = [];
    review.points.forEach(function (p) {
      if (removed[p.id]) { removedPoints.push(p); return; }
      var q = Object.assign({}, p);
      if (typeof meanings[p.id] === 'string' && meanings[p.id].trim() && meanings[p.id] !== p.meaning) {
        q.meaning = meanings[p.id].trim();
        q.edited = true;
      }
      points.push(q);
    });
    added.forEach(function (a) { points.push(a); });
    var webish = BR.isWebish(points);
    var coverage = BR.coverage(review.clauses, points);
    return {
      mode: review.mode, text: review.text, clauses: review.clauses, points: points, removedPoints: removedPoints,
      rejected: review.rejected || [], webish: webish, checklist: BR.checklist(points, webish), coverage: coverage,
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
      items.forEach(function (p) { var m = mark(p); if (!seen[m]) { seen[m] = true; lines.push(m); } }); // the client may say the same thing twice
      if (!lines.length) return;
      L.push(title);
      lines.forEach(function (m) { L.push('- ' + m); });
      L.push('');
    }
    L.push('PROJECT BRIEF (draft)');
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
        var w = p.quotes[0];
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

  /* ---------- the questions, in the order they matter ---------- */
  BR.buildQuestions = function (view) {
    var noun = BR.projectNoun(view), qs = [];
    function add(key, text, options) { qs.push({ key: key, text: text, options: options }); }

    function valueQuestion(key, what, ready, fallbackOptions) {
      var r = row(view, key);
      if (!r || r.status === 'confirmed') return;
      var pts = pointsFor(view, key), dated = pts.filter(function (p) { return p.category !== 'vague'; });
      if (conflicts(pts) && dated.length >= 2) {
        var opts = dated.slice(0, 3).map(function (p) { return cap(p.quotes.join(' ')); });
        opts.push('Another value (please write it)');
        add(key, 'You mentioned more than one ' + what + ' (' + said(dated.slice(0, 3)) + '). Which one is correct?', opts);
      } else {
        add(key, ready + (pts.length ? ' You wrote ' + said(pts) + '.' : ''), fallbackOptions);
      }
    }

    valueQuestion('deadline', 'date', 'When must the ' + noun + ' be ready?',
      ['Within 2 weeks', 'Within a month', 'On a fixed date (please write it)']);

    view.notUnderstood.slice(0, 2).forEach(function (c) {
      add('clause', 'Could you say this in other words: “' + c.redacted + '”?',
        ['Let me explain in my own words', 'It was just a note, please ignore it']);
    });

    var content = row(view, 'content');
    if (content && content.status !== 'confirmed') {
      add('content', 'Who will write the text for the pages?', ['We will send it to you', 'Please write it for us', 'Some of each']);
    }

    var done = row(view, 'done');
    if (done && done.status !== 'confirmed') {
      add('done', 'How will we know the work is finished?',
        ['When you approve the final version', 'After one round of changes from you', 'Something else (please write it)']);
    }

    valueQuestion('budget', 'amount', 'What is your budget for this?',
      ['A fixed amount (please write it)', 'A range (please write it)', 'Not decided yet, please suggest one']);

    var pages = row(view, 'pages');
    if (pages && pages.status !== 'confirmed') {
      add('pages', 'Which pages do you need?',
        ['Just one page', '3 to 5 pages (for example Home, About, Contact)', '6 or more pages', 'Not sure, please suggest']);
    }

    var vague = view.points.filter(function (p) { return p.category === 'vague'; });
    var style = vague.filter(function (p) { return p.group === 'style'; })[0];
    if (style) {
      add('style', 'What does “' + style.quotes[0] + '” mean to you for the ' + noun + '?',
        ['Clean and plain', 'Bright and bold', 'Like an example I will share with you']);
    }
    var amount = vague.filter(function (p) { return p.group === 'amount'; })[0];
    if (amount) add('amount', 'You wrote “' + amount.quotes[0] + '”. How many do you need?', ['Up to 3', '4 to 6', '7 or more']);
    var quality = vague.filter(function (p) { return p.group === 'quality'; })[0];
    if (quality) {
      add('quality', 'What should “' + quality.quotes[0] + '” mean here?',
        ['I will send an example', 'I will describe it in words', 'Not sure, please suggest']);
    }

    view.points.filter(function (p) { return p.category === 'exclusion' && /for now$/.test(p.meaning); }).slice(0, 1).forEach(function (p) {
      add('later', 'You said “' + p.quotes[0] + '”. Do you want it added later?', ['Yes, in a later phase', 'No, we do not need it']);
    });
    return qs;
  };

  BR.questionMessage = function (view, max) {
    var qs = BR.buildQuestions(view), extra = Math.max(0, qs.length - (max || BR.MAX_QUESTIONS));
    qs = qs.slice(0, max || BR.MAX_QUESTIONS);
    if (!qs.length) return { text: '', count: 0, extra: 0 };
    var L = ['Hi! I have a few quick questions about your ' + BR.projectNoun(view) + ' so I can start without guessing:', ''];
    qs.forEach(function (q, i) {
      L.push((i + 1) + '. ' + q.text);
      q.options.forEach(function (o, j) { L.push('   ' + letter(j) + ') ' + o); });
      L.push('');
    });
    var demo = qs.slice(0, 3).map(function (q, i) { var l = ['B', 'A', 'C'][i]; return (i + 1) + (l.charCodeAt(0) - 65 < q.options.length ? l : 'A'); });
    L.push('You can reply in short, like this: ' + demo.join(', ') + '. If none of the options fit, write your own answer after the number.');
    L.push('Thank you!');
    return { text: L.join('\n'), count: qs.length, extra: extra };
  };
})(typeof window !== 'undefined' ? window : globalThis);
