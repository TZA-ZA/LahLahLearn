/* Turns sound into one loudness number every 40 milliseconds. The sound itself is thrown away here and never leaves this small program. */
class Loudness extends AudioWorkletProcessor {
  constructor() {
    super();
    this.sum = 0;
    this.n = 0;
  }
  process(inputs) {
    const c = inputs[0] && inputs[0][0];
    if (c) {
      for (let i = 0; i < c.length; i++) this.sum += c[i] * c[i];
      this.n += c.length;
      if (this.n >= sampleRate * 0.04) {
        this.port.postMessage([currentTime * 1000, Math.sqrt(this.sum / this.n)]);
        this.sum = 0;
        this.n = 0;
      }
    }
    return true;
  }
}
registerProcessor('ll-loudness', Loudness);
