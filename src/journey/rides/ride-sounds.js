import { MODE } from '../core/play-styles.js';
import { GEARBOX } from '../player/gears.js';
import { PL } from '../player/player.js';
import { AU } from '../sound/audio.js';
import { TIME } from '../three/loop.js';

export function updSkid(v) {
  if (!AU.ctx || !AU.noise) return;
  if (!AU.skid && v > 0) {
    const c = AU.ctx,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = AU.noise;
    s.loop = true;
    f.type = 'bandpass';
    f.frequency.value = 1300;
    f.Q.value = 0.8;
    g.gain.value = 0;
    s.connect(f);
    f.connect(g);
    g.connect(AU.sfx);
    s.start();
    AU.skid = { g, f };
  }
  if (AU.skid) {
    AU.skid.g.gain.value += (v * MODE().snd - AU.skid.g.gain.value) * 0.2;
  }
}

/* engine: two oscillators with a filter that opens with the revs, gears that drop the pitch as you speed up, and tyre squeal when sliding or on the handbrake */
export function updEngine(on, sp, slip, hb) {
  if (!AU.ctx) return;
  const c = AU.ctx;
  /* a richer engine: three detuned voices through a soft clipper, a throbbing firing pulse, and a filter that opens with revs and throttle */
  if (on && !AU.eng) {
    const mk = (t, f) => {
        const o = c.createOscillator();
        o.type = t;
        o.frequency.value = f;
        o.start();
        return o;
      },
      o1 = mk('sawtooth', 40),
      o2 = mk('square', 20),
      o3 = mk('sawtooth', 60),
      m1 = c.createGain(),
      m2 = c.createGain(),
      m3 = c.createGain();
    m1.gain.value = 0.55;
    m2.gain.value = 0.35;
    m3.gain.value = 0.16;
    const ws = c.createWaveShaper(),
      cv = new Float32Array(256);
    for (let k = 0; k < 256; k++) {
      const x = k / 128 - 1;
      cv[k] = Math.tanh(x * 2.2);
    }
    ws.curve = cv;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 380;
    f.Q.value = 2.2;
    const am = c.createGain();
    am.gain.value = 0.75;
    const fire = mk('sine', 20),
      fd = c.createGain();
    fd.gain.value = 0.25;
    fire.connect(fd);
    fd.connect(am.gain);
    const g = c.createGain();
    g.gain.value = 0;
    [
      [o1, m1],
      [o2, m2],
      [o3, m3],
    ].forEach(([o, m]) => {
      o.connect(m);
      m.connect(ws);
    });
    ws.connect(f);
    f.connect(am);
    am.connect(g);
    g.connect(AU.sfx);
    const n = c.createBufferSource();
    n.buffer = AU.noise;
    n.loop = true;
    n.start();
    const nf = c.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = 2300;
    nf.Q.value = 6;
    const ng = c.createGain();
    ng.gain.value = 0;
    n.connect(nf);
    nf.connect(ng);
    ng.connect(AU.sfx);
    AU.eng = { o1, o2, o3, f, g, ng, fire, last: 0, brT: 0 };
  }
  if (!AU.eng) return;
  const E = AU.eng,
    vol = MODE().snd,
    now = c.currentTime;
  if (!on) {
    E.g.gain.value += (0 - E.g.gain.value) * 0.2;
    E.ng.gain.value *= 0.8;
    return;
  }
  const G = GEARBOX,
    gi = Math.max(0, ((PL && PL.gear) || 1) - 1),
    lo = G[gi],
    hi = G[gi + 1] || 16,
    rpm = Math.max(0, Math.min(1.1, (sp - lo) / (hi - lo))),
    dt2 = Math.max(1 / 120, now - (E.t || now));
  E.t = now;
  const acc = (sp - E.last) / dt2;
  E.last = sp;
  E.load = (E.load || 0) + ((acc > 0.8 ? Math.min(1, acc / 5) : acc < -1.5 ? -0.4 : 0) - (E.load || 0)) * 0.12;
  const idle = sp < 0.2,
    hz = idle ? 32 + Math.sin(TIME * 7) * 0.8 : 38 + rpm * 82 + gi * 7 + Math.max(0, E.load) * 10;
  E.o1.frequency.setTargetAtTime(hz, now, 0.05);
  E.o2.frequency.setTargetAtTime(hz / 2, now, 0.05);
  E.o3.frequency.setTargetAtTime(hz * 1.505, now, 0.05);
  E.fire.frequency.setTargetAtTime(hz / 2, now, 0.05);
  E.f.frequency.setTargetAtTime(260 + rpm * 820 + gi * 110 + Math.max(0, E.load) * 900, now, 0.06);
  const tg = (0.04 + Math.min(1, sp / 10) * 0.04 + Math.max(0, E.load) * 0.03) * vol;
  E.g.gain.setTargetAtTime(tg, now, 0.08);
  const sq = hb || (slip > 0.22 && sp > 3) ? Math.min(0.075, 0.025 + slip * 0.1) * vol : 0;
  E.ng.gain.setTargetAtTime(sq, now, 0.05);
  E.nf = E.nf || null;
  /* brake squeal and a short hiss when slowing down hard (not while drifting, the skid covers that) */
  E.brT -= dt2;
  if (acc < -4.5 && sp > 2.5 && !hb && slip < 0.2 && E.brT <= 0) {
    E.brT = 1.6;
    try {
      brakeSnd(vol, sp, acc < -9 && sp > 6);
    } catch (e) {}
  }
}

