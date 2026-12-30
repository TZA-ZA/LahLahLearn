export let FA_FX;

/* ---- the intro film's soundtrack: a soft looping tune plus sound effects timed to each chapter ---- */
export const FA = { ctx: null, out: null, mus: null, on: false, next: 0, step: 0, ch: 0 };

export function faInit() {
  try {
    if (!FA.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      FA.ctx = new C();
      FA.out = FA.ctx.createGain();
      FA.out.gain.value = 0.9;
      FA.out.connect(FA.ctx.destination);
      FA.mus = FA.ctx.createGain();
      FA.mus.gain.value = 0.22;
      const lp = FA.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 5200;
      FA.lp = lp;
      FA.mus.connect(lp);
      lp.connect(FA.out);
    }
    if (FA.ctx.state === 'suspended') FA.ctx.resume().catch(() => {});
  } catch (e) {}
  return FA.ctx;
}

function faTone(f, t, d, o) {
  const c = FA.ctx,
    os = c.createOscillator(),
    g = c.createGain();
  os.type = (o && o.type) || 'triangle';
  os.frequency.setValueAtTime(f, t);
  if (o && o.glide) os.frequency.exponentialRampToValueAtTime(o.glide, t + d);
  const v = (o && o.v) || 0.5;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  os.connect(g);
  g.connect((o && o.dest) || FA.mus);
  os.start(t);
  os.stop(t + d + 0.05);
}

function faNoise(t, d, f0, f1, v) {
  const c = FA.ctx,
    n = c.createBufferSource(),
    bf = c.createBuffer(1, Math.ceil(c.sampleRate * d), c.sampleRate),
    a = bf.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  n.buffer = bf;
  const fl = c.createBiquadFilter();
  fl.type = 'bandpass';
  fl.Q.value = 1.2;
  fl.frequency.setValueAtTime(f0, t);
  fl.frequency.exponentialRampToValueAtTime(f1, t + d);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v || 0.25, t + d * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  n.connect(fl);
  fl.connect(g);
  g.connect(FA.out);
  n.start(t);
  n.stop(t + d);
}

/* C - G - Am - F, a little marimba tune over a soft bass; under the sea it goes muffled and slow */
const FA_CH = [
  [261.6, 329.6, 392, 523.3],
  [196, 246.9, 293.7, 392],
  [220, 261.6, 329.6, 440],
  [174.6, 220, 261.6, 349.2],
];

const FA_MEL = [0, 2, 1, 3, 2, 1, 0, 1];

export function faSched() {
  if (!FA.on || !FA.ctx) return;
  const c = FA.ctx,
    spb = FA.ch === 6 ? 0.42 : 0.27;
  while (FA.next < c.currentTime + 0.25) {
    const t = FA.next,
      k = FA.step,
      ch = FA_CH[Math.floor(k / 8) % 4];
    faTone(ch[FA_MEL[k % 8]] * (FA.ch === 6 ? 1 : 2), t, FA.ch === 6 ? 0.6 : 0.32, { type: 'sine', v: 0.35 });
    if (k % 8 === 0) {
      faTone(ch[0] / 2, t, spb * 7.5, { type: 'triangle', v: 0.28 });
      faTone(ch[2], t, spb * 7.5, { type: 'sine', v: 0.08 });
    }
    if (k % 4 === 2 && FA.ch !== 6) faNoise(t, 0.05, 6000, 8000, 0.04);
    FA.next += spb;
    FA.step++;
  }
}

/* ---- the sound of the place: the sea, the wind, under water. One noise that never stops, shaped for every chapter ---- */
const PLACE = {
  sea: { type: 'lowpass', f: 620, q: 0.4, v: 0.16, swell: 0.6, every: 0.14 },
  wind: { type: 'bandpass', f: 420, q: 0.5, v: 0.1, swell: 0.35, every: 0.09 },
  meadow: { type: 'highpass', f: 2600, q: 0.3, v: 0.012, swell: 0.5, every: 0.2 },
  deep: { type: 'lowpass', f: 210, q: 0.8, v: 0.3, swell: 0.3, every: 0.1 },
};
const WHERE = ['sea', 'wind', 'wind', 'meadow', '', 'meadow', 'deep'];
export function faPlace(i, name = WHERE[i]) {
  const c = FA.ctx;
  if (!c) return;
  if (!FA.pl) {
    const n = c.createBufferSource(),
      b = c.createBuffer(1, c.sampleRate * 5, c.sampleRate),
      a = b.getChannelData(0);
    let x = 0;
    for (let k = 0; k < a.length; k++) {
      x = 0.985 * x + (Math.random() * 2 - 1) * 0.12;
      a[k] = x * 1.6 + (Math.random() * 2 - 1) * 0.12;
    }
    /* the end melts into the start, so nobody hears where it begins again */
    const m = Math.floor(c.sampleRate / 2);
    for (let k = 0; k < m; k++) a[k] = (a[k] * k) / m + (a[a.length - m + k] * (m - k)) / m;
    n.buffer = b;
    n.loop = true;
    n.loopEnd = 4.5;
    const f = c.createBiquadFilter(),
      g = c.createGain(),
      all = c.createGain(),
      o = c.createOscillator(),
      d = c.createGain();
    all.gain.value = 0;
    n.connect(f);
    f.connect(g);
    g.connect(all);
    all.connect(FA.out);
    o.connect(d);
    d.connect(g.gain);
    n.start();
    o.start();
    FA.pl = { f, all, o, d };
  }
  const p = PLACE[name],
    t = c.currentTime;
  FA.pl.all.gain.setTargetAtTime(p ? p.v : 0, t, 0.35);
  if (!p) return;
  FA.pl.f.type = p.type;
  FA.pl.f.frequency.setTargetAtTime(p.f, t, 0.2);
  FA.pl.f.Q.value = p.q;
  FA.pl.o.frequency.value = p.every;
  FA.pl.d.gain.value = p.swell;
}

