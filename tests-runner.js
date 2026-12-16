/* Populates tests.html cleanly via DOM text nodes without inline script tags. */
(function () {
  'use strict';
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  var suite = BR.runExtendedProofTests ? BR.runExtendedProofTests() : {
    requests: BR.runRequestTests(),
    fakeAi: BR.runFakeAiTests(),
    audit: BR.runAuditRegression()
  };
  var r = suite.requests, f = suite.fakeAi, audit = suite.audit;
  var s = document.getElementById('summary');
  var langs = Object.keys(r.byLang).map(function (k) {
    return k + ': ' + r.byLang[k].ok + ' of ' + r.byLang[k].requests + ' requests fully right';
  }).join('. ');
  [
    r.requestsOk + ' of ' + r.results.length + ' requests fully right (' + r.passed + ' of ' + r.checks + ' checks). ' + langs + '.',
    audit.passed + ' of ' + audit.total + ' original audit regressions passed.',
    'Wrong Confirmed: ' + r.wrongConfirmed + '.',
    'Fake AI replies caught: ' + f.passed + ' of ' + f.total + '.'
  ].forEach(function (t) { s.appendChild(el('p', null, t)); });

  var box = document.getElementById('requests');
  r.results.forEach(function (x) {
    var d = el('details', 'req'); if (!x.ok) d.open = true;
    var sm = el('summary');
    sm.appendChild(el('span', x.ok ? 't-ok' : 't-bad', x.ok ? 'PASS' : 'FAIL'));
    sm.appendChild(el('strong', null, x.id + ' (' + x.lang + ')'));
    sm.appendChild(el('span', null, x.passed + ' of ' + x.total + ' checks'));
    d.appendChild(sm);
    d.appendChild(el('p', 'txt', x.text));
    var ul = el('ul');
    x.checks.forEach(function (c) {
      var li = el('li');
      li.appendChild(el('span', c.ok ? 't-ok' : 't-bad', c.ok ? '✓ ' : '✕ '));
      li.appendChild(document.createTextNode(c.label + (c.ok || !c.detail ? '' : ' - ' + c.detail)));
      ul.appendChild(li);
    });
    d.appendChild(ul);
    box.appendChild(d);
  });

  var tb = document.getElementById('fake');
  f.results.forEach(function (x) {
    var tr = el('tr');
    tr.appendChild(el('td', x.ok ? 't-ok' : 't-bad', x.ok ? 'PASS' : 'FAIL'));
    tr.appendChild(el('td', null, x.id + ' ' + x.name));
    tr.appendChild(el('td', null, x.what));
    tb.appendChild(tr);
  });
})();
