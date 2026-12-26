import { lsGet } from '../core/dom.js';
import { calmMotion } from '../core/theme.js';
import { sndMuted } from './music.js';

let SFXC = null;

export function sfxStar(n, big) {
  if (typeof sndMuted === 'function' && sndMuted()) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!SFXC) SFXC = new AC();
    const c = SFXC;
    if (c.state === 'suspended') c.resume();
    const sc = [523.25, 587.33, 659.25, 783.99, 880, 1046.5],
      f = sc[(Math.max(1, n) - 1) % 6] * (n > 6 ? 2 : 1),
      t0 = c.currentTime + 0.02;
    const m = c.createGain();
    m.gain.value = 0.5;
    m.connect(c.destination);
    const note = (fr, at, dur, vol, type) => {
      const o = c.createOscillator(),
        g = c.createGain();
      o.type = type || 'sine';
      o.frequency.value = fr;
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.exponentialRampToValueAtTime(vol, t0 + at + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
      o.connect(g);
      g.connect(m);
      o.start(t0 + at);
      o.stop(t0 + at + dur + 0.05);
    };
    if (big) {
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((fr, i) => {
        note(fr, i * 0.1, 0.7, 0.22, 'triangle');
        note(fr * 2, i * 0.1, 0.4, 0.06);
      });
    } else {
      note(f, 0, 0.45, 0.24, 'triangle');
      note(f * 1.25, 0.07, 0.45, 0.2, 'triangle');
      note(f * 1.5, 0.14, 0.6, 0.2, 'triangle');
      note(f * 3, 0.14, 0.25, 0.05);
    }
  } catch (e) {}
}

/* Sun & Moon scene: tap an animal to make it hop and say hello */
function animalSound(k) {
  if (!uiSndOn()) return;
  try {
    const c = sfxCtx();
    if (!c) return;
    const out = c.createGain();
    out.gain.value = 0.55;
    out.connect(c.destination);
    const tone = (type, f0, f1, at, dur, vol, o2) => {
      o2 = o2 || {};
      const t = c.currentTime + 0.01 + at,
        o = c.createOscillator(),
        g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.025, dur / 3));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      let n = o;
      if (o2.lp) {
        const f = c.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = o2.lp;
        o.connect(f);
        n = f;
      }
      n.connect(g);
      g.connect(out);
      if (o2.vib) {
        const l = c.createOscillator(),
          lg = c.createGain();
        l.frequency.value = o2.vib[0];
        lg.gain.value = o2.vib[1];
        l.connect(lg);
        lg.connect(o.frequency);
        l.start(t);
        l.stop(t + dur + 0.05);
      }
      o.start(t);
      o.stop(t + dur + 0.05);
    };
    if (k === 'bunny') {
      tone('sine', 1500, 2100, 0, 0.09, 0.13);
      tone('sine', 1500, 2100, 0.13, 0.09, 0.13);
    } else if (k === 'fox') {
      tone('sawtooth', 620, 1150, 0, 0.14, 0.07, { lp: 2200 });
      tone('sawtooth', 1150, 560, 0.14, 0.16, 0.06, { lp: 2000 });
    } else if (k === 'panda') {
      tone('triangle', 360, 300, 0, 0.5, 0.16, { lp: 1400, vib: [22, 14] });
    } else if (k === 'owl') {
      tone('sine', 430, 350, 0, 0.2, 0.2);
      tone('sine', 430, 340, 0.3, 0.28, 0.2);
    } else if (k === 'hedgehog') {
      const n = Math.floor(c.sampleRate * 0.09),
        b = c.createBuffer(1, n, c.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      [0, 0.12, 0.24].forEach(at => {
        const t = c.currentTime + 0.01 + at,
          src = c.createBufferSource(),
          f = c.createBiquadFilter(),
          g = c.createGain();
        src.buffer = b;
        f.type = 'bandpass';
        f.frequency.value = 2200;
        f.Q.value = 1.2;
        g.gain.value = 0.5;
        src.connect(f);
        f.connect(g);
        g.connect(out);
        src.start(t);
      });
      tone('sine', 1900, 2500, 0.38, 0.08, 0.08);
    }
  } catch (e) {}
}

