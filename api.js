/* api.js - the optional AI step in the browser.
   Owner: Member 3 (AI connection and questions).

   The flow when "Use AI" is ticked:
     1. Code splits the request into clauses with sensitive details masked first (rules.js).
     2. Only the redacted non-filler clauses are sent to our serverless function (worker.js), which asks Gemini.
     3. The reply goes through the same checks as every other point (validator.js): format, exact quotes, support, negation, labels.
     4. Code merges local-rule findings at the requirement level so AI never drops requirements inside a multi-point clause.
     5. If anything fails, local rules mode runs instead. The page never ends up empty. */
(function (root) {
  var BR = root.BR = root.BR || {};
  var AI = BR.AI = {};
  var PREF_KEY = 'briefready.ai';
  var CALL_TIMEOUT_MS = 30000;

  AI.NOTES = {
    timeout: 'The AI took too long, so local rules were used instead.',
    busy: 'The AI is busy right now (free limit reached), so local rules were used instead.',
    key_rejected: 'The AI server could not use its key, so local rules were used instead.',
    no_key: 'The AI server has no key yet, so local rules were used instead.',
    origin_not_allowed: 'The AI server does not accept requests from this address, so local rules were used instead.',
    origin_not_configured: 'The AI server has not configured ALLOWED_ORIGIN yet, so local rules were used instead.',
    slow_down: 'Too many requests in a minute, so local rules were used instead. Wait a little before using AI again.',
    daily_limit: 'The daily AI quota was reached, so local rules were used instead.',
    bot_check_failed: 'The bot check did not pass, so local rules were used instead.',
    network: 'The AI could not be reached, so local rules were used instead.',
    bad_format: 'The AI reply was not in the right format, so local rules were used instead.',
    nothing_usable: 'Nothing the AI said passed the checks, so local rules were used instead.',
    server_reply: 'The AI server sent an answer the page could not read, so local rules were used instead.',
    model_missing: 'The AI model is not available for this key right now, so local rules were used instead.',
    bad_request: 'The AI refused the request, so local rules were used instead.',
    upstream: 'The AI service had a problem, so local rules were used instead.',
    empty: 'The AI sent back an empty answer, so local rules were used instead.',
    default: 'The AI step did not work this time, so local rules were used instead.'
  };

  AI.configured = function () { return !!(BR.CONFIG && typeof BR.CONFIG.workerUrl === 'string' && /^https?:\/\//i.test(BR.CONFIG.workerUrl)); };
  AI.enabled = function () {
    var box = root.document && root.document.getElementById('use-ai');
    return !!(box && box.checked && !box.disabled && AI.configured());
  };

  function post(url, payload, externalSignal) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var abortedExternally = false;
    var onExternalAbort = function () { abortedExternally = true; if (ctl) ctl.abort(); };
    if (externalSignal) {
      if (externalSignal.aborted) { onExternalAbort(); }
      else if (externalSignal.addEventListener) externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, CALL_TIMEOUT_MS);
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      signal: ctl ? ctl.signal : undefined, cache: 'no-store', credentials: 'omit' })
      .then(function (res) {
        return res.json().then(function (d) { return d; }, function () { return { ok: false, error: 'server_reply' }; })
          .then(function (d) { d = d || {}; d.httpStatus = res.status; return d; });
      })
      .then(function (d) {
        clearTimeout(timer);
        if (externalSignal && externalSignal.removeEventListener) externalSignal.removeEventListener('abort', onExternalAbort);
        return d;
      }, function (e) {
        clearTimeout(timer);
        if (externalSignal && externalSignal.removeEventListener) externalSignal.removeEventListener('abort', onExternalAbort);
        if (abortedExternally) throw { error: 'aborted', cause: e };
        throw { error: ctl && ctl.signal.aborted ? 'timeout' : 'network', cause: e };
      });
  }

  function quoteOverlap(a, b) {
    var qa = BR.normalize((a.quotes || []).join(' '));
    var qb = BR.normalize((b.quotes || []).join(' '));
    if (!qa || !qb) return false;
    return qa === qb || qa.indexOf(qb) !== -1 || qb.indexOf(qa) !== -1;
  }

  function sameRequirement(aiPt, localPt, clauseText) {
    if (aiPt.clause !== localPt.clause) return false;
    // If the AI already classified a phrase as an exclusion, do not let local rules re-add it as a positive item
    if (aiPt.category === 'exclusion' && localPt.category !== 'exclusion' && localPt.category !== 'vague' && quoteOverlap(aiPt, localPt)) {
      return true;
    }
    if (aiPt.category === localPt.category) {
      if (quoteOverlap(aiPt, localPt)) return true;
      var itemA = BR.itemOf ? BR.itemOf(aiPt, clauseText) : null;
      var itemB = BR.itemOf ? BR.itemOf(localPt, clauseText) : null;
      if (itemA && itemA === itemB && (itemA === 'deadline' || itemA === 'budget' || itemA === 'done' || itemA === 'content')) return true;
      if (BR.normalize(aiPt.meaning) === BR.normalize(localPt.meaning)) return true;
    }
    return false;
  }

  /* Merge AI points with local-rule points per requirement (never suppress an entire clause). */
  AI.mergeCodeFlags = function (aiPoints, clauses) {
    var verifiedAi = BR.validate(clauses, aiPoints).verified;
    var out = aiPoints.slice();
    BR.localPoints(clauses).forEach(function (lp) {
      var cl = clauses[lp.clause - 1];
      var clauseText = cl ? cl.redacted : '';
      var dup = verifiedAi.some(function (ap) { return sameRequirement(ap, lp, clauseText); }) ||
        aiPoints.some(function (ap) { return ap.clause === lp.clause && ap.category === lp.category && quoteOverlap(ap, lp); });
      if (!dup) out.push(lp);
    });
    return out;
  };

  function clean(points) {
    return points.map(function (p) {
      return { clause: p.clause, category: p.category, meaning: p.meaning, quotes: p.quotes.slice(), source: p.source, group: p.group, needsApproval: !!p.needsApproval };
    });
  }

  /* Preview exact redacted non-filler clauses that will leave the browser when Use AI is on. */
  AI.previewPayload = function (text, extraTerms) {
    var clauses = BR.splitClauses(text, extraTerms);
    var sent = clauses.filter(function (c) { return !BR.isFiller(c.text); });
    var joined = sent.map(function (c) { return c.redacted; }).join('\n');
    return {
      allClauses: clauses,
      sentClauses: sent,
      payload: { clauses: sent.map(function (c) { return { text: c.redacted }; }) },
      counts: {
        phone: (joined.match(/\[PHONE\]/g) || []).length,
        email: (joined.match(/\[EMAIL\]/g) || []).length,
        link: (joined.match(/\[LINK\]/g) || []).length,
        secret: (joined.match(/\[SECRET\]/g) || []).length,
        id: (joined.match(/\[ID\]/g) || []).length,
        address: (joined.match(/\[ADDRESS\]/g) || []).length,
        hidden: (joined.match(/\[HIDDEN\]/g) || []).length
      }
    };
  };

  /* Turns an AI reply (already received) into a review. Used by the page and by the tests. */
  AI.reviewFromReply = function (text, clauses, replyText, model, clauseMap, opts) {
    var parsed = BR.parseAiReply(replyText);
    if (!parsed.ok) {
      var snippet = typeof replyText === 'string' ? replyText.replace(/\s+/g, ' ').trim().slice(0, 140) : '';
      return { error: 'bad_format', detail: parsed.error + (snippet ? '. The AI wrote: ' + snippet : '') };
    }
    if (Array.isArray(clauseMap) && clauseMap.length) {
      parsed.points.forEach(function (p) {
        if (p.clause >= 1 && p.clause <= clauseMap.length) p.clause = clauseMap[p.clause - 1];
        else p.clause = -1;
      });
    }
    var merged = AI.mergeCodeFlags(parsed.points, clauses);
    var review = BR.review(text, merged, opts);
    var fromAi = review.rejected.filter(function (r) { return r.point.source === 'ai'; }).length;
    var keptAi = review.points.filter(function (p) { return p.source === 'ai'; }).length;
    if (parsed.points.length && !keptAi) return { error: 'nothing_usable' };
    review.aiRaw = clean(merged);
    review.aiModel = model || '';
    review.aiStats = { proposed: parsed.points.length, kept: parsed.points.length - fromAi, rejected: fromAi };
    return { review: review };
  };

  /* The hook app.js calls for every review. */
  BR.reviewHook = function (text, opts) {
    opts = opts || {};
    if (!AI.enabled()) return BR.review(text, null, opts);
    var prep = AI.previewPayload(text, opts.extraTerms);
    var sent = prep.sentClauses;
    function fallback(code, detail) {
      var r = BR.review(text, null, opts);
      // The reason code is shown on purpose: a note that only says "did not work" hides what to fix.
      var why = detail ? String(detail).replace(/\s+/g, ' ').slice(0, 260) : '';
      r.note = (AI.NOTES[code] || AI.NOTES['default']) + ' (reason: ' + (code || 'unknown') + (why ? ' - ' + why : '') + ')';
      r.noteCode = code || 'unknown';
      try { if (root.console && root.console.warn) root.console.warn('BriefReady AI fell back:', code, detail || ''); } catch (e) { /* fine */ }
      return r;
    }
    if (!sent.length) return BR.review(text, null, opts);
    var clauseMap = sent.map(function (c) { return c.id; });
    return post(BR.CONFIG.workerUrl, prep.payload, opts.signal).then(function (data) {
      if (!data.ok || typeof data.reply !== 'string') return fallback(data.error || (data.httpStatus ? 'http_' + data.httpStatus : 'unknown'), data.detail || (data.httpStatus ? 'HTTP ' + data.httpStatus : ''));
      AI.lastReply = data.reply;   // so the console can show it: BR.AI.lastReply
      var res = AI.reviewFromReply(text, prep.allClauses, data.reply, data.model, clauseMap, opts);
      if (res.error) return fallback(res.error, res.detail);
      res.review.sent = sent.map(function (c) { return c.redacted; });
      return res.review;
    }, function (e) {
      if (e && e.error === 'aborted') throw e;
      return fallback(e && e.error);
    });
  };

  /* ---------- the little panel under the paste box ---------- */
  AI.init = function () {
    var box = document.getElementById('use-ai'), status = document.getElementById('ai-status');
    if (!box || !status) return;
    if (!AI.configured()) {
      box.checked = false; box.disabled = true;
      status.textContent = 'AI is not connected on this site yet, so local rules mode is used.';
      return;
    }
    try {
      var priv = document.getElementById('private-mode');
      if (!priv || !priv.checked) box.checked = localStorage.getItem(PREF_KEY) === 'on';
    } catch (e) { /* storage blocked: stays off */ }
    box.addEventListener('change', function () {
      var priv = document.getElementById('private-mode');
      if (priv && priv.checked) return;
      try { localStorage.setItem(PREF_KEY, box.checked ? 'on' : 'off'); } catch (e) { /* fine */ }
    });
    status.textContent = 'Checking the AI server…';
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 8000);
    fetch(BR.CONFIG.workerUrl, { method: 'GET', signal: ctl ? ctl.signal : undefined, cache: 'no-store', credentials: 'omit' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        clearTimeout(timer);
        if (!d || !d.ok) status.textContent = 'The AI server returned an error. Local rules will be used.';
        else if (!d.keySet) status.textContent = 'The AI server answered but has no key yet. Local rules will be used.';
        else if (!d.originLocked) status.textContent = 'The AI server has not set ALLOWED_ORIGIN yet. Local rules will be used.';
        else status.textContent = 'The AI server is ready.';
      })
      .catch(function () {
        clearTimeout(timer);
        status.textContent = 'Could not reach the AI server just now. If you tick the box and it stays unreachable, local rules will be used.';
      });
  };

  if (root.document) {
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', AI.init); else AI.init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
