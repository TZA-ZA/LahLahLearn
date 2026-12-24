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

/** Looks for a breathing rhythm between 10 and 65 a minute. Needs at least 20 seconds. */
export function rhythm(loud: number[], hz = 25): Rhythm | null {
  if (loud.length < hz * 20) return null;
  const none = (kind: Rhythm['kind']): Rhythm => ({ kind, rate: 0, sure: 0 });
  // a door or a toy that bangs is cut off, so that it does not count as a breath
  const mid = middle(loud),
    top = mid + 4 * middle(loud.map(v => Math.abs(v - mid))),
    w = Math.max(1, Math.round(hz * 0.12)),
    curve = smooth(
      loud.map(v => Math.min(v, top)),
      w,
      w,
    ),
    level = middle(curve);
  if (level < 0.0025) return none('quiet');
  // slow changes of the whole room are taken away
  const base = smooth(curve, Math.round(hz * 4), Math.round(hz * 4)),
    x = curve.map((v, i) => v - base[i]!),
    power = x.reduce((n, v) => n + v * v, 0);
  if (Math.sqrt(power / x.length) < level * 0.04) return none('quiet');
  const fast = smooth(x, Math.round(hz * 0.2), Math.round(hz * 0.2)),
    rest = x.reduce((n, v, i) => n + (v - fast[i]!) ** 2, 0);
  if (rest / power > 0.5) return none('noisy');
  const from = Math.max(3, Math.round(hz * 0.92)),
    to = Math.round(hz * 6),
    like: number[] = [];
  for (let lag = 0; lag <= to * 1.05; lag++) {
    let a = 0;
    for (let i = 0; i + lag < x.length; i++) a += x[i]! * x[i + lag]!;
    like[lag] = a / ((power * (x.length - lag)) / x.length);
  }
  let best = 0,
    at = 0;
  const peaks: number[] = [];
  for (let lag = from; lag <= to; lag++) {
    if (like[lag]! > (like[lag - 1] ?? 0) && like[lag]! >= (like[lag + 1] ?? 0)) peaks.push(lag);
    if (like[lag]! > best) best = like[lag]!;
  }
  if (best < 0.3) return none('unsure');
  at = peaks.find(p => like[p]! >= best * 0.88) ?? 0;
  if (!at) return none('unsure');
  // breathing in and out can each make a sound. When every second bump fits clearly better, two bumps are one breath
  const twice = peaks.find(p => Math.abs(p - at * 2) <= Math.max(2, at * 0.12));
  if (twice && like[twice]! > like[at]! * 1.04) at = twice;
  return { kind: 'heard', rate: (60 * hz) / at, sure: best };
}

export class BreathReader {
  private loud: number[] = [];
  private times: number[] = [];
  private rates: number[] = [];
  private level = 0;
  private fastFor = 0;
  reading: BreathReading = { state: 'listening', rate: null };

  /** `t` in milliseconds */
  push(t: number, v: number): void {
    this.loud.push(v);
    this.times.push(t);
    if (this.loud.length > 1000) {
      this.loud.shift();
      this.times.shift();
    }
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
    if (r.kind !== 'heard') {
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
    const heavy = now > this.level * 1.9 && rate >= 26;
    if (!heavy && rate < 28) this.level += (now - this.level) * 0.1;
    const fast = rate >= 34 || heavy;
    this.fastFor = fast ? this.fastFor + 1 : 0;
    this.reading = { state: fast ? 'fast' : rate <= 28 ? 'calm' : 'steady', rate };
    return this.fastFor >= 3;
  }
}
