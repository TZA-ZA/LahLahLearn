export let TOUCH;

/* ================= helpers ================= */
export const $ = (s, r = document) => r.querySelector(s);

export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const lerp = (a, b, t) => a + (b - a) * t;

export const smooth = (a, b, x) => {
  x = clamp((x - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};

export const rand = (a, b) => a + Math.random() * (b - a);

export const ri = (a, b) => Math.floor(a + Math.random() * (b - a + 1));

export const pick = a => a[Math.floor(Math.random() * a.length)];

export const shuffle = a => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const todayStr = () => {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};

export const hashStr = s => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

export const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const TAU = Math.PI * 2;

export const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export function distSeg(x, z, A, B) {
  const vx = B[0] - A[0],
    vz = B[1] - A[1],
    L2 = vx * vx + vz * vz || 1;
  let t = ((x - A[0]) * vx + (z - A[1]) * vz) / L2;
  t = clamp(t, 0, 1);
  return Math.hypot(x - (A[0] + vx * t), z - (A[1] + vz * t));
}

/* seeded random: the world is laid out the same way on every visit */
function mulberry(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SR = mulberry(20261120);

export const srand = (a, b) => a + SR() * (b - a);

export const QS = new URLSearchParams(location.search || '');

export function init() {
  TOUCH = matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
}
