// Gig Bag chord shapes: chord types and movable guitar shapes, with no page code, so every shape can be checked by a script.
(function (root) {
  const OPEN = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4, low string first
  const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const mod = (n, m) => ((n % m) + m) % m;

  // Chord types: intervals in semitones from the root, and which must be heard.
  const TYPES = [
    { id: '', label: 'Major', iv: [0, 4, 7], need: [0, 4] },
    { id: 'm', label: 'Minor', iv: [0, 3, 7], need: [0, 3] },
    { id: '7', label: '7', iv: [0, 4, 7, 10], need: [0, 4, 10] },
    { id: 'm7', label: 'm7', iv: [0, 3, 7, 10], need: [0, 3, 10] },
    { id: 'maj7', label: 'maj7', iv: [0, 4, 7, 11], need: [0, 4, 11] },
    { id: 'sus2', label: 'sus2', iv: [0, 2, 7], need: [0, 2, 7] },
    { id: 'sus4', label: 'sus4', iv: [0, 5, 7], need: [0, 5, 7] },
    { id: '7sus4', label: '7sus4', iv: [0, 5, 7, 10], need: [0, 5, 10] },
    { id: 'add9', label: 'add9', iv: [0, 4, 7, 2], need: [0, 4, 2] },
    { id: '6', label: '6', iv: [0, 4, 7, 9], need: [0, 4, 9] },
    { id: '9', label: '9', iv: [0, 4, 7, 10, 2], need: [0, 4, 10, 2] },
    { id: 'm7b5', label: 'm7♭5', iv: [0, 3, 6, 10], need: [0, 3, 6, 10] },
    { id: 'dim', label: 'dim', iv: [0, 3, 6], need: [0, 3, 6] },
    { id: 'dim7', label: 'dim7', iv: [0, 3, 6, 9], need: [0, 3, 6, 9] },
    { id: 'aug', label: 'aug', iv: [0, 4, 8], need: [0, 4, 8] }
  ];

  // Shapes: frets for each string (low E first) as offsets from the root's fret on the root string; null = don't play.
  // Named after the open chord each one comes from (the CAGED idea).
  const S = (name, str, f) => ({ name, str, f });
  const SHAPES = {
    '': [S('E shape', 6, [0, 2, 2, 1, 0, 0]), S('A shape', 5, [null, 0, 2, 2, 2, 0]), S('D shape', 4, [null, null, 0, 2, 3, 2]),
      S('C shape', 5, [null, 0, -1, -3, -2, -3]), S('G shape', 6, [0, -1, -3, -3, -3, 0])],
    'm': [S('Em shape', 6, [0, 2, 2, 0, 0, 0]), S('Am shape', 5, [null, 0, 2, 2, 1, 0]), S('Dm shape', 4, [null, null, 0, 2, 3, 1])],
    '7': [S('E7 shape', 6, [0, 2, 0, 1, 0, 0]), S('A7 shape', 5, [null, 0, 2, 0, 2, 0]), S('D7 shape', 4, [null, null, 0, 2, 1, 2]),
      S('C7 shape', 5, [null, 0, -1, 0, -2, -3])],
    'm7': [S('Em7 shape', 6, [0, 2, 0, 0, 0, 0]), S('Am7 shape', 5, [null, 0, 2, 0, 1, 0]), S('Dm7 shape', 4, [null, null, 0, 2, 1, 1])],
    'maj7': [S('Emaj7 shape', 6, [0, 2, 1, 1, 0, 0]), S('Amaj7 shape', 5, [null, 0, 2, 1, 2, 0]), S('Dmaj7 shape', 4, [null, null, 0, 2, 2, 2]),
      S('Cmaj7 shape', 5, [null, 0, -1, -3, -3, -3])],
    'sus2': [S('Asus2 shape', 5, [null, 0, 2, 2, 0, 0]), S('Dsus2 shape', 4, [null, null, 0, 2, 3, 0]), S('Esus2 shape', 6, [0, 2, 4, 4, 0, 0])],
    'sus4': [S('Esus4 shape', 6, [0, 2, 2, 2, 0, 0]), S('Asus4 shape', 5, [null, 0, 2, 2, 3, 0]), S('Dsus4 shape', 4, [null, null, 0, 2, 3, 3])],
    '7sus4': [S('E7sus4 shape', 6, [0, 2, 0, 2, 0, 0]), S('A7sus4 shape', 5, [null, 0, 2, 0, 3, 0])],
    'add9': [S('Cadd9 shape', 5, [null, 0, -1, -3, 0, -3]), S('Aadd9 shape', 5, [null, 0, 2, 4, 2, 0]), S('Eadd9 shape', 6, [0, 2, 2, 1, 0, 2])],
    '6': [S('E6 shape', 6, [0, 2, 2, 1, 2, 0]), S('A6 shape', 5, [null, 0, 2, 2, 2, 2]), S('D6 shape', 4, [null, null, 0, 2, 0, 2])],
    '9': [S('C9 shape', 5, [null, 0, -1, 0, 0, 0]), S('E9 shape', 6, [0, 2, 0, 1, 0, 2])],
    'm7b5': [S('A-string shape', 5, [null, 0, 1, 0, 1, null]), S('E-string shape', 6, [0, null, 0, 0, -1, null])],
    'dim': [S('A-string shape', 5, [null, 0, 1, 2, 1, null]), S('D-string shape', 4, [null, null, 0, 1, 3, 1]), S('E-string shape', 6, [0, 1, 2, 0, null, null])],
    'dim7': [S('A-string shape', 5, [null, 0, 1, -1, 1, null]), S('D-string shape', 4, [null, null, 0, 1, 0, 1])],
    'aug': [S('Caug shape', 5, [null, 0, -1, -2, -2, null]), S('Eaug shape', 6, [0, 3, 2, 1, 1, 0])]
  };

  // Same spelling as Chord Listener: sharps, except Bb and Eb.
  const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
  function pcName(pc) { return NAMES[mod(pc, 12)]; }

  // "C#m7" -> {root:1, type:'m7', bass:null}; returns null if it can't read it.
  function parseChord(name) {
    const m = String(name || '').trim().match(/^([A-Ga-g])([#b♯♭]?)(.*?)(?:\/([A-Ga-g])([#b♯♭]?))?$/);
    if (!m) return null;
    const L = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    const acc = s => (s === '#' || s === '♯' ? 1 : s === 'b' || s === '♭' ? -1 : 0);
    const rootPc = mod(L[m[1].toUpperCase()] + acc(m[2]), 12);
    let q = m[3].replace(/\s+/g, '').replace('♭', 'b');
    const ALIAS = { '': '', maj: '', M: '', m: 'm', min: 'm', '-': 'm', '7': '7', dom7: '7', m7: 'm7', min7: 'm7', '-7': 'm7',
      maj7: 'maj7', M7: 'maj7', 'Δ': 'maj7', 'Δ7': 'maj7', sus2: 'sus2', sus4: 'sus4', sus: 'sus4', '7sus4': '7sus4', '7sus': '7sus4',
      add9: 'add9', add2: 'add9', '6': '6', '9': '9', m7b5: 'm7b5', 'ø': 'm7b5', 'ø7': 'm7b5', dim7: 'dim7', dim: 'dim', '°': 'dim', '°7': 'dim7', o: 'dim', o7: 'dim7',
      aug: 'aug', '+': 'aug' };
    if (!(q in ALIAS)) return null;
    const bass = m[4] ? mod(L[m[4].toUpperCase()] + acc(m[5]), 12) : null;
    return { root: rootPc, type: ALIAS[q], bass };
  }

  // All the shapes for a chord, each at its lowest place on the neck (and again 12 frets up if it fits), lowest first.
  function voicings(rootPc, typeId, maxFret) {
    maxFret = maxFret || 15;
    const type = TYPES.find(t => t.id === typeId);
    const list = SHAPES[typeId] || [];
    const out = [];
    list.forEach(sh => {
      const si = 6 - sh.str; // string index, low E = 0
      const base0 = mod(rootPc - OPEN[si], 12);
      for (let base = base0; base <= maxFret; base += 12) {
        const frets = sh.f.map(o => (o == null ? null : base + o));
        const played = frets.filter(x => x != null);
        if (Math.min(...played) < 0 || Math.max(...played) > maxFret) continue;
        out.push({ shape: sh.name, rootString: sh.str, base, frets, check: check(frets, rootPc, type) });
      }
    });
    out.sort((a, b) => lowFret(a.frets) - lowFret(b.frets) || a.base - b.base);
    return out;
  }
  function lowFret(fr) { const f = fr.filter(x => x != null && x > 0); return f.length ? Math.min(...f) : 0; }

  // Notes a shape sounds, and whether they spell the chord: every note in the chord, every needed note there, lowest note the root.
  function check(frets, rootPc, type) {
    const notes = frets.map((f, i) => (f == null ? null : OPEN[i] + f));
    const pcs = notes.filter(n => n != null).map(n => mod(n - rootPc, 12));
    const allIn = pcs.every(p => type.iv.includes(p));
    const hasNeed = type.need.every(p => pcs.includes(p));
    const lowest = Math.min(...notes.filter(n => n != null));
    const rootBass = mod(lowest - rootPc, 12) === 0;
    return { ok: allIn && hasNeed && rootBass, allIn, hasNeed, rootBass, notes };
  }

  // Where a diagram starts: the nut when the shape uses frets 0-4, otherwise its lowest fretted note.
  function window5(frets) {
    const f = frets.filter(x => x != null && x > 0);
    const hi = f.length ? Math.max(...f) : 0;
    if (hi <= 4) return 1;
    return Math.min(...f);
  }

  const api = { OPEN, NAMES, TYPES, SHAPES, mod, pcName, parseChord, voicings, check, window5 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SC = api;
})(typeof window !== 'undefined' ? window : this);