export const uiSndOn = () => lsGet('ll.uisnd') !== '0' && !sndMuted();

export function sfxCtx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!SFXC) SFXC = new AC();
  if (SFXC.state === 'suspended') SFXC.resume();
  return SFXC;
}

export function sfxPop(kind) {
  if (!uiSndOn()) return;
  try {
    const c = sfxCtx();
    if (!c) return;
    const t0 = c.currentTime + 0.005,
      m = c.createGain();
    m.gain.value = 0.5;
    m.connect(c.destination);
    const o = c.createOscillator(),
      g = c.createGain();
    if (kind === 'tick') {
      o.type = 'triangle';
      o.frequency.setValueAtTime(900, t0);
      o.frequency.exponentialRampToValueAtTime(620, t0 + 0.04);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.09, t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
      o.connect(g);
      g.connect(m);
      o.start(t0);
      o.stop(t0 + 0.08);
    } else {
      o.type = 'sine';
      o.frequency.setValueAtTime(380, t0);
      o.frequency.exponentialRampToValueAtTime(760, t0 + 0.05);
      o.frequency.exponentialRampToValueAtTime(520, t0 + 0.11);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
      o.connect(g);
      g.connect(m);
      o.start(t0);
      o.stop(t0 + 0.17);
    }
  } catch (e) {}
}

export function sfxNear() {
  if (!uiSndOn()) return;
  try {
    const c = sfxCtx();
    if (!c) return;
    const t0 = c.currentTime + 0.01,
      m = c.createGain();
    m.gain.value = 0.5;
    m.connect(c.destination);
    [
      [659.25, 0],
      [987.77, 0.09],
    ].forEach(([f, at]) => {
      const o = c.createOscillator(),
        g = c.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.exponentialRampToValueAtTime(0.1, t0 + at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.55);
      o.connect(g);
      g.connect(m);
      o.start(t0 + at);
      o.stop(t0 + at + 0.6);
      const o2 = c.createOscillator(),
        g2 = c.createGain();
      o2.type = 'sine';
      o2.frequency.value = f * 2.01;
      g2.gain.setValueAtTime(0.0001, t0 + at);
      g2.gain.exponentialRampToValueAtTime(0.025, t0 + at + 0.02);
      g2.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.3);
      o2.connect(g2);
      g2.connect(m);
      o2.start(t0 + at);
      o2.stop(t0 + at + 0.35);
    });
  } catch (e) {}
}

export function sfxJump() {
  try {
    const c = sfxCtx();
    if (!c) return;
    const t0 = c.currentTime + 0.005,
      m = c.createGain();
    m.gain.value = 0.5;
    m.connect(c.destination);
    const o = c.createOscillator(),
      g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(330, t0);
    o.frequency.exponentialRampToValueAtTime(880, t0 + 0.13);
    o.frequency.exponentialRampToValueAtTime(720, t0 + 0.2);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.2, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
    o.connect(g);
    g.connect(m);
    o.start(t0);
    o.stop(t0 + 0.27);
    const o2 = c.createOscillator(),
      g2 = c.createGain();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(660, t0);
    o2.frequency.exponentialRampToValueAtTime(1760, t0 + 0.13);
    g2.gain.setValueAtTime(0.0001, t0);
    g2.gain.exponentialRampToValueAtTime(0.05, t0 + 0.012);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
    o2.connect(g2);
    g2.connect(m);
    o2.start(t0);
    o2.stop(t0 + 0.2);
  } catch (e) {}
}

export function sfxLand() {
  try {
    const c = sfxCtx();
    if (!c) return;
    const t0 = c.currentTime + 0.005,
      m = c.createGain();
    m.gain.value = 0.5;
    m.connect(c.destination);
    const o = c.createOscillator(),
      g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(220, t0);
    o.frequency.exponentialRampToValueAtTime(110, t0 + 0.09);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.14, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
    o.connect(g);
    g.connect(m);
    o.start(t0);
    o.stop(t0 + 0.16);
  } catch (e) {}
}

let SFXW = null;

