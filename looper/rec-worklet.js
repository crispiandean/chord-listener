// Gig Bag Looper: passes the mic's samples to the page in chunks, each with the audio frame it started on,
// so a recording can be cut to the exact frames of the loop.
class GigBagLooperRec extends AudioWorkletProcessor {
  constructor() { super(); this.size = 2048; this.buf = new Float32Array(this.size); this.n = 0; this.start = 0; }
  flush() {
    if (!this.n) return;
    const d = this.n === this.size ? this.buf : this.buf.slice(0, this.n);
    this.port.postMessage({ f: this.start, d: d }, [d.buffer]);
    this.buf = new Float32Array(this.size); this.n = 0;
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) { this.flush(); return true; }
    if (this.n && currentFrame !== this.start + this.n) this.flush(); // a gap: start a new chunk
    if (!this.n) this.start = currentFrame;
    this.buf.set(ch, this.n); this.n += ch.length;
    if (this.n >= this.size) this.flush();
    return true;
  }
}
registerProcessor('gb-looper-rec', GigBagLooperRec);
