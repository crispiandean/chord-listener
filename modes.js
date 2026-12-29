// Gig Bag: the name, a link to the front page (gigbag/), one switch for Tuner, Harmony, Ear Trainer, Chord Detector, Chord Library, Scales, Fretboard Trainer, Metronome, Looper and Jam,
// and a shared microphone when a tool runs inside the Gig Bag front page (so the mic is asked for once).
// Each tool page has <nav data-modebar data-mode="tune|harmony|ear|chords|shapes|scales|fretboard|metronome|looper|jam"></nav> and loads this file.
(function () {
  var me = document.currentScript;
  var root = new URL('.', me ? me.src : location.href).href; // the site's root folder
  var HOME = root + 'gigbag/';
  var MODES = [
    { id: 'tune', hash: 'tuner', label: 'Tuner', page: root + 'tuner/', mic: true },
    { id: 'harmony', hash: 'harmony', label: 'Harmony', page: root + 'tuner/harmony.html', mic: true },
    { id: 'ear', hash: 'ear', label: 'Ear Trainer', page: root + 'ear/', mic: true },
    { id: 'chords', hash: 'chords', label: 'Chord Detector', page: root, mic: true },
    { id: 'shapes', hash: 'shapes', label: 'Chord Library', page: root + 'shapes/', mic: false },
    { id: 'scales', hash: 'scales', label: 'Scales', page: root + 'scales/', mic: false },
    { id: 'fretboard', hash: 'fretboard', label: 'Fretboard Trainer', page: root + 'fretboard/', mic: false }, // asks for the mic itself, only for Play the note
    { id: 'metronome', hash: 'metronome', label: 'Metronome', page: root + 'metronome/', mic: false },
    { id: 'looper', hash: 'looper', label: 'Looper', page: root + 'looper/', mic: true },
    { id: 'jam', hash: 'jam', label: 'Jam', page: root + 'jam/', mic: false }
  ];

  // Inside the front page, the tool shares its microphone (window.parent.GigBagMic).
  var parentMic = null;
  try { if (window.parent !== window && window.parent.GigBagMic) parentMic = window.parent.GigBagMic; } catch (e) { parentMic = null; }

  // width is set outright: inside a flex column (the tuner page) an auto-margin block would shrink to its text and squash the labels
  var css = '.gb-head{display:block;width:calc(100% - 24px);max-width:440px;margin:6px auto 4px;box-sizing:border-box;flex:none;align-self:center}' +
    '.gb-brand{display:block;text-align:center;font:700 22px/1.1 "Barlow Condensed",Inter,system-ui,sans-serif;letter-spacing:.04em;' +
    'color:#ff8a3d;text-decoration:none;padding:2px 0 6px}' +
    // ten tools: two rows of five on every screen, with two-word names on two lines and the text a touch smaller on narrow phones
    '.modebar{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;padding:3px;width:100%;box-sizing:border-box;border-radius:20px;' +
    'background:rgba(128,128,128,.14);border:1px solid rgba(128,128,128,.28)}' +
    '.modebar a{min-width:0;padding:2px 1px;display:flex;align-items:center;justify-content:center;text-align:center;min-height:36px;border-radius:17px;' +
    'font:600 12px/1.1 Inter,system-ui,-apple-system,sans-serif;font-size:min(12px,3.1vw);letter-spacing:-.01em;color:inherit;text-decoration:none;opacity:.85}' +
    '.modebar a[aria-current="page"]{background:#ff8a3d;color:#140a02;opacity:1}' +
    '.gb-head a:focus-visible{outline:2px solid #ff8a3d;outline-offset:2px}';

  function addCss() {
    if (!document.getElementById('modebar-css')) {
      var st = document.createElement('style'); st.id = 'modebar-css'; st.textContent = css;
      document.head.appendChild(st);
    }
  }
  // inShell: links switch tools inside the front page (#tuner); otherwise they open the front page at that tool.
  function headHTML(cur, inShell) {
    var base = inShell ? '' : HOME;
    return '<a class="gb-brand" href="' + (inShell ? '#' : HOME) + '">Gig Bag</a><div class="modebar">' + MODES.map(function (m) {
      return '<a href="' + base + '#' + m.hash + '" data-tool="' + m.hash + '"' + (m.id === cur ? ' aria-current="page"' : '') + '>' + m.label + '</a>';
    }).join('') + '</div>';
  }
  function render() {
    addCss();
    var navs = document.querySelectorAll('[data-modebar]');
    for (var i = 0; i < navs.length; i++) {
      var nav = navs[i];
      if (parentMic) { nav.style.display = 'none'; continue; } // the front page shows the switch
      nav.className = 'gb-head';
      nav.setAttribute('aria-label', 'Gig Bag tools');
      nav.innerHTML = headHTML(nav.getAttribute('data-mode'), false);
    }
  }

  // A microphone stream: the front page's shared one when inside it, otherwise this page's own.
  var CONSTRAINTS = { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } };
  function getStream() {
    if (parentMic) {
      return parentMic.get().then(function (s) { return { stream: s, shared: true }; });
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('nomic'));
    return navigator.mediaDevices.getUserMedia(CONSTRAINTS).then(function (s) { return { stream: s, shared: false }; });
  }

  // Inside the front page, any tap in a tool wakes the shared audio (phones only start it from a tap).
  if (parentMic && parentMic.wake) {
    var wake = function () { try { if (!parentMic.running || !parentMic.running()) parentMic.wake(); } catch (e) {} };
    document.addEventListener('pointerdown', wake, true);
    document.addEventListener('touchend', wake, true);
  }

  window.GigBag = { root: root, HOME: HOME, MODES: MODES, CONSTRAINTS: CONSTRAINTS, parentMic: parentMic,
    embedded: !!parentMic, getStream: getStream, headHTML: headHTML, addCss: addCss };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
})();
