/* How fast is the child breathing? Works on loudness numbers only (about 25 a second), never on sound.
   Breathing is a slow, regular rise and fall. The rhythm is found by sliding the curve over itself. */

export type BreathState = 'listening' | 'quiet' | 'calm' | 'steady' | 'fast';
export interface BreathReading {
  state: BreathState;
  /** breaths a minute */
  rate: number | null;
}
export interface Rhythm {
  kind: 'quiet' | 'noisy' | 'unsure' | 'heard';
  rate: number;
  sure: number;
}

/** The most breaths a minute that are usual at rest, by age, from the tables that doctors use for children. */
export const atRest = (age: number): number => (age <= 2 ? 37 : age <= 5 ? 28 : age <= 11 ? 25 : 20);
/** From here on the breathing is fast. `usual` is this child's own speed, when it is known. */
export function fastFrom(age: number, usual = 0): number {
  const top = atRest(age);
  return usual ? Math.min(top * 1.35, Math.max(top + 2, usual * 1.4)) : Math.round(top * 1.2);
}

const middle = (v: number[]): number => {
  const s = [...v].sort((a, b) => a - b),
    m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
const smooth = (v: number[], before: number, after: number): number[] => {
  const sum = [0];
  for (const x of v) sum.push(sum[sum.length - 1]! + x);
  return v.map((_, i) => {
    const a = Math.max(0, i - before),
      b = Math.min(v.length, i + after + 1);
    return (sum[b]! - sum[a]!) / (b - a);
  });
};

/** How long the longer sounds last, in seconds. One moment of quiet inside a sound does not end it. */
function lengths(loud: number[], floor: number, hz: number): number {
  const high = [...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.97)]!,
    half = floor + (high - floor) * 0.4,
    runs: number[] = [];
  let n = 0;
  loud.forEach((v, i) => {
    if (v > half || (n && (loud[i + 1] ?? 0) > half)) n++;
    else {
      if (n) runs.push(n);
      n = 0;
    }
  });
  if (n) runs.push(n);
  runs.sort((a, b) => b - a);
  return (runs[Math.floor(runs.length * 0.3)] ?? 0) / hz;
}

/** Looks for a breathing rhythm between 10 and 75 a minute. Needs at least 14 seconds. */
export function rhythm(loud: number[], hz = 25): Rhythm | null {
  if (loud.length < hz * 14) return null;
  const none = (kind: Rhythm['kind']): Rhythm => ({ kind, rate: 0, sure: 0 }),
    w = Math.max(1, Math.round(hz * 0.12)),
    soft = smooth(loud, w, w),
    order = [...soft].sort((a, b) => a - b),
    share = (p: number): number => order[Math.min(order.length - 1, Math.floor(order.length * p))]!,
    top = share(0.95),
    floor = share(0.1);
  // Between two breaths there is nearly nothing to hear. So the breaths themselves have to stand out, however soft they are
  if (top < 0.0004 || top < floor * 1.35) return none('quiet');
  // a clock, steps and a dripping tap are regular too, but each of their sounds is over at once. A breath takes its time
  if (lengths(loud, floor, hz) < 0.15) return none('noisy');
  // a door, a toy that bangs and one very deep breath count no more than a usual breath
  const most = floor + (share(0.88) - floor) * 0.8,
    curve = smooth(
      soft.map(v => Math.min(v, most)),
      1,
      1,
    ),
    // slow changes of the whole room are taken away
    base = smooth(curve, Math.round(hz * 4), Math.round(hz * 4)),
    x = curve.map((v, i) => v - base[i]!),
    power = x.reduce((n, v) => n + v * v, 0);
  if (!power) return none('quiet');
  const fast = smooth(x, Math.round(hz * 0.2), Math.round(hz * 0.2)),
    rest = x.reduce((n, v, i) => n + (v - fast[i]!) ** 2, 0);
  if (rest / power > 0.5) return none('noisy');
  const from = Math.max(3, Math.round(hz * 0.8)),
    // at least three and a half breaths have to fit in
    to = Math.min(Math.round(hz * 6), Math.floor(x.length / 3.5)),
    like: number[] = [];
  for (let lag = 0; lag <= Math.min(to * 1.05, x.length - 2); lag++) {
    let a = 0,
      p = 0,
      q = 0;
    for (let i = 0; i + lag < x.length; i++) {
      a += x[i]! * x[i + lag]!;
      p += x[i]! ** 2;
      q += x[i + lag]! ** 2;
    }
    like[lag] = a / Math.sqrt(p * q || 1);
  }
  const peaks: number[] = [];
  let best = 0;
  for (let lag = from; lag <= to; lag++) {
    if (like[lag]! > (like[lag - 1] ?? 0) && like[lag]! >= (like[lag + 1] ?? 0)) {
      peaks.push(lag);
      if (like[lag]! > best) best = like[lag]!;
    }
  }
  if (best < 0.3) return none(top < floor * 2 ? 'quiet' : 'unsure');
  let at = peaks.find(p => like[p]! >= best * 0.8)!;
  // breathing in and out can each make a sound. When every second bump fits clearly better, two bumps are one breath
  const twice = peaks.find(p => Math.abs(p - at * 2) <= Math.max(2, at * 0.12));
  if (twice && like[twice]! > like[at]! * 1.06) at = twice;
  return { kind: 'heard', rate: (60 * hz) / at, sure: like[at]! };
}

