// One switch for Cris's music tools: Tune, Harmony and Chords.
// Each page has <nav data-modebar data-mode="tune|harmony|chords"></nav> and loads this file.
(function () {
  var me = document.currentScript;
  var root = new URL('.', me ? me.src : location.href).href; // the site's root folder
  var MODES = [
    { id: 'tune', label: 'Tune', href: root + 'tuner/' },
    { id: 'harmony', label: 'Harmony', href: root + 'tuner/harmony.html' },
    { id: 'chords', label: 'Chords', href: root }
  ];
  // width is set outright: inside a flex column (the tuner page) an auto-margin bar would shrink to its text and squash the labels
  var css = '.modebar{display:flex;gap:4px;padding:4px;margin:6px auto 4px;width:calc(100% - 24px);max-width:420px;box-sizing:border-box;flex:none;align-self:center;border-radius:999px;' +
    'background:rgba(128,128,128,.14);border:1px solid rgba(128,128,128,.28)}' +
    '.modebar a{flex:1 1 0;min-width:0;padding:0 10px;white-space:nowrap;display:flex;align-items:center;justify-content:center;min-height:40px;border-radius:999px;' +
    'font:600 15px/1 Inter,system-ui,-apple-system,sans-serif;color:inherit;text-decoration:none;opacity:.8}' +
    '.modebar a[aria-current="page"]{background:#ff8a3d;color:#140a02;opacity:1}' +
    '.modebar a:focus-visible{outline:2px solid #ff8a3d;outline-offset:2px}';
  function render() {
    if (!document.getElementById('modebar-css')) {
      var st = document.createElement('style'); st.id = 'modebar-css'; st.textContent = css;
      document.head.appendChild(st);
    }
    var navs = document.querySelectorAll('[data-modebar]');
    for (var i = 0; i < navs.length; i++) {
      var nav = navs[i], cur = nav.getAttribute('data-mode');
      nav.className = 'modebar';
      nav.setAttribute('aria-label', 'Switch tool');
      nav.innerHTML = MODES.map(function (m) {
        return '<a href="' + m.href + '"' + (m.id === cur ? ' aria-current="page"' : '') + '>' + m.label + '</a>';
      }).join('');
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
})();
