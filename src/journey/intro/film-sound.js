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

function faX() {
  const t = faNow();
  faTone(196, t, 0.4, { type: 'square', v: 0.08, dest: FA.out });
  faTone(784, t + 0.05, 0.6, { type: 'triangle', v: 0.25, dest: FA.out });
}

function faSkid() {
  faNoise(faNow(), 0.9, 2600, 1800, 0.2);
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
  FA_FX = {
    0: [
      [300, () => faSw(1)],
      [1400, () => faChime()],
    ],
    1: [
      [200, () => faSw(1)],
      ...Array.from({ length: 8 }, (_, k) => [
        600 + k * 450,
        () => faTone(523.3 * Math.pow(2, (k / 12) * 2), FA.ctx.currentTime, 0.25, { type: 'sine', v: 0.3, dest: FA.out }),
      ]),
    ],
    2: [
      [100, () => faSw(1)],
      [300, () => faEngine(5.5)],
      [5200, () => faHonk()],
    ],
    3: [
      [100, () => faSw(1)],
      [300, () => faDing(660)],
      [2200, () => faDing(784)],
      [4000, () => faDing(988)],
      [6100, () => faKey()],
      [6600, () => faKey()],
      [7200, () => faKey()],
      [7800, () => faKey()],
      [8300, () => faKey()],
      [9300, () => faSkid()],
    ],
    4: [
      [100, () => faSw(1)],
      ...[0, 1, 2, 3].map(k => [400 + k * 800, () => faPaper()]),
      [4200, () => faDing(523)],
      [4600, () => faDing(659)],
      [5000, () => faDing(784)],
      [7600, () => faX()],
    ],
    5: [
      [100, () => faSw(1)],
      [400, () => faFanfare()],
      [2600, () => faPop()],
      [3000, () => faPop()],
      [3400, () => faPop()],
    ],
    6: [
      [100, () => faSw(0)],
      [600, () => faBubbles()],
      [3000, () => faChime()],
      [5200, () => faBubbles()],
    ],
  };
}
