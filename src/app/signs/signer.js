import { calmMotion } from '../core/theme.js';
import { HDEFS, handG } from './hands.js';

const SA_FACE = {
  smile: '<path d="M88 70q12 10 24 0" fill="none" stroke="#5a3a2a" stroke-width="3" stroke-linecap="round"/>',
  sad: '<path d="M89 76q11-8 22 0" fill="none" stroke="#5a3a2a" stroke-width="3" stroke-linecap="round"/><path d="M82 44l10 3M118 44l-10 3" stroke="#5a3a2a" stroke-width="2.5" stroke-linecap="round"/>',
  angry:
    '<path d="M90 76h20" stroke="#5a3a2a" stroke-width="3" stroke-linecap="round"/><path d="M82 42l11 6M118 42l-11 6" stroke="#5a3a2a" stroke-width="3" stroke-linecap="round"/>',
  scared:
    '<ellipse cx="100" cy="74" rx="6" ry="7" fill="#5a3a2a"/><path d="M82 40q6-4 11 0M107 40q6-4 11 0" fill="none" stroke="#5a3a2a" stroke-width="2.5" stroke-linecap="round"/>',
  tired: '<path d="M92 74h16" stroke="#5a3a2a" stroke-width="3" stroke-linecap="round"/>',
  calm: '<path d="M90 71q10 6 20 0" fill="none" stroke="#5a3a2a" stroke-width="3" stroke-linecap="round"/>',
  worry:
    '<path d="M90 75q5-4 10 0t10 0" fill="none" stroke="#5a3a2a" stroke-width="3" stroke-linecap="round"/><path d="M82 46l10-4M118 46l-10-4" stroke="#5a3a2a" stroke-width="2.5" stroke-linecap="round"/>',
  sleep: '<path d="M93 73q7 4 14 0" fill="none" stroke="#5a3a2a" stroke-width="3" stroke-linecap="round"/>',
  o: '<circle cx="100" cy="73" r="5" fill="#5a3a2a"/>',
};

const SA_CLOSED = { sleep: 1, tired: 1, calm: 1 };

/* each sign: a few key poses. R = the signer's main hand (on your left), L = other hand.
   [x, y, hand shape, turn in degrees], ms = time to reach this pose. null = hand rests at the side. */
