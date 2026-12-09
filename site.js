/* site.js - page-level behaviour: theme, menu, the animated name, scroll effects, section bars, live proof numbers.
   Owner: Member 2 (screens and accessibility).
   The review logic lives in app.js. Nothing here touches the client's text.

   How the scroll effects work (plain version):
   - A "track" is a tall box. Inside it, a "stick" box stays pinned to the screen while you scroll through the track.
   - We work out how far through the track you are (a number from 0 to 1) and hand it to CSS as the variable --p.
   - CSS then moves, scales and fades things using --p. That is the camera moving forward through the desk.
   - If the device asks for reduced motion, none of this runs: everything simply sits still and stays readable. */
(function () {
  'use strict';
  var BR = window.BR || {};
  var root = document.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function $(id) { return document.getElementById(id); }
  function smooth() { return reduce ? 'auto' : 'smooth'; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- theme ---------- */
  var themeBtn = $('theme-btn');
  function applyTheme(t, remember) {
    root.setAttribute('data-theme', t);
    themeBtn.setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    if (remember) { try { localStorage.setItem('briefready.theme', t); } catch (e) { /* storage blocked: the choice lasts until reload */ } }
  }
  applyTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark', false);
  themeBtn.addEventListener('click', function () { applyTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light', true); });

  /* ---------- menu on small screens ---------- */
  var menuBtn = $('menu-btn'), links = $('nav-links');
  function setMenu(open) {
    links.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close the menu' : 'Open the menu');
  }
  menuBtn.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
  links.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });

  /* ---------- buttons that point at the tool ---------- */
  $('hero-demo').addEventListener('click', function () {
    var first = document.querySelector('#examples button');
    if (first) first.click();
    setTimeout(function () {
      var r = $('results');
      var target = r && !r.hidden ? $('sec-summary') : $('paste');
      target.scrollIntoView({ behavior: smooth(), block: 'start' });
    }, 120);
  });
  $('new-request').addEventListener('click', function () {
    $('paste').scrollIntoView({ behavior: smooth(), block: 'start' });
    $('request').focus({ preventScroll: true });
  });

  /* ---------- the animated name ----------
     <h1 data-text="BRIEF|READY"> becomes one box per letter, so each letter can rise on its own.
     --i is the letter's position (for the delay), --o is its distance from the middle (for the spread on scroll).
     Without JavaScript the plain text stays and is fully readable. */
  function splitLetters(el) {
    var label = el.textContent.replace(/\s+/g, ' ').trim();
    var words = el.getAttribute('data-text').split('|');
    var total = words.join('').length, n = 0;
    el.textContent = '';
    var sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = label; el.appendChild(sr);
    words.forEach(function (w) {
      var wordEl = document.createElement('span'); wordEl.className = 'wm-word'; wordEl.setAttribute('aria-hidden', 'true');
      w.split('').forEach(function (ch) {
        var l = document.createElement('span'); l.className = 'l'; l.style.setProperty('--o', (n - (total - 1) / 2).toFixed(2));
        var li = document.createElement('span'); li.className = 'li'; li.style.setProperty('--i', String(n)); li.textContent = ch;
        l.appendChild(li); wordEl.appendChild(l); n++;
      });
      el.appendChild(wordEl);
    });
  }
  var wordmark = $('wordmark'), footMark = $('foot-mark');
  [wordmark, footMark].forEach(function (el) { if (el) splitLetters(el); });

  /* ---------- hero intro: a counter "reads the brief", then the name rises and the stamps land ---------- */
  var heroSec = document.querySelector('.hero'), heroTrack = $('hero-track'), introN = $('intro-n'), introBox = $('intro-count');
  function startHero() {
    heroSec.classList.add('go'); wordmark.classList.add('go');
  }
  if (reduce) {
    introBox.hidden = true; startHero();
  } else {
    var t0 = null, DUR = 1500;
    introN.textContent = '0';
    var kick = setTimeout(startHero, 250); // the name starts rising while the counter runs
    var count = function (t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / DUR);
      introN.textContent = String(Math.round(100 * (1 - Math.pow(1 - p, 2))));
      if (p < 1) requestAnimationFrame(count); else { introN.textContent = '100'; setTimeout(function () { introBox.classList.add('done'); }, 500); }
    };
    requestAnimationFrame(count);
    document.addEventListener('visibilitychange', function () { if (document.hidden) { clearTimeout(kick); startHero(); } });
  }
  /* the team name at the bottom rises when it scrolls into view */
  if (footMark) {
    if ('IntersectionObserver' in window && !reduce) {
      var fo = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { footMark.classList.add('go'); fo.disconnect(); } }, { threshold: 0.3 });
      fo.observe(footMark);
    } else { footMark.classList.add('go'); }
  }

  /* ---------- mouse parallax in the hero (mouse only, never touch) ---------- */
  var stick = heroTrack.querySelector('.hero-stick');
  var mx = 0, my = 0, tx = 0, ty = 0, mouseRaf = false;
  function mouseStep() {
    mx += (tx - mx) * 0.08; my += (ty - my) * 0.08;
    stick.style.setProperty('--mx', mx.toFixed(3)); stick.style.setProperty('--my', my.toFixed(3));
    if (Math.abs(tx - mx) > 0.002 || Math.abs(ty - my) > 0.002) requestAnimationFrame(mouseStep); else mouseRaf = false;
  }
  if (!reduce) {
    stick.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      tx = (e.clientX / window.innerWidth - 0.5) * 2; ty = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!mouseRaf) { mouseRaf = true; requestAnimationFrame(mouseStep); }
    });
    stick.addEventListener('pointerleave', function () { tx = 0; ty = 0; if (!mouseRaf) { mouseRaf = true; requestAnimationFrame(mouseStep); } });
  }

  /* ---------- the paragraph that lights up word by word ---------- */
  var mText = $('m-text'), mWords = [];
  function splitWords(p) {
    function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var parts = c.nodeValue.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function (s) {
            if (!s) return;
            if (/^\s+$/.test(s)) { frag.appendChild(document.createTextNode(s)); return; }
            var w = document.createElement('span'); w.className = 'w'; w.textContent = s; frag.appendChild(w); mWords.push(w);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1) {
          if (c.classList.contains('mk')) { c.classList.add('w'); mWords.push(c); } else walk(c);
        }
      });
    }
    walk(p);
  }
  if (mText && !reduce) splitWords(mText);
  var litCount = -1;
  function updateWords() {
    if (!mWords.length) return;
    var vh = window.innerHeight, r = mText.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh + 100) { if (r.top > vh) { setLit(0); } else { setLit(mWords.length); } return; }
    var t = clamp((vh * 0.82 - r.top) / (vh * 0.34 + r.height), 0, 1);
    setLit(Math.floor(t * mWords.length * 1.04));
  }
  function setLit(n) {
    n = Math.min(n, mWords.length);
    if (n === litCount) return;
    for (var i = 0; i < mWords.length; i++) mWords[i].classList.toggle('on', i < n);
    litCount = n;
  }

  /* ---------- scroll reveal ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); ro.unobserve(en.target); } });
    }, { threshold: 0.12 });
    Array.prototype.forEach.call(reveals, function (n, i) { n.style.transitionDelay = (i % 4) * 80 + 'ms'; ro.observe(n); });
  } else {
    Array.prototype.forEach.call(reveals, function (n) { n.classList.add('in'); });
  }

  /* ---------- chapters: six checks, pinned while you scroll ---------- */
  var chapters = $('how'), chTrack = $('ch-track'), chPanels = Array.prototype.slice.call(document.querySelectorAll('#ch-stage .ch-panel'));
  var chButtons = Array.prototype.slice.call(document.querySelectorAll('#ch-list button')), chFill = $('ch-bar-fill');
  var pinned = false, chActive = -1;
  function canPin() { return !reduce && window.innerHeight >= 560 && window.innerWidth >= 360; }
  function setPin(on) {
    if (on === pinned) return;
    pinned = on; chapters.classList.toggle('pin', on);
    if (!on) { chPanels.forEach(function (p) { p.classList.remove('active'); }); chActive = -1; }
  }
  function setChapter(i) {
    if (i === chActive) return;
    chActive = i;
    chPanels.forEach(function (p, k) { p.classList.toggle('active', k === i); });
    chButtons.forEach(function (b, k) { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  }
  function updateChapters() {
    var want = canPin();
    if (want !== pinned) setPin(want);
    if (!pinned) return;
    var r = chTrack.getBoundingClientRect(), vh = window.innerHeight, span = r.height - vh;
    var p = span > 0 ? clamp(-r.top / span, 0, 1) : 0;
    chFill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    setChapter(Math.min(chPanels.length - 1, Math.floor(p * chPanels.length)));
  }
  chButtons.forEach(function (b) {
    b.addEventListener('click', function () {
      var i = Number(b.getAttribute('data-i'));
      if (pinned) {
        var r = chTrack.getBoundingClientRect(), top = r.top + window.pageYOffset, span = r.height - window.innerHeight;
        window.scrollTo({ top: top + ((i + 0.5) / chPanels.length) * span, behavior: smooth() });
      } else {
        chPanels[i].scrollIntoView({ behavior: smooth(), block: 'center' });
      }
    });
  });
  if (canPin()) setPin(true);

  /* ---------- one scroll handler for everything, at most once per screen refresh ---------- */
  var nav = $('nav'), progressBar = $('progress-bar'), lastP = -1, navLinks = Array.prototype.slice.call(document.querySelectorAll('#nav-links a[href^="#"]'));
  var spyTargets = navLinks.map(function (a) { return $(a.getAttribute('href').slice(1)); });
  var queued = false;
  function frame() {
    queued = false;
    var vh = window.innerHeight, y = window.pageYOffset;
    var max = document.documentElement.scrollHeight - vh;
    progressBar.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max, 0, 1) : 0).toFixed(4) + ')';
    nav.classList.toggle('solid', y > 40);

    var hr = heroTrack.getBoundingClientRect(), hp = reduce ? 0 : clamp(-hr.top / Math.max(1, hr.height - vh), 0, 1);
    if (Math.abs(hp - lastP) > 0.0004) { heroTrack.style.setProperty('--p', hp.toFixed(4)); lastP = hp; heroSec.classList.toggle('away', hp > 0.4); }

    updateWords();
    updateChapters();
    spy(vh);
    stepSpy();
  }
  function spy(vh) {
    var best = -1, bestTop = -Infinity;
    spyTargets.forEach(function (t, i) {
      if (!t) return;
      var r = t.getBoundingClientRect();
      if (r.top <= 120 && r.bottom > 120 && r.top > bestTop) { best = i; bestTop = r.top; }
    });
    navLinks.forEach(function (a, i) { if (i === best) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);

  /* ---------- section bar inside the results: which part of the review is on screen ----------
     The active link is the last section whose top edge has reached just under the sticky bars.
     Sections that sit side by side share a top edge, so the first of them wins. */
  var bar = document.querySelector('.stepbar'), barLinks = bar ? Array.prototype.slice.call(bar.querySelectorAll('a[href^="#"]')) : [];
  var targets = barLinks.map(function (a) { var id = a.getAttribute('href').slice(1); return id === 'paste' ? null : $(id); }); // "Paste" is only a link, not a section to track
  function setActive(a) {
    barLinks.forEach(function (x) { if (x === a) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
    var ul = a.closest('ul');
    if (ul && ul.scrollWidth > ul.clientWidth) ul.scrollLeft = a.offsetLeft - (ul.clientWidth - a.clientWidth) / 2;
  }
  function stepSpy() {
    if (!bar || $('results').hidden) return;
    var probe = 150, best = -1, bestTop = -Infinity;
    targets.forEach(function (t, i) {
      if (!t) return;
      var top = t.getBoundingClientRect().top;
      if (top <= probe && top > bestTop) { best = i; bestTop = top; }
    });
    if (best === -1) best = 1; // above the first tracked section: Summary
    setActive(barLinks[best]);
  }
  if (bar) bar.addEventListener('click', function (e) { var a = e.target.closest('a[href^="#"]'); if (a) setActive(a); });

  /* ---------- live proof numbers: the same tests as tests.html, run right now ---------- */
  function countUp(node, to, suffix) {
    var final = to + (suffix || '');
    if (reduce || !('requestAnimationFrame' in window)) { node.textContent = final; return; }
    var start = null, ms = 1100;
    function step(t) {
      if (start === null) start = t;
      var p = Math.min(1, (t - start) / ms);
      node.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + (p < 1 ? '' : (suffix || ''));
      if (p < 1) requestAnimationFrame(step); else node.textContent = final;
    }
    requestAnimationFrame(step);
  }
  var proofReady = false, proof = null;
  try {
    if (BR.runFakeAiTests && BR.runRequestTests) {
      var f = BR.runFakeAiTests(), r = BR.runRequestTests();
      proof = { fake: f.passed, fakeTotal: f.total, wrong: r.wrongConfirmed, n: r.results.length };
    }
  } catch (e) { proof = null; }
  function showProof() {
    if (proofReady) return; proofReady = true;
    if (!proof) { ['live-fake', 'live-wrong', 'live-n'].forEach(function (id) { $(id).textContent = 'n/a'; }); return; }
    countUp($('live-fake'), proof.fake, '/' + proof.fakeTotal);
    countUp($('live-wrong'), proof.wrong, '');
    $('live-n').textContent = String(proof.n);
  }
  var proofSec = $('proof');
  if (proofSec && 'IntersectionObserver' in window) {
    var po = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { showProof(); po.disconnect(); } }, { threshold: 0.25 });
    po.observe(proofSec);
  } else { showProof(); }

  queue();
})();
