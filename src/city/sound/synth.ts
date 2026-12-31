/* All sounds of the city are made while they play (audio synthesis): engines from a few waves whose pitch follows the
   speed, wind, sea and rain from filtered noise, birds, steps and small signals. No sound file is loaded. */
import { clamp } from '../engine/maths';

type Loop = { gain: GainNode; set: (level: number, a?: number, b?: number) => void };
export class Synth {
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;
  private readonly loops: Record<string, Loop> = {};
  private volume = 0.7;
  private gentle = false;
  /** sounds are switched off in the app */
  quiet = false;
  private bird = 4;

  /** Browsers allow sound only after a tap or a key. */
  start(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const c = (this.ctx = new AudioContext());
      this.out = c.createGain();
      this.out.gain.value = this.volume * 0.8;
      const safe = c.createDynamicsCompressor();
      safe.threshold.value = -16;
      safe.ratio.value = 6;
      this.out.connect(safe).connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.engine('car', [1, 2, 3, 4.02], ['sawtooth', 'square', 'sawtooth', 'triangle'], [0.5, 0.22, 0.12, 0.2], 26, 128, 420, 2300);
      this.engine('boat', [1, 1.5, 3], ['sawtooth', 'square', 'triangle'], [0.5, 0.2, 0.15], 32, 92, 300, 1100);
      this.engine('plane', [1, 2, 3.01, 6], ['sawtooth', 'sawtooth', 'square', 'triangle'], [0.45, 0.3, 0.1, 0.14], 38, 88, 380, 1500);
      this.hiss('wind', 'bandpass', 380, 0.6);
      this.hiss('sea', 'lowpass', 520, 0.3, 0.11);
      this.hiss('rain', 'highpass', 2400, 0.3);
      this.hiss('town', 'lowpass', 150, 0.4, 0.05);
      this.hiss('tyre', 'bandpass', 900, 2.2);
      this.hiss('splash', 'bandpass', 1500, 0.5);
    } catch {
      this.ctx = null;
    }
  }
  setVolume(v: number, gentle: boolean): void {
    if (this.quiet) v = 0;
    this.volume = v;
    this.gentle = gentle;
    if (this.ctx) this.out.gain.setTargetAtTime(v * (gentle ? 0.45 : 0.8), this.ctx.currentTime, 0.1);
  }
  hold(on: boolean): void {
    if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume());
  }

  private engine(
    name: string,
    parts: number[],
    waves: OscillatorType[],
    mix: number[],
    low: number,
    high: number,
    f0: number,
    f1: number,
  ): void {
    const c = this.ctx!,
      gain = c.createGain(),
      soft = c.createBiquadFilter(),
      osc = parts.map((_, i) => {
        const o = c.createOscillator(),
          g = c.createGain();
        o.type = waves[i]!;
        g.gain.value = mix[i]!;
        o.connect(g).connect(soft);
        o.start();
        return o;
      }),
      // the cylinders: the tone shakes a little
      lfo = c.createOscillator(),
      deep = c.createGain();
    lfo.frequency.value = low / 2;
    deep.gain.value = 0.18;
    lfo.connect(deep).connect(gain.gain);
    lfo.start();
    soft.type = 'lowpass';
    soft.Q.value = 0.8;
    gain.gain.value = 0;
    soft.connect(gain).connect(this.out);
    this.loops[name] = {
      gain,
      // a: turns of the engine, b: how hard it works
      set: (level, a = 0, b = 0) => {
        const t = c.currentTime,
          f = low + (high - low) * a;
        osc.forEach((o, i) => o.frequency.setTargetAtTime(f * parts[i]!, t, 0.05));
        lfo.frequency.setTargetAtTime(f / 2, t, 0.05);
        soft.frequency.setTargetAtTime(f0 + (f1 - f0) * (a * 0.6 + b * 0.4), t, 0.08);
        deep.gain.setTargetAtTime(level * 0.16, t, 0.1);
        gain.gain.setTargetAtTime(level * (0.55 + 0.45 * b), t, 0.08);
      },
    };
  }
  private hiss(name: string, type: BiquadFilterType, f: number, q: number, slow = 0): void {
    const c = this.ctx!,
      s = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      gain = c.createGain();
    s.buffer = this.noise;
    s.loop = true;
    s.playbackRate.value = 0.7 + Math.random() * 0.4;
    filter.type = type;
    filter.frequency.value = f;
    filter.Q.value = q;
    gain.gain.value = 0;
    s.connect(filter).connect(gain);
    if (slow) {
      // waves come and go
      const w = c.createGain(),
        o = c.createOscillator(),
        d = c.createGain();
      o.frequency.value = slow;
      d.gain.value = 0.4;
      w.gain.value = 0.6;
      o.connect(d).connect(w.gain);
      o.start();
      gain.connect(w).connect(this.out);
    } else gain.connect(this.out);
    s.start();
    this.loops[name] = {
      gain,
      set: (level, a = 0.5) => {
        filter.frequency.setTargetAtTime(f * (0.6 + a * 0.9), c.currentTime, 0.1);
        gain.gain.setTargetAtTime(level, c.currentTime, 0.12);
      },
    };
  }
  loop(name: string, level: number, a?: number, b?: number): void {
    if (this.ctx) this.loops[name]?.set(level, a, b);
  }

  private tone(f: number, long: number, o: { type?: OscillatorType; vol?: number; at?: number; to?: number; soft?: number } = {}): void {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + (o.at ?? 0),
      s = c.createOscillator(),
      g = c.createGain();
    s.type = o.type ?? 'sine';
    s.frequency.setValueAtTime(f, t);
    if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + long);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(o.vol ?? 0.12, t + (o.soft ?? 0.012));
    g.gain.exponentialRampToValueAtTime(0.0004, t + long);
    s.connect(g).connect(this.out);
    s.start(t);
    s.stop(t + long + 0.05);
  }
  private puff(long: number, f: number, vol: number, at = 0, type: BiquadFilterType = 'lowpass', to = f): void {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + at,
      s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.noise;
    b.type = type;
    b.frequency.setValueAtTime(f, t);
    b.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, long / 4));
    g.gain.exponentialRampToValueAtTime(0.0004, t + long);
    s.connect(b).connect(g).connect(this.out);
    s.start(t, Math.random() * 2);
    s.stop(t + long + 0.05);
  }
  step(what: string): void {
    const f = { street: 900, walk: 1100, grass: 420, sand: 330, wood: 700, water: 600 }[what] ?? 800;
    this.puff(what === 'grass' || what === 'sand' ? 0.16 : 0.07, f, 0.07, 0, 'lowpass', f * 0.5);
    if (what === 'wood') this.tone(130, 0.08, { vol: 0.05 });
  }
  coin(): void {
    this.tone(988, 0.1, { type: 'triangle', vol: 0.09 });
    this.tone(1319, 0.3, { type: 'triangle', vol: 0.09, at: 0.08 });
  }
  right(): void {
    [523, 659, 784].forEach((f, i) => this.tone(f, 0.35, { type: 'triangle', vol: 0.09, at: i * 0.09 }));
  }
  wrong(): void {
    this.tone(330, 0.22, { vol: 0.08 });
    this.tone(294, 0.3, { vol: 0.08, at: 0.16 });
  }
  win(): void {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.4, { type: 'triangle', vol: 0.1, at: i * 0.12 }));
  }
  tap(): void {
    this.tone(620, 0.06, { vol: 0.05 });
  }
  door(): void {
    this.puff(0.12, 500, 0.18, 0, 'lowpass', 120);
    this.tone(90, 0.12, { vol: 0.1 });
  }
  horn(): void {
    this.tone(392, 0.45, { type: 'square', vol: 0.05, soft: 0.03 });
    this.tone(494, 0.45, { type: 'square', vol: 0.05, soft: 0.03 });
  }
  /** a friendly dog */
  bark(): void {
    for (const i of [0, 1]) {
      this.tone(420, 0.13, { type: 'sawtooth', vol: 0.05, at: i * 0.24, to: 210, soft: 0.02 });
      this.puff(0.12, 900, 0.07, i * 0.24, 'bandpass', 500);
    }
  }
  /** water from a tap */
  water(long = 0.5): void {
    this.puff(long, 2600, 0.05, 0, 'bandpass', 2100);
    this.puff(long, 900, 0.03, 0.02, 'bandpass', 1100);
  }
  sizzle(): void {
    this.puff(0.5, 5200, 0.035, 0, 'highpass', 4300);
  }
  knock(): void {
    for (const i of [0, 1, 2]) {
      this.puff(0.06, 420, 0.28, i * 0.22, 'lowpass', 160);
      this.tone(150, 0.07, { vol: 0.12, at: i * 0.22 });
    }
  }
  /** a smoke alarm, softer than a real one */
  alarm(): void {
    if (this.gentle) return this.tone(880, 0.25, { vol: 0.03 });
    for (const i of [0, 1, 2]) this.tone(2100, 0.12, { type: 'triangle', vol: 0.035, at: i * 0.2 });
  }
  bump(): void {
    this.puff(0.2, 260, 0.2, 0, 'lowpass', 80);
  }
  crack(): void {
    for (let i = 0; i < 5; i++) this.puff(0.09, 700 + i * 240, 0.1, i * 0.035, 'bandpass', 300);
    this.puff(0.5, 1800, 0.09, 0.05, 'bandpass', 500);
  }
  thunder(): void {
    if (this.gentle) return;
    this.puff(3.2, 170, 0.22, 0, 'lowpass', 45);
    this.puff(2.2, 110, 0.18, 0.5, 'lowpass', 40);
  }
  /** birds by day, crickets at night */
  life(dt: number, green: number, night: number): void {
    if (!this.ctx) return;
    this.bird -= dt * (0.4 + green);
    if (this.bird > 0) return;
    this.bird = 1.6 + Math.random() * 5;
    if (night > 0.5) {
      for (let i = 0; i < 4; i++) this.tone(4300, 0.04, { vol: 0.008, at: i * 0.07 });
      return;
    }
    const f = 2100 + Math.random() * 1700,
      n = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++)
      this.tone(f * (1 + Math.random() * 0.2), 0.11, {
        vol: 0.012 * clamp(green + 0.3),
        at: i * 0.15,
        to: f * (0.8 + Math.random() * 0.5),
      });
  }
}
