import { noEmo } from '../art/icons.js';
import { $$, esc } from '../core/helpers.js';
import { LNG, T_ } from '../core/language.js';
import { MODE } from '../core/play-styles.js';
import { S } from '../core/save.js';
import { PL } from '../player/player.js';
import { say } from '../ui/messages.js';

/* ================= sound (all generated, no files) ================= */
export const AU = { ctx: null, sfx: null, mus: null, lp: null, noise: null, musT: 0, step: 0 };

export function auInit() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (AU.ctx) {
    if (AU.ctx.state === 'suspended') AU.ctx.resume();
    return;
  }
  try {
    AU.ctx = new AC();
  } catch (e) {
    return;
  }
  const c = AU.ctx,
    m = c.createGain();
  m.gain.value = 0.9;
  m.connect(c.destination);
  AU.sfx = c.createGain();
  AU.sfx.gain.value = S.settings.sfx ? MODE().snd : 0;
  AU.sfx.connect(m);
  AU.lp = c.createBiquadFilter();
  AU.lp.type = 'lowpass';
  AU.lp.frequency.value = 20000;
  AU.lp.connect(m);
  AU.mus = c.createGain();
  AU.mus.gain.value = S.settings.music ? 0.12 * MODE().mus : 0;
  AU.mus.connect(AU.lp);
  AU.lp.frequency.value = MODE().gentle ? 2400 : 20000;
  const n = c.sampleRate * 0.6,
    b = c.createBuffer(1, n, c.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  AU.noise = b;
  setInterval(musTick, 90);
}

function tone(f, dur, o) {
  if (!AU.ctx) return;
  o = o || {};
  const c = AU.ctx,
    t0 = c.currentTime + (o.when || 0),
    g = c.createGain(),
    os = c.createOscillator();
  os.type = o.type || 'sine';
  os.frequency.setValueAtTime(f, t0);
  if (o.slide) os.frequency.exponentialRampToValueAtTime(o.slide, t0 + dur);
  const v = o.vol == null ? 0.2 : o.vol;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + (o.att || 0.008));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  os.connect(g);
  g.connect(o.dest || AU.sfx);
  os.start(t0);
  os.stop(t0 + dur + 0.05);
}

