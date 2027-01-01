// Gig Bag Jam: common chord progressions in any key. Plain sums, so a script can check them.
(function (root) {
  const N = typeof module !== 'undefined' && module.exports ? require('../scales/neck-core.js') : root.NK;
  const mod = N.mod;
  // chord types: suffix shown, Chord Library's name for it, and the notes above the root
  const Q = {
    '': { show: '', lib: '', iv: [0, 4, 7] }, m: { show: 'm', lib: 'm', iv: [0, 3, 7] }, dim: { show: 'dim', lib: 'dim', iv: [0, 3, 6] },
    7: { show: '7', lib: '7', iv: [0, 4, 7, 10] }, m7: { show: 'm7', lib: 'm7', iv: [0, 3, 7, 10] }, maj7: { show: 'maj7', lib: 'maj7', iv: [0, 4, 7, 11] },
    m7b5: { show: 'm7♭5', lib: 'm7b5', iv: [0, 3, 6, 10] }
  };
  // numeral -> [half steps above the key note, chord type]
  const MAJOR = { I: [0, ''], ii: [2, 'm'], iii: [4, 'm'], IV: [5, ''], V: [7, ''], vi: [9, 'm'], 'vii°': [11, 'dim'], '♭VII': [10, ''],
    I7: [0, '7'], IV7: [5, '7'], V7: [7, '7'], ii7: [2, 'm7'], Imaj7: [0, 'maj7'], vi7: [9, 'm7'] };
  const MINOR = { i: [0, 'm'], 'ii°': [2, 'dim'], III: [3, ''], iv: [5, 'm'], v: [7, 'm'], V: [7, ''], VI: [8, ''], VII: [10, ''],
    'iiø7': [2, 'm7b5'], V7: [7, '7'], i7: [0, 'm7'], iv7: [5, 'm7'] };
  // bars: one chord a bar. solo: Scales ids to play over it, best first.
  const PROGS = {
    major: [
      { id: '1-4-5', name: 'I–IV–V', about: 'Three chords that carry a lot of rock, blues, country and folk.', bars: ['I', 'IV', 'V', 'I'], solo: ['majpent', 'major'] },
      { id: '1-5-6-4', name: 'I–V–vi–IV', about: 'The four-chord pop progression.', bars: ['I', 'V', 'vi', 'IV'], solo: ['majpent', 'major'] },
      { id: '1-6-4-5', name: 'I–vi–IV–V', about: 'The ’50s or doo-wop progression.', bars: ['I', 'vi', 'IV', 'V'], solo: ['majpent', 'major'] },
      { id: '6-4-1-5', name: 'vi–IV–I–V', about: 'The pop four started on the minor chord, so it sounds sadder.', bars: ['vi', 'IV', 'I', 'V'], solo: ['majpent', 'major'] },
      { id: '1-4-6-5', name: 'I–IV–vi–V', about: 'Another pop order of the same four chords.', bars: ['I', 'IV', 'vi', 'V'], solo: ['majpent', 'major'] },
      { id: '1-6-2-5', name: 'I–vi–ii–V', about: 'A turnaround that leads back to the start.', bars: ['I', 'vi', 'ii', 'V'], solo: ['major', 'majpent'] },
      { id: '2-5-1', name: 'ii–V–I', about: 'The jazz turnaround, usually played with seventh chords.', bars: ['ii7', 'V7', 'Imaj7', 'Imaj7'], solo: ['major'] },
      { id: '1-b7-4', name: 'I–♭VII–IV', about: 'A rock sound that borrows the ♭VII chord from outside the key.', bars: ['I', '♭VII', 'IV', 'I'], solo: ['mixolydian', 'majpent'] },
      { id: 'blues', name: '12-bar blues', about: 'The standard 12 bars with seventh chords: four bars of I, two of IV, two of I, then V, IV, I and a V to go round again.',
        bars: ['I7', 'I7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'], solo: ['blues', 'minpent', 'majpent'] }
    ],
    minor: [
      { id: '1-4-5m', name: 'i–iv–v', about: 'All three minor chords from the natural minor scale.', bars: ['i', 'iv', 'v', 'i'], solo: ['minpent', 'minor'] },
      { id: '1-4-5', name: 'i–iv–V', about: 'With a major V, which pulls harder back to the start.', bars: ['i', 'iv', 'V', 'i'], solo: ['harmmin', 'minpent'] },
      { id: '1-6-3-7', name: 'i–VI–III–VII', about: 'The four-chord pop progression, started on the minor chord.', bars: ['i', 'VI', 'III', 'VII'], solo: ['minpent', 'minor'] },
      { id: '1-7-6-7', name: 'i–VII–VI–VII', about: 'A minor rock pattern that rocks between two major chords.', bars: ['i', 'VII', 'VI', 'VII'], solo: ['minpent', 'minor'] },
      { id: '1-7-6-5', name: 'i–VII–VI–V', about: 'The Andalusian cadence: stepping down to a major V.', bars: ['i', 'VII', 'VI', 'V'], solo: ['harmmin', 'minpent'] },
      { id: '2-5-1', name: 'iiø–V–i', about: 'The minor jazz turnaround.', bars: ['iiø7', 'V7', 'i', 'i'], solo: ['harmmin', 'minor'] },
      { id: 'blues', name: 'Minor 12-bar blues', about: 'Twelve bars in a minor key, with VI and V near the end.',
        bars: ['i', 'i', 'i', 'i', 'iv', 'iv', 'i', 'i', 'VI', 'V7', 'i', 'V7'], solo: ['minpent', 'blues'] }
    ]
  };
  // the seven chords that belong to each key
  const IN_KEY = { major: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'], minor: ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'] };

  function chord(keyPc, mode, numeral) {
    const [off, q] = (mode === 'minor' ? MINOR : MAJOR)[numeral], r = mod(keyPc + off, 12), t = Q[q];
    return { numeral, root: r, q, name: N.pcName(r) + t.show, lib: N.pcName(r) + t.lib, pcs: t.iv.map(i => mod(r + i, 12)), iv: t.iv };
  }
  const prog = (mode, id) => PROGS[mode].find(p => p.id === id);
  const spell = (keyPc, mode, p) => p.bars.map(b => chord(keyPc, mode, b));

  // ---------- strumming ----------
  // slots: one per eighth note (D down, U up, B a bass note, '' a miss); per: slots to a click
  const PATTERNS = [
    { id: 'downs', name: 'All downs', meter: '4/4', per: 2, slots: ['D', '', 'D', '', 'D', '', 'D', ''], about: 'One down strum on each beat. Start here.' },
    { id: 'eighths', name: 'Down-up eighths', meter: '4/4', per: 2, slots: ['D', 'U', 'D', 'U', 'D', 'U', 'D', 'U'], about: 'Down on the beat, up on the and. Keep your hand moving even when it misses.' },
    { id: 'faithful', name: 'Old faithful', meter: '4/4', per: 2, slots: ['D', '', 'D', 'U', '', 'U', 'D', 'U'], about: 'Down, down up, up down up: the pop and folk favourite.' },
    { id: 'push', name: 'Rock push', meter: '4/4', per: 2, slots: ['D', '', 'D', 'U', 'D', '', 'D', 'U'], about: 'Down, down up, down, down up.' },
    { id: 'offbeat', name: 'Offbeat', meter: '4/4', per: 2, slots: ['', 'U', '', 'U', '', 'U', '', 'U'], about: 'Short up strums on the ands only, for reggae and ska.' },
    { id: 'boom', name: 'Boom-chick', meter: '4/4', per: 2, slots: ['B', '', 'D', '', 'B', '', 'D', ''], about: 'The root note on the bass string, then a strum. Country style.' },
    { id: 'waltz', name: 'Waltz', meter: '3/4', per: 2, slots: ['D', '', 'D', 'U', 'D', 'U'], about: 'Three beats to a bar: down, down up, down up.' },
    { id: 'six8', name: '6/8 ballad', meter: '6/8', per: 3, slots: ['D', 'D', 'U', 'D', 'D', 'U'], about: 'Six to a bar in two groups of three. The click is on 1 and 4.' }
  ];
  const counts = p => p.meter === '6/8' ? ['1', '2', '3', '4', '5', '6'] : p.slots.map((_, i) => (i % 2 ? '&' : String(i / 2 + 1)));

  // ---------- chord changes ----------
  const PAIRS = [['G', 'C'], ['C', 'D'], ['G', 'D'], ['Em', 'Am'], ['A', 'D'], ['E', 'A'], ['D', 'G'], ['C', 'Am'], ['Am', 'Dm'], ['E', 'Am']];
  const pairKey = (a, b) => [a, b].sort().join('~');

  const api = { Q, MAJOR, MINOR, PROGS, IN_KEY, chord, prog, spell, PATTERNS, counts, PAIRS, pairKey };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.JM = api;
})(typeof window !== 'undefined' ? window : this);
