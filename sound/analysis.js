// Live Sound Helper: sound analysis (no desk-specific words here).
// Works in the browser (window.LSA) and in Node for tests (module.exports).
(function (root) {
  'use strict';

  // 1/3-octave centres used by the Qu-16 and SQ GEQ (28 bands, 31 Hz to 16 kHz).
  const GEQ_BANDS = [31.5, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630,
    800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000, 12500, 16000];

  // Zones shown on the balance strip. lo/hi are 1/3-octave centres included.
  // target = rough level (dB, per 1/3-octave band) of a balanced live band as a phone hears it,
  // relative to the other zones. These are rules of thumb, not measurements.
  const ZONES = [
    { key: 'boom',  label: 'Boom',  lo: 50,   hi: 125,   target: 3 },
    { key: 'mud',   label: 'Mud',   lo: 200,  hi: 500,   target: 1 },
    { key: 'boxy',  label: 'Boxy',  lo: 630,  hi: 1000,  target: -1 },
    { key: 'mids',  label: 'Voice', lo: 1250, hi: 2500,  target: -3 },
    { key: 'harsh', label: 'Harsh', lo: 3150, hi: 5000,  target: -6 },
    { key: 'air',   label: 'Air',   lo: 6300, hi: 12500, target: -11 },
  ];

  function fmtHz(f) {
    if (f >= 1000) {
      const k = f / 1000;
      return (Math.abs(k - Math.round(k)) < 0.05 ? Math.round(k) : k.toFixed(1).replace(/\.0$/, '')) + 'k';
    }
    return String(Math.round(f));
  }

  function nearestGeqBand(f) {
    let best = GEQ_BANDS[0], bestD = Infinity;
    for (const b of GEQ_BANDS) {
      const d = Math.abs(Math.log2(f / b));
      if (d < bestD) { bestD = d; best = b; }
    }
    return best;
  }

  // A-weighting in dB for frequency f (IEC 61672).
  function aWeightDb(f) {
    if (f <= 0) return -200;
    const f2 = f * f;
    const ra = (12194 ** 2 * f2 * f2) /
      ((f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2));
    return 20 * Math.log10(ra) + 2.0;
  }

  // C-weighting in dB (IEC 61672).
  function cWeightDb(f) {
    if (f <= 0) return -200;
    const f2 = f * f;
    const rc = (12194 ** 2 * f2) / ((f2 + 20.6 ** 2) * (f2 + 12194 ** 2));
    return 20 * Math.log10(rc) + 0.06;
  }
  function weightDb(f, w) { return w === 'C' ? cWeightDb(f) : w === 'Z' ? 0 : aWeightDb(f); }

  // spectrumDb: Float32Array of dBFS per FFT bin (as from AnalyserNode.getFloatFrequencyData)
  // Returns power per 1/3-octave GEQ band in dB, plus A-weighted overall level in dBFS.
  function bandLevels(spectrumDb, sampleRate, fftSize, weighting) {
    const binHz = sampleRate / fftSize;
    const n = spectrumDb.length;
    const bands = new Float64Array(GEQ_BANDS.length);
    let aSum = 0;
    const edge = Math.pow(2, 1 / 6);
    for (let i = 0; i < GEQ_BANDS.length; i++) {
      const lo = GEQ_BANDS[i] / edge, hi = GEQ_BANDS[i] * edge;
      let p = 0;
      const b0 = Math.max(1, Math.floor(lo / binHz)), b1 = Math.min(n - 1, Math.ceil(hi / binHz));
      for (let b = b0; b <= b1; b++) {
        const f = b * binHz;
        if (f < lo || f >= hi) continue;
        p += Math.pow(10, spectrumDb[b] / 10);
      }
      // Very low bands may contain no bin centre: borrow the nearest bin.
      if (p === 0) p = Math.pow(10, spectrumDb[Math.min(n - 1, Math.max(1, Math.round(GEQ_BANDS[i] / binHz)))] / 10);
      bands[i] = 10 * Math.log10(p + 1e-20);
    }
    for (let b = 1; b < n; b++) {
      const f = b * binHz;
      if (f < 20 || f > 20000) continue;
      aSum += Math.pow(10, (spectrumDb[b] + weightDb(f, weighting)) / 10);
    }
    return { bands, aWeightedDbfs: 10 * Math.log10(aSum + 1e-20) };
  }

  // Zone excess: how far each zone sits above (+) or below (-) the balanced shape, in dB.
  function zoneExcess(bandsDb) {
    const zl = ZONES.map(z => {
      let p = 0, c = 0;
      GEQ_BANDS.forEach((f, i) => { if (f >= z.lo && f <= z.hi) { p += Math.pow(10, bandsDb[i] / 10); c++; } });
      return 10 * Math.log10(p / Math.max(1, c) + 1e-20);
    });
    const meanL = zl.reduce((a, b) => a + b, 0) / zl.length;
    const meanT = ZONES.reduce((a, z) => a + z.target, 0) / ZONES.length;
    const out = {};
    ZONES.forEach((z, i) => { out[z.key] = (zl[i] - meanL) - (z.target - meanT); });
    return out;
  }

  // Loudest GEQ band inside a zone (used to name the frequency in a tip).
  function peakBandInZone(bandsDb, zoneKey) {
    const z = ZONES.find(q => q.key === zoneKey);
    let best = null, bestV = -Infinity;
    GEQ_BANDS.forEach((f, i) => { if (f >= z.lo && f <= z.hi && bandsDb[i] > bestV) { bestV = bandsDb[i]; best = f; } });
    return best;
  }

  // Narrow-peak finder for feedback: the strongest bin from 150 Hz to 12 kHz that stands well above
  // the bins around it (within +/- 1/3 octave, skipping the peak's own few bins).
  function findNarrowPeak(spectrumDb, sampleRate, fftSize) {
    const binHz = sampleRate / fftSize;
    const n = spectrumDb.length;
    const b0 = Math.ceil(150 / binHz), b1 = Math.min(n - 2, Math.floor(12000 / binHz));
    let best = -1, bestV = -Infinity;
    for (let b = b0; b <= b1; b++) {
      const v = spectrumDb[b];
      if (v > bestV && v >= spectrumDb[b - 1] && v >= spectrumDb[b + 1]) { bestV = v; best = b; }
    }
    if (best < 0) return null;
    const w = Math.pow(2, 1 / 3);
    const lo = Math.max(1, Math.floor(best / w)), hi = Math.min(n - 1, Math.ceil(best * w));
    const skip = Math.max(3, Math.round(best * 0.03));
    const around = [];
    for (let b = lo; b <= hi; b++) if (Math.abs(b - best) > skip) around.push(spectrumDb[b]);
    around.sort((a, b) => a - b);
    const median = around.length ? around[Math.floor(around.length / 2)] : bestV;
    // Parabolic interpolation for a finer frequency.
    const a = spectrumDb[best - 1], c = spectrumDb[best + 1];
    const denom = a - 2 * bestV + c;
    const shift = denom !== 0 ? 0.5 * (a - c) / denom : 0;
    return { freq: (best + shift) * binHz, level: bestV, prominence: bestV - median };
  }

  // Stateful detector: feed it one frame at a time; it smooths, holds and picks one problem.
  class Detector {
    constructor(opts = {}) {
      this.limit = opts.limit ?? 98;
      this.weighting = opts.weighting || 'A'; // 'A', 'C' or 'Z'          // dB(A), user's loudness limit
      this.calOffset = opts.calOffset ?? 120; // dBFS -> rough dB SPL (typical phone MEMS mic)
      this.quietDb = opts.quietDb ?? 70;      // below this, no tone tips (band not playing)
      this.smooth = null;                      // smoothed band levels
      this.excessS = null;                     // smoothed zone excess
      this.levelS = null;
      this.ring = null;                        // {freq, since, lastLevel}
      this.flagSince = {};                     // key -> time first seen over threshold
      this.lastFrameT = null;
    }

    // t in seconds. Returns a snapshot for the screen.
    update(spectrumDb, sampleRate, fftSize, t) {
      const dt = this.lastFrameT == null ? 0.1 : Math.min(1, Math.max(0.01, t - this.lastFrameT));
      this.lastFrameT = t;
      const { bands, aWeightedDbfs } = bandLevels(spectrumDb, sampleRate, fftSize, this.weighting);
      const spl = aWeightedDbfs + this.calOffset;

      // Smoothing: level ~1 s, tone balance ~4 s (so single hits and fills don't trigger tips).
      const kL = 1 - Math.exp(-dt / 1.0), kB = 1 - Math.exp(-dt / 4.0);
      this.levelS = this.levelS == null ? spl : this.levelS + kL * (spl - this.levelS);
      if (!this.smooth) this.smooth = Float64Array.from(bands);
      else for (let i = 0; i < bands.length; i++) {
        // Smooth in power, not dB, so loud moments count properly.
        const pS = Math.pow(10, this.smooth[i] / 10), p = Math.pow(10, bands[i] / 10);
        this.smooth[i] = 10 * Math.log10(pS + kB * (p - pS) + 1e-20);
      }
      const ex = zoneExcess(this.smooth);
      this.excessS = ex;

      const problems = [];
      const playing = this.levelS >= this.quietDb;

      // Feedback ringing: same narrow peak held for over 1 s, standing 18 dB+ above its neighbours.
      const pk = findNarrowPeak(spectrumDb, sampleRate, fftSize);
      if (pk && pk.prominence >= 18 && pk.level + this.calOffset > 55) {
        if (this.ring && Math.abs(Math.log2(pk.freq / this.ring.freq)) < 0.03) {
          this.ring.freq = 0.8 * this.ring.freq + 0.2 * pk.freq;
          this.ring.lastLevel = pk.level;
        } else {
          this.ring = { freq: pk.freq, since: t, lastLevel: pk.level };
        }
      } else if (this.ring && t - (this.ring.seen ?? t) > 0.3) {
        this.ring = null;
      }
      if (this.ring) this.ring.seen = t;
      if (this.ring && t - this.ring.since >= 1.0) {
        problems.push({ key: 'feedback', score: 100, freq: this.ring.freq, band: nearestGeqBand(this.ring.freq) });
      }

      if (this.levelS > this.limit) {
        // Well over the limit beats tone tips; just over it, the red meter says enough.
        problems.push({ key: 'loud', score: this.levelS - this.limit >= 3 ? 50 + (this.levelS - this.limit) : 1.5, level: this.levelS });
      }

      if (playing) {
        const cand = [];
        const TH = 4; // dB over the balanced shape before we say anything
        if (ex.boom > TH + 1) cand.push({ key: 'boom', score: ex.boom - TH - 1 });
        if (ex.mud > TH) cand.push({ key: 'mud', score: ex.mud - TH, band: peakBandInZone(this.smooth, 'mud') });
        if (ex.boxy > TH) cand.push({ key: 'boxy', score: ex.boxy - TH, band: peakBandInZone(this.smooth, 'boxy') });
        if (ex.harsh > TH) cand.push({ key: 'harsh', score: ex.harsh - TH + 0.5, band: peakBandInZone(this.smooth, 'harsh') });
        // Buried vocal: the voice clarity range is low while the lows or low mids are heavy.
        if (ex.mids < -TH && (ex.mud > 1 || ex.boxy > 1 || ex.boom > 2)) cand.push({ key: 'vocal', score: -ex.mids - TH + 0.5 });
        else if (ex.mids < -TH - 2) cand.push({ key: 'vocal', score: -ex.mids - TH - 2 });
        if (ex.air < -TH - 3 && ex.harsh < 0) cand.push({ key: 'dull', score: (-ex.air - TH - 3) * 0.5 });

        // A problem must last 3 s before it becomes a tip.
        const now = new Set(cand.map(c => c.key));
        for (const k of Object.keys(this.flagSince)) if (!now.has(k)) delete this.flagSince[k];
        for (const c of cand) {
          if (this.flagSince[c.key] == null) this.flagSince[c.key] = t;
          if (t - this.flagSince[c.key] >= 3) problems.push(c);
        }
      } else {
        this.flagSince = {};
      }

      problems.sort((a, b) => b.score - a.score);
      return {
        level: this.levelS,
        levelNow: spl,
        rawBands: bands,
        playing,
        excess: ex,
        bands: this.smooth,
        problems,
        peak: pk,
      };
    }
  }

  const api = { GEQ_BANDS, ZONES, fmtHz, nearestGeqBand, aWeightDb, cWeightDb, weightDb, bandLevels, zoneExcess, peakBandInZone, findNarrowPeak, Detector };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LSA = api;
})(typeof window !== 'undefined' ? window : globalThis);
