// Gig Bag CAGED: the five open-chord shapes (C, A, G, E, D) moved up the neck for any major chord,
// with the major scale, major pentatonic and arpeggio notes around each one. Guitar in standard tuning only.
// Plain sums, so a script can check every shape. Used by Chord Library, Scales and Fretboard Trainer.
(function (root) {
  const N = typeof module !== 'undefined' && module.exports ? require('./neck-core.js') : root.NK;
  const mod = N.mod, OPEN = N.INST.guitar.open; // low E first
  // Frets for each string (low E first) counted from the root's fret on the root string; null = not played.
  // These are the same shapes Chord Library draws: C x32010, A x02220, G 320003, E 022100, D xx0232.
  const SHAPES = {
    C: { rs: 1, off: [null, 0, -1, -3, -2, -3] },
    A: { rs: 1, off: [null, 0, 2, 2, 2, 0] },
    G: { rs: 0, off: [0, -1, -3, -3, -3, 0] },
    E: { rs: 0, off: [0, 2, 2, 1, 0, 0] },
    D: { rs: 2, off: [null, null, 0, 2, 3, 2] }
  };
  const ORDER = ['C', 'A', 'G', 'E', 'D']; // the order the shapes follow each other up the neck
  const nextLetter = l => ORDER[(ORDER.indexOf(l) + 1) % 5];
  const COLOURS = { C: '#5aa9ff', A: '#3ee07a', G: '#ffc53d', E: '#ff7ab6', D: '#b18cff' };
  const KINDS = {
    major: { label: 'major scale', iv: [0, 2, 4, 5, 7, 9, 11] },
    majpent: { label: 'major pentatonic', iv: [0, 2, 4, 7, 9] },
    arp: { label: 'arpeggio', iv: [0, 4, 7] },
    // minor sounds sit in their relative major's shapes (C minor uses E♭ major's), so these are counted from the
    // relative major's root: C minor pentatonic is E♭ major pentatonic, C blues adds G♭, the C minor arpeggio is C E♭ G.
    // ring: false, because the major chord shape isn't the chord these are built on.
    minor: { label: 'minor scale', iv: [0, 2, 4, 5, 7, 9, 11], ring: false },
    minpent: { label: 'minor pentatonic', iv: [0, 2, 4, 7, 9], ring: false },
    blues: { label: 'blues scale', iv: [0, 2, 3, 4, 7, 9], ring: false },
    marp: { label: 'minor arpeggio', iv: [0, 4, 9], ring: false }
  };
  // how far above a minor root its relative major is
  const REL = 3;

  // Every place each shape fits for a major chord on rootPc, up to maxFret, lowest first.
  function places(rootPc, maxFret) {
    maxFret = maxFret == null ? 17 : maxFret;
    const out = [];
    ORDER.forEach(letter => {
      const sh = SHAPES[letter];
      let r = mod(rootPc - OPEN[sh.rs], 12);
      while (sh.off.some(o => o != null && r + o < 0)) r += 12;
      for (; ; r += 12) {
        const frets = sh.off.map(o => (o == null ? null : r + o));
        const used = frets.filter(f => f != null);
        if (Math.max(...used) > maxFret) break;
        const notes = frets.map((f, s) => (f == null ? null : { s, f, m: OPEN[s] + f })).filter(Boolean);
        out.push({ letter, rootFret: r, rootString: sh.rs, frets, notes, lo: Math.min(...used), hi: Math.max(...used) });
      }
    });
    out.sort((a, b) => a.lo - b.lo || ORDER.indexOf(a.letter) - ORDER.indexOf(b.letter));
    return out;
  }
  // The five shapes in a row up the neck, starting from the lowest one.
  function run(rootPc) { return places(rootPc, 24).slice(0, 5); }

  // The frets a shape's scale box covers: the chord shape plus one fret below it (one finger per fret).
  function window(p) { return { lo: Math.max(0, p.lo - 1), hi: p.hi }; }

  // Scale, pentatonic or arpeggio notes around one shape. shape: true marks the chord shape's own notes.
  function box(rootPc, p, kind) {
    const k = KINDS[kind] || KINDS.major, w = window(p), notes = [];
    OPEN.forEach((o, s) => {
      for (let f = w.lo; f <= w.hi; f++) {
        if (!k.iv.includes(mod(o + f - rootPc, 12))) continue;
        const m = o + f;
        const dup = notes.findIndex(n => n.m === m);
        if (dup >= 0) notes.splice(dup, 1); // the G and B strings can share a note: keep the higher string
        notes.push({ s, f, m, shape: k.ring !== false && p.frets[s] === f, root: mod(m - rootPc, 12) === 0 });
      }
    });
    // a chord note the shape plays on a lower string must stay, even when the B string has the same note
    if (k.ring !== false) p.notes.forEach(c => { if (!notes.some(n => n.s === c.s && n.f === c.f)) notes.push({ s: c.s, f: c.f, m: c.m, shape: true, root: mod(c.m - rootPc, 12) === 0 }); });
    notes.sort((a, b) => a.m - b.m || a.s - b.s);
    return { letter: p.letter, notes, lo: Math.min(...notes.map(n => n.f)), hi: Math.max(...notes.map(n => n.f)) };
  }
  // A tap at string s, fret f: is it a root note of this placed shape?
  const isRootOf = (p, rootPc, s, f) => p.frets[s] === f && mod(OPEN[s] + f - rootPc, 12) === 0;

  const api = { SHAPES, ORDER, nextLetter, COLOURS, KINDS, REL, OPEN, places, run, window, box, isRootOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CG = api;
})(typeof window !== 'undefined' ? window : this);