/* a horse on wet sand: three beats and a pause */
function faHooves(n) {
  const t = faNow();
  for (let k = 0; k < n; k++)
    [0, 0.11, 0.23].forEach((d, i) => {
      const at = t + k * 0.54 + d;
      faTone(95 - i * 9, at, 0.11, { type: 'sine', glide: 48, v: 0.34, dest: FA.out });
      faNoise(at, 0.09, 900, 420, 0.1);
    });
}

function faCreak() {
  const t = faNow();
  faTone(140, t, 0.7, { type: 'sawtooth', glide: 236, v: 0.03, dest: FA.out });
  faNoise(t, 0.7, 500, 900, 0.05);
}

const faNow = () => FA.ctx.currentTime;

function faSw(up) {
  faNoise(faNow(), 0.6, up ? 400 : 2500, up ? 3000 : 300, 0.18);
}

function faChime() {
  const t = faNow();
  [1046.5, 1318.5, 1568, 2093].forEach((f, i) => faTone(f, t + i * 0.09, 0.9, { type: 'sine', v: 0.18, dest: FA.out }));
}

function faDing(f) {
  faTone(f, faNow(), 0.5, { type: 'sine', v: 0.25, dest: FA.out });
  faTone(f * 2, faNow(), 0.3, { type: 'sine', v: 0.08, dest: FA.out });
}

function faKey() {
  faNoise(faNow(), 0.05, 2500, 1800, 0.3);
  faTone(180, faNow(), 0.06, { type: 'square', v: 0.06, dest: FA.out });
}

function faPop() {
  faTone(500, faNow(), 0.15, { type: 'sine', glide: 1100, v: 0.3, dest: FA.out });
}

function faPaper() {
  faNoise(faNow(), 0.25, 1500, 4000, 0.2);
  setTimeout(() => faTone(392, faNow(), 0.2, { type: 'triangle', v: 0.2, dest: FA.out }), 250);
}

function faSkid() {
  faNoise(faNow(), 0.9, 2600, 1800, 0.12);
}

function faHonk() {
  const t = faNow();
  [392, 494].forEach(f => faTone(f, t, 0.3, { type: 'square', v: 0.06, dest: FA.out }));
  [392, 494].forEach(f => faTone(f, t + 0.4, 0.3, { type: 'square', v: 0.06, dest: FA.out }));
}

function faEngine(d) {
  const c = FA.ctx,
    t = faNow(),
    o = c.createOscillator(),
    g = c.createGain(),
    f = c.createBiquadFilter();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(45, t);
  o.frequency.linearRampToValueAtTime(110, t + d * 0.45);
  o.frequency.linearRampToValueAtTime(70, t + d);
  f.type = 'lowpass';
  f.frequency.value = 600;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.08, t + 0.4);
  g.gain.setValueAtTime(0.08, t + d - 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(f);
  f.connect(g);
  g.connect(FA.out);
  o.start(t);
  o.stop(t + d + 0.05);
}

function faFanfare() {
  const t = faNow();
  [
    [523.3, 0],
    [659.3, 0.15],
    [784, 0.3],
    [1046.5, 0.45],
    [784, 0.75],
    [1046.5, 0.9],
  ].forEach(([f, d]) => {
    faTone(f, t + d, 0.5, { type: 'sawtooth', v: 0.07, dest: FA.out });
    faTone(f, t + d, 0.5, { type: 'triangle', v: 0.18, dest: FA.out });
  });
}

function faBubbles() {
  const t = faNow();
  for (let k = 0; k < 7; k++)
    faTone(300 + Math.random() * 500, t + k * 0.13, 0.12, { type: 'sine', glide: 900 + Math.random() * 600, v: 0.15, dest: FA.out });
}

export function init() {
  /* milliseconds from the start of each chapter, on the same beat as the pictures */
  FA_FX = {
    0: [[1500, () => faChime()]],
    1: [[200, () => faSw(1)]],
    2: [
      [60, () => faEngine(3.1)],
      [2100, () => faHonk()],
      [3250, () => faPlace(2, 'sea')],
      [3300, () => faHooves(6)],
    ],
    3: [
      [1950, () => faPop()],
      [2700, () => faChime()],
      [6200, () => faKey()],
      [6250, () => faPlace(3, 'none')],
      [7150, () => faKey()],
      [7820, () => faKey()],
      [8400, () => faKey()],
      [9750, () => faKey()],
      [9800, () => faSkid()],
    ],
    4: [
      ...[1050, 2350, 3650, 4950].map(ms => [ms, () => faPaper()]),
      [5450, () => faDing(523)],
      [6650, () => faDing(659)],
      [7950, () => faDing(784)],
      [8700, () => faChime()],
    ],
    5: [
      [300, () => faFanfare()],
      [2600, () => faPop()],
      [3400, () => faPop()],
    ],
    6: [
      [100, () => faBubbles()],
      [1450, () => faCreak()],
      [2700, () => faChime()],
      [5200, () => faBubbles()],
    ],
  };
}
