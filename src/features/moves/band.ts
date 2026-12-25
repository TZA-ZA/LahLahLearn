/* A small band that plays along with the films, exactly on their beat. Everything is made here, no sound files. */
import { sfxCtx } from '../../app/sound/effects.js';
import { BEAT, type Routine } from './data';

type Note = [beat: number, tone: number, long: number];
interface Style {
  root: number;
  chords: number[][];
  tune: Note[];
  voice: OscillatorType;
  drum: number[];
  loud: number;
}
/* tones count half steps from the root; one pattern is eight beats long */
const major = (d: number): number[] => [d, d + 4, d + 7];
const minor = (d: number): number[] => [d, d + 3, d + 7];
const STYLES: Record<Routine['tune'], Style> = {
  happy: {
    root: 261.6,
    chords: [major(0), minor(-3), major(5), major(7)],
    tune: [
      [0, 12, 0.9],
      [1, 16, 0.5],
      [1.5, 14, 0.5],
      [2, 12, 0.9],
      [3, 9, 0.9],
      [4, 9, 0.5],
      [4.5, 12, 0.5],
      [5, 14, 0.9],
      [6, 16, 0.5],
      [6.5, 14, 0.5],
      [7, 11, 0.9],
    ],
    voice: 'triangle',
    drum: [0, 1, 2, 3, 4, 5, 6, 7],
    loud: 1,
  },
  animal: {
    root: 220,
    chords: [major(0), major(0), major(5), major(7)],
    tune: [
      [0, 0, 0.5],
      [0.5, 4, 0.5],
      [1, 7, 0.9],
      [2, 9, 0.5],
      [2.5, 7, 0.5],
      [3, 4, 0.9],
      [4, 5, 0.5],
      [4.5, 9, 0.5],
      [5, 12, 0.9],
      [6, 11, 0.5],
      [6.5, 7, 0.5],
      [7, 2, 0.9],
    ],
    voice: 'triangle',
    drum: [0, 2, 4, 6],
    loud: 1,
  },
  calm: {
    root: 220,
    chords: [major(0), minor(-3), major(5), major(0)],
    tune: [
      [0, 12, 1.8],
      [2, 7, 1.8],
      [4, 9, 1.8],
      [6, 7, 1.8],
    ],
    voice: 'sine',
    drum: [],
    loud: 0.8,
  },
  robot: {
    root: 246.9,
    chords: [major(0), major(0), minor(2), major(7)],
    tune: [
      [0, 0, 0.3],
      [0.5, 12, 0.3],
      [1, 7, 0.3],
      [2, 0, 0.3],
      [2.5, 12, 0.3],
      [3, 7, 0.3],
      [4, 2, 0.3],
      [4.5, 14, 0.3],
      [5, 9, 0.3],
      [6, 7, 0.3],
      [6.5, 11, 0.3],
      [7, 14, 0.3],
    ],
    voice: 'square',
    drum: [0, 1, 2, 3, 4, 5, 6, 7],
    loud: 0.5,
  },
  jungle: {
    root: 293.7,
    chords: [major(0), major(5), major(0), major(7)],
    tune: [
      [0, 7, 0.4],
      [0.5, 7, 0.4],
      [1, 9, 0.4],
      [1.5, 7, 0.4],
      [2, 4, 0.9],
      [3, 0, 0.9],
      [4, 5, 0.4],
      [4.5, 5, 0.4],
      [5, 9, 0.4],
      [5.5, 5, 0.4],
      [6, 2, 0.9],
      [7, 7, 0.9],
    ],
    voice: 'sine',
    drum: [0, 1.5, 2, 3, 4, 5.5, 6, 7],
    loud: 1.1,
  },
};

export class Band {
  private ctx: AudioContext | null;
  private out: GainNode | null = null;
  private next = 0;
  private timer = 0;
  private from = 0;
  private rate = 1;
  private style: Style;
  constructor(tune: Routine['tune']) {
    this.style = STYLES[tune];
    this.ctx = (sfxCtx() as AudioContext | null) ?? null;
  }
  /** Beat number `beat` is happening now. */
  play(beat: number, rate: number): void {
    const c = this.ctx;
    if (!c) return;
    this.stop();
    this.out = c.createGain();
    this.out.gain.value = 0.16;
    this.out.connect(c.destination);
    this.rate = rate;
    this.from = c.currentTime - (beat * BEAT) / rate;
    this.next = Math.ceil(beat * 2) / 2;
    this.timer = window.setInterval(() => this.ahead(), 60);
    this.ahead();
  }
  /** Quieter while a voice is speaking. */
  soft(on: boolean): void {
    if (this.out && this.ctx) this.out.gain.setTargetAtTime(on ? 0.05 : 0.16, this.ctx.currentTime, 0.12);
  }
  stop(): void {
    window.clearInterval(this.timer);
    const o = this.out,
      c = this.ctx;
    this.out = null;
    if (!o || !c) return;
    o.gain.cancelScheduledValues(c.currentTime);
    o.gain.setTargetAtTime(0, c.currentTime, 0.04);
    window.setTimeout(() => o.disconnect(), 300);
  }
  private ahead(): void {
    const c = this.ctx;
    if (!c || !this.out) return;
    for (;;) {
      const at = this.from + (this.next * BEAT) / this.rate;
      if (at > c.currentTime + 0.25) return;
      if (at >= c.currentTime - 0.02) this.beat(this.next, Math.max(at, c.currentTime));
      this.next += 0.5;
    }
  }
  private beat(b: number, at: number): void {
    const s = this.style,
      in8 = ((b % 8) + 8) % 8,
      long = BEAT / this.rate,
      chord = s.chords[Math.floor(b / 4) % s.chords.length]!;
    for (const [n, tone, len] of s.tune)
      if (n === in8) this.note(s.root * 2 ** ((tone + (Math.floor(b / 8) % 2 ? 0 : 0)) / 12), at, len * long, s.voice, 0.34 * s.loud);
    if (in8 % 4 === 0) for (const tone of chord) this.note((s.root / 2) * 2 ** (tone / 12), at, 3.8 * long, 'sine', 0.13 * s.loud);
    if (in8 % 2 === 0) this.note((s.root / 4) * 2 ** (chord[0]! / 12), at, 0.9 * long, 'triangle', 0.3 * s.loud);
    if (s.drum.includes(in8)) this.tap(at, in8 % 2 === 0);
  }
  private note(hz: number, at: number, long: number, type: OscillatorType, loud: number): void {
    const c = this.ctx!,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(loud, at + 0.02);
    g.gain.exponentialRampToValueAtTime(loud * 0.4, at + long * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    o.connect(g).connect(this.out!);
    o.start(at);
    o.stop(at + long + 0.02);
  }
  /** a soft hand drum, never a sharp bang */
  private tap(at: number, low: boolean): void {
    const c = this.ctx!,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(low ? 150 : 260, at);
    o.frequency.exponentialRampToValueAtTime(low ? 62 : 150, at + 0.09);
    g.gain.setValueAtTime(low ? 0.42 : 0.2, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
    o.connect(g).connect(this.out!);
    o.start(at);
    o.stop(at + 0.18);
  }
}