export function sfxWind() {
  try {
    const c = sfxCtx();
    if (!c) return;
    if (!SFXW) {
      const n = Math.floor(c.sampleRate * 0.5),
        b = c.createBuffer(1, n, c.sampleRate),
        d = b.getChannelData(0);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        lp += (Math.random() * 2 - 1 - lp) * 0.35;
        d[i] = lp;
      }
      SFXW = b;
    }
    const t0 = c.currentTime + 0.005,
      m = c.createGain();
    m.gain.value = 0.5;
    m.connect(c.destination);
    const ns = c.createBufferSource();
    ns.buffer = SFXW;
    ns.playbackRate.value = 0.85 + Math.random() * 0.3;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(420 + Math.random() * 120, t0);
    bp.frequency.exponentialRampToValueAtTime(900 + Math.random() * 200, t0 + 0.34);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.11, t0 + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
    ns.connect(bp);
    bp.connect(g);
    g.connect(m);
    ns.start(t0);
    ns.stop(t0 + 0.5);
  } catch (e) {}
}

let SFXN = null;

export function sfxStep(side) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!SFXC) SFXC = new AC();
    const c = SFXC;
    if (c.state === 'suspended') c.resume();
    if (!SFXN) {
      const n = Math.floor(c.sampleRate * 0.12),
        b = c.createBuffer(1, n, c.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
      SFXN = b;
    }
    const t0 = c.currentTime + 0.005,
      m = c.createGain();
    m.gain.value = 0.5;
    m.connect(c.destination);
    const ns = c.createBufferSource();
    ns.buffer = SFXN;
    ns.playbackRate.value = 0.9 + Math.random() * 0.25;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = side ? 640 : 540;
    bp.Q.value = 0.8;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.07, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
    ns.connect(bp);
    bp.connect(g);
    g.connect(m);
    ns.start(t0);
    ns.stop(t0 + 0.12);
    const o = c.createOscillator(),
      og = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(side ? 170 : 150, t0);
    o.frequency.exponentialRampToValueAtTime(90, t0 + 0.07);
    og.gain.setValueAtTime(0.0001, t0);
    og.gain.exponentialRampToValueAtTime(0.05, t0 + 0.006);
    og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08);
    o.connect(og);
    og.connect(m);
    o.start(t0);
    o.stop(t0 + 0.1);
  } catch (e) {}
}

export function init() {
  (function () {
    const skip = 'button,a,input,textarea,select,label,summary,[role=button],.card,.dock,.glass,.bar,.navpill,.foot>.wrap,dialog,#overlay';
    const hit = e => {
      if (document.documentElement.dataset.style !== 'sunmoon' || !document.body.classList.contains('scene')) return null;
      const t = e.target;
      if (t && t.closest && t.closest(skip)) return null;
      for (const el of document.querySelectorAll('#scenefx .sc-an')) {
        const r = el.getBoundingClientRect();
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return el;
      }
      return null;
    };
    document.addEventListener('pointerdown', e => {
      const el = hit(e);
      if (!el) return;
      if (!(typeof calmMotion === 'function' && calmMotion())) {
        el.classList.remove('jump');
        void el.getBoundingClientRect();
        el.classList.add('jump');
        setTimeout(() => el.classList.remove('jump'), 460);
      }
      animalSound(el.dataset.an);
    });
    let over = false;
    document.addEventListener(
      'pointermove',
      e => {
        if (e.pointerType === 'touch') return;
        const o = !!hit(e);
        if (o !== over) {
          over = o;
          document.body.classList.toggle('overan', o);
        }
      },
      { passive: true },
    );
  })();
  document.addEventListener(
    'click',
    e => {
      const el = e.target.closest && e.target.closest('button,a[href],[data-go],[role="switch"],[role="tab"],.sopt,.bpick');
      if (!el || el.disabled || el.hasAttribute('data-nosnd')) return;
      if (el.matches('.kt,.kc,.kplay,#kpSay,#kpBuddy,#islgo,.x3turn,.isljump')) return;
      const soft = el.matches('.dk,.tl,[data-isl],.seg button,.mini-seg button,[role="tab"],.chipbar button,.sopt');
      sfxPop(soft ? 'tick' : 'pop');
    },
    true,
  );
}