function noiseHit(dur, f, o) {
  if (!AU.ctx) return;
  o = o || {};
  const c = AU.ctx,
    t0 = c.currentTime + (o.when || 0),
    s = c.createBufferSource(),
    bp = c.createBiquadFilter(),
    g = c.createGain();
  s.buffer = AU.noise;
  bp.type = o.hp ? 'highpass' : o.lp ? 'lowpass' : 'bandpass';
  bp.frequency.value = f;
  bp.Q.value = o.q || 1;
  g.gain.setValueAtTime(o.vol || 0.2, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(bp);
  bp.connect(g);
  g.connect(AU.sfx);
  s.start(t0);
  s.stop(t0 + dur + 0.05);
}

const NOTE = [523, 587, 659, 784, 880, 1046];

const SFX = {
  coin() {
    tone(1046, 0.07, { type: 'square', vol: 0.07 });
    tone(1568, 0.22, { type: 'square', vol: 0.07, when: 0.06 });
  },
  gem() {
    [1318, 1760, 2093].forEach((f, i) => tone(f, 0.18, { type: 'triangle', vol: 0.1, when: i * 0.06 }));
  },
  jump() {
    tone(300, 0.2, { type: 'triangle', slide: 720, vol: 0.16 });
  },
  land() {
    noiseHit(0.12, 320, { vol: 0.12 });
  },
  boing() {
    tone(160, 0.45, { type: 'sine', slide: 640, vol: 0.28 });
    tone(320, 0.35, { type: 'triangle', slide: 900, vol: 0.08, when: 0.02 });
  },
  right() {
    tone(784, 0.12, { type: 'triangle', vol: 0.2 });
    tone(1175, 0.28, { type: 'triangle', vol: 0.2, when: 0.1 });
  },
  wrong() {
    tone(260, 0.28, { type: 'triangle', slide: 190, vol: 0.16 });
  },
  pop() {
    noiseHit(0.12, 1800, { vol: 0.3, q: 0.6 });
    tone(900, 0.08, { type: 'square', vol: 0.05, slide: 1600 });
  },
  star(n) {
    const s = [523, 659, 784, 1046, 1318];
    for (let i = 0; i < (n || 3); i++) tone(s[i % 5], 0.3, { type: 'triangle', vol: 0.16, when: i * 0.11 });
  },
  fanfare() {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.32, { type: 'square', vol: 0.06, when: i * 0.12 }));
    [262, 392].forEach((f, i) => tone(f, 0.9, { type: 'triangle', vol: 0.12, when: 0.36 + i * 0.02 }));
  },
  level() {
    [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.26, { type: 'triangle', vol: 0.18, when: i * 0.08 }));
    tone(1568, 0.6, { type: 'sine', vol: 0.12, when: 0.42 });
  },
  magic() {
    [523, 659, 784, 988, 1175, 1568, 2093].forEach((f, i) => tone(f, 0.5, { type: 'sine', vol: 0.1, when: i * 0.09 }));
    noiseHit(1.2, 5000, { vol: 0.05, hp: 1 });
  },
  peep(v) {
    tone(2300, 0.07, { slide: 2900, vol: 0.06 * (v == null ? 1 : v) });
    tone(2500, 0.07, { slide: 3100, vol: 0.06 * (v == null ? 1 : v), when: 0.11 });
  },
  plank() {
    noiseHit(0.08, 700, { vol: 0.2, q: 2 });
    tone(220, 0.08, { type: 'triangle', vol: 0.1 });
  },
  chest() {
    noiseHit(0.3, 500, { vol: 0.12 });
    [659, 784, 988, 1318].forEach((f, i) => tone(f, 0.4, { type: 'triangle', vol: 0.14, when: 0.15 + i * 0.09 }));
  },
  buy() {
    tone(880, 0.08, { type: 'square', vol: 0.06 });
    tone(1318, 0.08, { type: 'square', vol: 0.06, when: 0.07 });
    tone(1760, 0.3, { type: 'square', vol: 0.06, when: 0.14 });
  },
  step() {
    noiseHit(0.05, 520, { vol: 0.035 });
  },
  swim() {
    noiseHit(0.25, 700, { vol: 0.06, q: 0.7, lp: 1 });
  },
  splash() {
    noiseHit(0.5, 900, { vol: 0.22, q: 0.5 });
    noiseHit(0.3, 2400, { vol: 0.08, hp: 1, when: 0.05 });
  },
  bubble() {
    tone(500, 0.08, { slide: 1100, vol: 0.06 });
    tone(700, 0.07, { slide: 1400, vol: 0.04, when: 0.08 });
  },
  whoosh() {
    noiseHit(0.6, 900, { vol: 0.16, q: 0.5 });
  },
  bonk() {
    tone(180, 0.15, { type: 'square', vol: 0.07, slide: 90 });
    noiseHit(0.1, 400, { vol: 0.15 });
  },
  note(i) {
    tone(NOTE[i % NOTE.length], 0.5, { type: 'triangle', vol: 0.2 });
    tone(NOTE[i % NOTE.length] * 2, 0.3, { type: 'sine', vol: 0.05 });
  },
  sticker() {
    tone(1318, 0.1, { type: 'triangle', vol: 0.14 });
    tone(1568, 0.1, { type: 'triangle', vol: 0.14, when: 0.08 });
    tone(2093, 0.3, { type: 'triangle', vol: 0.14, when: 0.16 });
  },
  firework() {
    noiseHit(0.6, 300, { vol: 0.18, q: 0.4 });
    tone(1400, 0.25, { slide: 300, vol: 0.04 });
  },
  horn() {
    tone(392, 0.16, { type: 'square', vol: 0.05 });
    tone(523, 0.22, { type: 'square', vol: 0.05, when: 0.17 });
  },
  chime() {
    [659, 784, 988].forEach((f, i) => tone(f, 0.9, { type: 'sine', vol: 0.07, when: i * 0.18, att: 0.05 }));
  },
  tick() {
    tone(880, 0.07, { type: 'sine', vol: 0.05 });
  },
  breathe(up) {
    tone(up ? 330 : 262, 3.6, { type: 'sine', vol: 0.035, att: 1.2 });
  },
  baa(v) {
    v = v == null ? 1 : v;
    tone(370, 0.55, { type: 'triangle', vol: 0.06 * v, slide: 330, att: 0.05 });
    tone(555, 0.5, { type: 'sine', vol: 0.02 * v, slide: 500, att: 0.05 });
    for (let i = 0; i < 5; i++) tone(360 - i * 6, 0.07, { type: 'square', vol: 0.01 * v, when: 0.1 + i * 0.08 });
  },
  boost() {
    tone(420, 0.35, { type: 'sawtooth', vol: 0.05, slide: 900 });
    noiseHit(0.4, 1600, { vol: 0.1, q: 0.6 });
  },
  quack() {
    tone(560, 0.09, { type: 'sawtooth', vol: 0.05, slide: 420 });
    tone(540, 0.1, { type: 'sawtooth', vol: 0.04, slide: 400, when: 0.14 });
  },
};

