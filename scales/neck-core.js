// Gig Bag neck: scales, arpeggios, positions and the neck drawing, shared by Scales (scales/) and Fretboard Trainer (fretboard/).
// Everything above the "drawing" line is plain sums, so a script can check every position.
(function (root) {
  const mod = (n, m) => ((n % m) + m) % m;
  // Same spelling as Chord Library: sharps, except Bb and Eb.
  const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
  const pcName = pc => NAMES[mod(pc, 12)];
  const DEG = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];

  // open strings, low string first
  const INST = {
    guitar: { label: 'Guitar', open: [40, 45, 50, 55, 59, 64], names: ['low E', 'A', 'D', 'G', 'B', 'high E'] },
    bass: { label: 'Bass', open: [28, 33, 38, 43], names: ['E', 'A', 'D', 'G'] }
  };

  // iv: semitones from the root. per: notes per string for the position shapes.
  // blues is the minor pentatonic box with the blue note added. Arpeggios use a five-fret window.
  const SCALES = [
    { id: 'minpent', label: 'Minor pentatonic', iv: [0, 3, 5, 7, 10], per: 2 },
    { id: 'majpent', label: 'Major pentatonic', iv: [0, 2, 4, 7, 9], per: 2 },
    { id: 'blues', label: 'Blues', iv: [0, 3, 5, 6, 7, 10], base: [0, 3, 5, 7, 10], per: 2 },
    { id: 'major', label: 'Major', iv: [0, 2, 4, 5, 7, 9, 11], per: 3 },
    { id: 'minor', label: 'Minor', iv: [0, 2, 3, 5, 7, 8, 10], per: 3 },
    { id: 'harmmin', label: 'Harmonic minor', iv: [0, 2, 3, 5, 7, 8, 11], per: 3 },
    { id: 'dorian', label: 'Dorian', iv: [0, 2, 3, 5, 7, 9, 10], per: 3 },
    { id: 'phrygian', label: 'Phrygian', iv: [0, 1, 3, 5, 7, 8, 10], per: 3 },
    { id: 'lydian', label: 'Lydian', iv: [0, 2, 4, 6, 7, 9, 11], per: 3 },
    { id: 'mixolydian', label: 'Mixolydian', iv: [0, 2, 4, 5, 7, 9, 10], per: 3 },
    { id: 'locrian', label: 'Locrian', iv: [0, 1, 3, 5, 6, 8, 10], per: 3 }
  ];
  // chord: the Chord Library type the arpeggio belongs to
  const ARPS = [
    { id: 'a-maj', label: 'Major', iv: [0, 4, 7], chord: '' },
    { id: 'a-min', label: 'Minor', iv: [0, 3, 7], chord: 'm' },
    { id: 'a-7', label: '7', iv: [0, 4, 7, 10], chord: '7' },
    { id: 'a-m7', label: 'm7', iv: [0, 3, 7, 10], chord: 'm7' },
    { id: 'a-maj7', label: 'maj7', iv: [0, 4, 7, 11], chord: 'maj7' },
    { id: 'a-m7b5', label: 'm7♭5', iv: [0, 3, 6, 10], chord: 'm7b5' },
    { id: 'a-dim7', label: 'dim7', iv: [0, 3, 6, 9], chord: 'dim7' }
  ];
  const byId = id => SCALES.concat(ARPS).find(x => x.id === id);
  const fullName = (rootPc, t) => t.chord !== undefined ? `${pcName(rootPc)}${t.chord.replace('b5', '♭5')} arpeggio` : `${pcName(rootPc)} ${t.label.toLowerCase()}`;
  // ♭5 in blues and dim shapes, but ♯4 in Lydian
  const degree = (iv, t) => (iv === 6 && t && t.id === 'lydian' ? '♯4' : iv === 9 && t && t.id === 'a-dim7' ? '♭♭7' : DEG[iv]);

  const spot = (open, s, f) => ({ s, f, m: open[s] + f });

  // every place on the neck
  function allNotes(open, rootPc, iv, maxFret) {
    const out = [];
    open.forEach((o, s) => { for (let f = 0; f <= maxFret; f++) if (iv.includes(mod(o + f - rootPc, 12))) out.push(spot(open, s, f)); });
    return out;
  }

  // Position shapes. Number 1 starts on the root on the low string, number 2 on the next note, and so on.
  // Each runs up through every note in order, with none missed and none doubled.
  function positions(open, rootPc, t) {
    const start = t.base || t.iv;
    return start.map((d, k) => {
      const f0 = mod(rootPc + d - open[0], 12);
      let notes = [];
      if (t.per) {
        let m = open[0] + f0;
        open.forEach((o, s) => {
          for (let n = 0; n < t.per; n++) {
            while (!start.includes(mod(m - rootPc, 12))) m++;
            notes.push({ s, f: m - o, m }); m++;
          }
        });
        if (t.base) addMissing(open, rootPc, t.iv, notes);
      } else {
        const lo = Math.max(0, f0 - 1);
        open.forEach((o, s) => {
          for (let f = lo; f <= lo + 4; f++) {
            if (!t.iv.includes(mod(o + f - rootPc, 12))) continue;
            notes = notes.filter(n => n.m !== o + f); // the G and B strings can share a note: keep the one on the higher string
            notes.push(spot(open, s, f));
          }
        });
      }
      if (Math.min(...notes.map(n => n.f)) < 0) notes.forEach(n => { n.f += 12; n.m += 12; });
      notes.sort((a, b) => a.m - b.m);
      const fr = notes.map(n => n.f);
      return { n: k + 1, notes, lo: Math.min(...fr), hi: Math.max(...fr) };
    });
  }
  // puts any scale note the box skips (the blue note) on the string where it sits closest to the box
  function addMissing(open, rootPc, iv, notes) {
    const ms = notes.map(n => n.m), fr = notes.map(n => n.f);
    const mid = (Math.min(...fr) + Math.max(...fr)) / 2;
    for (let m = Math.min(...ms); m < Math.max(...ms); m++) {
      if (ms.includes(m) || !iv.includes(mod(m - rootPc, 12))) continue;
      const best = open.map((o, s) => ({ s, f: m - o, m })).filter(x => x.f >= 0).sort((a, b) => Math.abs(a.f - mid) - Math.abs(b.f - mid))[0];
      notes.push(best);
    }
  }

  // Practice order: lowest root, up to the top, down to the bottom, back up to just below that root.
  function route(notes, rootPc) {
    const r = Math.max(0, notes.findIndex(n => mod(n.m - rootPc, 12) === 0));
    const top = notes.length - 1, out = [];
    for (let i = r; i <= top; i++) out.push(i);
    for (let i = top - 1; i >= 0; i--) out.push(i);
    for (let i = 1; i < r; i++) out.push(i);
    if (r === 0) out.pop(); // the loop starts on this root again
    return out;
  }

  // ---------- drawing ----------
  // o: {open, frets, dots:[{s,f,text,cls}], strings:[...lit], label, taps}
  // The low string is at the bottom, like tab. Dots carry data-s and data-f.
  const CW = 48, RH = 37, L = 34, T = 2;
  const cx = f => (f === 0 ? L + 17 : L + 34 + (f - 0.5) * CW);
  function width(frets) { return L + 34 + frets * CW + 10; }
  // o.bands (optional): [{lo, hi, text, colour, row, n}] coloured bars above the neck, such as the CAGED shapes
  const BH = 24;
  function neckSVG(o) {
    const rows = o.bands && o.bands.length ? Math.max(...o.bands.map(b => b.row || 0)) + 1 : 0, T2 = T + rows * BH + (rows ? 6 : 0);
    const n = o.open.length, W = width(o.frets), H = T2 + n * RH + 26;
    const y = s => T2 + (n - 1 - s) * RH + RH / 2, nut = L + 34;
    const top = y(n - 1), bot = y(0);
    let g = `<svg class="neck" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="${o.taps ? 'group' : 'img'}" aria-label="${o.label || 'Neck'}">`;
    (o.bands || []).forEach(b => {
      const x1 = b.lo ? nut + (b.lo - 1) * CW : L, x2 = nut + Math.min(b.hi, o.frets) * CW, by = T + (b.row || 0) * BH;
      g += `<g class="band" data-n="${b.n}"><rect x="${x1 + 1}" y="${by}" width="${x2 - x1 - 2}" height="${BH - 4}" rx="8" fill="${b.colour}" fill-opacity="${b.on ? 0.9 : 0.28}" stroke="${b.colour}" stroke-width="1.5"/>` +
        `<text x="${(x1 + x2) / 2}" y="${by + 15}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${b.on ? '#07090c' : '#eef1f4'}">${b.text}</text></g>`;
    });
    g += `<rect x="${nut}" y="${top - 12}" width="${o.frets * CW}" height="${bot - top + 24}" rx="4" fill="#161b22"/>`;
    [3, 5, 7, 9, 15, 17, 19, 21].forEach(f => { if (f <= o.frets) g += `<circle cx="${cx(f)}" cy="${(top + bot) / 2}" r="5" fill="#2b333d"/>`; });
    if (o.frets >= 12) [-1, 1].forEach(d => { g += `<circle cx="${cx(12)}" cy="${(top + bot) / 2 + d * RH}" r="5" fill="#2b333d"/>`; });
    for (let f = 0; f <= o.frets; f++) g += `<line x1="${nut + f * CW}" y1="${top - 12}" x2="${nut + f * CW}" y2="${bot + 12}" stroke="${f ? '#3a434e' : '#eef1f4'}" stroke-width="${f ? 1.5 : 5}"/>`;
    for (let f = 0; f <= o.frets; f++) g += `<text x="${cx(f)}" y="${H - 5}" text-anchor="middle" fill="${[3, 5, 7, 9, 12, 15, 17, 19].includes(f) ? '#eef1f4' : '#7d8794'}" font-size="12.5">${f}</text>`;
    o.open.forEach((m, s) => {
      const lit = o.strings && o.strings.includes(s);
      g += `<line x1="${nut}" y1="${y(s)}" x2="${W - 10}" y2="${y(s)}" stroke="${lit ? '#ff8a3d' : '#7d8794'}" stroke-width="${(lit ? 1.6 : 1) + (n - 1 - s) * 0.3}"/>`;
      g += `<text x="${L - 20}" y="${y(s) + 5}" text-anchor="middle" fill="${lit ? '#ff8a3d' : '#a9b2bd'}" font-size="14" font-weight="600">${pcName(m)}</text>`;
    });
    if (o.taps) o.open.forEach((m, s) => {
      for (let f = 0; f <= o.frets; f++) g += `<rect class="hit" data-s="${s}" data-f="${f}" x="${f ? nut + (f - 1) * CW : L}" y="${y(s) - RH / 2}" width="${f ? CW : 34}" height="${RH}" fill="transparent"/>`;
    });
    (o.dots || []).forEach(d => {
      g += `<g class="dot ${d.cls || ''}" data-s="${d.s}" data-f="${d.f}"><circle cx="${cx(d.f)}" cy="${y(d.s)}" r="14"/><text x="${cx(d.f)}" y="${y(d.s) + 4.5}" text-anchor="middle" font-size="12.5" font-weight="700">${d.text == null ? '' : d.text}</text></g>`;
    });
    return g + '</svg>';
  }
  // scrolls the neck so frets lo to hi are in view
  function reveal(box, lo, hi, smooth) {
    const a = cx(lo) - 34, b = cx(hi) + 34, w = box.clientWidth;
    const left = lo <= 1 && b <= w ? 0 : b - a > w ? a : (a + b - w) / 2;
    box.scrollTo({ left: Math.max(0, left), behavior: smooth ? 'smooth' : 'auto' });
  }

  const api = { mod, NAMES, pcName, DEG, INST, SCALES, ARPS, byId, fullName, degree, allNotes, positions, route, neckSVG, reveal };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NK = api;
})(typeof window !== 'undefined' ? window : this);
