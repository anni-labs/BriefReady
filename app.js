/* app.js - the screen: paste, review, highlights, readiness, checklist, points, Coverage View, brief, and questions.
   Owner: Member 2 (screens and accessibility), with Member 3 for the review hook.
   Text from the client is only ever put on the page with textContent, never as HTML. */
(function () {
  'use strict';
  var BR = window.BR;
  var STORE_KEY = 'briefready.v1';
  var MAX_CHARS = 6000;

  var EXAMPLES = [
    { label: 'Hinglish bakery', text: 'Bhai bakery ke liye ek modern website chahiye, jaldi. Menu page aur contact form hona chahiye. Photos hum denge. Online payment abhi nahi.' },
    { label: 'Two deadlines', text: 'Need a simple site by Friday, but launch can be Monday, and no payment needed.' },
    { label: 'Gym logo', text: 'We need a logo for our gym. Budget is Rs 5000. Please deliver by 20 December. Colors we will decide later.' },
    { label: 'Vague restaurant', text: 'Hi, we are a small restaurant and want a nice website, something simple and quick. Please call us on 98765 43210.' }
  ];

  var ADD_TYPES = [
    { v: 'deliverable', label: 'Something to deliver', cat: 'deliverable', ph: 'for example: Website for a bakery' },
    { v: 'page', label: 'A page', cat: 'feature', item: 'pages', ph: 'for example: Menu page' },
    { v: 'feature', label: 'A feature', cat: 'feature', item: 'features', ph: 'for example: Contact form' },
    { v: 'deadline', label: 'Deadline', cat: 'date', item: 'deadline', prefix: 'Deadline: ', ph: 'for example: 20 December' },
    { v: 'budget', label: 'Budget', cat: 'budget', item: 'budget', prefix: 'Budget: ', ph: 'for example: Rs 5000' },
    { v: 'content', label: 'Who writes the page text', cat: 'responsibility', item: 'content', ph: 'for example: Client provides page text' },
    { v: 'done', label: 'Definition of done', cat: 'done', item: 'done', prefix: 'Definition of done: ', ph: 'for example: Client approves the final version' },
    { v: 'exclusion', label: 'Not included', cat: 'exclusion', ph: 'for example: No online payment' },
    { v: 'constraint', label: 'Limit or condition', cat: 'constraint', ph: 'for example: Must work on mobile' },
    { v: 'responsibility', label: 'Who does what', cat: 'responsibility', ph: 'for example: Client provides photos' }
  ];
  var ROW_TO_TYPE = { pages: 'page', features: 'feature', deadline: 'deadline', content: 'content', done: 'done', budget: 'budget' };
  var ICON = { confirmed: '✓', unclear: '!', missing: '✕', 'not-understood': '?' };

  var state = null;
  var activeReviewId = 0;
  var activeAbort = null;

  function freshState() {
    return { review: null, edits: { removed: {}, meanings: {}, approved: {}, added: [] }, nextAdd: 1, editingId: null,
      briefDirty: false, questionsDirty: false, coverageOpen: false, view: null };
  }
  state = freshState();

  /* ---------- tiny helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function el(tag, props, kids) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function clear(n) { if (!n) return; while (n.firstChild) n.removeChild(n.firstChild); }
  function say(msg) { var l = $('live'); if (!l) return; l.textContent = ''; setTimeout(function () { l.textContent = msg; }, 30); }
  function chip(status) {
    return el('span', { class: 'chip chip-' + status }, [el('span', { class: 'ico', 'aria-hidden': 'true', text: ICON[status] }), BR.STATUS_WORD[status]]);
  }
  function reduceMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function flash(node) {
    if (!node) return;
    node.scrollIntoView({ block: 'center', behavior: reduceMotion() ? 'auto' : 'smooth' });
    node.classList.remove('flash'); void node.offsetWidth; node.classList.add('flash');
    setTimeout(function () { node.classList.remove('flash'); }, 1500);
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function isPrivate() { var p = $('private-mode'); return !!(p && p.checked); }
  function getExtraTerms() {
    var inp = $('extra-redact');
    if (!inp || !inp.value.trim()) return [];
    return inp.value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  }

  /* ---------- saving in this browser only (disabled in Private session) ---------- */
  function save() {
    if (isPrivate()) { wipe(); return; }
    try {
      var data = { v: 2, draft: $('request').value, extraTerms: $('extra-redact') ? $('extra-redact').value : '' };
      if (state.review) {
        data.reviewed = { text: state.review.text, mode: state.review.mode, ai: state.review.aiRaw || null, model: state.review.aiModel || '', stats: state.review.aiStats || null, sent: state.review.sent || null };
        data.edits = state.edits; data.nextAdd = state.nextAdd;
        if (state.briefDirty) data.brief = $('brief').value;
        if (state.questionsDirty) data.questions = $('questions').value;
      }
      localStorage.setItem(STORE_KEY, JSON.stringify(data));
    } catch (e) { /* private window or blocked storage: the page works without it */ }
  }
  function load() {
    if (isPrivate()) return null;
    try {
      var raw = localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function wipe() { try { localStorage.removeItem(STORE_KEY); } catch (e) { /* nothing to do */ } }

  /* ---------- pre-send AI payload preview ---------- */
  function updateAiPreview() {
    var box = $('ai-preview');
    if (!box) return;
    var text = $('request') ? $('request').value : '';
    if (!text.trim()) {
      box.textContent = 'Paste a client request above to preview the exact redacted clauses.';
      return;
    }
    if (BR.AI && BR.AI.previewPayload) {
      var prep = BR.AI.previewPayload(text, getExtraTerms());
      box.textContent = prep.sentClauses.length
        ? prep.sentClauses.map(function (c, i) { return (i + 1) + '. ' + c.redacted; }).join('\n')
        : 'Only greetings/filler detected; nothing would be sent to the AI.';
    } else {
      box.textContent = BR.redactText(text, getExtraTerms());
    }
  }

  /* ---------- reviewing (race-safe with activeReviewId + AbortController) ---------- */
  function runReview(text, restore, signal) {
    var extraTerms = getExtraTerms();
    var approved = restore && restore.edits ? restore.edits.approved : null;
    return Promise.resolve().then(function () {
      if (restore && restore.ai) {
        var r = BR.review(text, restore.ai, { extraTerms: extraTerms, approved: approved });
        r.aiRaw = restore.ai; r.aiModel = restore.model || ''; r.aiStats = restore.stats || null; r.sent = restore.sent || null;
        return r;
      }
      return BR.reviewHook ? BR.reviewHook(text, { signal: signal, extraTerms: extraTerms, approved: approved }) : BR.review(text, null, { extraTerms: extraTerms });
    }).catch(function (e) {
      if (e && e.error === 'aborted') throw e;
      var r = BR.review(text, null, { extraTerms: extraTerms });
      r.note = 'The AI step failed, so local rules were used instead.';
      return r;
    });
  }

  function startReview(text, restore) {
    var btn = $('review-btn');
    var myId = ++activeReviewId;
    if (activeAbort) { try { activeAbort.abort(); } catch (e) { /* ignore */ } }
    activeAbort = typeof AbortController !== 'undefined' ? new AbortController() : null;

    btn.disabled = true; btn.textContent = 'Reviewing…';
    say('Reviewing the request.');
    return runReview(text, restore, activeAbort ? activeAbort.signal : undefined).then(function (review) {
      if (myId !== activeReviewId) return;
      var keep = restore && restore.edits && review.mode === restore.mode;
      state = freshState();
      state.review = review;
      state.coverageOpen = review.notUnderstood.length > 0;
      if (keep) {
        state.edits = Object.assign({ removed: {}, meanings: {}, approved: {}, added: [] }, restore.edits);
        state.nextAdd = restore.nextAdd || 1;
        if (typeof restore.brief === 'string') state.briefDirty = true;
        if (typeof restore.questions === 'string') state.questionsDirty = true;
      }
      $('results').hidden = false;
      renderAll(restore);
      if (!restore) {
        say('Review finished. ' + plural(state.view.points.length, 'point', 'points') + ' found.');
        $('results').scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
      }
    }).catch(function (e) {
      if (e && e.error === 'aborted') return;
      if (myId !== activeReviewId) return;
      if (window.console) console.error(e);
    }).then(function () {
      if (myId === activeReviewId) {
        btn.disabled = false; btn.textContent = 'Review request';
        activeAbort = null;
      }
    });
  }

  /* ---------- rendering ---------- */
  function renderAll(restore) {
    var view = state.view = BR.makeView(state.review, state.edits);
    renderMode(); renderAiInfo(); renderSummary(view); renderRequest(view); renderReadiness(view); renderChecklist(view); renderPoints(view);
    renderCoverage(view); renderBrief(view, restore); renderQuestions(view, restore);
    updateAiPreview();
    save();
  }

  function renderMode() {
    var m = $('mode'), r = state.review, ai = r && r.mode === 'ai';
    m.textContent = ai ? 'AI on, every point checked by code' : 'Local rules mode';
    m.className = 'mode' + (ai ? ' ai' : '');
    m.title = ai ? 'An AI proposed the points. Code checked every quote, meaning support, and label.' : 'Everything is checked inside your browser in this mode. Nothing is sent anywhere.';
    var n = $('notice');
    if (r && r.note) { n.textContent = r.note; n.hidden = false; } else { n.hidden = true; }
  }

  function renderAiInfo() {
    var r = state.review, st = r && r.aiStats, p = $('ai-stats');
    if (st) {
      p.textContent = 'AI suggested ' + plural(st.proposed, 'point', 'points') + '. The checker kept ' + st.kept + (st.rejected ? ' and threw out ' + st.rejected : '') + '.'
        + (r.aiModel ? ' Model: ' + r.aiModel + '.' : '');
      p.hidden = false;
    } else { p.hidden = true; }
    var sent = r && r.sent;
    $('sent-details').hidden = !sent;
    if (sent) $('sent').textContent = sent.map(function (t, i) { return (i + 1) + '. ' + t; }).join('\n');
  }

  function renderSummary(view) {
    var s = $('summary'); clear(s);
    var conf = view.points.filter(function (p) { return p.status === 'confirmed'; }).length;
    var unc = view.points.filter(function (p) { return p.status === 'unclear'; }).length;
    var miss = view.checklist.filter(function (r) { return r.status === 'missing'; }).length;
    var nu = view.notUnderstood.length;
    [['confirmed', conf], ['unclear', unc], ['missing', miss], ['not-understood', nu]].forEach(function (t) {
      s.appendChild(el('div', { class: 'stat stat-' + t[0] }, [
        el('span', { class: 'num', text: String(t[1]) }),
        el('span', { class: 'lab' }, [el('span', { 'aria-hidden': 'true', text: ICON[t[0]] + ' ' }), BR.STATUS_WORD[t[0]]])
      ]));
    });
    var red = BR.redactText(view.text, getExtraTerms());
    var ph = (red.match(/\[PHONE\]/g) || []).length;
    var em = (red.match(/\[EMAIL\]/g) || []).length;
    var ln = (red.match(/\[LINK\]/g) || []).length;
    var sec = (red.match(/\[SECRET\]/g) || []).length;
    var ids = (red.match(/\[ID\]/g) || []).length;
    var adr = (red.match(/\[ADDRESS\]/g) || []).length;
    var hid = (red.match(/\[HIDDEN\]/g) || []).length;
    var totalHidden = ph + em + ln + sec + ids + adr + hid;
    $('redaction').textContent = totalHidden
      ? 'Hidden before checking: ' + [
          ph && plural(ph, 'phone number', 'phone numbers'),
          em && plural(em, 'email', 'emails'),
          ln && plural(ln, 'link', 'links'),
          sec && plural(sec, 'secret/key', 'secrets/keys'),
          ids && plural(ids, 'ID/card number', 'ID/card numbers'),
          adr && plural(adr, 'address', 'addresses'),
          hid && plural(hid, 'custom word', 'custom words')
        ].filter(Boolean).join(', ') + '.'
      : 'No phone numbers, emails, links, or secrets were found in the request.';
  }

  function renderReadiness(view) {
    var box = $('readiness');
    if (!box) return;
    clear(box);
    var r = view.readiness || (BR.readinessScore ? BR.readinessScore(view.checklist) : null);
    if (!r) return;
    var statusCls = r.percent === 100 ? 'ready' : (r.percent >= 50 ? 'mid' : 'low');
    box.className = 'readiness readiness-' + statusCls;
    box.appendChild(el('div', { class: 'readiness-top' }, [
      el('div', { class: 'readiness-score' }, [
        el('strong', { class: 'readiness-pct', text: r.percent + '%' }),
        el('span', { class: 'readiness-word', text: 'Ready' })
      ]),
      el('div', { class: 'readiness-copy' }, [
        el('p', { class: 'readiness-title', text: r.label + ' — ' + r.confirmed + ' of ' + r.total + ' key decisions confirmed' }),
        el('p', { class: 'hint', text: r.remaining ? plural(r.remaining, 'decision', 'decisions') + ' remaining before the brief is complete.' : 'All applicable brief dimensions are confirmed.' })
      ])
    ]));
    var bar = el('div', { class: 'readiness-bar', role: 'progressbar', 'aria-valuenow': String(r.percent), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': 'Brief readiness score' }, [
      el('span', { class: 'readiness-fill', style: 'width:' + r.percent + '%' })
    ]);
    box.appendChild(bar);
  }

  /* The request with highlights. Every character gets the strongest status that covers it. */
  function renderRequest(view) {
    var box = $('request-view'); clear(box);
    var text = view.text, n = text.length, rank = new Array(n), ids = new Array(n), clauseOf = new Array(n), i;
    for (i = 0; i < n; i++) { rank[i] = 0; ids[i] = []; clauseOf[i] = 0; }
    view.points.forEach(function (p) {
      if (p.source === 'user') return;
      var r = p.status === 'unclear' ? 3 : 2;
      (p.locs || []).forEach(function (l) {
        for (var k = l.start; k < l.end && k < n; k++) { if (r > rank[k]) rank[k] = r; if (ids[k].indexOf(p.id) === -1) ids[k].push(p.id); }
      });
    });
    view.notUnderstood.forEach(function (c) {
      for (var k = c.start; k < c.end && k < n; k++) { if (rank[k] === 0) { rank[k] = 1; clauseOf[k] = c.id; } }
    });
    var runStart = 0;
    function key(k) { return rank[k] + '|' + ids[k].join(',') + '|' + clauseOf[k]; }
    function flush(end) {
      if (end <= runStart) return;
      var chunk = text.slice(runStart, end), r = rank[runStart];
      if (!r) box.appendChild(document.createTextNode(chunk));
      else {
        var cls = r === 3 ? 'unclear' : (r === 2 ? 'confirmed' : 'nu');
        var word = r === 3 ? 'Unclear' : (r === 2 ? 'Confirmed' : 'Not understood');
        var first = ids[runStart][0], target = first || ('c' + clauseOf[runStart]);
        var names = ids[runStart].map(function (id) { return pointById(view, id); }).filter(Boolean).map(function (p) { return p.meaning; });
        var label = word + (names.length ? ': ' + names.join('; ') : '') + '. Press Enter to jump to its card.';
        box.appendChild(el('mark', { class: 'hl hl-' + cls, tabindex: '0', role: 'button', title: label, 'aria-label': label,
          'data-points': ids[runStart].join(','), 'data-clause': clauseOf[runStart] || null,
          onclick: function () { jumpTo(target); },
          onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jumpTo(target); } } }, [chunk]));
      }
      runStart = end;
    }
    for (i = 1; i < n; i++) { if (key(i) !== key(i - 1)) flush(i); }
    flush(n);
  }
  function pointById(view, id) { for (var i = 0; i < view.points.length; i++) { if (view.points[i].id === id) return view.points[i]; } return null; }
  function jumpTo(target) {
    var node = String(target).charAt(0) === 'c' ? $('cov-' + String(target).slice(1)) : $('card-' + target);
    if (String(target).charAt(0) === 'c') { var d = $('coverage-details'); d.open = true; }
    if (node) { flash(node); if (!node.hasAttribute('tabindex')) node.setAttribute('tabindex', '-1'); node.focus({ preventScroll: true }); }
  }
  function showInRequest(selector) {
    var node = document.querySelector(selector);
    if (node) { flash(node); }
  }
  function showPointInRequest(id) {
    var marks = document.querySelectorAll('#request-view mark');
    for (var i = 0; i < marks.length; i++) {
      if ((marks[i].getAttribute('data-points') || '').split(',').indexOf(id) !== -1) { flash(marks[i]); return; }
    }
    say('This point is not highlighted in the request.');
  }

  function renderChecklist(view) {
    var ul = $('checklist'); clear(ul);
    view.checklist.forEach(function (r) {
      var li = el('li', null, [
        chip(r.status), el('span', { class: 'label', text: r.label }),
        r.status === 'confirmed' ? el('span') : el('button', { type: 'button', class: 'btn small', 'aria-label': 'Fill in ' + r.label,
          onclick: function () { openAdd(ROW_TO_TYPE[r.key]); } }, ['Fill in']),
        el('p', { class: 'detail', text: BR.describeRow(view, r) })
      ]);
      ul.appendChild(li);
    });
  }

  function quoteLine(p) {
    return p.quotes && p.quotes.length ? p.quotes.map(function (q) { return '“' + q + '”'; }).join('  +  ') : '';
  }

  function pointCard(p, removed) {
    var mine = p.source === 'user';
    var head = [chip(p.status), el('span', { class: 'cat', text: BR.CATEGORY_WORD[p.category] || p.category })];
    if (mine) head.push(el('span', { class: 'badge', text: 'Added by you' }));
    if (p.edited) head.push(el('span', { class: 'badge', text: 'Wording edited' }));
    if (p.source === 'ai') head.push(el('span', { class: 'badge', text: 'Proposed by AI, checked by code' }));
    if (p.approvedByUser) head.push(el('span', { class: 'badge', text: 'Confirmed by you' }));
    if (p.repeats > 1) head.push(el('span', { class: 'badge', text: 'Mentioned ' + p.repeats + ' times', title: 'The client said this in more than one sentence. It is shown once.' }));
    var body = [el('div', { class: 'pt-head' }, head)];

    if (state.editingId === p.id && !removed) {
      var input = el('input', { type: 'text', id: 'edit-input', maxlength: '160', value: p.meaning, 'aria-label': 'Wording of this point' });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); commitEdit(p, input.value); }
        if (e.key === 'Escape') { state.editingId = null; renderPoints(state.view); focusSoon('edit-' + p.id); }
      });
      body.push(el('div', { class: 'pt-edit' }, [input]));
      body.push(el('div', { class: 'pt-actions' }, [
        el('button', { type: 'button', class: 'btn small primary', onclick: function () { commitEdit(p, input.value); } }, ['Save']),
        el('button', { type: 'button', class: 'btn small', onclick: function () { state.editingId = null; renderPoints(state.view); focusSoon('edit-' + p.id); } }, ['Cancel'])
      ]));
    } else {
      body.push(el('p', { class: 'pt-meaning', text: p.meaning }));
      if (!mine && quoteLine(p)) body.push(el('p', { class: 'pt-quote', text: 'Client wrote: ' + quoteLine(p) }));
      if (!mine && p.reasons && p.reasons.length) body.push(el('p', { class: 'pt-why', text: 'Why ' + p.status + ': ' + p.reasons.join('; ') }));
      var acts = [];
      if (removed) {
        acts.push(el('button', { type: 'button', class: 'btn small', onclick: function () { delete state.edits.removed[p.id]; renderAll(); say('Restored: ' + p.meaning); focusSoon('card-' + p.id); } }, ['Restore']));
      } else {
        if (p.source === 'ai' && p.needsApproval && p.status === 'unclear') {
          acts.push(el('button', { type: 'button', class: 'btn small primary', onclick: function () {
            state.edits.approved[p.id] = true; renderAll(); say('Confirmed: ' + p.meaning); focusSoon('card-' + p.id);
          } }, ['Confirm meaning']));
        }
        if (!mine) acts.push(el('button', { type: 'button', class: 'btn small', onclick: function () { showPointInRequest(p.id); } }, ['Show in request']));
        acts.push(el('button', { type: 'button', id: 'edit-' + p.id, class: 'btn small', onclick: function () { state.editingId = p.id; renderPoints(state.view); focusSoon('edit-input'); } }, ['Edit wording']));
        acts.push(el('button', { type: 'button', class: 'btn small', onclick: function () { rejectPoint(p); } }, ['Reject']));
      }
      body.push(el('div', { class: 'pt-actions' }, acts));
    }
    return el('li', { class: 'point status-' + p.status + (mine ? ' mine' : '') + (removed ? ' gone' : ''), id: 'card-' + p.id }, body);
  }
  function focusSoon(id) { setTimeout(function () { var n = $(id); if (n) n.focus(); }, 0); }

  function commitEdit(p, value) {
    var v = String(value).trim();
    state.editingId = null;
    if (v) {
      if (p.source === 'user') {
        state.edits.added.forEach(function (a) { if (a.id === p.id) a.meaning = v; });
      } else {
        state.edits.meanings[p.id] = v;
        state.edits.approved[p.id] = true;
      }
    }
    renderAll(); focusSoon('edit-' + p.id); say('Wording saved.');
  }
  function rejectPoint(p) {
    if (p.source === 'user') {
      state.edits.added = state.edits.added.filter(function (a) { return a.id !== p.id; });
    } else { state.edits.removed[p.id] = true; }
    renderAll(); say('Rejected: ' + p.meaning + (p.source === 'user' ? '. It was deleted.' : '. You can restore it from the list below.'));
    var h = $('points'); h.setAttribute('tabindex', '-1'); h.focus();
  }

  function renderPoints(view) {
    var ul = $('points'); clear(ul);
    if (!view.points.length) ul.appendChild(el('li', { class: 'hint', text: 'No points were found. Use “Add a point yourself” below, or ask the client to say more.' }));
    view.points.forEach(function (p) { ul.appendChild(pointCard(p, false)); });

    var rm = $('removed'); clear(rm);
    view.removedPoints.forEach(function (p) { rm.appendChild(pointCard(Object.assign({}, p, { edited: false }), true)); });
    $('removed-count').textContent = String(view.removedPoints.length);
    $('removed-details').hidden = !view.removedPoints.length;

    var ck = $('checker'); clear(ck);
    (view.rejected || []).forEach(function (r) {
      ck.appendChild(el('li', null, [el('strong', { text: (r.point.meaning || 'A point') + ': ' }), r.reason]));
    });
    $('checker-count').textContent = String((view.rejected || []).length);
    $('checker-details').hidden = !(view.rejected || []).length;
  }

  function renderCoverage(view) {
    var ul = $('coverage'); clear(ul);
    var real = view.coverage.filter(function (c) { return c.state !== 'skipped'; });
    var ok = real.filter(function (c) { return c.state === 'understood'; }).length;
    var nu = real.length - ok;
    $('coverage-summary').textContent = real.length
      ? ok + ' of ' + plural(real.length, 'part', 'parts') + ' of the request understood' + (nu ? ', ' + nu + ' not understood. Open to see which.' : '. Open to see each part.')
      : 'Nothing to show yet.';
    view.coverage.forEach(function (c) {
      var cls = c.state === 'not-understood' ? 'nu' : '';
      var status = c.state === 'understood'
        ? el('span', { class: 'chip chip-confirmed' }, [el('span', { class: 'ico', 'aria-hidden': 'true', text: '✓' }), 'Understood (' + plural(c.count, 'point', 'points') + ')'])
        : (c.state === 'skipped' ? el('span', { class: 'chip chip-skipped', text: 'Skipped (greeting)' }) : chip('not-understood'));
      var kids = [status, el('span', { class: 'ctext', text: c.clause.text })];
      if (c.state === 'not-understood') {
        kids.push(el('button', { type: 'button', class: 'btn small', onclick: function () { showInRequest('mark[data-clause="' + c.clause.id + '"]'); } }, ['Show in request']));
        kids.push(el('p', { class: 'chint', text: 'Nothing understood this part. Ask the client what it means, or add a point yourself.' }));
      }
      ul.appendChild(el('li', { class: cls, id: 'cov-' + c.clause.id }, kids));
    });
    $('coverage-details').open = state.coverageOpen;
  }

  function renderBrief(view, restore) {
    var fresh = BR.buildBrief(view), ta = $('brief');
    if (restore && typeof restore.brief === 'string') ta.value = restore.brief;
    else if (!state.briefDirty) ta.value = fresh;
    $('brief-note').hidden = !(state.briefDirty && ta.value !== fresh);
  }
  function renderQuestions(view, restore) {
    var q = BR.questionMessage(view), ta = $('questions'), note = $('q-note');
    if (restore && typeof restore.questions === 'string') ta.value = restore.questions;
    else if (!state.questionsDirty) ta.value = q.text;
    note.hidden = false;
    if (!q.count) note.textContent = 'Nothing to ask: every checklist item is confirmed and every part was understood.';
    else if (q.extra) note.textContent = plural(q.extra, 'more open point is', 'more open points are') + ' listed in the brief under “To confirm”. Ask them in a second message.';
    else note.hidden = true;
    $('questions-note').hidden = !(state.questionsDirty && ta.value !== q.text);
    $('copy-questions').disabled = !ta.value.trim();
  }

  /* ---------- adding a point by hand ---------- */
  function openAdd(typeValue) {
    var d = $('add-details'); d.open = true;
    if (typeValue) { $('add-type').value = typeValue; syncPlaceholder(); }
    d.scrollIntoView({ block: 'center', behavior: reduceMotion() ? 'auto' : 'smooth' });
    setTimeout(function () { $('add-text').focus(); }, 60);
  }
  function syncPlaceholder() {
    var t = ADD_TYPES.filter(function (a) { return a.v === $('add-type').value; })[0];
    $('add-text').placeholder = t ? t.ph : '';
  }

  /* ---------- copying ---------- */
  function copyFrom(id, btn, what) {
    var ta = $(id), text = ta.value, old = btn.textContent;
    function done(ok) {
      btn.textContent = ok ? 'Copied ✓' : 'Could not copy';
      say(ok ? what + ' copied.' : 'Could not copy automatically. Select the text and copy it yourself.');
      if (!ok) { ta.focus(); ta.select(); }
      setTimeout(function () { btn.textContent = old; }, 2000);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallback(); });
    } else { fallback(); }
    function fallback() {
      try { ta.focus(); ta.select(); done(document.execCommand('copy')); } catch (e) { done(false); }
    }
  }

  /* ---------- wiring ---------- */
  function init() {
    var req = $('request');
    EXAMPLES.forEach(function (ex) {
      $('examples').appendChild(el('button', { type: 'button', class: 'btn small', onclick: function () { req.value = ex.text; updateCount(); updateAiPreview(); $('request-error').hidden = true; startReview(ex.text); } }, [ex.label]));
    });
    ADD_TYPES.forEach(function (t) { $('add-type').appendChild(el('option', { value: t.v, text: t.label })); });
    syncPlaceholder();
    $('add-type').addEventListener('change', syncPlaceholder);

    function updateCount() { $('count').textContent = req.value.length + ' / ' + MAX_CHARS; }
    var timer = null;
    req.addEventListener('input', function () { updateCount(); updateAiPreview(); clearTimeout(timer); timer = setTimeout(save, 400); });
    if ($('extra-redact')) {
      $('extra-redact').addEventListener('input', function () { updateAiPreview(); clearTimeout(timer); timer = setTimeout(save, 400); });
    }
    if ($('ai-preview-details')) {
      $('ai-preview-details').addEventListener('toggle', function () { if ($('ai-preview-details').open) updateAiPreview(); });
    }
    if ($('private-mode')) {
      $('private-mode').addEventListener('change', function () {
        if (isPrivate()) {
          wipe();
          say('Private session on. Nothing is saved in this browser.');
        } else {
          save();
          say('Private session off. Draft saving resumed.');
        }
      });
    }
    req.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); $('paste-form').requestSubmit ? $('paste-form').requestSubmit() : $('review-btn').click(); } });

    $('paste-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var text = req.value;
      var err = $('request-error');
      if (!text.trim()) { err.textContent = 'Paste a client request first.'; err.hidden = false; req.focus(); return; }
      err.hidden = true;
      startReview(text);
    });
    $('clear-btn').addEventListener('click', function () {
      activeReviewId++;
      if (activeAbort) { try { activeAbort.abort(); } catch (e) { /* ignore */ } activeAbort = null; }
      var btn = $('review-btn'); btn.disabled = false; btn.textContent = 'Review request';
      req.value = ''; if ($('extra-redact')) $('extra-redact').value = '';
      updateCount(); updateAiPreview(); state = freshState(); wipe();
      $('results').hidden = true; $('request-error').hidden = true; $('brief').value = ''; $('questions').value = '';
      if ($('client-reply')) $('client-reply').value = '';
      if ($('reply-status')) $('reply-status').hidden = true;
      say('Everything was cleared from this page and from this browser.'); req.focus();
    });
    if ($('new-request')) {
      $('new-request').addEventListener('click', function () {
        $('paste').scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
        req.focus();
      });
    }

    $('add-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var t = ADD_TYPES.filter(function (a) { return a.v === $('add-type').value; })[0], v = $('add-text').value.trim(), err = $('add-error');
      if (!v) { err.textContent = 'Write the details of the point first.'; err.hidden = false; $('add-text').focus(); return; }
      err.hidden = true;
      var meaning = (t.prefix && v.toLowerCase().indexOf(t.prefix.toLowerCase().trim()) !== 0 ? t.prefix : '') + v;
      state.edits.added.push({ id: 'u' + state.nextAdd++, clause: 0, category: t.cat, meaning: meaning, quotes: [], source: 'user', status: 'confirmed',
        item: t.item || null, reasons: ['Added by you'], locs: [], pos: 1e9 });
      $('add-text').value = '';
      renderAll(); say('Added: ' + meaning); $('add-text').focus();
    });

    if ($('reply-form')) {
      $('reply-form').addEventListener('submit', function (e) {
        e.preventDefault();
        if (!state.view || !BR.applyClientAnswers) return;
        var replyText = $('client-reply').value.trim();
        var st = $('reply-status');
        if (!replyText) { st.textContent = 'Paste the client reply first (for example: 1B, 2A).'; st.hidden = false; $('client-reply').focus(); return; }
        var res = BR.applyClientAnswers(state.view, replyText, state.nextAdd);
        if (!res.appliedCount) {
          st.textContent = 'Could not match numbered answers (like 1B, 2A). Check the question numbers above.';
          st.hidden = false;
          return;
        }
        res.removeIds.forEach(function (id) { state.edits.removed[id] = true; });
        res.added.forEach(function (pt) { state.edits.added.push(pt); });
        state.nextAdd = res.nextAdd;
        $('client-reply').value = '';
        st.textContent = 'Applied ' + plural(res.appliedCount, 'answer', 'answers') + ' to the brief and readiness score.';
        st.hidden = false;
        renderAll();
        say(st.textContent);
      });
    }

    $('brief').addEventListener('input', function () { state.briefDirty = true; $('brief-note').hidden = !state.view || $('brief').value === BR.buildBrief(state.view); save(); });
    $('questions').addEventListener('input', function () { state.questionsDirty = true; $('copy-questions').disabled = !$('questions').value.trim(); save(); });
    $('brief-rebuild').addEventListener('click', function () { state.briefDirty = false; renderBrief(state.view); save(); say('Brief rebuilt from the points.'); });
    $('questions-rebuild').addEventListener('click', function () { state.questionsDirty = false; renderQuestions(state.view); save(); say('Questions rebuilt from the points.'); });
    $('copy-brief').addEventListener('click', function () { copyFrom('brief', $('copy-brief'), 'Brief'); });
    $('copy-questions').addEventListener('click', function () { copyFrom('questions', $('copy-questions'), 'Questions'); });
    $('coverage-details').addEventListener('toggle', function () { state.coverageOpen = $('coverage-details').open; });

    // bring back the last session from this browser (unless private session is enabled)
    var saved = load();
    if (saved && typeof saved.draft === 'string') { req.value = saved.draft; }
    if (saved && typeof saved.extraTerms === 'string' && $('extra-redact')) { $('extra-redact').value = saved.extraTerms; }
    updateCount(); updateAiPreview();
    if (saved && saved.reviewed && typeof saved.reviewed.text === 'string' && saved.reviewed.mode === 'rules') {
      startReview(saved.reviewed.text, { edits: saved.edits, nextAdd: saved.nextAdd, mode: 'rules', brief: saved.brief, questions: saved.questions });
    } else if (saved && saved.reviewed && saved.reviewed.mode === 'ai' && Array.isArray(saved.reviewed.ai)) {
      startReview(saved.reviewed.text, { edits: saved.edits, nextAdd: saved.nextAdd, mode: 'ai', brief: saved.brief, questions: saved.questions,
        ai: saved.reviewed.ai, model: saved.reviewed.model, stats: saved.reviewed.stats, sent: saved.reviewed.sent });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
