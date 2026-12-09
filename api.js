/* api.js - the optional AI step in the browser.
   Owner: Member 3 (AI connection and questions).

   The flow when "Use AI" is ticked:
     1. Code splits the request into clauses and hides phone numbers, emails and links (rules.js).
     2. Only the hidden-details clauses are sent to our serverless function (worker.js), which asks Gemini.
     3. The reply goes through the same checks as every other point (validator.js): format, exact quotes, negation, labels.
     4. Code adds its own vague-word flags, so a word the AI forgot is still flagged.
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
    slow_down: 'Too many requests in a minute, so local rules were used instead. Wait a little before using AI again.',
    network: 'The AI could not be reached, so local rules were used instead.',
    bad_format: 'The AI reply was not in the right format, so local rules were used instead.',
    nothing_usable: 'Nothing the AI said passed the checks, so local rules were used instead.',
    default: 'The AI step did not work this time, so local rules were used instead.'
  };

  AI.configured = function () { return !!(BR.CONFIG && typeof BR.CONFIG.workerUrl === 'string' && /^https?:\/\//i.test(BR.CONFIG.workerUrl)); };
  AI.enabled = function () {
    var box = root.document && root.document.getElementById('use-ai');
    return !!(box && box.checked && !box.disabled && AI.configured());
  };

  function post(url, payload) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, CALL_TIMEOUT_MS);
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      signal: ctl ? ctl.signal : undefined, cache: 'no-store', credentials: 'omit' })
      .then(function (res) {
        return res.json().then(function (d) { return d; }, function () { return { ok: false, error: 'bad_format' }; })
          .then(function (d) { d = d || {}; d.httpStatus = res.status; return d; });
      })
      .then(function (d) { clearTimeout(timer); return d; }, function (e) { clearTimeout(timer); throw { error: ctl && ctl.signal.aborted ? 'timeout' : 'network', cause: e }; });
  }

  /* Code adds two things to the AI's points:
     1. its own vague-word flags and hidden-contact notes, always, so a word the AI forgot is still flagged;
     2. the rules' points for any clause where no AI point survived the checks, so the AI can only add understanding, never lose it.
     Everything added here goes through the same checks as the AI's points. */
  AI.mergeCodeFlags = function (aiPoints, clauses) {
    var covered = {};
    BR.validate(clauses, aiPoints).verified.forEach(function (p) { if (p.category !== 'vague' && p.category !== 'other') covered[p.clause] = true; });
    var out = aiPoints.slice();
    BR.localPoints(clauses).forEach(function (lp) {
      var flag = lp.category === 'vague' || (lp.category === 'other' && /^\[(?:PHONE|EMAIL|LINK)\]$/.test(lp.quotes[0]));
      if (!flag && covered[lp.clause]) return;
      var dup = aiPoints.some(function (a) { return a.clause === lp.clause && a.category === lp.category && BR.normalize(a.quotes[0]) === BR.normalize(lp.quotes[0]); });
      if (!dup) out.push(lp);
    });
    return out;
  };

  function clean(points) {
    return points.map(function (p) { return { clause: p.clause, category: p.category, meaning: p.meaning, quotes: p.quotes.slice(), source: p.source, group: p.group }; });
  }

  /* Turns an AI reply (already received) into a review. Used by the page and by the tests. */
  AI.reviewFromReply = function (text, clauses, replyText, model) {
    var parsed = BR.parseAiReply(replyText);
    if (!parsed.ok) return { error: 'bad_format', detail: parsed.error };
    var merged = AI.mergeCodeFlags(parsed.points, clauses);
    var review = BR.review(text, merged);
    var fromAi = review.rejected.filter(function (r) { return r.point.source === 'ai'; }).length;
    var keptAi = review.points.filter(function (p) { return p.source === 'ai'; }).length;
    if (parsed.points.length && !keptAi) return { error: 'nothing_usable' };
    review.aiRaw = clean(merged);
    review.aiModel = model || '';
    review.aiStats = { proposed: parsed.points.length, kept: parsed.points.length - fromAi, rejected: fromAi };
    return { review: review };
  };

  /* The hook app.js calls for every review. */
  BR.reviewHook = function (text) {
    if (!AI.enabled()) return BR.review(text);
    var clauses = BR.splitClauses(text);
    var sent = clauses.filter(function (c) { return !BR.isFiller(c.text); });
    function fallback(code) {
      var r = BR.review(text);
      r.note = AI.NOTES[code] || AI.NOTES['default'];
      return r;
    }
    if (!sent.length) return BR.review(text);
    var payload = { clauses: clauses.map(function (c) { return { text: c.redacted }; }) };
    return post(BR.CONFIG.workerUrl, payload).then(function (data) {
      if (!data.ok || typeof data.reply !== 'string') return fallback(data.error);
      var res = AI.reviewFromReply(text, clauses, data.reply, data.model);
      if (res.error) return fallback(res.error);
      res.review.sent = clauses.map(function (c) { return c.redacted; });
      return res.review;
    }, function (e) { return fallback(e && e.error); });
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
    try { box.checked = localStorage.getItem(PREF_KEY) === 'on'; } catch (e) { /* storage blocked: stays off */ }
    box.addEventListener('change', function () { try { localStorage.setItem(PREF_KEY, box.checked ? 'on' : 'off'); } catch (e) { /* fine */ } });
    status.textContent = 'Checking the AI server…';
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 8000);
    fetch(BR.CONFIG.workerUrl, { method: 'GET', signal: ctl ? ctl.signal : undefined, cache: 'no-store', credentials: 'omit' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        clearTimeout(timer);
        status.textContent = d && d.ok && d.keySet ? 'The AI server is ready.' : 'The AI server answered but has no key yet. Local rules will be used.';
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
