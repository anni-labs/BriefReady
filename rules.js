/* rules.js - splits a request into clauses and finds points using plain rules (local rules mode).
   Owner: Member 1 (team lead and validator).
   Nothing here talks to an AI. The same checks in validator.js run on everything this file finds. */
(function (root) {
  var BR = root.BR = root.BR || {};

  function escapeRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  BR.escapeRe = escapeRe;

  /* ---------- redaction: sensitive info is masked before clause splitting and never leaves the browser ---------- */
  var SECRET_TOKEN_RE = /\b(?:AIza[0-9A-Za-z_-]{20,}|sk-(?:proj-|live-|test-)?[0-9A-Za-z_-]{16,}|gh[pousr]_[0-9A-Za-z]{20,}|xox[baprs]-[0-9A-Za-z-]{10,}|AKIA[0-9A-Z]{16})\b/g;
  var BEARER_RE = /\bBearer\s+[A-Za-z0-9\-._~+/]+=*\b/gi;
  var LABELED_SECRET_RE = /\b(?:api[_ -]?key|secret[_ -]?key|access[_ -]?token|auth[_ -]?token|password|passcode)\s*[:=]\s*['"]?[A-Za-z0-9\-._~+/=]{6,}['"]?/gi;
  var PAN_RE = /\b[A-Z]{5}\d{4}[A-Z]\b/g;
  var CARD_OR_ID_RE = /\b(?:\d{4}[-\s]?){3,4}\b/g;
  var LABELED_ADDR_RE = /\b(?:address|street address|delivery address|pin\s*code)\s*:\s*[^\n;]{4,80}/gi;
  var LINK_RE = /https?:\/\/\S+|www\.\S+/gi;
  var EMAIL_RE = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
  var PHONE_RE = /\+?\d[\d\s().-]{7,}\d/g;

  function buildCustomRe(extraTerms) {
    var list = (extraTerms || []).map(function (t) { return String(t).trim(); }).filter(function (t) { return t.length >= 2; });
    if (!list.length) return null;
    list.sort(function (a, b) { return b.length - a.length; });
    return new RegExp('\\b(?:' + list.map(escapeRe).join('|') + ')\\b', 'gi');
  }

  function findProtectedSpans(text, extraTerms) {
    var spans = [], s = String(text);
    function collect(re, filter) {
      var r = new RegExp(re.source, re.flags), m;
      while ((m = r.exec(s))) {
        if (!m[0].length) { r.lastIndex++; continue; }
        if (!filter || filter(m[0])) spans.push([m.index, m.index + m[0].length]);
      }
    }
    collect(LINK_RE);
    collect(EMAIL_RE);
    collect(SECRET_TOKEN_RE);
    collect(BEARER_RE);
    collect(LABELED_SECRET_RE);
    collect(PAN_RE);
    collect(CARD_OR_ID_RE, function (m) { return m.replace(/\D/g, '').length >= 12; });
    collect(LABELED_ADDR_RE);
    collect(PHONE_RE, function (m) { return m.replace(/\D/g, '').length >= 10; });
    var customRe = buildCustomRe(extraTerms);
    if (customRe) collect(customRe);
    spans.sort(function (a, b) { return a[0] - b[0] || b[1] - a[1]; });
    var merged = [];
    spans.forEach(function (sp) {
      var last = merged[merged.length - 1];
      if (last && sp[0] <= last[1]) { if (sp[1] > last[1]) last[1] = sp[1]; }
      else merged.push([sp[0], sp[1]]);
    });
    return merged;
  }

  function indexInsideSpan(spans, idx) {
    for (var i = 0; i < spans.length; i++) {
      if (idx > spans[i][0] && idx < spans[i][1]) return true;
    }
    return false;
  }

  function rangeOverlapsSpan(spans, a, b) {
    for (var i = 0; i < spans.length; i++) {
      if (a < spans[i][1] && b > spans[i][0]) return true;
    }
    return false;
  }

  BR.redactText = function (s, extraTerms) {
    var out = String(s)
      .replace(LINK_RE, '[LINK]')
      .replace(EMAIL_RE, '[EMAIL]')
      .replace(SECRET_TOKEN_RE, '[SECRET]')
      .replace(BEARER_RE, 'Bearer [SECRET]')
      .replace(LABELED_SECRET_RE, '[SECRET]')
      .replace(PAN_RE, '[ID]')
      .replace(CARD_OR_ID_RE, function (m) { return m.replace(/\D/g, '').length >= 12 ? '[ID]' : m; })
      .replace(LABELED_ADDR_RE, '[ADDRESS]')
      .replace(PHONE_RE, function (m) { return m.replace(/\D/g, '').length >= 10 ? '[PHONE]' : m; });
    var customRe = buildCustomRe(extraTerms);
    if (customRe) out = out.replace(customRe, '[HIDDEN]');
    return out;
  };

  /* ---------- dates and budgets ---------- */
  var MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  var NUM = '(?:\\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|ek|do|teen|char|chaar|paanch|panch|chhe|saat|aath|nau|das|barah|pandrah|bees|tees)';
  var UNIT = '(?:days?|weeks?|months?|din|dino|hafte|hafta|mahine|mahina)';
  var DATE_SOURCES = [
    '\\b\\d{1,2}(?:st|nd|rd|th)?\\s*(?:of\\s+)?' + MONTH + '\\b(?:\\s*,?\\s*\\d{4})?',
    '\\b' + MONTH + '\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?:\\s*,?\\s*\\d{4})?',
    '\\b\\d{1,2}[/-]\\d{1,2}(?:[/-]\\d{2,4})?\\b',
    '\\b\\d{1,2}\\.\\d{1,2}\\.\\d{2,4}\\b',
    '\\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|wed|thu|thur|thurs|fri)\\b',
    '\\b(?:today|tomorrow|tonight|day after tomorrow|aaj|kal|parso|next (?:week|month|weekend)|this (?:week|weekend|month)|end of (?:the )?(?:week|month|year)|month[- ]end)\\b',
    '\\b(?:in|within)\\s+(?:a|an|one)\\s+(?:week|month|day|fortnight)\\b',
    '\\b' + NUM + '\\s*(?:-|\\s)?' + UNIT + '\\b'
  ];
  BR.findDates = function (text) {
    var found = [];
    DATE_SOURCES.forEach(function (src) {
      var re = new RegExp(src, 'ig'), m;
      while ((m = re.exec(text))) {
        found.push({ index: m.index, end: m.index + m[0].length });
        if (m[0].length === 0) re.lastIndex++;
      }
    });
    found.sort(function (a, b) { return a.index - b.index || (b.end - b.index) - (a.end - a.index); });
    var out = [];
    found.forEach(function (f) {
      var last = out[out.length - 1];
      if (last && f.index < last.end) { if (f.end > last.end) last.end = f.end; return; }
      out.push({ index: f.index, end: f.end });
    });
    return out.map(function (f) {
      var before = text.slice(0, f.index), after = text.slice(f.end);
      var pre = /(?:\bby|\bbefore|\btill|\buntil|\bwithin|\bin|\bon|\bfrom)\s+$/i.exec(before);
      if (pre) f.index -= pre[0].length;
      var post = /^\s+(?:tak|ke andar)\b/i.exec(after);
      if (post) f.end += post[0].length;
      return { index: f.index, end: f.end, text: text.slice(f.index, f.end) };
    });
  };
  BR.BUDGET_RE_SRC = '(?:₹|\\b(?:rs|inr|usd)\\.?|\\$|€)\\s*\\d[\\d,]*(?:\\.\\d+)?\\s*(?:k|lakhs?|lacs?|thousand|hazaar|hajar|hazar|crore|crore)?\\b'
    + '|\\b\\d[\\d,]*(?:\\.\\d+)?\\s*(?:k|lakhs?|lacs?|thousand|hazaar|hajar|hazar|crore)?\\s*(?:rs|rupees?|inr|usd|dollars?)\\b'
    + '|\\bbudget\\b[^.,;!?]{0,25}?\\d[\\d,]*(?:\\.\\d+)?\\s*(?:k|lakhs?|lacs?|thousand|hazaar|hajar|hazar|crore)?';
  BR.BUDGET_RE_SRC = '(?:' + BR.BUDGET_RE_SRC + ')(?:\\s+(?:se\\s+(?:zyada|jyada|jyaada)\\s+(?:nahi|nahin|nhi)|se\\s+upar\\s+(?:nahi|nahin|nhi)|se\\s+kam|ke\\s+andar|tak)(?:\\s+(?:hai|hain))?)?';

  /* ---------- helpers ---------- */
  BR.isFiller = function (text) {
    var tokens = String(text).toLowerCase().match(/[a-zऀ-ॿ']+/g) || [];
    if (!tokens.length) return !/\d/.test(text);
    return tokens.every(function (t) { return BR.FILLER.indexOf(t) !== -1; });
  };

  /* Neutralize additive constructions like "not only ..." / "not just ..." while preserving character offsets. */
  var ADDITIVE_NOT_RE = /\bnot\s+(?:only|just)\b/gi;
  BR.maskAdditiveNegations = function (text) {
    return String(text).replace(ADDITIVE_NOT_RE, function (m) {
      return new Array(m.length + 1).join(' ');
    });
  };

  BR.hasNegation = function (text) {
    return BR.NEGATION_RE.test(BR.maskAdditiveNegations(text));
  };

  BR.findVague = function (text) {
    var out = [];
    BR.VAGUE.forEach(function (v) {
      var re = new RegExp(v.re.source, 'ig'), m;
      while ((m = re.exec(text))) { out.push({ word: m[0], group: v.group, index: m.index, end: m.index + m[0].length }); }
    });
    return out;
  };
  BR.isPageText = function (text) {
    return BR.KEYWORDS.some(function (k) { return k.page && new RegExp(k.re.source, 'i').test(text); });
  };

  /* Check whether a negation applies locally to keyword k inside a clause (without crossing positive pivots/sub-phrases). */
  function negatesLocally(maskedText, k) {
    var beforeAll = maskedText.slice(0, k.index);
    var afterAll = maskedText.slice(k.end);
    var preBound = Math.max(beforeAll.lastIndexOf(','), beforeAll.lastIndexOf(';'));
    var posBreak = /\b(?:also|plus|as well|we need|i need|we want|i want|add|include)\b/gi, pm;
    while ((pm = posBreak.exec(beforeAll))) {
      var afterPos = beforeAll.slice(pm.index + pm[0].length);
      if (!BR.NEGATION_RE.test(afterPos) && pm.index + pm[0].length > preBound) preBound = pm.index + pm[0].length;
    }
    var localBefore = beforeAll.slice(preBound + 1);
    var postCut = afterAll.search(/[,;.]|\b(?:and|aur|also|plus|we need|i need|we want|i want)\b/i);
    var localAfter = postCut === -1 ? afterAll : afterAll.slice(0, postCut);

    if (/\b(?:no need for|no|not|without|never|don'?t|dont|doesn'?t|won'?t|can'?t|cannot|skip|exclude|avoid)\b/i.test(localBefore)) {
      return true;
    }
    if (/^\s*(?:abhi\s+)?(?:nahi|nahin|nhi|mat|not needed|not required|bilkul nahi|hona nahi|ki zarurat nahi)\b/i.test(localAfter) ||
        /\b(?:nahi|nahin|nhi|mat)\s*(?:chahiye|chahie|hona|rakhna|banana)?\b/i.test(localAfter)) {
      return true;
    }
    // Shared negation across "no X or Y" / "without X and Y"
    if (/\b(?:no|without|don'?t need|do not need|don'?t want|do not want)\b[^,;]*\b(?:or|and|aur|ya)\s+(?:a|an|the|any|ek|koi)?\s*$/i.test(beforeAll)) {
      return true;
    }
    return false;
  }

  /* Does a negation sit right next to this keyword ("no logo", "not a website", "logo nahi chahiye")? */
  function negatesDirectly(text, k) {
    var before = text.slice(0, k.index), after = text.slice(k.end);
    return /\b(?:no need for|no|not|without|never|don'?t need|dont need|do not need)\s+(?:(?:a|an|the|any|ek|koi)\s+)?$/i.test(before)
      || /^\s*(?:nahi|nahin|nhi|not needed|not required|bilkul nahi)\b/i.test(after);
  }

  /* ---------- finding points inside one piece of text ---------- */
  BR.analyse = function (text) {
    var pts = [], claimed = [];
    function claim(a, b) {
      for (var i = 0; i < claimed.length; i++) { if (a < claimed[i][1] && b > claimed[i][0]) return false; }
      claimed.push([a, b]);
      return true;
    }
    var maskedText = BR.maskAdditiveNegations(text);
    var neg = BR.NEGATION_RE.test(maskedText) && !BR.CAP_NEG_RE.test(maskedText); // "not more than 40,000" is a ceiling, not an exclusion
    if (neg) {
      // Split at contrastive/additive pivots after the real negation: "Not a blog, just my projects" or "No login, we also need a contact form"
      var pivotRe = /\b(?:just|only|sirf|but|lekin|magar|instead|rather)\b|\s*,\s*(?=(?:we|i|you|client)?\s*(?:also\s+)?(?:need|want|add|include|require|must|chahiye)\b)/i;
      var pivot = pivotRe.exec(maskedText), negAt = BR.NEGATION_RE.exec(maskedText);
      if (pivot && negAt && pivot.index > negAt.index) {
        var splitAt = pivot.index + (pivot[0].charAt(0) === ',' || /^\s*,/.test(pivot[0]) ? pivot[0].length : 0);
        var head = BR.analyse(text.slice(0, splitAt)), tail = BR.analyse(text.slice(splitAt));
        tail.forEach(function (p) { p.pos += splitAt; });
        return head.concat(tail);
      }
    }
    var trimmed = text.replace(/^[\s,.;:!?"'()\-–—]+|[\s,.;:!?"'()\-–—]+$/g, '');

    // keywords: deliverables, pages, functions, constraints
    var kws = [], seenLabels = {};
    BR.KEYWORDS.forEach(function (def) {
      var re = new RegExp(def.re.source, 'ig'), m;
      while ((m = re.exec(text))) {
        if (m[0].length === 0) { re.lastIndex++; continue; }
        if (seenLabels[def.label]) continue;
        if (!claim(m.index, m.index + m[0].length)) continue;
        seenLabels[def.label] = true;
        var kw = { def: def, text: m[0], index: m.index, end: m.index + m[0].length };
        if (def.modifier) { // "billing app", "booking website": one describing word in front stays in the quote
          var pm = /\b([A-Za-z]{3,})\s+$/.exec(text.slice(0, m.index));
          if (pm && BR.isModifierWord(pm[1])) { kw.qStart = m.index - pm[0].length; kw.qText = text.slice(kw.qStart, kw.end); }
        }
        kws.push(kw);
      }
    });

    var hasDeliverable = kws.some(function (k) { return k.def.cat === 'deliverable'; });
    kws.forEach(function (k) {
      if (k.def.generic) {
        var name = k.text.replace(/^\w/, function (c) { return c.toUpperCase(); });
        var asDeliverable = !hasDeliverable && BR.MAKE_VERB_RE.test(text);
        k.def = { cat: asDeliverable ? 'deliverable' : 'feature', label: name, page: true, web: asDeliverable };
      } else if (k.def.featureAfter && k.def.featureAfter.test(text.slice(0, k.index))) {
        k.def = { cat: 'feature', label: k.def.label, re: k.def.re };
      }
    });

    // a deliverable that sits inside a longer described one ("invitation" inside "invitation video") is not a second deliverable
    kws = kws.filter(function (k) { return !(k.def.cat === 'deliverable' && k.qText == null && kws.some(function (o) { return o !== k && o.qText != null && k.index >= o.qStart && k.end <= o.end; })); });

    // "keep the old logo", "do not touch the member login": the client wants it kept as it is. This is a constraint, never an exclusion.
    if (BR.PRESERVE_RE.test(text)) {
      if (kws.length) {
        kws.forEach(function (k) {
          pts.push({ category: 'constraint', meaning: 'Keep ' + (k.def.withQuote ? k.text.toLowerCase() : k.def.label.toLowerCase()) + ' as it is', quotes: [trimmed], pos: k.index });
        });
      } else {
        pts.push({ category: 'constraint', meaning: 'Keep as it is: ' + trimmed, quotes: [trimmed], pos: 0 });
      }
      kws = [];
    }

    // Hindi "definition of done" ("jab tak aap test na kar lo, kaam khatam nahi maana jayega") counts whether or not the clause has a negation
    var doneHi = BR.DONE_HI_RE.test(text);
    var forNow = BR.FOR_NOW_RE.test(text);
    var deliverable = null;
    var posKws = [];

    kws.forEach(function (k) {
      var isNegated = neg && !k.def.keepNeg && (negatesLocally(maskedText, k) || (!kws.some(function (x) { return negatesLocally(maskedText, x); }) && (k.def.cat !== 'deliverable' || negatesDirectly(maskedText, k))));
      if (isNegated) {
        if (k.def.cat === 'deliverable' && !negatesDirectly(maskedText, k)) return; // "Not a big website" is not "no website"
        var name = k.def.withQuote ? k.text.toLowerCase() : k.def.label.toLowerCase();
        // Keep quote tight around the negated phrase when mixed with positive items, else whole trimmed clause
        var hasPositiveToo = kws.some(function (other) { return other !== k && !negatesLocally(maskedText, other); });
        var q = trimmed;
        if (hasPositiveToo) {
          var subStart = Math.max(0, maskedText.slice(0, k.index).lastIndexOf(',') + 1);
          var subEndRel = maskedText.slice(k.end).search(/,|$/);
          var sub = text.slice(subStart, k.end + (subEndRel === -1 ? 0 : subEndRel)).replace(/^[\s,.;:!?"'()\-–—]+|[\s,.;:!?"'()\-–—]+$/g, '');
          if (BR.hasNegation(sub)) q = sub;
        }
        pts.push({ category: 'exclusion', meaning: 'No ' + name + (forNow ? ' for now' : ''), quotes: [q], pos: hasPositiveToo ? k.index : 0 });
      } else {
        posKws.push(k);
      }
    });

    if (neg && doneHi) {
      pts.push({ category: 'done', meaning: 'Definition of done: ' + trimmed, quotes: [trimmed], pos: 0 });
    }

    if (posKws.length || !neg) {
      posKws.forEach(function (k) {
        var meaning = k.def.label;
        if (k.def.withQuote) meaning = (k.def.label === 'Page count' || k.def.label === 'Pages listed') ? k.text.replace(/^\w/, function (c) { return c.toUpperCase(); }) : k.def.label + ': ' + k.text;
        var quoteText = k.qText != null ? k.qText : k.text, startAt = k.qText != null ? k.qStart : k.index;
        if (k.qText != null) meaning = quoteText.replace(/^\w/, function (c) { return c.toUpperCase(); });
        var pt = { category: k.def.cat, meaning: meaning, quotes: [quoteText], pos: startAt, web: !!k.def.web };
        if (k.def.cat === 'deliverable' && !deliverable) deliverable = { pt: pt, k: k };
        pts.push(pt);
      });
      // "bakery ke liye" / "for a bakery": who or what the deliverable is for
      if (deliverable) {
        var hi = /\b([a-z]+(?:\s+[a-z]+)?)\s+(?:ke|ki|ka)\s+liye\b/i.exec(text);
        var en = /\bfor\s+(?:a|an|my|our|the)?\s*([a-z]+(?:\s+[a-z]+){0,2})(?=\s*(?:[,.;:!?]|$|\bwith\b|\bthat\b|\bwhich\b|\bwhere\b|\bwho\b))/i.exec(text);
        var span = null, label = null;
        if (hi) {
          var words = hi[1].split(/\s+/);
          while (words.length > 1 && (BR.FILLER.indexOf(words[0].toLowerCase()) !== -1 || BR.PURPOSE_SKIP.indexOf(words[0].toLowerCase()) !== -1)) { words.shift(); }
          var phrase = words.join(' ');
          var start = hi.index + hi[0].indexOf(phrase);
          span = [start, hi.index + hi[0].length]; label = phrase;
        } else if (en && !/\d/.test(en[1]) && !BR.TIME_WORDS_RE.test(en[1])) {
          span = [en.index, en.index + en[0].length]; label = en[1];
        }
        if (span && claim(span[0], span[1])) {
          var q = text.slice(span[0], span[1]);
          deliverable.pt.meaning = deliverable.pt.meaning + ' for ' + label.toLowerCase();
          var dq = deliverable.pt.quotes[0], dpos = deliverable.pt.pos;
          deliverable.pt.quotes = dpos < span[0] ? [dq, q] : [q, dq];
          deliverable.pt.pos = Math.min(dpos, span[0]);
        }
      }
      if (!neg) {
        // dates
        BR.findDates(text).forEach(function (d) {
          if (!claim(d.index, d.end)) return;
          var isDeadline = BR.DEADLINE_CUE_RE.test(text);
          pts.push({ category: 'date', meaning: (isDeadline ? 'Deadline: ' : 'Date mentioned: ') + d.text.trim(), quotes: [d.text.trim()], pos: d.index });
        });
        // budget
        var bre = new RegExp(BR.BUDGET_RE_SRC, 'ig'), bm;
        while ((bm = bre.exec(text))) {
          if (bm[0].length && claim(bm.index, bm.index + bm[0].length)) {
            var amount = bm[0].replace(/^budget\b\s*(?:is|of|:|around|about|approx\.?)?\s*/i, '').trim() || bm[0].trim();
            pts.push({ category: 'budget', meaning: 'Budget: ' + amount, quotes: [bm[0].trim()], pos: bm.index });
          }
        }
        // definition of done: the whole clause, so the quote says what must be true
        if (BR.DONE_RE.test(text) || doneHi) {
          pts.push({ category: 'done', meaning: 'Definition of done: ' + trimmed, quotes: [trimmed], pos: 0 });
        }
        // who provides what
        var owner = BR.OWNER_CLIENT_RE.test(text) ? 'client' : (BR.OWNER_BUILDER_RE.test(text) ? 'builder' : null);
        if (owner) {
          var cue = (owner === 'client' ? BR.OWNER_CLIENT_RE : BR.OWNER_BUILDER_RE).exec(text);
          Object.keys(BR.ITEMS).forEach(function (key) {
            var it = BR.ITEMS[key], im = new RegExp(it.re.source, 'i').exec(text);
            if (!im) return;
            var a = Math.min(im.index, cue.index), b = Math.max(im.index + im[0].length, cue.index + cue[0].length);
            if (b - a > 90) return;
            pts.push({ category: 'responsibility', meaning: (owner === 'client' ? 'Client' : 'Builder') + ' provides ' + it.label,
              quotes: [text.slice(a, b)], pos: a });
          });
        }
      }
    }

    // vague words are flagged whether or not the clause is negated
    var seenVague = {};
    BR.findVague(text).forEach(function (v) {
      var key = v.group + ':' + v.word.toLowerCase();
      if (seenVague[key]) return;
      var inside = claimed.some(function (c) { return v.index >= c[0] && v.end <= c[1]; });
      if (inside) return;
      seenVague[key] = true;
      claimed.push([v.index, v.end]);
      var meaning = { style: 'Visual style: to be confirmed', time: 'Deadline: to be confirmed', amount: 'Amount or size: to be confirmed',
        budget: 'Budget: to be confirmed', quality: 'Quality: to be confirmed' }[v.group];
      pts.push({ category: 'vague', group: v.group, meaning: meaning, quotes: [text.slice(v.index, v.end)], pos: v.index });
    });
    // sensitive details hidden by the redactor: note that one was shared, never what it was
    var hidContact = /\[(?:PHONE|EMAIL|LINK)\]/.exec(text);
    if (hidContact) pts.push({ category: 'other', meaning: 'Contact detail or link shared (hidden for privacy)', quotes: [hidContact[0]], pos: hidContact.index });
    var hidSensitive = /\[(?:SECRET|ID|ADDRESS|HIDDEN)\]/.exec(text);
    if (hidSensitive) pts.push({ category: 'other', meaning: 'Sensitive detail hidden for privacy', quotes: [hidSensitive[0]], pos: hidSensitive.index });
    return pts;
  };

  /* ---------- splitting a request into clauses (sensitive spans protected before splitting) ---------- */
  var ABBREV = ['rs', 'no', 'approx', 'etc', 'vs', 'mr', 'mrs', 'dr', 'st', 'pvt', 'ltd', 'inc', 'e.g', 'i.e'];
  function sentenceSpans(text, spans) {
    var out = [], start = 0, n = text.length;
    for (var i = 0; i < n; i++) {
      if (indexInsideSpan(spans, i)) continue;
      var ch = text[i], cut = false;
      if (ch === '!' || ch === '?' || ch === ';' || ch === '\n' || ch === '।') cut = true;
      else if (ch === '.') {
        var next = text[i + 1];
        if (next === undefined || /\s/.test(next)) {
          var w = /([A-Za-z.]+)$/.exec(text.slice(Math.max(0, i - 6), i));
          cut = !(w && ABBREV.indexOf(w[1].toLowerCase()) !== -1);
        }
      }
      if (cut) { out.push([start, i]); start = i + 1; }
    }
    out.push([start, n]);
    return out;
  }
  function meaningful(seg, extraTerms) { return BR.analyse(BR.redactText(seg, extraTerms)).length > 0; }

  // "wo hum bhej denge", "hum denge": only says who provides something, so it stays with the clause before it
  function ownerOnly(seg, extraTerms) {
    var t = seg.trim();
    return t.split(/\s+/).length <= 5 && (BR.OWNER_CLIENT_RE.test(t) || BR.OWNER_BUILDER_RE.test(t)) && !meaningful(t, extraTerms);
  }

  function subdivide(text, a, b, spans, extraTerms) {
    var piece = text.slice(a, b);
    var re = /(?:\s*,\s*|\s+)(but|lekin|magar|however|though|aur|and)\s+|\s*,\s*/gi, m, segs = [], delims = [], last = 0;
    while ((m = re.exec(piece))) {
      var absStart = a + m.index, absEnd = absStart + m[0].length;
      if (rangeOverlapsSpan(spans, absStart, absEnd)) continue;
      segs.push([a + last, absStart]);
      delims.push((m[1] || ',').toLowerCase());
      last = m.index + m[0].length;
    }
    segs.push([a + last, b]);
    var out = [], cur = segs[0];
    for (var i = 1; i < segs.length; i++) {
      var left = text.slice(cur[0], cur[1]), right = text.slice(segs[i][0], segs[i][1]), w = delims[i - 1], split;
      if (w === ',') {
        split = (meaningful(right, extraTerms) || BR.CUE_RE.test(right)) && !ownerOnly(right, extraTerms);
        if (split && /\bpages?\s*(?::|are|needed|required|chahiye|will be)\s*:?\s*[A-Za-z]/i.test(left) && !BR.CUE_RE.test(right)) split = false; // "Pages needed: Menu, Gallery, Contact" is one list
      }
      else if (w === 'and' || w === 'aur') {
        split = meaningful(left, extraTerms) && meaningful(right, extraTerms) && BR.CUE_RE.test(right) && (!BR.hasNegation(left) || BR.CUE_RE.test(left));
      } else split = true;
      if (split) { out.push(cur); cur = segs[i]; } else { cur = [cur[0], segs[i][1]]; }
    }
    out.push(cur);
    return out;
  }

  BR.splitClauses = function (text, extraTerms) {
    text = String(text);
    var spans = findProtectedSpans(text, extraTerms);
    var clauses = [];
    sentenceSpans(text, spans).forEach(function (s) {
      subdivide(text, s[0], s[1], spans, extraTerms).forEach(function (c) {
        var raw = text.slice(c[0], c[1]);
        var lead = /^[\s,.;:!?"'“”‘’()\-–—]+/.exec(raw);
        var start = c[0] + (lead ? lead[0].length : 0);
        var rest = text.slice(start, c[1]), tail = /[\s,.;:!?"'“”‘’()\-–—]+$/.exec(rest);
        var end = c[1] - (tail ? tail[0].length : 0);
        if (end <= start) return;
        var t = text.slice(start, end);
        clauses.push({ id: clauses.length + 1, start: start, end: end, text: t, redacted: BR.redactText(t, extraTerms) });
      });
    });
    return clauses;
  };

  /* ---------- local rules mode: every clause goes through analyse() ---------- */
  BR.localPoints = function (clauses) {
    var out = [];
    clauses.forEach(function (cl) {
      if (BR.isFiller(cl.text)) return;
      BR.analyse(cl.redacted).forEach(function (p) {
        out.push({ clause: cl.id, category: p.category, meaning: p.meaning, quotes: p.quotes.slice(), source: 'rule', group: p.group, web: p.web });
      });
    });
    return out;
  };

  /* Where in the original text does this quote sit? Returns absolute offsets, or the whole clause if the quote has hidden parts. */
  BR.locate = function (clause, quote) {
    var toks = String(quote).replace(/[‘’]/g, "'").trim().split(/\s+/).map(function (t) { return escapeRe(t).replace(/'/g, "['’]"); });
    try {
      var m = new RegExp(toks.join('\\s+'), 'i').exec(clause.text);
      if (m) return { start: clause.start + m.index, end: clause.start + m.index + m[0].length };
    } catch (e) { /* fall through */ }
    return { start: clause.start, end: clause.end };
  };
  BR.locateText = function (text, quote) {
    var toks = String(quote).replace(/[‘’]/g, "'").trim().split(/\s+/).filter(Boolean).map(function (t) { return escapeRe(t).replace(/'/g, "['’]"); });
    if (!toks.length) return null;
    var m = new RegExp(toks.join('\\s+'), 'i').exec(text);
    return m ? { start: m.index, end: m.index + m[0].length } : null;
  };
})(typeof window !== 'undefined' ? window : globalThis);