export class BreathReader {
  private loud: number[] = [];
  private voice: boolean[] = [];
  private times: number[] = [];
  private rates: number[] = [];
  private level = 0;
  private fastFor = 0;
  private limit: number;
  reading: BreathReading = { state: 'listening', rate: null };

  constructor(
    private age = 4,
    usual = 0,
  ) {
    this.limit = fastFrom(age, usual);
  }

  /** `t` in milliseconds, `v` how loud, `pitch` how high a voice is, or 0 when it is none */
  push(t: number, v: number, pitch = 0): void {
    this.loud.push(v);
    this.voice.push(pitch > 0);
    this.times.push(t);
    if (this.loud.length > 1000) {
      this.loud.shift();
      this.voice.shift();
      this.times.shift();
    }
  }
  /** Breath has no pitch. When much of what can be heard has one, somebody talks, sings or cries. */
  private talk(): boolean {
    const v = [...this.loud].sort((a, b) => a - b),
      low = v[Math.floor(v.length * 0.1)]!,
      from = low + (v[Math.floor(v.length * 0.95)]! - low) * 0.3;
    let all = 0,
      with_ = 0;
    this.loud.forEach((x, i) => {
      if (x < from) return;
      all++;
      if (this.voice[i]) with_++;
    });
    return with_ > all * 0.3;
  }
  /** the last few seconds, for the picture of the breath */
  curve(n = 240): number[] {
    return this.loud.slice(-n);
  }

  /** Call every five seconds or so. Says true when the child has been breathing fast for a while. */
  check(): boolean {
    const n = this.times.length,
      span = n > 1 ? this.times[n - 1]! - this.times[0]! : 0,
      hz = span > 0 ? ((n - 1) * 1000) / span : 25,
      r = rhythm(this.loud, hz);
    if (!r) return false;
    if (r.kind !== 'heard' || this.talk()) {
      this.fastFor = 0;
      this.rates = [];
      this.reading = { state: r.kind === 'quiet' ? 'quiet' : 'listening', rate: null };
      return false;
    }
    this.rates.push(r.rate);
    if (this.rates.length > 3) this.rates.shift();
    const rate = middle(this.rates),
      last = this.loud.slice(-Math.round(hz * 8)),
      now = last.reduce((a, b) => a + b, 0) / last.length;
    this.level ||= now;
    // quick and much louder than before is hard breathing, also a little below the limit
    const heavy = now > this.level * 1.9 && rate >= this.limit * 0.78;
    if (!heavy && rate < this.limit * 0.83) this.level += (now - this.level) * 0.1;
    const fast = rate >= this.limit || heavy;
    this.fastFor = fast ? this.fastFor + 1 : 0;
    this.reading = { state: fast ? 'fast' : rate <= atRest(this.age) ? 'calm' : 'steady', rate };
    return this.fastFor >= 3;
  }
}
