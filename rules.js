/* rules.js - splits a request into clauses and finds points using plain rules (local rules mode).
   Owner: Member 1 (team lead and validator).
   Nothing here talks to an AI. The same checks in validator.js run on everything this file finds. */
(function (root) {
  var BR = root.BR = root.BR || {};

  function escapeRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  BR.escapeRe = escapeRe;

  /* ---------- redaction: phone numbers, emails and links never leave the browser ---------- */
  BR.redactText = function (s) {
    return String(s)
      .replace(/https?:\/\/\S+|www\.\S+/gi, '[LINK]')
      .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[EMAIL]')
      .replace(/\+?\d[\d\s().-]{7,}\d/g, function (m) { return m.replace(/\D/g, '').length >= 10 ? '[PHONE]' : m; });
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
  BR.BUDGET_RE_SRC = '(?:₹|\\b(?:rs|inr|usd)\\.?|\\$|€)\\s*\\d[\\d,]*(?:\\.\\d+)?\\s*(?:k|lakhs?|lacs?|thousand|crore)?\\b'
    + '|\\b\\d[\\d,]*(?:\\.\\d+)?\\s*(?:k|lakhs?|lacs?|thousand)?\\s*(?:rs|rupees?|inr|usd|dollars?)\\b'
    + '|\\bbudget\\b[^.,;!?]{0,25}?\\d[\\d,]*(?:\\.\\d+)?\\s*(?:k|lakhs?|lacs?|thousand)?';

  /* ---------- helpers ---------- */
  BR.isFiller = function (text) {
    var tokens = String(text).toLowerCase().match(/[a-zऀ-ॿ']+/g) || [];
    if (!tokens.length) return !/\d/.test(text);
    return tokens.every(function (t) { return BR.FILLER.indexOf(t) !== -1; });
  };
  BR.hasNegation = function (text) { return BR.NEGATION_RE.test(text); };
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
    var neg = BR.hasNegation(text);
    if (neg) {
      // "Not a blog, just my projects and a contact form": the negation covers what comes before "just", not what comes after it
      var pivot = /\b(?:just|only|sirf|but|lekin|magar|instead|rather)\b/i.exec(text), negAt = BR.NEGATION_RE.exec(text);
      if (pivot && negAt && pivot.index > negAt.index) {
        var head = BR.analyse(text.slice(0, pivot.index)), tail = BR.analyse(text.slice(pivot.index));
        tail.forEach(function (p) { p.pos += pivot.index; });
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
        kws.push({ def: def, text: m[0], index: m.index, end: m.index + m[0].length });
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

    // Hindi "definition of done" ("jab tak aap test na kar lo, kaam khatam nahi maana jayega") counts whether or not the clause has a negation
    var doneHi = BR.DONE_HI_RE.test(text);

    if (neg) {
      // a negated clause: what it names is NOT wanted. The quote is the whole clause, so it holds both the negation and the thing.
      var forNow = BR.FOR_NOW_RE.test(text);
      kws.forEach(function (k) {
        if (k.def.cat === 'deliverable' && !negatesDirectly(text, k)) return; // "Not a big website" is not "no website"
        var name = k.def.withQuote ? k.text.toLowerCase() : k.def.label.toLowerCase();
        pts.push({ category: 'exclusion', meaning: 'No ' + name + (forNow ? ' for now' : ''), quotes: [trimmed], pos: 0 });
      });
      if (doneHi) pts.push({ category: 'done', meaning: 'Definition of done: ' + trimmed, quotes: [trimmed], pos: 0 });
    } else {
      var deliverable = null;
      kws.forEach(function (k) {
        var meaning = k.def.label;
        if (k.def.withQuote) meaning = k.def.label === 'Page count' ? k.text.replace(/^\w/, function (c) { return c.toUpperCase(); }) : k.def.label + ': ' + k.text;
        var pt = { category: k.def.cat, meaning: meaning, quotes: [k.text], pos: k.index, web: !!k.def.web };
        if (k.def.cat === 'deliverable' && !deliverable) deliverable = { pt: pt, k: k };
        pts.push(pt);
      });
      // "bakery ke liye" / "for a bakery": who or what the deliverable is for
      if (deliverable) {
        var hi = /\b([a-z]+(?:\s+[a-z]+)?)\s+(?:ke|ki|ka)\s+liye\b/i.exec(text);
        var en = /\bfor\s+(?:a|an|my|our|the)?\s*([a-z]+(?:\s+[a-z]+){0,2})(?=\s*(?:[,.;:!?]|$|\bwith\b|\bthat\b|\bwhich\b|\bwhere\b|\bwho\b))/i.exec(text);
        var span = null, label = null;
        if (hi) {
          var words = hi[1].split(/\s+/), skip = 0;
          while (words.length > 1 && (BR.FILLER.indexOf(words[0].toLowerCase()) !== -1 || BR.PURPOSE_SKIP.indexOf(words[0].toLowerCase()) !== -1)) { words.shift(); skip++; }
          var phrase = words.join(' ');
          var start = hi.index + hi[0].indexOf(phrase);
          span = [start, hi.index + hi[0].length]; label = phrase;
        } else if (en && !/\d/.test(en[1]) && !BR.TIME_WORDS_RE.test(en[1])) {
          span = [en.index, en.index + en[0].length]; label = en[1];
        }
        if (span && claim(span[0], span[1])) {
          var q = text.slice(span[0], span[1]);
          deliverable.pt.meaning = deliverable.pt.meaning + ' for ' + label.toLowerCase();
          deliverable.pt.quotes = deliverable.k.index < span[0] ? [deliverable.k.text, q] : [q, deliverable.k.text];
          deliverable.pt.pos = Math.min(deliverable.k.index, span[0]);
        }
      }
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
    // a phone number, email or link was hidden by the redactor: note that one was shared, never what it was
    var hid = /\[(?:PHONE|EMAIL|LINK)\]/.exec(text);
    if (hid) pts.push({ category: 'other', meaning: 'Contact detail or link shared (hidden for privacy)', quotes: [hid[0]], pos: hid.index });
    return pts;
  };

  /* ---------- splitting a request into clauses ---------- */
  var ABBREV = ['rs', 'no', 'approx', 'etc', 'vs', 'mr', 'mrs', 'dr', 'st', 'pvt', 'ltd', 'inc', 'e.g', 'i.e'];
  function sentenceSpans(text) {
    var spans = [], start = 0, n = text.length;
    for (var i = 0; i < n; i++) {
      var ch = text[i], cut = false;
      if (ch === '!' || ch === '?' || ch === ';' || ch === '\n' || ch === '।') cut = true;
      else if (ch === '.') {
        var next = text[i + 1];
        if (next === undefined || /\s/.test(next)) {
          var w = /([A-Za-z.]+)$/.exec(text.slice(Math.max(0, i - 6), i));
          cut = !(w && ABBREV.indexOf(w[1].toLowerCase()) !== -1);
        }
      }
      if (cut) { spans.push([start, i]); start = i + 1; }
    }
    spans.push([start, n]);
    return spans;
  }
  function meaningful(seg) { return BR.analyse(BR.redactText(seg)).length > 0; }

  // "wo hum bhej denge", "hum denge": only says who provides something, so it stays with the clause before it
  function ownerOnly(seg) {
    var t = seg.trim();
    return t.split(/\s+/).length <= 5 && (BR.OWNER_CLIENT_RE.test(t) || BR.OWNER_BUILDER_RE.test(t)) && !meaningful(t);
  }

  function subdivide(text, a, b) {
    var piece = text.slice(a, b);
    var re = /(?:\s*,\s*|\s+)(but|lekin|magar|however|though|aur|and)\s+|\s*,\s*/gi, m, segs = [], delims = [], last = 0;
    while ((m = re.exec(piece))) {
      segs.push([a + last, a + m.index]);
      delims.push((m[1] || ',').toLowerCase());
      last = m.index + m[0].length;
    }
    segs.push([a + last, b]);
    var out = [], cur = segs[0];
    for (var i = 1; i < segs.length; i++) {
      var left = text.slice(cur[0], cur[1]), right = text.slice(segs[i][0], segs[i][1]), w = delims[i - 1], split;
      if (w === ',') split = (meaningful(right) || BR.CUE_RE.test(right)) && !ownerOnly(right);
      else if (w === 'and' || w === 'aur') {
        split = meaningful(left) && meaningful(right) && BR.CUE_RE.test(right) && (!BR.hasNegation(left) || BR.CUE_RE.test(left));
      } else split = true;
      if (split) { out.push(cur); cur = segs[i]; } else { cur = [cur[0], segs[i][1]]; }
    }
    out.push(cur);
    return out;
  }

  BR.splitClauses = function (text) {
    text = String(text);
    var clauses = [];
    sentenceSpans(text).forEach(function (s) {
      subdivide(text, s[0], s[1]).forEach(function (c) {
        var raw = text.slice(c[0], c[1]);
        var lead = /^[\s,.;:!?"'“”‘’()\-–—]+/.exec(raw);
        var start = c[0] + (lead ? lead[0].length : 0);
        var rest = text.slice(start, c[1]), tail = /[\s,.;:!?"'“”‘’()\-–—]+$/.exec(rest);
        var end = c[1] - (tail ? tail[0].length : 0);
        if (end <= start) return;
        var t = text.slice(start, end);
        clauses.push({ id: clauses.length + 1, start: start, end: end, text: t, redacted: BR.redactText(t) });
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
