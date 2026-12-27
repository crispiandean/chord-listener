// Ear Trainer: the drill logic with no page code, so it can be tested on its own.
// Needs the Harmony trainer's music logic (tuner/harmony-core.js) for keys and thirds.
(function (root) {
  const H = (typeof module !== 'undefined' && module.exports) ? require('../tuner/harmony-core.js') : root.HC;
  const mod = H.mod;

  // Voice ranges as MIDI note numbers (60 = middle C, C4).
  const RANGES = {
    low: { lo: 45, hi: 64, label: 'Low voice (A2 to E4)' },
    mid: { lo: 48, hi: 67, label: 'Middle voice (C3 to G4)' },
    high: { lo: 53, hi: 72, label: 'High voice (F3 to C5)' }
  };
  const range = id => RANGES[id] || RANGES.mid;
  const rint = (rand, lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));

  // Match the note: any note in the voice range, not the same as the last one.
  function pickMatch(rangeId, rand, prev) {
    const r = range(rangeId);
    let m;
    do { m = rint(rand, r.lo, r.hi); } while (m === prev && r.hi > r.lo);
    return { t: m };
  }

  // Notes of a key that fall between lo and hi.
  function keyNotes(keyPc, mode, lo, hi) {
    const scale = H.SCALES[mode] || H.SCALES.major, out = [];
    for (let m = lo; m <= hi; m++) if (scale.includes(mod(m - keyPc, 12))) out.push(m);
    return out;
  }

  // A melody note and the third above (dir 1) or below (dir -1) it, both inside the voice range.
  function pickThird(keyPc, mode, rangeId, dir, rand, prev) {
    const r = range(rangeId);
    const ok = keyNotes(keyPc, mode, r.lo, r.hi).filter(m => {
      const t = H.third(m, keyPc, mode, dir);
      return t >= r.lo && t <= r.hi;
    });
    let pool = ok.filter(m => m !== prev);
    if (!pool.length) pool = ok;
    const m = pool[Math.floor(rand() * pool.length)];
    const t = H.third(m, keyPc, mode, dir);
    return { m, t, dir, size: Math.abs(t - m), keyPc, mode };
  }

  // Hear the third: the answer is above or below, and big (4 semitones) or small (3).
  function pickHear(keyChoice, mode, rangeId, rand, prev) {
    const keyPc = keyChoice == null ? rint(rand, 0, 11) : keyChoice;
    const dir = rand() < 0.5 ? 1 : -1;
    const q = pickThird(keyPc, mode, rangeId, dir, rand, prev);
    return Object.assign(q, { big: q.size === 4 });
  }
  function checkHear(q, ansDir, ansBig) { return { dir: ansDir === q.dir, size: ansBig === q.big, both: ansDir === q.dir && ansBig === q.big }; }

  // Move a melody note by octaves so its third lands as near the middle of the voice range as it can.
  function fitToRange(m, keyPc, mode, dir, rangeId) {
    const r = range(rangeId), mid = (r.lo + r.hi) / 2;
    let best = null;
    for (let k = -4; k <= 4; k++) {
      const mm = m + 12 * k, t = H.third(mm, keyPc, mode, dir);
      const inside = t >= r.lo && t <= r.hi, d = Math.abs(t - mid);
      if (!best || (inside && !best.inside) || (inside === best.inside && d < best.d)) best = { m: mm, t, inside, d };
    }
    return { m: best.m, t: best.t };
  }

  // Song warm-up: each different melody note in the song (pitch class and octave as written),
  // moved into the voice range, with its third. With no melody yet, the notes of the song's key.
  function warmupNotes(song, dir, rangeId) {
    const keyPc = mod(song.key || 0, 12), mode = song.mode === 'minor' ? 'minor' : 'major';
    const seen = new Set(), out = [];
    (song.sections || []).forEach(s => (s.melody || []).forEach(n => {
      if (n.m == null) return;
      const f = fitToRange(n.m, keyPc, mode, dir, rangeId);
      if (!seen.has(f.m)) { seen.add(f.m); out.push({ m: f.m, t: f.t, dir, keyPc, mode, size: Math.abs(f.t - f.m) }); }
    }));
    if (out.length) return { notes: out, fromMelody: true, keyPc, mode };
    const r = range(rangeId);
    keyNotes(keyPc, mode, r.lo - 4, r.hi + 4).forEach(m => {
      const t = H.third(m, keyPc, mode, dir);
      if (t >= r.lo && t <= r.hi && !seen.has(m)) { seen.add(m); out.push({ m, t, dir, keyPc, mode, size: Math.abs(t - m) }); }
    });
    return { notes: out, fromMelody: false, keyPc, mode };
  }

  // Holding a note: time on the note adds up (short slips don't reset it); a pass needs `need` ms.
  function holdMeter(need) {
    return {
      need, on: 0, done: false,
      add(ms, isOn) { if (isOn && !this.done) { this.on += ms; if (this.on >= need) this.done = true; } return this.done; },
      frac() { return Math.min(1, this.on / need); }
    };
  }

  // Today's scores, kept for 30 days: { 'YYYY-MM-DD': { match: [right, total], ... } }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function addScore(scores, drill, right, d) {
    scores = Object.assign({}, scores || {});
    const k = dayKey(d), day = Object.assign({}, scores[k] || {});
    const s = day[drill] || [0, 0];
    day[drill] = [s[0] + (right ? 1 : 0), s[1] + 1];
    scores[k] = day;
    const keys = Object.keys(scores).sort();
    while (keys.length > 30) delete scores[keys.shift()];
    return scores;
  }

  function sizeName(size) { return size === 4 ? 'big third' : size === 3 ? 'small third' : size + ' semitones'; }

  const api = { RANGES, range, pickMatch, keyNotes, pickThird, pickHear, checkHear, fitToRange, warmupNotes, holdMeter, dayKey, addScore, sizeName };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.EarCore = api;
})(typeof window !== 'undefined' ? window : this);
