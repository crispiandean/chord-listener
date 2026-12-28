// Gig Bag Looper: the sums, kept apart from the page so they can be tested.
(function (G) {
  var LP = {};
  // frames in a loop of `bars` bars of `bpb` beats at `bpm`
  LP.loopFrames = function (bars, bpb, bpm, sr) { return Math.round(bars * bpb * 60 / bpm * sr); };
  // where in the loop (in frames) the moment `at` falls, for a loop that started at T0
  LP.offset = function (at, T0, len) { return ((at - T0) % len + len) % len; };
  // the next loop start at least `lead` frames from now
  LP.nextStart = function (now, T0, len, lead) { var k = Math.ceil((now + lead - T0) / len); return T0 + k * len; };

  // Line-up test: how late the recording hears each click.
  // data: the recording; clicks: frames in it where each click was sent out; search: seconds to look after each click.
  // Returns {ok, ms, found, spread} where ms is the middle of the delays found.
  LP.measure = function (data, sr, clicks, search, tol) {
    var win = Math.round(search * sr), pre = Math.round(0.04 * sr), delays = [];
    for (var i = 0; i < clicks.length; i++) {
      var c = clicks[i], s = 0, k, a = Math.max(0, c - pre);
      for (k = a; k < c; k++) s += Math.abs(data[k] || 0);
      var noise = c > a ? s / (c - a) : 0, peak = 0, end = Math.min(data.length, c + win);
      for (k = c; k < end; k++) { var v = Math.abs(data[k]); if (v > peak) peak = v; }
      if (peak < 0.01 || peak < noise * 5) continue;
      var thr = noise + 0.3 * (peak - noise);
      for (k = c; k < end; k++) if (Math.abs(data[k]) >= thr) { delays.push((k - c) / sr); break; }
    }
    if (!delays.length) return { ok: false, found: 0 };
    var d = delays.slice().sort(function (x, y) { return x - y; }), mid = d[Math.floor(d.length / 2)];
    var dev = d.map(function (x) { return Math.abs(x - mid); }).sort(function (x, y) { return x - y; });
    var spread = dev[Math.floor(dev.length / 2)];
    return { ok: d.length >= Math.ceil(clicks.length * 0.6) && spread <= tol, ms: Math.round(mid * 1000), found: d.length, spread: Math.round(spread * 1000) };
  };
  G.LP = LP;
})(window);