/* braking: the tyres scrub on the road with a low rumble that drops as the car slows; a hard stop adds a short tyre chirp,
   and the pads give a faint squeal just before the car stops */
function brakeSnd(v, sp, hard) {
  const c = AU.ctx,
    t = c.currentTime,
    dur = Math.min(1.3, 0.45 + sp * 0.06);
  const r = c.createBufferSource();
  r.buffer = AU.noise;
  r.loop = true;
  const rf = c.createBiquadFilter();
  rf.type = 'lowpass';
  rf.frequency.setValueAtTime(260 + sp * 22, t);
  rf.frequency.exponentialRampToValueAtTime(90, t + dur);
  rf.Q.value = 0.8;
  const rg = c.createGain();
  rg.gain.setValueAtTime(0.0001, t);
  rg.gain.exponentialRampToValueAtTime(0.11 * v, t + 0.06);
  rg.gain.setValueAtTime(0.11 * v, t + dur * 0.6);
  rg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  r.connect(rf);
  rf.connect(rg);
  rg.connect(AU.sfx);
  r.start(t);
  r.stop(t + dur + 0.05);
  const h = c.createBufferSource();
  h.buffer = AU.noise;
  h.loop = true;
  const hf = c.createBiquadFilter();
  hf.type = 'bandpass';
  hf.frequency.setValueAtTime(1100, t);
  hf.frequency.exponentialRampToValueAtTime(650, t + dur);
  hf.Q.value = 0.7;
  const hg = c.createGain();
  hg.gain.setValueAtTime(0.0001, t);
  hg.gain.exponentialRampToValueAtTime(0.025 * v, t + 0.08);
  hg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  h.connect(hf);
  hf.connect(hg);
  hg.connect(AU.sfx);
  h.start(t);
  h.stop(t + dur + 0.05);
  if (hard) {
    const q = c.createBufferSource();
    q.buffer = AU.noise;
    q.loop = true;
    const qf = c.createBiquadFilter();
    qf.type = 'bandpass';
    qf.frequency.setValueAtTime(1500, t);
    qf.frequency.linearRampToValueAtTime(1250, t + 0.35);
    qf.Q.value = 7;
    const qg = c.createGain();
    qg.gain.setValueAtTime(0.0001, t);
    qg.gain.exponentialRampToValueAtTime(0.045 * v, t + 0.04);
    qg.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    q.connect(qf);
    qf.connect(qg);
    qg.connect(AU.sfx);
    q.start(t);
    q.stop(t + 0.4);
  }
  const e = t + dur * 0.8,
    o = c.createOscillator(),
    og = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(2350, e);
  o.frequency.linearRampToValueAtTime(2200, e + 0.25);
  og.gain.setValueAtTime(0.0001, e);
  og.gain.exponentialRampToValueAtTime(0.008 * v, e + 0.05);
  og.gain.exponentialRampToValueAtTime(0.0001, e + 0.28);
  o.connect(og);
  og.connect(AU.sfx);
  o.start(e);
  o.stop(e + 0.3);
}