export const SA = {
  hello: { f: 'smile', k: [{ R: [80, 40, 'flat', -8] }, { R: [52, 46, 'flat', -34], ms: 600 }, { R: [80, 40, 'flat', -8], ms: 500 }] },
  yes: { k: [{ R: [82, 118, 'fist', 0] }, { R: [82, 112, 'fist', 45], ms: 300 }, { R: [82, 118, 'fist', 0], ms: 300 }] },
  no: { k: [{ R: [84, 108, 'two', -10] }, { R: [84, 110, 'pinch', -10], ms: 280 }, { R: [84, 108, 'two', -10], ms: 280 }] },
  please: {
    f: 'smile',
    k: [
      { R: [92, 120, 'flat', 70] },
      { R: [100, 128, 'flat', 70], ms: 300 },
      { R: [92, 136, 'flat', 70], ms: 300 },
      { R: [84, 128, 'flat', 70], ms: 300 },
      { R: [92, 120, 'flat', 70], ms: 300 },
    ],
  },
  thanks: {
    f: 'smile',
    k: [
      { R: [98, 90, 'flat', 0] },
      { R: [98, 90, 'flat', 0], ms: 300 },
      { R: [84, 122, 'flat', 40], ms: 600 },
      { R: [98, 90, 'flat', 0], ms: 700 },
    ],
  },
  sorry: {
    f: 'sad',
    k: [
      { R: [92, 122, 'fist', 0] },
      { R: [100, 130, 'fist', 0], ms: 300 },
      { R: [92, 138, 'fist', 0], ms: 300 },
      { R: [84, 130, 'fist', 0], ms: 300 },
      { R: [92, 122, 'fist', 0], ms: 300 },
    ],
  },
  help: {
    k: [
      { R: [104, 134, 'thumb', 0], L: [110, 150, 'flat', -90] },
      { R: [104, 114, 'thumb', 0], L: [110, 130, 'flat', -90], ms: 700 },
      { R: [104, 134, 'thumb', 0], L: [110, 150, 'flat', -90], ms: 700 },
    ],
  },
  more: {
    k: [
      { R: [80, 124, 'pinch', 60], L: [120, 124, 'pinch', -60] },
      { R: [95, 124, 'pinch', 60], L: [105, 124, 'pinch', -60], ms: 450 },
      { R: [80, 124, 'pinch', 60], L: [120, 124, 'pinch', -60], ms: 450 },
    ],
  },
  done: {
    k: [
      { R: [82, 126, 'open', 0], L: [118, 126, 'open', 0] },
      { R: [74, 128, 'open', -70], L: [126, 128, 'open', 70], ms: 500 },
      { R: [82, 126, 'open', 0], L: [118, 126, 'open', 0], ms: 600 },
    ],
  },
  stop: {
    k: [
      { R: [100, 96, 'flat', 0], L: [112, 142, 'flat', -90] },
      { R: [104, 132, 'flat', 0], L: [112, 142, 'flat', -90], ms: 280 },
      { R: [100, 96, 'flat', 0], L: [112, 142, 'flat', -90], ms: 700 },
    ],
  },
  wait: {
    k: [
      { R: [70, 140, 'open', -20], L: [130, 140, 'open', 20] },
      { R: [70, 136, 'open', -26], L: [130, 136, 'open', 26], ms: 200 },
      { R: [70, 140, 'open', -20], L: [130, 140, 'open', 20], ms: 200 },
    ],
  },
  good: { f: 'smile', k: [{ R: [80, 112, 'thumb', 0] }, { R: [80, 104, 'thumb', 0], ms: 300 }, { R: [80, 112, 'thumb', 0], ms: 300 }] },
  play: {
    f: 'smile',
    k: [
      { R: [74, 128, 'y', -20], L: [126, 128, 'y', 20] },
      { R: [74, 128, 'y', 20], L: [126, 128, 'y', -20], ms: 260 },
      { R: [74, 128, 'y', -20], L: [126, 128, 'y', 20], ms: 260 },
    ],
  },
  friend: {
    f: 'smile',
    k: [
      { R: [96, 118, 'point', 80], L: [104, 126, 'point', -80] },
      { R: [96, 126, 'point', 80], L: [104, 118, 'point', -80], ms: 600 },
      { R: [96, 118, 'point', 80], L: [104, 126, 'point', -80], ms: 600 },
    ],
  },
  family: {
    f: 'smile',
    k: [
      { R: [92, 118, 'c', 0], L: [108, 118, 'c', 0] },
      { R: [72, 134, 'c', -30], L: [128, 134, 'c', 30], ms: 700 },
      { R: [92, 150, 'c', 0], L: [108, 150, 'c', 0], ms: 700 },
      { R: [92, 118, 'c', 0], L: [108, 118, 'c', 0], ms: 500 },
    ],
  },
  eat: { f: 'o', k: [{ R: [96, 100, 'pinch', 0] }, { R: [99, 80, 'pinch', 0], ms: 350 }, { R: [96, 100, 'pinch', 0], ms: 350 }] },
  drink: { f: 'o', k: [{ R: [96, 108, 'c', 0] }, { R: [99, 84, 'c', -45], ms: 600 }, { R: [96, 108, 'c', 0], ms: 500 }] },
  water: { k: [{ R: [98, 96, 'three', 0] }, { R: [98, 90, 'three', 0], ms: 250 }, { R: [98, 96, 'three', 0], ms: 250 }] },
  sleep: {
    f: 'sleep',
    tilt: 12,
    k: [
      { R: [124, 70, 'flat', 60], L: [130, 76, 'flat', 60] },
      { R: [124, 72, 'flat', 62], L: [130, 78, 'flat', 62], ms: 900 },
    ],
  },
  toilet: {
    k: [
      { R: [80, 116, 'fist', 0] },
      { R: [74, 116, 'fist', -15], ms: 200 },
      { R: [86, 116, 'fist', 15], ms: 200 },
      { R: [80, 116, 'fist', 0], ms: 200 },
    ],
  },
  school: {
    k: [
      { R: [96, 112, 'flat', 80], L: [106, 130, 'flat', -90] },
      { R: [100, 126, 'flat', 90], L: [106, 130, 'flat', -90], ms: 240 },
      { R: [96, 112, 'flat', 80], L: [106, 130, 'flat', -90], ms: 240 },
    ],
  },
  home: {
    f: 'smile',
    k: [
      { R: [98, 78, 'pinch', 0] },
      { R: [98, 78, 'pinch', 0], ms: 300 },
      { R: [76, 62, 'pinch', 0], ms: 500 },
      { R: [98, 78, 'pinch', 0], ms: 600 },
    ],
  },
  love: {
    f: 'smile',
    k: [
      { R: [114, 126, 'fist', 30], L: [86, 126, 'fist', -30] },
      { R: [112, 122, 'fist', 30], L: [88, 122, 'fist', -30], ms: 700 },
      { R: [114, 126, 'fist', 30], L: [86, 126, 'fist', -30], ms: 700 },
    ],
  },
  me: { k: [{ R: [96, 150, 'point', 0] }, { R: [98, 140, 'point', -5], ms: 300 }, { R: [96, 150, 'point', 0], ms: 300 }] },
  you: { k: [{ R: [80, 112, 'point', -10] }, { R: [76, 104, 'point', -25], ms: 400 }, { R: [80, 112, 'point', -10], ms: 400 }] },
  name: {
    k: [
      { R: [94, 116, 'two', 80], L: [106, 124, 'two', -80] },
      { R: [96, 121, 'two', 80], L: [106, 124, 'two', -80], ms: 220 },
      { R: [94, 116, 'two', 80], L: [106, 124, 'two', -80], ms: 220 },
    ],
  },
  learn: {
    k: [
      { R: [106, 132, 'open', 0], L: [112, 146, 'flat', -90] },
      { R: [106, 138, 'pinch', 0], L: [112, 146, 'flat', -90], ms: 400 },
      { R: [98, 42, 'pinch', 0], L: [112, 146, 'flat', -90], ms: 700 },
      { R: [98, 42, 'open', 0], L: [112, 146, 'flat', -90], ms: 300 },
      { R: [106, 132, 'open', 0], L: [112, 146, 'flat', -90], ms: 500 },
    ],
  },
  happy: { f: 'smile', k: [{ R: [98, 146, 'flat', 70] }, { R: [98, 120, 'flat', 70], ms: 350 }, { R: [98, 146, 'flat', 70], ms: 250 }] },
  sad: {
    f: 'sad',
    k: [
      { R: [88, 58, 'open', 0], L: [112, 58, 'open', 0] },
      { R: [88, 98, 'open', 0], L: [112, 98, 'open', 0], ms: 1100 },
      { R: [88, 58, 'open', 0], L: [112, 58, 'open', 0], ms: 500 },
    ],
  },
  angry: {
    f: 'angry',
    k: [
      { R: [86, 64, 'open', -10], L: [114, 64, 'open', 10] },
      { R: [92, 72, 'fist', -10], L: [108, 72, 'fist', 10], ms: 450 },
      { R: [86, 64, 'open', -10], L: [114, 64, 'open', 10], ms: 500 },
    ],
  },
  scared: {
    f: 'scared',
    k: [
      { R: [88, 120, 'open', -10], L: [112, 120, 'open', 10] },
      { R: [85, 118, 'open', -16], L: [115, 118, 'open', 16], ms: 120 },
      { R: [88, 120, 'open', -10], L: [112, 120, 'open', 10], ms: 120 },
    ],
  },
  tired: {
    f: 'tired',
    k: [
      { R: [86, 118, 'flat', 80], L: [114, 118, 'flat', -80] },
      { R: [86, 118, 'flat', 80], L: [114, 118, 'flat', -80], ms: 400 },
      { R: [82, 132, 'flat', 150], L: [118, 132, 'flat', -150], ms: 700 },
      { R: [86, 118, 'flat', 80], L: [114, 118, 'flat', -80], ms: 600 },
    ],
  },
  calm: {
    f: 'calm',
    k: [
      { R: [74, 108, 'flat', 90], L: [126, 108, 'flat', -90] },
      { R: [74, 146, 'flat', 90], L: [126, 146, 'flat', -90], ms: 1600 },
      { R: [74, 108, 'flat', 90], L: [126, 108, 'flat', -90], ms: 900 },
    ],
  },
  proud: { f: 'smile', k: [{ R: [100, 150, 'thumb', 0] }, { R: [100, 118, 'thumb', 0], ms: 600 }, { R: [100, 150, 'thumb', 0], ms: 500 }] },
  worried: {
    f: 'worry',
    k: [
      { R: [96, 128, 'flat', 70], L: [104, 132, 'flat', -70] },
      { R: [100, 132, 'flat', 70], L: [100, 128, 'flat', -70], ms: 400 },
      { R: [96, 128, 'flat', 70], L: [104, 132, 'flat', -70], ms: 400 },
    ],
  },
};

