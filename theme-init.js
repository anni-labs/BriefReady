/* Early non-inline theme & direct-workspace bootstrap so strict CSP requires zero inline scripts. */
(function () {
  var d = document.documentElement;
  d.classList.add('js');
  if ((location.hash || '').indexOf('#/workspace') === 0) d.classList.add('ws-direct');
  try {
    var t = localStorage.getItem('briefready.theme');
    if (t === 'light' || t === 'dark') {
      d.setAttribute('data-theme', t);
      var m = document.querySelector('meta[name="color-scheme"]');
      if (m) m.setAttribute('content', t === 'light' ? 'light dark' : 'dark light');
    }
  } catch (e) {}
})();
