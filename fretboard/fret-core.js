// Gig Bag Fretboard: names any shape, and makes the questions for the trainer. No page code, so a script can check it.
(function (root) {
  const N = typeof module !== 'undefined' && module.exports ? require('../scales/neck-core.js') : root.NK;
  const mod = N.mod;

  // ---------- naming a shape ----------
  // [name, notes above the root, a note that may be left out]. Common names first: earlier wins a tie.
  const CHORDS = [
    ['', [0, 4, 7]], ['m', [0, 3, 7]], ['7', [0, 4, 7, 10], 7], ['m7', [0, 3, 7, 10], 7], ['maj7', [0, 4, 7, 11], 7],
    ['5', [0, 7]], ['sus4', [0, 5, 7]], ['sus2', [0, 2, 7]], ['add9', [0, 2, 4, 7], 7], ['6', [0, 4, 7, 9]], ['m6', [0, 3, 7, 9]],
    ['dim', [0, 3, 6]], ['aug', [0, 4, 8]], ['m7♭5', [0, 3, 6, 10]], ['dim7', [0, 3, 6, 9]], ['7sus4', [0, 5, 7, 10], 7],
    ['9', [0, 2, 4, 7, 10], 7], ['m9', [0, 2, 3, 7, 10], 7], ['maj9', [0, 2, 4, 7, 11], 7], ['m(add9)', [0, 2, 3, 7], 7],
    ['6/9', [0, 2, 4, 7, 9], 7], ['m6/9', [0, 2, 3, 7, 9], 7], ['9sus4', [0, 2, 5, 7, 10], 7], ['7♯9', [0, 3, 4, 7, 10], 7], ['7♭9', [0, 1, 4, 7, 10], 7],
    ['aug7', [0, 4, 8, 10]], ['7♭5', [0, 4, 6, 10]], ['maj7♯11', [0, 4, 6, 7, 11], 7], ['m(maj7)', [0, 3, 7, 11], 7], ['add11', [0, 4, 5, 7]], ['m(add11)', [0, 3, 5, 7]],
    ['m11', [0, 3, 5, 7, 10], 7], ['m11', [0, 2, 3, 5, 7, 10], 7], ['11', [0, 2, 4, 5, 7, 10], 7], ['13', [0, 4, 7, 9, 10], 7], ['13', [0, 2, 4, 7, 9, 10], 7],
    ['m13', [0, 2, 3, 7, 9, 10], 7], ['maj13', [0, 2, 4, 7, 9, 11], 7], ['maj7♯5', [0, 4, 8, 11]], ['7sus2', [0, 2, 7, 10]], ['maj7sus2', [0, 2, 7, 11]], ['maj7sus4', [0, 5, 7, 11]]
  ];
  const INTERVALS = ['the same note', 'a minor second', 'a major second', 'a minor third', 'a major third', 'a fourth', 'a flat fifth', 'a fifth', 'a minor sixth', 'a major sixth', 'a minor seventh', 'a major seventh'];
  // Chord Library's own chord types, so a named shape can link there
  const LIB = { '': '', m: 'm', 7: '7', m7: 'm7', maj7: 'maj7', sus2: 'sus2', sus4: 'sus4', '7sus4': '7sus4', add9: 'add9', 6: '6', 9: '9', 'm7♭5': 'm7b5', dim: 'dim', dim7: 'dim7', aug: 'aug' };

  // notes: MIDI numbers. Returns {kind:'none'|'note'|'interval'|'chord'|'unknown', name, sub, root, names:[...]}
  function identify(notes) {
    if (!notes.length) return { kind: 'none', names: [] };
    const low = Math.min(...notes), bass = mod(low, 12), pcs = [...new Set(notes.map(m => mod(m, 12)))];
    if (pcs.length === 1) return { kind: 'note', name: N.pcName(bass), root: bass, names: [] };
    const found = [];
    pcs.forEach(r => {
      const iv = pcs.map(p => mod(p - r, 12)).sort((a, b) => a - b);
      CHORDS.forEach(([q, full, skip], i) => {
        let no5 = false;
        if (iv.join() !== full.join()) {
          if (skip === undefined || iv.length < 3 || iv.join() !== full.filter(x => x !== skip).join()) return;
          no5 = true;
        }
        const slash = r !== bass;
        found.push({ root: r, q, no5, slash, name: N.pcName(r) + q + (slash ? '/' + N.pcName(bass) : ''), lib: q in LIB ? N.pcName(r) + LIB[q] + (slash ? '/' + N.pcName(bass) : '') : null,
          // the lowest note is usually the root; a plain triad over another of its notes (like G/B) beats an odd name built on the bass
          rank: i + (slash ? (i < 2 ? 4.5 : 20) : 0) + (no5 ? 10 : 0) });
      });
    });
    found.sort((a, b) => a.rank - b.rank);
    const names = [];
    found.forEach(f => { if (!names.some(x => x.name === f.name)) names.push(f); });
    if (pcs.length === 2) {
      const gap = mod(pcs.find(p => p !== bass) - bass, 12);
      return { kind: 'interval', name: names.length ? names[0].name : `${N.pcName(bass)} + ${N.pcName(bass + gap)}`, gap: INTERVALS[gap], root: bass, names, other: bass + gap };
    }
    if (!names.length) return { kind: 'unknown', name: 'No common name', root: bass, names };
    return { kind: 'chord', name: names[0].name, root: names[0].root, names };
  }

  // ---------- questions ----------
  const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
  const natural = m => [0, 2, 4, 5, 7, 9, 11].includes(mod(m, 12));
  const key = (inst, s, f) => `${inst}:${s}-${f}`;
  const KNOWN = 2; // right twice in a row
  function mark(spots, inst, s, f, ok) { const k = key(inst, s, f); spots[k] = ok ? Math.min(9, (spots[k] || 0) + 1) : 0; return spots; }

  // spots in play, for the chosen strings and frets
  function pool(inst, strings, maxFret, sharps) {
    const open = N.INST[inst].open, out = [];
    strings.forEach(s => { for (let f = 0; f <= maxFret; f++) if (sharps || natural(open[s] + f)) out.push({ s, f, m: open[s] + f }); });
    return out;
  }
  // notes you don't know yet come up more; never the same note twice running
  function pickSpot(list, spots, inst, rnd, prev) {
    const l = list.length > 1 && prev ? list.filter(x => x.m !== prev.m) : list, use = l.length ? l : list;
    const w = use.map(x => ((spots[key(inst, x.s, x.f)] || 0) >= KNOWN ? 1 : 4));
    let r = rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < use.length; i++) { r -= w[i]; if (r < 0) return use[i]; }
    return use[use.length - 1];
  }
  const TRIAD = { maj: { label: 'major', q: '', iv: [0, 4, 7] }, min: { label: 'minor', q: 'm', iv: [0, 3, 7] } };

  // every way to play a triad with one note on each of three strings, within a four-fret stretch
  function triadShapes(open, strings, rootPc, iv, maxFret) {
    const orders = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]], out = [];
    const at = (s, pc) => { const a = []; for (let f = 0; f <= maxFret; f++) if (mod(open[s] + f - pc, 12) === 0) a.push(f); return a; };
    orders.forEach(o => {
      const [A, B, C] = o.map((d, i) => at(strings[i], rootPc + iv[d]));
      A.forEach(a => B.forEach(b => C.forEach(c => {
        if (Math.max(a, b, c) - Math.min(a, b, c) <= 4) out.push([a, b, c].map((f, i) => ({ s: strings[i], f, m: open[strings[i]] + f })));
      })));
    });
    return out;
  }
  function checkTriad(taps, rootPc, iv) {
    const got = taps.map(t => mod(t.m - rootPc, 12)).sort((a, b) => a - b).join(), fr = taps.map(t => t.f);
    return { notes: got === iv.join(), reach: Math.max(...fr) - Math.min(...fr) <= 4 };
  }

  function dayKey(d) { d = d || new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  function addScore(all, drill, ok, d) {
    const k = dayKey(d); all[k] = all[k] || {}; const v = all[k][drill] || [0, 0];
    all[k][drill] = [v[0] + (ok ? 1 : 0), v[1] + 1];
    Object.keys(all).sort().slice(0, -60).forEach(x => delete all[x]); // keeps the last 60 days played
    return all;
  }

  // ---------- intervals ----------
  // by half steps above the root; short is the button label (m minor, M major, P perfect)
  const IVN = [
    { name: 'unison', short: 'P1' }, { name: 'minor 2nd', short: 'm2' }, { name: 'major 2nd', short: 'M2' }, { name: 'minor 3rd', short: 'm3' },
    { name: 'major 3rd', short: 'M3' }, { name: 'perfect 4th', short: 'P4' }, { name: 'flat 5th', short: '♭5' }, { name: 'perfect 5th', short: 'P5' },
    { name: 'minor 6th', short: 'm6' }, { name: 'major 6th', short: 'M6' }, { name: 'minor 7th', short: 'm7' }, { name: 'major 7th', short: 'M7' },
    { name: 'octave', short: 'P8' }
  ];
  const art = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;

  // ---------- step by step ----------
  // strs: strings for the note steps ('all' for every string); guitar: guitar only (bass has four strings)
  const PATH = [
    { id: 'e-nat', label: 'Notes on the low E string', drill: 'name', strs: [0], fret: 12, sharps: false },
    { id: 'a-nat', label: 'Notes on the A string', drill: 'name', strs: [1], fret: 12, sharps: false },
    { id: 'ea-find', label: 'Find notes on the E and A strings', drill: 'find', strs: [0, 1], fret: 12, sharps: false },
    { id: 'ea-sharp', label: 'Sharps and flats on E and A', drill: 'name', strs: [0, 1], fret: 12, sharps: true },
    { id: 'dg', label: 'Notes on the D and G strings', drill: 'name', strs: [2, 3], fret: 12, sharps: true },
    { id: 'be', label: 'Notes on the B and high E strings', drill: 'name', strs: [4, 5], fret: 12, sharps: true, guitar: true },
    { id: 'all', label: 'Notes on every string', drill: 'name', strs: 'all', fret: 12, sharps: true },
    { id: 'thirds', label: 'Thirds and fifths', drill: 'thirds' },
    { id: 'int-find', label: 'Intervals: tap them', drill: 'int-find' },
    { id: 'int-name', label: 'Intervals: name them', drill: 'int-name' },
    { id: 'triads', label: 'Triads', drill: 'triads' },
    { id: 'scales', label: 'Scale gaps', drill: 'scales' },
    { id: 'arps', label: 'Arpeggio gaps', drill: 'arps' }
  ];
  const PASS = 8; // of 10
  const pathFor = inst => PATH.filter(st => !(st.guitar && inst !== 'guitar'));

  const api = { IVN, art, PATH, PASS, pathFor, CHORDS, identify, pick, natural, key, KNOWN, mark, pool, pickSpot, TRIAD, triadShapes, checkTriad, dayKey, addScore };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FC = api;
})(typeof window !== 'undefined' ? window : this);