const SA_SPEC = {
  flat: { f: 'uuuu', t: 'side' },
  open: { f: 'vvvv', t: 'out' },
  fist: { f: 'cccc', t: 'front' },
  point: { f: 'uccc', t: 'across' },
  thumb: { f: 'cccc', t: 'up' },
  two: { f: 'uucc', t: 'across' },
  three: { f: 'wwwc', t: 'across' },
  y: { f: 'cccu', t: 'out', fy: 1 },
  pinch: { f: 'bbbb', t: 'touch', touch: [-2, -32] },
  c: { sp: 'C' },
};

const SA_SH = { R: [70, 104], L: [130, 104] };

const SA_L1 = 38;

const SA_L2 = 36;

function saArm(side, x, y) {
  const [sx, sy] = SA_SH[side];
  let dx = x - sx,
    dy = y - sy,
    d = Math.hypot(dx, dy);
  const mx = SA_L1 + SA_L2 - 0.5;
  if (d > mx) {
    x = sx + (dx / d) * mx;
    y = sy + (dy / d) * mx;
    dx = x - sx;
    dy = y - sy;
    d = mx;
  }
  d = Math.max(d, 6);
  const a = Math.atan2(dy, dx),
    b = Math.acos(Math.max(-1, Math.min(1, (SA_L1 * SA_L1 + d * d - SA_L2 * SA_L2) / (2 * SA_L1 * d))));
  const e1 = [sx + Math.cos(a + b) * SA_L1, sy + Math.sin(a + b) * SA_L1],
    e2 = [sx + Math.cos(a - b) * SA_L1, sy + Math.sin(a - b) * SA_L1];
  const el = side === 'R' ? (e1[0] < e2[0] ? e1 : e2) : e1[0] > e2[0] ? e1 : e2;
  return { e: el, w: [x, y] };
}

