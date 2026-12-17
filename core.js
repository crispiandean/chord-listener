// Chord Listener core: pure functions, no DOM. Shared by the page and the node tests.
var Core = (function () {
  var NOTE = ['C','C#','D','Eb','E','F','F#','G','G#','A','Bb','B'];
  var QUAL = { '': [0,4,7], 'm': [0,3,7], '7': [0,4,7,10], 'm7': [0,3,7,10], 'maj7': [0,4,7,11] };
  var QBIAS = { '': 0, 'm': 0, '7': -0.035, 'm7': -0.035, 'maj7': -0.035 };
  var STATES = [];
  Object.keys(QUAL).forEach(function (q) {
    for (var r = 0; r < 12; r++) {
      var t = new Float64Array(12);
      QUAL[q].forEach(function (iv, i) { t[(r + iv) % 12] = i === 0 ? 1.15 : 1; });
      var n = Math.hypot.apply(null, t);
      for (var i = 0; i < 12; i++) t[i] /= n;
      STATES.push({ root: r, q: q, t: t, bias: QBIAS[q] });
    }
  });

  function name(c) {
    if (!c || c.root < 0) return 'N';
    return NOTE[c.root] + c.q + (c.bass != null && c.bass !== c.root ? '/' + NOTE[c.bass] : '');
  }
  // parse a typed chord like "F#m7/C#" (accepts flats, respells to house style)
  function parse(s) {
    var m = /^\s*([A-Ga-g])([#b]?)([^/\s]*)(?:\/([A-Ga-g])([#b]?))?\s*$/.exec(s || '');
    if (!m) return null;
    function pc(l, a) { var b = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 }[l.toUpperCase()]; return (b + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 12) % 12; }
    var q = m[3].replace(/^M7$|^Maj7$|^Δ7?$/, 'maj7').replace(/^min/, 'm').replace(/^-/, 'm');
    return { root: pc(m[1], m[2]), q: q, bass: m[4] ? pc(m[4], m[5]) : null };
  }
  function transpose(c, n) {
    return { root: (c.root + n + 120) % 12, q: c.q, bass: c.bass == null ? null : (c.bass + n + 120) % 12 };
  }
  function spellText(text, n) { // transpose every chord token in a chart line
    return text.replace(/(^|[\s(,–-])([A-G][#b]?)([a-z0-9#+°ø]*)(\/[A-G][#b]?)?(?=$|[\s),–-])/g, function (all, pre, r, q, b) {
      var c = parse(r + q + (b || ''));
      return c ? pre + name(transpose(c, n)) : all;
    });
  }

  // ---- FFT (radix 2, in place) ----
  function fft(re, im) {
    var n = re.length, i, j, k, len;
    for (i = 1, j = 0; i < n; i++) {
      var bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { var t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (len = 2; len <= n; len <<= 1) {
      var ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (i = 0; i < n; i += len) {
        var cr = 1, ci = 0;
        for (k = 0; k < len / 2; k++) {
          var a = i + k, b = a + len / 2;
          var xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
          var nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
        }
      }
    }
  }

  // ---- chroma from a linear magnitude spectrum ----
  // returns {c: treble chroma (12), b: bass chroma (12), e: energy}
  function chroma(mag, binHz) {
    var c = new Float64Array(12), b = new Float64Array(12), e = 0;
    var k0 = Math.max(2, Math.floor(38 / binHz)), k1 = Math.min(mag.length - 2, Math.ceil(1400 / binHz));
    for (var k = k0; k <= k1; k++) {
      var m = mag[k];
      if (!(m > mag[k - 1] && m >= mag[k + 1])) continue;
      var a = Math.log(mag[k - 1] + 1e-12), g = Math.log(m + 1e-12), d = Math.log(mag[k + 1] + 1e-12);
      var den = a - 2 * g + d, off = den !== 0 ? 0.5 * (a - d) / den : 0;
      var f = (k + off) * binHz;
      if (f < 40 || f > 1400) continue;
      var midi = 69 + 12 * Math.log2(f / 440), r = Math.round(midi);
      if (Math.abs(midi - r) > 0.38) continue;
      var pc = ((r % 12) + 12) % 12, w = Math.pow(m, 0.6);
      e += m * m;
      if (f < 200) b[pc] += w;
      if (f >= 95) c[pc] += w * (midi > 60 ? 60 / midi : 1);
    }
    return { c: c, b: b, e: e };
  }

  // score every chord state for one chroma frame
  function scores(fr, out) {
    var c = fr.c, b = fr.b, n = Math.hypot.apply(null, c) || 1, bm = Math.max.apply(null, b) || 1;
    out = out || new Float64Array(STATES.length);
    for (var s = 0; s < STATES.length; s++) {
      var t = STATES[s].t, d = 0;
      for (var i = 0; i < 12; i++) d += c[i] * t[i];
      out[s] = d / n + STATES[s].bias + 0.12 * (b[STATES[s].root] / bm);
    }
    return out;
  }

  // ---- whole-recording analysis ----
  // samples: Float32Array mono, sr: sample rate. onProgress(fraction)
  // returns {segs:[{root,q,t0,t1}], key, chroma: summed chroma}
  async function analyse(samples, sr, opts) {
    opts = opts || {};
    var dec = Math.max(1, Math.round(sr / 11025)), sr2 = sr / dec;
    var n2 = Math.floor(samples.length / dec), x = new Float32Array(n2);
    for (var i = 0; i < n2; i++) { var s = 0; for (var j = 0; j < dec; j++) s += samples[i * dec + j]; x[i] = s / dec; }
    var N = 8192, hop = 2048, binHz = sr2 / N, win = new Float64Array(N);
    for (i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    var frames = [], re = new Float64Array(N), im = new Float64Array(N), mag = new Float64Array(N / 2);
    var total = Math.max(1, Math.floor((n2 - N) / hop) + 1);
    for (var f = 0; f < total; f++) {
      var o = f * hop;
      for (i = 0; i < N; i++) { re[i] = (o + i < n2 ? x[o + i] : 0) * win[i]; im[i] = 0; }
      fft(re, im);
      for (i = 0; i < N / 2; i++) mag[i] = Math.hypot(re[i], im[i]);
      frames.push(chroma(mag, binHz));
      if (opts.onProgress && f % 40 === 0) { opts.onProgress(f / total); await new Promise(function (r) { setTimeout(r, 0); }); }
    }
    var hopSec = hop / sr2;
    // light smoothing of chroma over 3 frames
    var sm = frames.map(function (fr, k) {
      var c = new Float64Array(12), b = new Float64Array(12);
      for (var d = -1; d <= 1; d++) { var g = frames[Math.min(frames.length - 1, Math.max(0, k + d))]; for (var p = 0; p < 12; p++) { c[p] += g.c[p]; b[p] += g.b[p]; } }
      return { c: c, b: b, e: fr.e };
    });
    var es = sm.map(function (q) { return q.e; }).slice().sort(function (a, b) { return a - b; });
    var floor = (es[Math.floor(es.length * 0.5)] || 0) * 0.02;
    var path = viterbi(sm.map(function (fr) { return fr.e <= floor ? null : scores(fr); }), opts.penalty || 6, opts.kappa || 25);
    var segs = toSegs(path, hopSec, N / sr2 / 2);
    segs = cleanSegs(segs, opts.minDur || 0.45);
    var sum = new Float64Array(12);
    sm.forEach(function (fr) { if (fr.e > floor) { var n = Math.hypot.apply(null, fr.c) || 1; for (var p = 0; p < 12; p++) sum[p] += fr.c[p] / n; } });
    // onset envelope for tempo (1024-pt frames, hop 256)
    var M = 1024, h2 = 256, w2 = new Float64Array(M), r2 = new Float64Array(M), i2 = new Float64Array(M), prevL = new Float64Array(M / 2), env = [];
    for (i = 0; i < M; i++) w2[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / M);
    for (o = 0; o + M <= n2; o += h2) {
      for (i = 0; i < M; i++) { r2[i] = x[o + i] * w2[i]; i2[i] = 0; }
      fft(r2, i2);
      var fl = 0;
      for (i = 1; i < M / 2; i++) { var lg = Math.log(1 + 100 * Math.hypot(r2[i], i2[i])); if (lg > prevL[i]) fl += lg - prevL[i]; prevL[i] = lg; }
      env.push(fl);
      if (opts.onProgress && env.length % 400 === 0) { opts.onProgress(0.9 + 0.1 * o / n2); await new Promise(function (r) { setTimeout(r, 0); }); }
    }
    var tp = tempo(env, sr2 / h2);
    return { segs: segs, key: key(sum, segs), chroma: sum, tempo: tp };
  }

  // Viterbi over chord states plus a no-chord state (index S). null frame = silence.
  function viterbi(sc, pen, kappa) {
    var S = STATES.length, T = sc.length;
    if (!T) return [];
    var prev = new Float64Array(S + 1), cur = new Float64Array(S + 1), back = [];
    function emit(t, s) { var v = sc[t]; if (!v) return s === S ? 0 : -kappa * 0.6; return s === S ? kappa * 0.45 : kappa * v[s]; }
    for (var s = 0; s <= S; s++) prev[s] = emit(0, s);
    for (var t = 1; t < T; t++) {
      var best = 0; for (s = 1; s <= S; s++) if (prev[s] > prev[best]) best = s;
      var bp = new Int16Array(S + 1);
      for (s = 0; s <= S; s++) {
        var stay = prev[s], sw = prev[best] - pen;
        if (stay >= sw) { cur[s] = stay; bp[s] = s; } else { cur[s] = sw; bp[s] = best; }
        cur[s] += emit(t, s);
      }
      back.push(bp); var tmp = prev; prev = cur; cur = tmp;
    }
    var last = 0; for (s = 1; s <= S; s++) if (prev[s] > prev[last]) last = s;
    var path = new Int16Array(T); path[T - 1] = last;
    for (t = T - 1; t > 0; t--) path[t - 1] = back[t - 1][path[t]];
    return Array.from(path).map(function (p) { return p === S ? -1 : p; });
  }

  function toSegs(path, hopSec, lag) {
    var out = [];
    path.forEach(function (p, t) {
      var last = out[out.length - 1];
      if (last && last.p === p) last.t1 = (t + 1) * hopSec + lag;
      else out.push({ p: p, t0: t * hopSec + lag, t1: (t + 1) * hopSec + lag });
    });
    return out.filter(function (s) { return s.p >= 0; }).map(function (s) {
      var st = STATES[s.p]; return { root: st.root, q: st.q, bass: null, t0: +s.t0.toFixed(2), t1: +s.t1.toFixed(2) };
    });
  }

  // drop very short chords (merge into the longer neighbour) and join repeats
  function cleanSegs(segs, minDur) {
    var a = segs.map(function (s) { return Object.assign({}, s); });
    var changed = true;
    while (changed && a.length > 1) {
      changed = false;
      for (var i = 0; i < a.length; i++) {
        if (a[i].t1 - a[i].t0 >= minDur) continue;
        var p = a[i - 1], n = a[i + 1];
        var tgt = !p ? n : !n ? p : (p.t1 - p.t0 >= n.t1 - n.t0 ? p : n);
        if (tgt === p) p.t1 = a[i].t1; else { n.t0 = a[i].t0; if (a[i].sec && !n.sec) n.sec = a[i].sec; }
        a.splice(i, 1); changed = true; break;
      }
    }
    var out = [];
    a.forEach(function (s) {
      var l = out[out.length - 1];
      if (l && !s.sec && name(l) === name(s) && s.t0 - l.t1 < 1.5) l.t1 = s.t1; else out.push(s);
    });
    return out;
  }

  // ---- tempo and beats ----
  // env: onset strength per frame, fps: frames per second. Returns {bpm, beats:[sec]} or null
  function tempo(env, fps, lo, hi) {
    lo = lo || 62; hi = hi || 190;
    var n = env.length; if (n < fps * 6) return null;
    var e = new Float64Array(n), m = 0, i;
    for (i = 0; i < n; i++) m += env[i]; m /= n;
    for (i = 0; i < n; i++) e[i] = Math.max(0, env[i] - m);
    function ac(lag) { var L = Math.floor(lag), f = lag - L, s = 0; for (var k = 0; k + L + 1 < n; k++) s += e[k] * (e[k + L] * (1 - f) + e[k + L + 1] * f); return s / (n - L); }
    var best = null;
    for (var b = lo; b <= hi; b += 0.5) {
      var lag = fps * 60 / b, w = Math.exp(-0.5 * Math.pow(Math.log2(b / 115) / 0.9, 2));
      var sc = w * (ac(lag) + 0.5 * ac(2 * lag) + 0.25 * ac(4 * lag));
      if (!best || sc > best.sc) best = { bpm: b, sc: sc, lag: lag };
    }
    if (!best || best.sc <= 0) return null;
    for (var b2 = best.bpm - 0.5; b2 <= best.bpm + 0.5; b2 += 0.05) { var l2 = fps * 60 / b2, s2 = ac(l2) + 0.5 * ac(2 * l2) + 0.25 * ac(4 * l2) + 0.2 * ac(8 * l2) + 0.1 * ac(16 * l2); if (!best.r || s2 > best.r) { best.r = s2; best.fine = b2; } }
    best.lag = fps * 60 / best.fine;
    // refine phase
    var lagF = best.lag, bo = 0, bs = -1;
    for (var o = 0; o < lagF; o++) { var s = 0; for (var t = o; t < n; t += lagF) { var k2 = Math.round(t); s += e[k2] || 0; } if (s > bs) { bs = s; bo = o; } }
    var beats = []; for (t = bo; t < n; t += lagF) beats.push(+(t / fps).toFixed(3));
    return { bpm: +best.fine.toFixed(2), beats: beats };
  }
  // pick which beat of the bar is the downbeat: the one most chord changes land on.
  // Returns {bpm, beat0 (sec of a downbeat), per}
  function grid(tp, changes, per) {
    per = per || 4; if (!tp) return null;
    var bt = tp.beats, cnt = new Array(per).fill(0), sp = 60 / tp.bpm;
    changes.forEach(function (t) { var k = Math.round((t - bt[0]) / sp); if (Math.abs(bt[0] + k * sp - t) < sp * 0.45) cnt[((k % per) + per) % per]++; });
    var p = 0; for (var i = 1; i < per; i++) if (cnt[i] > cnt[p]) p = i;
    return { bpm: tp.bpm, beat0: +(bt[0] + p * sp).toFixed(3), per: per };
  }
  // lay chords on a bar grid. chords: [{name,t0,t1,i}] sorted. g: {bpm,beat0,per}
  // Returns bars [{n, t0, slots:[{beat, name, i}]}] where slots hold chord changes (beat 0 always filled)
  function bars(chords, g) {
    if (!chords.length || !g || !g.bpm) return [];
    var sp = 60 / g.bpm, bl = sp * g.per;
    var b0 = Math.floor((chords[0].t0 - g.beat0 + sp * 0.5) / bl), end = chords[chords.length - 1].t1 || chords[chords.length - 1].t0 + bl;
    var out = [], ci = 0;
    for (var b = b0; g.beat0 + b * bl < end - sp * 0.5; b++) {
      var bar = { n: out.length + 1, t0: g.beat0 + b * bl, slots: [] };
      for (var k = 0; k < g.per; k++) {
        var bt = bar.t0 + k * sp;
        while (ci + 1 < chords.length && chords[ci + 1].t0 <= bt + sp * 0.5) ci++;
        var c = chords[ci], last = bar.slots[bar.slots.length - 1];
        if (c.t0 > bt + sp * 0.5) continue; // before first chord
        if (!last || last.i !== c.i) bar.slots.push({ beat: k, name: c.name, i: c.i });
      }
      out.push(bar);
      if (out.length > 600) break;
    }
    return out;
  }
  function barSig(b) { return b.slots.map(function (s) { return s.beat + s.name; }).join(','); }
  // group repeated runs of bars: [{bars:[...], times}]
  function barRepeats(bs) {
    var out = [], i = 0, sig = bs.map(barSig);
    while (i < bs.length) {
      var best = null;
      for (var L = 1; L <= 8 && i + 2 * L <= bs.length; L++) {
        var k = 1; while (i + (k + 1) * L <= bs.length && same(sig, i, i + k * L, L)) k++;
        if (k >= 2 && (!best || k * L > best.k * best.L || (k * L === best.k * best.L && L < best.L))) best = { L: L, k: k };
      }
      if (best && (best.L >= 2 || best.k >= 2)) { out.push({ bars: bs.slice(i, i + best.L), times: best.k }); i += best.L * best.k; }
      else { out.push({ bars: [bs[i]], times: 1 }); i++; }
    }
    // join single bars into runs so the layout flows
    var j = []; out.forEach(function (g) { var l = j[j.length - 1]; if (g.times === 1 && l && l.times === 1) l.bars = l.bars.concat(g.bars); else j.push(g); });
    return j;
  }

  // ---- key ----
  var MAJ = [6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88];
  var MIN = [6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
  function corr(a, b) {
    var ma = 0, mb = 0, i; for (i = 0; i < 12; i++) { ma += a[i]; mb += b[i]; } ma /= 12; mb /= 12;
    var n = 0, da = 0, db = 0; for (i = 0; i < 12; i++) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
    return n / Math.sqrt(da * db || 1);
  }
  // chroma: summed chroma (or null), segs: chord list. Returns {root, minor, name, alt}
  function key(ch, segs) {
    var dur = {}; segs = segs || [];
    segs.forEach(function (s) { var k = s.root + (s.q.charAt(0) === 'm' && s.q.indexOf('maj') !== 0 ? 'm' : ''); dur[k] = (dur[k] || 0) + (s.t1 - s.t0); });
    // chord-based chroma when no audio chroma is supplied
    if (!ch) {
      ch = new Float64Array(12);
      segs.forEach(function (s) { var ivs = QUAL[s.q] || QUAL[s.q.charAt(0) === 'm' ? 'm' : '']; ivs.forEach(function (iv) { ch[(s.root + iv) % 12] += s.t1 - s.t0; }); });
    }
    var best = null;
    for (var r = 0; r < 12; r++) {
      [false, true].forEach(function (mi) {
        var prof = mi ? MIN : MAJ, rot = new Float64Array(12);
        for (var i = 0; i < 12; i++) rot[(r + i) % 12] = prof[i];
        var sc = corr(ch, rot);
        // reward time spent on the tonic and the fifth chords
        var tot = 0; for (var k in dur) tot += dur[k];
        if (tot) sc += 0.35 * ((dur[r + (mi ? 'm' : '')] || 0) / tot) + 0.1 * (((dur[(r + 7) % 12] || 0)) / tot);
        if (!best || sc > best.sc) best = { root: r, minor: mi, sc: sc };
      });
    }
    if (!best) return null;
    var rel = best.minor ? { root: (best.root + 3) % 12, minor: false } : { root: (best.root + 9) % 12, minor: true };
    return { root: best.root, minor: best.minor, name: NOTE[best.root] + (best.minor ? 'm' : ''), alt: NOTE[rel.root] + (rel.minor ? 'm' : '') };
  }

  // ---- chart text ----
  // seq: array of chord names. Returns groups [{chords:[..], times:n}]
  function compress(seq) {
    var out = [], i = 0;
    while (i < seq.length) {
      var bestL = 0, bestK = 1, bestCov = 0;
      for (var L = 2; L <= 8 && i + 2 * L <= seq.length; L++) {
        var k = 1;
        while (i + (k + 1) * L <= seq.length && same(seq, i, i + k * L, L)) k++;
        if (k >= 2 && k * L > bestCov) { bestCov = k * L; bestL = L; bestK = k; }
      }
      if (bestL) { out.push({ chords: seq.slice(i, i + bestL), times: bestK }); i += bestL * bestK; }
      else {
        var last = out[out.length - 1];
        if (last && last.times === 1 && last.chords.length < 8) last.chords.push(seq[i]); else out.push({ chords: [seq[i]], times: 1 });
        i++;
      }
    }
    return out;
  }
  function same(a, i, j, L) { for (var k = 0; k < L; k++) if (a[i + k] !== a[j + k]) return false; return true; }
  // Song Finder style: "Am – C – D – E (repeat, x3), F – G"
  function groupsText(groups) {
    return groups.map(function (g) {
      var t = g.chords.join(' – ');
      if (g.times === 2) t += ' (repeat)'; else if (g.times > 2) t += ' (repeat, x' + g.times + ')';
      return t;
    }).join(', ');
  }
  function progression(groups) {
    var loops = groups.filter(function (g) { return g.times > 1; });
    var seen = {}, out = [];
    (loops.length ? loops : groups).forEach(function (g) { var t = g.chords.join(' '); if (!seen[t] && out.length < 3) { seen[t] = 1; out.push(t); } });
    return out.join(' | ');
  }
  function slug(s) { return String(s || '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled'; }

  return { NOTE: NOTE, QUAL: QUAL, STATES: STATES, name: name, parse: parse, transpose: transpose, spellText: spellText,
    fft: fft, chroma: chroma, scores: scores, analyse: analyse, viterbi: viterbi, cleanSegs: cleanSegs, key: key,
    compress: compress, tempo: tempo, grid: grid, bars: bars, barRepeats: barRepeats, groupsText: groupsText, progression: progression, slug: slug };
})();
if (typeof module !== 'undefined') module.exports = Core;
