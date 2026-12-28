// Live Sound Helper: screen and microphone.
(function () {
  'use strict';
  const { ZONES, fmtHz, Detector } = window.LSA;
  const { DESKS } = window.LSD;

  const $ = id => document.getElementById(id);
  const store = {
    get(k, d) { try { const v = localStorage.getItem('lsh.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('lsh.' + k, JSON.stringify(v)); } catch (e) {} },
  };

  let deskId = store.get('desk', 'qu16');
  let limit = store.get('limit', 98);
  let cal = store.get('cal', 120);
  let weighting = store.get('weighting', 'A');
  let ctx = null, stream = null, analyser = null, buf = null, raf = null, wakeLock = null;
  let detector = null, running = false;
  let snoozeUntil = 0;
  let shownTip = null, shownSince = 0;
  let maxLevel = -Infinity;
  let peakHold = null; // per-band peak hold for the spectrum

  function desk() { return DESKS.find(d => d.id === deskId) || DESKS[0]; }

  // ---------- Desk picker and quick reference ----------
  function buildDeskPicker() {
    const sel = $('desk');
    sel.innerHTML = '';
    DESKS.forEach(d => {
      const o = document.createElement('option');
      o.value = d.id; o.textContent = d.name;
      sel.appendChild(o);
    });
    sel.value = desk().id;
    sel.onchange = () => { deskId = sel.value; store.set('desk', deskId); buildReference(); buildPresets(); shownTip = null; };
  }

  function buildReference() {
    const d = desk();
    $('refTitle').textContent = d.short + ' quick reference';
    const q = ($('refSearch').value || '').toLowerCase();
    const list = $('refList');
    list.innerHTML = '';
    d.reference.filter(r => !q || (r.title + ' ' + r.text).toLowerCase().includes(q)).forEach(r => {
      const el = document.createElement('details');
      const s = document.createElement('summary'); s.textContent = r.title;
      const p = document.createElement('p'); p.textContent = r.text;
      el.appendChild(s); el.appendChild(p); list.appendChild(el);
    });
    if (d.beta) { const b = document.createElement('p'); b.className = 'small'; b.textContent = d.beta; list.prepend(b); }
    const src = $('refSources');
    src.innerHTML = 'From: ';
    d.sources.forEach((s, i) => {
      const a = document.createElement('a'); a.href = s.url; a.textContent = s.name; a.target = '_blank'; a.rel = 'noopener';
      src.appendChild(a); if (i < d.sources.length - 1) src.appendChild(document.createTextNode(' · '));
    });
  }

  // ---------- Starting points ----------
  const { SOURCES, LINEUPS, DRUMS, DRUM_KEYS } = window.LSP;
  let picked = store.get('picked', ['malevox', 'acoustic']);
  function bandFor(f) { return desk().eqBands.find(b => f < b[0])[1]; }
  function shapeWord(sh) { return { bell: 'medium width', narrow: 'narrow', wide: 'wide', shelf: 'shelf' }[sh] || sh; }
  function buildPresets() {
    const lu = $('lineups'); lu.innerHTML = '';
    LINEUPS.forEach(l => {
      const b = document.createElement('button'); b.className = 'chip'; b.textContent = l.name;
      b.onclick = () => { picked = Array.from(new Set(l.ch.map(c => c[1]))); store.set('picked', picked); buildPresets(); };
      lu.appendChild(b);
    });
    const dr = $('drums'); dr.innerHTML = '';
    DRUMS.forEach(set => {
      const b = document.createElement('button'); b.className = 'chip'; b.textContent = set.name;
      b.onclick = () => { picked = picked.filter(k => !DRUM_KEYS.includes(k)).concat(set.keys); store.set('picked', picked); buildPresets(); };
      dr.appendChild(b);
    });
    const sc = $('sources'); sc.innerHTML = '';
    Object.entries(SOURCES).forEach(([k, src]) => {
      const b = document.createElement('button'); b.className = 'chip' + (picked.includes(k) ? ' on' : ''); b.textContent = src.name;
      b.onclick = () => { picked = picked.includes(k) ? picked.filter(x => x !== k) : picked.concat([k]); store.set('picked', picked); buildPresets(); };
      sc.appendChild(b);
    });
    const d = desk(); const out = $('presetCards'); out.innerHTML = '';
    Object.keys(SOURCES).filter(k => picked.includes(k)).forEach(k => {
      const src = SOURCES[k];
      const card = document.createElement('div'); card.className = 'card pcard';
      const rows = [];
      rows.push(['HPF', 'about ' + fmtHz(src.hpf) + ' Hz. ' + d.where.hpf + '.']);
      if (src.eq.length) rows.push(['PEQ', src.eq.map(([f, g, sh]) => (g > 0 ? '+' : '') + g + ' dB at ' + fmtHz(f) + ' (' + bandFor(f) + ', ' + shapeWord(sh) + ')').join('; ') + '.']);
      else rows.push(['PEQ', 'flat.']);
      if (src.comp.ratio && src.comp.ratio !== 'off') rows.push(['Comp', [src.comp.ratio, src.comp.attack && 'attack ' + src.comp.attack, src.comp.release && 'release ' + src.comp.release, src.comp.gr && 'aim for ' + src.comp.gr + ' gain reduction'].filter(Boolean).join(', ') + '. ' + d.where.comp + '.']);
      else rows.push(['Comp', 'off.']);
      if (src.gate) rows.push(['Gate', src.gate + ' ' + d.where.gate + '.']);
      if (src.note) rows.push(['Tip', src.note]);
      const h = document.createElement('h3'); h.textContent = src.name; card.appendChild(h);
      rows.forEach(([lab, txt]) => { const r = document.createElement('div'); r.className = 'row'; const b = document.createElement('b'); b.textContent = lab + ': '; r.appendChild(b); r.appendChild(document.createTextNode(txt)); card.appendChild(r); });
      out.appendChild(card);
    });
    if (!picked.length) out.innerHTML = '<div class="card small">Tick a source or pick a line-up above.</div>';
  }

  // ---------- Venue notes ----------
  let venues = store.get('venues', []);
  let editing = null; // id of venue being edited
  function deskName(id) { const d = DESKS.find(x => x.id === id); return d ? d.short : (id || 'Other'); }
  function buildVenueDeskPicker() {
    const sel = $('vDesk'); sel.innerHTML = '';
    DESKS.concat([{ id: 'other', name: 'Other desk' }]).forEach(d => {
      const o = document.createElement('option'); o.value = d.id; o.textContent = d.name; sel.appendChild(o);
    });
    sel.value = deskId;
  }
  function clearVenueForm() { editing = null; $('vName').value = ''; $('vNotes').value = ''; $('vDesk').value = deskId; $('vMsg').textContent = ''; }
  function renderVenues() {
    const list = $('vList'); list.innerHTML = '';
    if (!venues.length) { list.innerHTML = '<p class="small">No venues yet.</p>'; return; }
    venues.slice().sort((a, b) => a.name.localeCompare(b.name)).forEach(v => {
      const row = document.createElement('div'); row.className = 'vrow';
      const main = document.createElement('div'); main.className = 'vmain';
      const t = document.createElement('div'); t.className = 'vt'; t.textContent = v.name;
      const sub = document.createElement('div'); sub.className = 'vs';
      sub.textContent = deskName(v.desk) + ' · updated ' + new Date(v.updated).toLocaleDateString();
      main.appendChild(t); main.appendChild(sub);
      main.onclick = () => {
        editing = v.id; $('vName').value = v.name; $('vDesk').value = v.desk; $('vNotes').value = v.notes;
        $('vMsg').textContent = 'Editing ' + v.name + '.';
        if (DESKS.some(d => d.id === v.desk)) { deskId = v.desk; store.set('desk', deskId); $('desk').value = deskId; buildReference(); buildPresets(); }
        window.scrollTo(0, 0);
      };
      const del = document.createElement('button'); del.className = 'mini'; del.textContent = 'Delete';
      del.onclick = () => {
        if (del.dataset.armed) { venues = venues.filter(x => x.id !== v.id); store.set('venues', venues); if (editing === v.id) clearVenueForm(); renderVenues(); }
        else { del.dataset.armed = '1'; del.textContent = 'Tap to delete'; setTimeout(() => { delete del.dataset.armed; del.textContent = 'Delete'; }, 3000); }
      };
      row.appendChild(main); row.appendChild(del); list.appendChild(row);
    });
  }
  function saveVenue() {
    const name = $('vName').value.trim();
    if (!name) { $('vMsg').textContent = 'Give the venue a name first.'; return; }
    const rec = { id: editing || String(Date.now()), name, desk: $('vDesk').value, notes: $('vNotes').value, updated: Date.now() };
    venues = venues.filter(x => x.id !== rec.id).concat([rec]);
    store.set('venues', venues);
    editing = rec.id;
    $('vMsg').textContent = 'Saved ' + name + '.';
    renderVenues();
  }
  async function copyVenues() {
    const text = venues.map(v => v.name + ' (' + deskName(v.desk) + ')\n' + v.notes).join('\n\n----\n\n');
    try { await navigator.clipboard.writeText(text || 'No venues yet.'); $('vMsg').textContent = 'Copied all venue notes.'; }
    catch (e) { $('vNotes').value = text; $('vMsg').textContent = 'Copy blocked. All notes are in the box above: select and copy them.'; editing = null; }
  }

  // ---------- Balance strip ----------
  function buildStrip() {
    const strip = $('strip');
    strip.innerHTML = '';
    ZONES.forEach(z => {
      const col = document.createElement('div'); col.className = 'zone'; col.id = 'z-' + z.key;
      col.innerHTML = '<div class="track"><div class="mid"></div><div class="bar"></div></div><div class="zl">' + z.label + '</div>';
      strip.appendChild(col);
    });
  }

  function drawStrip(excess, problemKeys) {
    ZONES.forEach(z => {
      const v = Math.max(-12, Math.min(12, excess[z.key] || 0));
      const col = $('z-' + z.key); const bar = col.querySelector('.bar');
      const h = Math.abs(v) / 12 * 50;
      bar.style.height = h + '%';
      bar.style.bottom = v >= 0 ? '50%' : (50 - h) + '%';
      const map = { boom: 'boom', mud: 'mud', boxy: 'boxy', harsh: 'harsh', vocal: 'mids', dull: 'air' };
      const lit = problemKeys.some(k => map[k] === z.key);
      col.classList.toggle('lit', lit);
    });
  }

  // ---------- Tips ----------
  function tipText(p) {
    const t = desk().tips[p.key] || '';
    return t
      .replace('{f}', p.freq ? fmtHz(p.freq) : (p.band ? fmtHz(p.band) : ''))
      .replace('{band}', p.band ? fmtHz(p.band) : '')
      .replace('{db}', p.level ? Math.round(p.level) : '')
      .replace('{limit}', limit);
  }
  const TITLES = { boom: 'Boom', mud: 'Mud', boxy: 'Boxy', harsh: 'Harsh', vocal: 'Buried vocal', dull: 'Dull', feedback: 'Feedback', loud: 'Too loud' };

  function showTip(snap, t) {
    const now = performance.now();
    const snoozed = now < snoozeUntil;
    // Feedback and too-loud always show; tone tips can be snoozed.
    const list = snap.problems.filter(p => !snoozed || p.key === 'feedback' || p.key === 'loud');
    let top = list[0] || null;
    // Hold a tip at least 6 s so it doesn't flicker, unless feedback jumps in.
    if (shownTip && now - shownSince < 6000 && !(top && top.key === 'feedback' && shownTip.key !== 'feedback')) {
      const still = list.find(p => p.key === shownTip.key);
      top = still || shownTip;
    }
    if (!top || !shownTip || top.key !== shownTip.key) shownSince = now;
    shownTip = top;
    const box = $('tip');
    if (top) {
      box.className = 'tip ' + (top.key === 'feedback' || top.key === 'loud' ? 'urgent' : 'warn');
      $('tipTitle').textContent = TITLES[top.key];
      $('tipText').textContent = tipText(top);
    } else {
      box.className = 'tip ok';
      $('tipTitle').textContent = snoozed ? 'Tips snoozed' : (snap.playing ? 'Sounding balanced' : 'Listening');
      $('tipText').textContent = snoozed
        ? 'Feedback and loudness warnings still show.'
        : (snap.playing ? 'Nothing stands out from here. Walk the room before you trust it.' : 'Waiting for the band. Tone tips start once it is loud enough.');
    }
    drawStrip(snap.excess, list.map(p => p.key));
  }

  function showLevel(level) {
    $('db').textContent = isFinite(level) ? Math.round(level) : '--';
    const pct = Math.max(0, Math.min(100, (level - 60) / (limit + 10 - 60) * 100));
    const bar = $('levelBar');
    bar.style.width = pct + '%';
    bar.className = 'levelbar ' + (level > limit ? 'red' : level > limit - 3 ? 'amber' : 'green');
    $('limitMark').style.left = ((limit - 60) / (limit + 10 - 60) * 100) + '%';
  }

  // ---------- Spectrum (RTA) ----------
  function drawSpectrum(bands, problems) {
    const cv = $('spec');
    const dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const { GEQ_BANDS } = window.LSA;
    const n = GEQ_BANDS.length, labH = 16, top = 4, h = H - labH - top;
    // Scale: loudest band at the top, 48 dB range shown (an auto-gain view, like a desk RTA).
    let mx = -Infinity; for (let i = 0; i < n; i++) mx = Math.max(mx, bands[i]);
    const ceil = Math.ceil((mx + 3) / 6) * 6, range = 48;
    if (!peakHold) peakHold = Array.from(bands);
    const bw = W / n;
    // Shade problem areas: amber for tone problems, red line for a ringing note.
    const zoneOf = { boom: 'boom', mud: 'mud', boxy: 'boxy', harsh: 'harsh', vocal: 'mids', dull: 'air' };
    const xOf = f => { const k = Math.log2(f / GEQ_BANDS[0]) * 3; return (k + 0.5) * bw; };
    (problems || []).forEach(p => {
      if (p.key === 'feedback') return;
      const z = ZONES.find(q => q.key === zoneOf[p.key]); if (!z) return;
      const x0 = xOf(z.lo) - bw / 2, x1 = xOf(z.hi) + bw / 2;
      g.fillStyle = 'rgba(245,166,35,0.18)'; g.fillRect(x0, top, x1 - x0, h);
      g.fillStyle = '#f5a623'; g.font = 'bold 11px -apple-system, system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText(z.label.toUpperCase(), (x0 + x1) / 2, top + 12);
    });
    const fb = (problems || []).find(p => p.key === 'feedback');
    if (fb) {
      const x = xOf(fb.freq);
      g.fillStyle = 'rgba(255,77,79,0.25)'; g.fillRect(x - bw / 2, top, bw, h);
      g.fillStyle = '#ff4d4f'; g.fillRect(x - 1.5, top, 3, h);
      g.font = 'bold 11px -apple-system, system-ui, sans-serif'; g.textAlign = x > W - 60 ? 'right' : 'left';
      g.fillText('RING ' + fmtHz(fb.freq), x + (x > W - 60 ? -5 : 5), top + 12);
    }
    g.strokeStyle = '#232a33'; g.lineWidth = 1;
    for (let d = 0; d <= range; d += 12) { const y = top + d / range * h; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    let pkI = 0;
    for (let i = 0; i < n; i++) {
      peakHold[i] = Math.max(bands[i], peakHold[i] - 0.4);
      if (bands[i] > bands[pkI]) pkI = i;
      const frac = Math.max(0, Math.min(1, 1 - (ceil - bands[i]) / range));
      const bh = frac * h;
      const f = GEQ_BANDS[i];
      g.fillStyle = f < 160 ? '#5b7cfa' : f < 630 ? '#4fb6c8' : f < 2500 ? '#5fd38d' : f < 6300 ? '#f5c44f' : '#f0884f';
      g.fillRect(i * bw + 1, top + h - bh, bw - 2, bh);
      const pf = Math.max(0, Math.min(1, 1 - (ceil - peakHold[i]) / range));
      g.fillStyle = '#e8edf3'; g.fillRect(i * bw + 1, top + h - pf * h - 1, bw - 2, 2);
    }
    g.fillStyle = '#9aa4b2'; g.font = '10px -apple-system, system-ui, sans-serif'; g.textAlign = 'center';
    [[63, '63'], [125, '125'], [250, '250'], [500, '500'], [1000, '1k'], [2000, '2k'], [4000, '4k'], [8000, '8k'], [16000, '16k']].forEach(([f, l]) => {
      const i = GEQ_BANDS.indexOf(f); if (i >= 0) g.fillText(l, i * bw + bw / 2, H - 4);
    });
    $('specPeak').textContent = 'Loudest band: ' + fmtHz(GEQ_BANDS[pkI]) + ' Hz';
  }

  // ---------- Audio ----------
  // iPhones only start audio from a tap, so the AudioContext is made and woken straight away in the tap,
  // before anything waits. Made after a wait (as in the first version), it can stay asleep and hear nothing.
  let tdBuf = null, startedAt = 0, gotSignal = false, silentWarned = false;
  function wakeCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ctx || ctx.state === 'closed') ctx = new AC();
    let p = Promise.resolve();
    if (ctx.state !== 'running') { try { p = ctx.resume() || p; } catch (e) {} }
    return p.catch(() => {});
  }
  function setStatus(msg) { $('status').textContent = msg; }

  async function start() {
    const wake = wakeCtx(); // in the tap, before waiting for the mic
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nomic');
      setStatus('Asking for the microphone…');
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
      } catch (e) {
        // Some phones refuse the processing switches: try a plain request.
        if (e && (e.name === 'OverconstrainedError' || e.name === 'TypeError')) stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        else throw e;
      }
      await wake;
      if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) {} }
      const src = ctx.createMediaStreamSource(stream);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 8192;
      analyser.smoothingTimeConstant = 0.5;
      analyser.minDecibels = -120; analyser.maxDecibels = 0;
      src.connect(analyser);
      // Keep the audio graph running on Safari: a silent path to the speaker.
      const mute = ctx.createGain(); mute.gain.value = 0;
      analyser.connect(mute); mute.connect(ctx.destination);
      buf = new Float32Array(analyser.frequencyBinCount);
      tdBuf = new Float32Array(analyser.fftSize);
      detector = new Detector({ limit, calOffset: cal, weighting });
      running = true; startedAt = performance.now(); gotSignal = false; silentWarned = false;
      $('startBtn').textContent = 'Pause';
      setStatus('Audio ' + ctx.state + ' · ' + Math.round(ctx.sampleRate / 100) / 10 + ' kHz · waiting for sound');
      requestWake();
      loop();
    } catch (e) {
      const name = e && e.name;
      let msg;
      if (e && e.message === 'nomic') msg = 'This browser can\'t use the microphone. Open the page in Safari.';
      else if (name === 'NotAllowedError' || name === 'SecurityError') msg = 'Microphone blocked. On iPhone: Settings > Safari > Microphone > Allow (or Ask), or tap "aA" in the address bar > Website Settings > Microphone. Then tap Start again.';
      else if (name === 'NotFoundError') msg = 'No microphone found.';
      else msg = 'Microphone not available (' + (name || '') + ' ' + (e && e.message ? e.message : e) + '). Tap Start again.';
      setStatus(msg);
      stop();
    }
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
    // Keep the AudioContext for the next tap; just let it sleep.
    if (ctx && ctx.state === 'running') { try { ctx.suspend(); } catch (e) {} }
    if (wakeLock) wakeLock.release().catch(() => {});
    wakeLock = null;
    $('startBtn').textContent = 'Start listening';
  }

  // Raw input level (peak of the waveform) so you can see the mic is alive.
  function checkSignal() {
    analyser.getFloatTimeDomainData(tdBuf);
    let pk = 0; for (let i = 0; i < tdBuf.length; i++) { const a = Math.abs(tdBuf[i]); if (a > pk) pk = a; }
    const db = pk > 0 ? 20 * Math.log10(pk) : -Infinity;
    if (pk > 1e-5) {
      if (!gotSignal) { gotSignal = true; }
      setStatus('Mic OK · audio ' + ctx.state + ' · input peak ' + (isFinite(db) ? Math.round(db) : '--') + ' dBFS');
    } else if (performance.now() - startedAt > 2000 && !silentWarned) {
      silentWarned = true;
      setStatus('No sound from the mic (audio ' + ctx.state + '). Tap Pause, then Start again. If it stays silent: make sure this is open in Safari itself, and check Settings > Safari > Microphone.');
      if (ctx.state !== 'running') { try { ctx.resume(); } catch (e) {} }
    }
    return pk > 1e-5;
  }

  let lastT = 0;
  function loop() {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    const t = performance.now() / 1000;
    if (t - lastT < 0.1) return; // 10 times a second is plenty
    lastT = t;
    if (!checkSignal() && !gotSignal) return;
    analyser.getFloatFrequencyData(buf);
    detector.limit = limit; detector.calOffset = cal; detector.weighting = weighting;
    const snap = detector.update(buf, ctx.sampleRate, analyser.fftSize, t);
    showLevel(snap.level);
    if (isFinite(snap.levelNow) && snap.levelNow > maxLevel) { maxLevel = snap.levelNow; $('dbMax').textContent = Math.round(maxLevel); }
    drawSpectrum(snap.rawBands, snap.problems);
    showTip(snap, t);
  }

  async function requestWake() {
    try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => {
    if (running && document.visibilityState === 'visible') { requestWake(); if (ctx && ctx.state !== 'running') { try { ctx.resume(); } catch (e) {} } }
  });

  // ---------- Controls ----------
  function setLimit(v) { limit = v; store.set('limit', v); $('limitVal').textContent = v + ' dB'; $('limitShow').textContent = v + ' dB (change in Settings)'; }
  function setWeighting(w) {
    if (w !== weighting && isFinite(maxLevel)) { maxLevel = -Infinity; $('dbMax').textContent = '--'; }
    weighting = w; store.set('weighting', w);
    $('unit').textContent = 'dB(' + w + ')';
    document.querySelectorAll('.wbtn').forEach(b => b.classList.toggle('on', b.dataset.w === w));
  }
  function setCal(v) { cal = v; store.set('cal', v); $('calVal').textContent = (v - 120 >= 0 ? '+' : '') + (v - 120) + ' dB'; }

  function init() {
    buildDeskPicker();
    buildReference();
    buildStrip();
    setLimit(limit); setCal(cal); setWeighting(weighting);
    document.querySelectorAll('.wbtn').forEach(b => b.onclick = () => setWeighting(b.dataset.w));
    showLevel(NaN);
    $('startBtn').onclick = () => (running ? stop() : start());
    $('snoozeBtn').onclick = () => {
      if (performance.now() < snoozeUntil) { snoozeUntil = 0; $('snoozeBtn').textContent = 'Snooze tips 2 min'; return; }
      snoozeUntil = performance.now() + 120000; $('snoozeBtn').textContent = 'Unsnooze';
      setTimeout(() => { if (performance.now() >= snoozeUntil) $('snoozeBtn').textContent = 'Snooze tips 2 min'; }, 120500);
    };
    $('limitDown').onclick = () => setLimit(Math.max(80, limit - 1));
    $('limitUp').onclick = () => setLimit(Math.min(115, limit + 1));
    $('calDown').onclick = () => setCal(cal - 1);
    $('calUp').onclick = () => setCal(cal + 1);
    $('refSearch').oninput = buildReference;
    buildVenueDeskPicker(); renderVenues(); buildPresets();
    $('vSave').onclick = saveVenue; $('vNew').onclick = clearVenueForm; $('vCopy').onclick = copyVenues;
    $('maxReset').onclick = () => { maxLevel = -Infinity; $('dbMax').textContent = '--'; };
    document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
      document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
      document.querySelectorAll('.page').forEach(p => p.hidden = p.id !== b.dataset.tab);
    });
    const ua = navigator.userAgent || '';
    const inApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|LinkedInApp|Snapchat|TikTok|GSA\/|wv\)/i.test(ua);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      $('status').textContent = 'This browser can\'t use the microphone here. Open the page in Safari (Share > Open in Safari, or copy the link into Safari).';
    } else if (inApp) {
      $('status').textContent = 'This looks like a browser inside another app, which may block the mic. Open the page in Safari itself.';
    }
  }
  init();
})();