const saRest = side => (side === 'R' ? [60, 178, 'flat', 172] : [140, 178, 'flat', -172]);

export function signFig(id, size) {
  const S0 = SA[id];
  if (!S0) return '';
  const f = S0.f || 'smile',
    closed = SA_CLOSED[f];
  return `<svg class="sa" data-sa="${id}" viewBox="0 0 200 200" width="${size}" height="${size}" aria-hidden="true">
   ${HDEFS}<defs><linearGradient id="saBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7e8"/><stop offset="1" stop-color="#ffe9c7"/></linearGradient></defs>
   <rect x="4" y="4" width="192" height="192" rx="34" fill="url(#saBg)"/>
   <g class="sa-b" transform="rotate(${S0.tilt || 0} 100 104)"><path d="M48 200q0-74 52-96 52 22 52 96z" fill="var(--brand,#2f8a5b)"/><path d="M90 104q10 8 20 0" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="3"/>
   <rect x="92" y="82" width="16" height="22" rx="6" fill="#f0c39c"/><circle cx="100" cy="58" r="30" fill="#f6cfa8" stroke="#8a5a3c" stroke-width="2"/>
   <path d="M70 54q2-28 30-28t30 28q-8-14-30-14t-30 14z" fill="#5a3a2a"/>
   ${closed ? '<path d="M86 59q4 3 8 0M106 59q4 3 8 0" fill="none" stroke="#3a2a20" stroke-width="2.5" stroke-linecap="round"/>' : '<circle cx="90" cy="58" r="3.4" fill="#3a2a20"/><circle cx="110" cy="58" r="3.4" fill="#3a2a20"/>'}
   <circle cx="84" cy="68" r="4" fill="#ff9e9e" opacity=".45"/><circle cx="116" cy="68" r="4" fill="#ff9e9e" opacity=".45"/>${SA_FACE[f] || ''}</g>
   ${['L', 'R'].map(s => `<g class="sa-a" data-s="${s}"><path class="sa-up" fill="none" stroke="var(--brand,#2f8a5b)" stroke-width="15" stroke-linecap="round"/><path class="sa-lo" fill="none" stroke="#f0c39c" stroke-width="10" stroke-linecap="round"/><path class="sa-cuff" fill="none" stroke="var(--brand,#2f8a5b)" stroke-width="15" stroke-linecap="round"/><g class="sa-h"></g></g>`).join('')}
  </svg>`;
}