/* boats are rowed, so there is no motor: the water rushing along the hull, small waves lapping, and a splash with each oar stroke */
export function updBoatSnd(on, sp) {
  if (!AU.ctx) return;
  const c = AU.ctx,
    now = c.currentTime;
  if (on && !AU.boat) {
    const n = c.createBufferSource();
    n.buffer = AU.noise;
    n.loop = true;
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 160;
    const nf = c.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.value = 500;
    nf.Q.value = 0.4;
    const ng = c.createGain();
    ng.gain.value = 0;
    n.connect(hp);
    hp.connect(nf);
    nf.connect(ng);
    ng.connect(AU.sfx);
    n.start();
    const n2 = c.createBufferSource();
    n2.buffer = AU.noise;
    n2.loop = true;
    n2.playbackRate.value = 0.6;
    const lf = c.createBiquadFilter();
    lf.type = 'bandpass';
    lf.frequency.value = 320;
    lf.Q.value = 1.4;
    const lg = c.createGain();
    lg.gain.value = 0;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.45;
    const ld = c.createGain();
    ld.gain.value = 0;
    lfo.connect(ld);
    ld.connect(lg.gain);
    n2.connect(lf);
    lf.connect(lg);
    lg.connect(AU.sfx);
    n2.start();
    lfo.start();
    AU.boat = { nf, ng, lg, ld, lfo };
  }
  if (!AU.boat) return;
  const B = AU.boat,
    vol = MODE().snd;
  if (!on) {
    B.ng.gain.setTargetAtTime(0, now, 0.2);
    B.lg.gain.setTargetAtTime(0, now, 0.2);
    B.ld.gain.setTargetAtTime(0, now, 0.2);
    return;
  }
  const k = Math.min(1, sp / 8);
  B.nf.frequency.setTargetAtTime(380 + k * 900, now, 0.15);
  B.ng.gain.setTargetAtTime((0.004 + k * 0.05) * vol, now, 0.15);
  /* the lapping never stops, even when the boat is still */ const lap = 0.035 * vol;
  B.lg.gain.setTargetAtTime(lap, now, 0.3);
  B.ld.gain.setTargetAtTime(lap * 0.9, now, 0.3);
  B.lfo.frequency.setTargetAtTime(0.4 + k * 0.6, now, 0.3);
}

/* one oar stroke: the blade dips in with a splash, water drips off it, and the oar clicks in its lock */
export function oarSnd(power) {
  if (!AU.ctx) return;
  const c = AU.ctx,
    t = c.currentTime,
    v = MODE().snd * (0.55 + 0.45 * Math.min(1, power));
  const s = c.createBufferSource();
  s.buffer = AU.noise;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(1600, t);
  f.frequency.exponentialRampToValueAtTime(600, t + 0.35);
  f.Q.value = 1.1;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.09 * v, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
  s.connect(f);
  f.connect(g);
  g.connect(AU.sfx);
  s.start(t, Math.random() * 0.1);
  s.stop(t + 0.5);
  const w = c.createBufferSource();
  w.buffer = AU.noise;
  w.loop = true;
  const wf = c.createBiquadFilter();
  wf.type = 'lowpass';
  wf.frequency.value = 420;
  const wg = c.createGain();
  wg.gain.setValueAtTime(0.0001, t + 0.05);
  wg.gain.exponentialRampToValueAtTime(0.06 * v, t + 0.12);
  wg.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
  w.connect(wf);
  wf.connect(wg);
  wg.connect(AU.sfx);
  w.start(t + 0.05, Math.random() * 0.3);
  w.stop(t + 0.75);
  const k = c.createOscillator(),
    kg = c.createGain();
  k.type = 'triangle';
  k.frequency.setValueAtTime(190, t);
  k.frequency.exponentialRampToValueAtTime(120, t + 0.06);
  kg.gain.setValueAtTime(0.05 * v, t);
  kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
  k.connect(kg);
  kg.connect(AU.sfx);
  k.start(t);
  k.stop(t + 0.1);
  for (let d = 0; d < 3; d++) {
    const tt = t + 0.55 + d * 0.13 + Math.random() * 0.05,
      o = c.createOscillator(),
      og = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(1400 + Math.random() * 700, tt);
    o.frequency.exponentialRampToValueAtTime(700, tt + 0.05);
    og.gain.setValueAtTime(0.018 * v, tt);
    og.gain.exponentialRampToValueAtTime(0.0001, tt + 0.07);
    o.connect(og);
    og.connect(AU.sfx);
    o.start(tt);
    o.stop(tt + 0.08);
  }
}
