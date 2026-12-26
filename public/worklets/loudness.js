/* Turns sound into two numbers every 40 milliseconds: how loud it is, and how high a voice is (0 when it is no voice).
   The sound itself is thrown away here and never leaves this small program. */
const WIDE = 256,
  /** the lowest voice it knows, in steps of the slower sound below */
  LOW = 92;
class Loudness extends AudioWorkletProcessor {
  constructor() {
    super();
    this.sum = 0;
    this.n = 0;
    // every few samples become one, about 8,000 a second. That is plenty for the pitch of a voice
    this.every = Math.max(1, Math.round(sampleRate / 8000));
    this.part = 0;
    this.k = 0;
    this.kept = new Float32Array(WIDE + LOW + 2);
    this.at = 0;
  }
  /** A voice repeats itself. This looks for the shortest step after which the sound looks the same again. */
  pitch() {
    const size = this.kept.length,
      x = new Float32Array(size);
    for (let i = 0; i < size; i++) x[i] = this.kept[(this.at + i) % size];
    let own = 0;
    for (let i = 0; i < WIDE; i++) own += x[i] * x[i];
    if (own / WIDE < 1e-8) return 0;
    const like = new Float32Array(LOW + 2);
    let best = 0,
      dipped = false,
      moved = own;
    for (let lag = 1; lag <= LOW + 1; lag++) {
      moved += x[lag + WIDE - 1] ** 2 - x[lag - 1] ** 2;
      let both = 0;
      for (let i = 0; i < WIDE; i++) both += x[i] * x[i + lag];
      like[lag] = both / Math.sqrt(own * Math.max(moved, 1e-9));
      // the first few steps are always alike
      if (like[lag] < 0.5) dipped = true;
      if (!dipped) like[lag] = 0;
      else if (like[lag] > best) best = like[lag];
    }
    if (best < 0.75) return 0;
    for (let lag = 2; lag <= LOW; lag++) {
      const a = like[lag - 1],
        b = like[lag],
        c = like[lag + 1];
      if (b < best * 0.9 || b < a || b < c) continue;
      // the true top lies between two steps
      const off = (a - c) / (2 * (a - 2 * b + c) || 1);
      return sampleRate / this.every / (lag + Math.max(-0.5, Math.min(0.5, off)));
    }
    return 0;
  }
  process(inputs) {
    const c = inputs[0] && inputs[0][0];
    if (c) {
      for (let i = 0; i < c.length; i++) {
        this.sum += c[i] * c[i];
        this.part += c[i];
        if (++this.k === this.every) {
          this.kept[this.at] = this.part / this.k;
          this.at = (this.at + 1) % this.kept.length;
          this.part = this.k = 0;
        }
      }
      this.n += c.length;
      if (this.n >= sampleRate * 0.04) {
        this.port.postMessage([currentTime * 1000, Math.sqrt(this.sum / this.n), this.pitch()]);
        this.sum = 0;
        this.n = 0;
      }
    }
    return true;
  }
}
registerProcessor('ll-loudness', Loudness);