const SA_RUN = new Set();

let saRaf = 0;

let saLast = 0;

function saPose(svg, P) {
  ['L', 'R'].forEach(s => {
    const g = svg.querySelector(`.sa-a[data-s="${s}"]`),
      p = P[s] || saRest(s),
      { e, w } = saArm(s, p[0], p[1]),
      [sx, sy] = SA_SH[s];
    const mid = [e[0] + (w[0] - e[0]) * 0.92, e[1] + (w[1] - e[1]) * 0.92];
    g.querySelector('.sa-up').setAttribute('d', `M${sx} ${sy}L${e[0].toFixed(1)} ${e[1].toFixed(1)}`);
    g.querySelector('.sa-cuff').setAttribute('d', `M${e[0].toFixed(1)} ${e[1].toFixed(1)}L${mid[0].toFixed(1)} ${mid[1].toFixed(1)}`);
    g.querySelector('.sa-lo').setAttribute('d', `M${e[0].toFixed(1)} ${e[1].toFixed(1)}L${w[0].toFixed(1)} ${w[1].toFixed(1)}`);
    const h = g.querySelector('.sa-h');
    if (h.dataset.sh !== p[2]) {
      h.dataset.sh = p[2];
      h.innerHTML = handG(SA_SPEC[p[2]] || SA_SPEC.flat);
    }
    h.setAttribute(
      'transform',
      `translate(${w[0].toFixed(1)} ${w[1].toFixed(1)}) rotate(${(p[3] || 0).toFixed(1)}) scale(${s === 'L' ? -0.56 : 0.56} .56) translate(0 6)`,
    );
  });
}

function saTick(t) {
  saRaf = 0;
  if (t - saLast < 33) {
    saRaf = requestAnimationFrame(saTick);
    return;
  }
  saLast = t;
  SA_RUN.forEach(svg => {
    if (!svg.isConnected) {
      SA_RUN.delete(svg);
      return;
    }
    const S0 = SA[svg.dataset.sa],
      k = S0.k;
    if (k.length < 2) {
      saPose(svg, k[0]);
      return;
    }
    const durs = k.map((f, i) => (i ? f.ms || 500 : 0)),
      tot = durs.reduce((a, b) => a + b, 0) + 500,
      tt = (t + (svg._off || 0)) % tot;
    let acc = 0,
      i = 1;
    for (; i < k.length; i++) {
      if (tt < acc + durs[i]) break;
      acc += durs[i];
    }
    if (i >= k.length) {
      saPose(svg, k[k.length - 1]);
      return;
    }
    const a = k[i - 1],
      b = k[i],
      u = (tt - acc) / durs[i],
      e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2,
      P = {};
    ['L', 'R'].forEach(s => {
      const pa = a[s] || saRest(s),
        pb = b[s] || saRest(s);
      P[s] = [
        pa[0] + (pb[0] - pa[0]) * e,
        pa[1] + (pb[1] - pa[1]) * e,
        e < 0.5 ? pa[2] : pb[2],
        (pa[3] || 0) + ((pb[3] || 0) - (pa[3] || 0)) * e,
      ];
    });
    saPose(svg, P);
  });
  if (SA_RUN.size) saRaf = requestAnimationFrame(saTick);
}

export function saStart(root) {
  (root || document).querySelectorAll('svg.sa[data-sa]').forEach((svg, i) => {
    if (SA_RUN.has(svg)) return;
    svg._off = i * 370;
    const S0 = SA[svg.dataset.sa];
    saPose(svg, S0.k[0]);
    if (typeof calmMotion === 'function' && calmMotion()) return;
    SA_RUN.add(svg);
  });
  if (SA_RUN.size && !saRaf) saRaf = requestAnimationFrame(saTick);
}