/* Calm play style: no sudden or loud sounds; each lively sound is swapped for a soft one */
const GENTLE = {
  boing() {
    tone(240, 0.4, { type: 'sine', slide: 360, vol: 0.08, att: 0.05 });
  },
  wrong() {
    tone(330, 0.35, { type: 'sine', slide: 300, vol: 0.05, att: 0.05 });
  },
  fanfare() {
    SFX.chime();
  },
  firework() {},
  pop() {
    SFX.tick();
  },
  bonk() {
    SFX.tick();
  },
  splash() {
    noiseHit(0.5, 600, { vol: 0.06, q: 0.4, lp: 1 });
  },
  level() {
    SFX.chime();
  },
  magic() {
    SFX.chime();
  },
  chest() {
    SFX.chime();
  },
  jump() {
    tone(330, 0.18, { type: 'sine', slide: 440, vol: 0.06 });
  },
  land() {},
  horn() {
    tone(440, 0.25, { type: 'sine', vol: 0.06 });
  },
  star(n) {
    const s = [523, 659, 784];
    for (let i = 0; i < Math.min(3, n || 3); i++) tone(s[i], 0.5, { type: 'sine', vol: 0.06, when: i * 0.2, att: 0.04 });
  },
  baa(v) {
    tone(370, 0.6, { type: 'sine', vol: 0.03 * (v == null ? 1 : v), slide: 330, att: 0.08 });
  },
  plank() {
    SFX.tick();
  },
  quack() {
    tone(520, 0.12, { type: 'sine', vol: 0.04, slide: 420 });
  },
  boost() {
    tone(440, 0.4, { type: 'sine', vol: 0.05, slide: 660, att: 0.05 });
  },
  coin() {
    tone(1046, 0.18, { type: 'sine', vol: 0.05 });
  },
  peep(v) {
    tone(1800, 0.08, { slide: 2200, vol: 0.025 * (v == null ? 1 : v) });
  },
  whoosh() {
    noiseHit(0.6, 500, { vol: 0.05, q: 0.3, lp: 1 });
  },
};

