// Gig Bag Metronome: finds where each note starts in a recording and how far it is from the beat. Plain sums, so a script can test them.
(function (G) {
  const TM = {};
  // onsets: frame numbers where a note starts. A note starts where the level jumps well above the quiet before it.
  TM.onsets = function (data, sr) {
    const hop = Math.max(1, Math.round(sr / 1000)), env = [];
    for (let i = 0; i + hop <= data.length; i += hop) { let m = 0; for (let k = i; k < i + hop; k++) { const v = Math.abs(data[k]); if (v > m) m = v; } env.push(m); }
    if (!env.length) return [];
    const sorted = env.slice().sort((a, b) => a - b), noise = sorted[Math.floor(sorted.length * 0.2)], peak = sorted[Math.floor(sorted.length * 0.995)];
    const thr = Math.max(0.015, noise * 4, noise + (peak - noise) * 0.2), quiet = 60; // ms of gap before a new note counts
    const out = []; let last = -1e9;
    for (let j = 1; j < env.length; j++) {
      if (env[j] >= thr && env[j - 1] < thr && j - last >= quiet) {
        // step back to where the rise began, so the start isn't late on a soft attack
        let k = j; while (k > 0 && env[k - 1] > noise * 2 && j - k < 8) k--;
        out.push(k * hop); last = j;
      }
    }
    return out;
  };
  // beats: frames where each beat was heard; lat: the phone's delay in frames; beat: frames between beats.
  // Returns {hits, of, mean, spread} in ms: mean below 0 is early (rushing), above 0 is late (dragging).
  TM.score = function (onsets, beats, lat, beat, sr) {
    const win = beat * 0.4, got = new Map();
    onsets.forEach(o => {
      const t = o - lat; let bi = -1, bd = Infinity;
      beats.forEach((b, i) => { const d = t - b; if (Math.abs(d) < Math.abs(bd)) { bd = d; bi = i; } });
      if (bi >= 0 && Math.abs(bd) <= win && !got.has(bi)) got.set(bi, bd);
    });
    const offs = [...got.entries()].sort((a, b) => a[0] - b[0]).map(([i, d]) => ({ beat: i, ms: d / sr * 1000 }));
    if (!offs.length) return { hits: 0, of: beats.length, offs };
    const mean = offs.reduce((a, x) => a + x.ms, 0) / offs.length;
    const spread = Math.sqrt(offs.reduce((a, x) => a + (x.ms - mean) * (x.ms - mean), 0) / offs.length);
    return { hits: offs.length, of: beats.length, mean: Math.round(mean), spread: Math.round(spread), offs };
  };
  TM.verdict = r => !r.hits ? 'I didn\u2019t hear you play' : Math.abs(r.mean) <= 15 ? 'On the beat' : r.mean < 0 ? `Rushing by ${-r.mean} ms` : `Dragging by ${r.mean} ms`;
  TM.clean = r => r.hits >= r.of * 0.75 && Math.abs(r.mean) <= 25 && r.spread <= 30;
  G.TM = TM;
})(typeof window !== 'undefined' ? window : globalThis);
