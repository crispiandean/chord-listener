// Gig Bag: the name, a link to the front page (gigbag/), and one switch for Tuner, Harmony, Chords and Metronome.
// Each page has <nav data-modebar data-mode="tune|harmony|chords"></nav> and loads this file.
(function () {
  var me = document.currentScript;
  var root = new URL('.', me ? me.src : location.href).href; // the site's root folder
  var HOME = root + 'gigbag/';
  var MODES = [
    { id: 'tune', label: 'Tuner', href: root + 'tuner/' },
    { id: 'harmony', label: 'Harmony', href: root + 'tuner/harmony.html' },
    { id: 'chords', label: 'Chords', href: root },
    { id: 'metronome', label: 'Metronome', href: root + 'metronome/' }
  ];
  // width is set outright: inside a flex column (the tuner page) an auto-margin block would shrink to its text and squash the labels
  var css = '.gb-head{display:block;width:calc(100% - 24px);max-width:420px;margin:6px auto 4px;box-sizing:border-box;flex:none;align-self:center}' +
    '.gb-brand{display:block;text-align:center;font:700 22px/1.1 "Barlow Condensed",Inter,system-ui,sans-serif;letter-spacing:.04em;' +
    'color:#ff8a3d;text-decoration:none;padding:2px 0 6px}' +
    '.modebar{display:flex;gap:4px;padding:4px;width:100%;box-sizing:border-box;border-radius:999px;' +
    'background:rgba(128,128,128,.14);border:1px solid rgba(128,128,128,.28)}' +
    '.modebar a{flex:1 1 0;min-width:0;padding:0 10px;white-space:nowrap;display:flex;align-items:center;justify-content:center;min-height:40px;border-radius:999px;' +
    'font:600 15px/1 Inter,system-ui,-apple-system,sans-serif;color:inherit;text-decoration:none;opacity:.8}' +
    '.modebar a[aria-current="page"]{background:#ff8a3d;color:#140a02;opacity:1}' +
    '.gb-head a:focus-visible{outline:2px solid #ff8a3d;outline-offset:2px}' +
    '@media (max-width:440px){.modebar a{padding:0 4px;font-size:13.5px}}';
  function render() {
    if (!document.getElementById('modebar-css')) {
      var st = document.createElement('style'); st.id = 'modebar-css'; st.textContent = css;
      document.head.appendChild(st);
    }
    var navs = document.querySelectorAll('[data-modebar]');
    for (var i = 0; i < navs.length; i++) {
      var nav = navs[i], cur = nav.getAttribute('data-mode');
      nav.className = 'gb-head';
      nav.setAttribute('aria-label', 'Gig Bag tools');
      nav.innerHTML = '<a class="gb-brand" href="' + HOME + '">Gig Bag</a><div class="modebar">' + MODES.map(function (m) {
        return '<a href="' + m.href + '"' + (m.id === cur ? ' aria-current="page"' : '') + '>' + m.label + '</a>';
      }).join('') + '</div>';
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
})();