/* real horns: a two-note car horn, a deep boat horn, and a pony neigh */
export function honk() {
  auInit();
  if (!AU.ctx || !PL) return;
  const c = AU.ctx,
    t = c.currentTime,
    v = Math.max(0.35, MODE().snd || 1),
    out = c.createGain();
  out.gain.value = 1;
  out.connect(AU.sfx);
  const pony = PL.veh && PL.veh.userData.pony,
    boat = PL.vk === 'boat';
  if (pony) {
    const o = c.createOscillator(),
      l = c.createOscillator(),
      lg = c.createGain(),
      g = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(700, t);
    o.frequency.linearRampToValueAtTime(980, t + 0.15);
    o.frequency.exponentialRampToValueAtTime(420, t + 0.8);
    l.frequency.value = 22;
    lg.gain.value = 60;
    l.connect(lg);
    lg.connect(o.frequency);
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1100;
    f.Q.value = 1.4;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16 * v, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
    o.connect(f);
    f.connect(g);
    g.connect(out);
    o.start(t);
    l.start(t);
    o.stop(t + 0.9);
    l.stop(t + 0.9);
    say('Neigh! 🐴', 1200);
    return;
  }
  const ws = c.createWaveShaper(),
    cv = new Float32Array(256);
  for (let k = 0; k < 256; k++) {
    const x = k / 128 - 1;
    cv[k] = Math.tanh(x * 3);
  }
  ws.curve = cv;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = boat ? 300 : 1100;
  bp.Q.value = 0.9;
  ws.connect(bp);
  bp.connect(out);
  const fr = boat ? [98, 147] : [415, 523],
    dur = boat ? 1.1 : 0.45;
  fr.forEach(hz => {
    [0, 3].forEach(dt => {
      const o = c.createOscillator(),
        g = c.createGain();
      o.type = boat ? 'sawtooth' : 'square';
      o.frequency.value = hz + dt;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime((boat ? 0.11 : 0.09) * v, t + 0.02);
      g.gain.setValueAtTime((boat ? 0.11 : 0.09) * v, t + dur - 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(ws);
      o.start(t);
      o.stop(t + dur + 0.02);
    });
  });
  say(boat ? 'Toot toot! 🚢' : 'Beep beep! 🚗', 1200);
}

export function sfx(n, a) {
  try {
    if (MODE().gentle && GENTLE[n]) return GENTLE[n](a);
    SFX[n] && SFX[n](a);
  } catch (e) {}
}

/* soft background tune: C-G-Am-F, pentatonic plucks */
const MUS_CH = [
  [48, 55, 64],
  [43, 55, 62],
  [45, 52, 60],
  [41, 53, 60],
];

const MUS_MEL = [76, 74, 72, 74, 76, 79, 76, 74, 72, 69, 72, 74, 72, 67, 69, 72];

function musTick() {
  if (!AU.ctx || !S.settings.music || document.hidden) return;
  const c = AU.ctx,
    beat = 0.3;
  if (AU.musT < c.currentTime) AU.musT = c.currentTime + 0.05;
  while (AU.musT < c.currentTime + 0.4) {
    const s = AU.step++,
      bar = Math.floor(s / 8) % 4,
      t = AU.musT - c.currentTime,
      hz = m => 440 * Math.pow(2, (m - 69) / 12);
    if (s % 8 === 0)
      MUS_CH[bar].forEach((m, i) => tone(hz(m), beat * 7, { type: 'sine', vol: 0.05, when: t + i * 0.01, dest: AU.mus, att: 0.08 }));
    if (s % 2 === 0) tone(hz(MUS_CH[bar][0] - 12), beat * 1.6, { type: 'triangle', vol: 0.06, when: t, dest: AU.mus });
    const mel = MUS_MEL[(s + bar * 3) % MUS_MEL.length];
    if (s % 8 !== 7 && s % 3 !== 2) tone(hz(mel), beat * 1.2, { type: 'triangle', vol: 0.05, when: t, dest: AU.mus });
    AU.musT += beat;
  }
}

export function setVol() {
  if (!AU.ctx) return;
  AU.sfx.gain.value = S.settings.sfx ? MODE().snd : 0;
  AU.mus.gain.value = S.settings.music ? 0.12 * MODE().mus : 0;
  underwaterAudio(false);
}

export function underwaterAudio(on) {
  if (AU.lp) AU.lp.frequency.value = on ? 500 : MODE().gentle ? 2400 : 20000;
}

export function speak(text) {
  if (!S.settings.voice || !window.speechSynthesis || !text) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(noEmo(T_(String(text).replace(/<[^>]+>/g, ''))));
    u.rate = MODE().rate;
    u.pitch = MODE().gentle ? 1.02 : 1.15;
    u.lang = LNG() === 'ms' ? 'ms-MY' : LNG() === 'zh' ? 'zh-CN' : 'en-GB';
    {
      const vs = speechSynthesis.getVoices(),
        v = vs.find(x => x.lang && x.lang.toLowerCase().startsWith(u.lang.slice(0, 2).toLowerCase()));
      if (v && LNG() !== 'en') u.voice = v;
    }
    speechSynthesis.speak(u);
    return u;
  } catch (e) {}
}

/* Read Along: show the spoken words and light each one up as it is read (timed fallback when the voice gives no word events) */
export function speakHL(text, el) {
  const clean = noEmo(String(text).replace(/<[^>]+>/g, ''));
  if (!el) {
    speak(clean);
    return;
  }
  const words = clean.split(/\s+/).filter(Boolean);
  let pos = 0;
  el.innerHTML = words
    .map(w => {
      const s = clean.indexOf(w, pos);
      pos = s + w.length;
      return `<span data-c="${s}">${esc(w)}</span>`;
    })
    .join(' ');
  const spans = $$('span', el),
    mark = i => spans.forEach((s, k) => s.classList.toggle('hl', k === i));
  clearInterval(speakHL.t);
  const u = S.settings.voice ? speak(clean) : null;
  let got = false,
    i = 0;
  if (u) {
    u.onboundary = e => {
      if (e.name && e.name !== 'word') return;
      got = true;
      clearInterval(speakHL.t);
      let k = 0;
      spans.forEach((s, j) => {
        if (+s.dataset.c <= e.charIndex) k = j;
      });
      mark(k);
    };
    u.onend = () => {
      clearInterval(speakHL.t);
      mark(-1);
    };
  }
  const step = 360 / MODE().rate;
  mark(0);
  speakHL.t = setInterval(() => {
    if (got) return;
    i++;
    if (i >= spans.length) {
      clearInterval(speakHL.t);
      setTimeout(() => mark(-1), 400);
      return;
    }
    mark(i);
  }, step);
}
