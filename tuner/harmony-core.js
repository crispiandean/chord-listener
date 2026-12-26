// Harmony trainer: music logic with no page code, so it can be tested on its own.
(function (root) {
  const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
  // keys that are usually written with flats
  const FLAT_MAJOR = [5, 10, 3, 8, 1, 6]; // F Bb Eb Ab Db Gb
  const FLAT_MINOR = [2, 7, 0, 5, 10, 3]; // Dm Gm Cm Fm Bbm Ebm

  const mod = (n, m) => ((n % m) + m) % m;

  function useFlats(keyPc, mode) {
    return (mode === 'minor' ? FLAT_MINOR : FLAT_MAJOR).includes(mod(keyPc, 12));
  }
  function pcName(pc, flats) { return (flats ? FLATS : SHARPS)[mod(pc, 12)]; }
  function noteName(midi, flats) { return pcName(midi, flats) + (Math.floor(midi / 12) - 1); }
  function keyName(keyPc, mode) {
    return pcName(keyPc, useFlats(keyPc, mode)) + (mode === 'minor' ? 'm' : '');
  }

  // Where a note sits in the key: scale step, octave, and how far above that step it is (for notes outside the key).
  function place(midi, keyPc, mode) {
    const scale = SCALES[mode] || SCALES.major;
    const rel = mod(midi - keyPc, 12);
    const oct = Math.floor((midi - keyPc) / 12);
    let idx = scale.indexOf(rel), extra = 0;
    if (idx < 0) { // outside the key: use the scale note just below it
      idx = 0;
      for (let i = 0; i < scale.length; i++) if (scale[i] < rel) idx = i;
      extra = rel - scale[idx];
    }
    return { deg: oct * 7 + idx, extra, scale };
  }

  // The note a third above (dir = 1) or below (dir = -1) the melody note, kept inside the key.
  function third(midi, keyPc, mode, dir) {
    const p = place(midi, keyPc, mode);
    const td = p.deg + 2 * dir;
    return keyPc + 12 * Math.floor(td / 7) + p.scale[mod(td, 7)] + p.extra;
  }

  function harmonyFor(note, keyPc, mode, which) {
    if (note.m == null) return null;
    const dir = which === 'below' ? -1 : 1;
    const ov = note.ov && note.ov[which] ? note.ov[which] : 0;
    return third(note.m, keyPc, mode, dir) + ov;
  }

  // "F G C:2 C/B:2" -> [{c:'F',b:4},...]
  function parseChords(text) {
    return String(text || '').trim().split(/\s+/).filter(Boolean).map(tok => {
      const m = tok.match(/^(.+?)(?::(\d+(?:\.\d+)?))?$/);
      return { c: m[1], b: m[2] ? parseFloat(m[2]) : 4 };
    });
  }
  function chordsToText(chords) {
    return (chords || []).map(x => x.b === 4 ? x.c : x.c + ':' + x.b).join(' ');
  }

  // Pitches (MIDI) for a chord symbol, plus a bass note. Returns null if it can't read it.
  function chordNotes(sym) {
    const m = String(sym).match(/^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/);
    if (!m) return null;
    const letter = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    const acc = s => (s === '#' ? 1 : s === 'b' ? -1 : 0);
    const root = mod(letter[m[1]] + acc(m[2]), 12);
    const q = m[3] || '';
    let iv = [0, 4, 7];
    if (/^m(?!aj)/.test(q) || /^min/.test(q)) iv = [0, 3, 7];
    if (/dim/.test(q)) iv = [0, 3, 6];
    if (/aug|\+/.test(q)) iv = [0, 4, 8];
    if (/sus4|sus(?!2)/.test(q)) iv = [0, 5, 7];
    if (/sus2/.test(q)) iv = [0, 2, 7];
    if (/maj7/.test(q)) iv.push(11); else if (/7/.test(q)) iv.push(10);
    if (/6/.test(q) && !/maj7/.test(q)) iv.push(9);
    const bassPc = m[4] ? mod(letter[m[4]] + acc(m[5]), 12) : root;
    const notes = iv.map(i => 55 + mod(root + i - 7, 12)); // voiced between G3 and F#4
    return { root, notes, bass: 40 + mod(bassPc - 4, 12) }; // bass between E2 and D#3
  }

  function transposeChord(sym, t, flats) {
    return String(sym).replace(/([A-G])([#b]?)/g, (all, l, a) => {
      const letter = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
      const pc = letter[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0);
      return pcName(pc + t, flats);
    });
  }

  // Melody notes with start beats.
  function timeline(section) {
    let t = 0;
    const out = [];
    (section.melody || []).forEach((n, i) => { out.push({ i, n, start: t, end: t + n.b }); t += n.b; });
    return { notes: out, beats: t };
  }
  function sectionBeats(section, bpb) {
    bpb = bpb || 4;
    const mel = timeline(section).beats;
    const ch = (section.chords || []).reduce((s, c) => s + c.b, 0);
    return Math.max(bpb, Math.ceil(Math.max(mel, ch) / bpb) * bpb);
  }

  // How far a sung pitch is from a target, in cents, ignoring which octave it's in.
  function centsFolded(sungMidi, targetMidi) {
    let d = (sungMidi - targetMidi) * 100;
    d = mod(d + 600, 1200) - 600;
    return d;
  }

  const api = { SHARPS, FLATS, SCALES, mod, useFlats, pcName, noteName, keyName, place, third, harmonyFor,
    parseChords, chordsToText, chordNotes, transposeChord, timeline, sectionBeats, centsFolded };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HC = api;
})(typeof window !== 'undefined' ? window : this);
