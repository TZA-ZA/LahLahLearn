import { lsGet } from '../core/dom.js';
import { styleKey } from '../core/theme.js';

export const iso = (a, b, c, s = 58) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6 56 19 32 32 8 19Z" fill="${a}"/><path d="M8 19 32 32V58L8 45Z" fill="${b}"/><path d="M56 19 32 32V58L56 45Z" fill="${c}"/></svg>`;

export const X3C = ['#e0765c', '#e9b949', '#5f9c78', '#6a9a62', '#5fae72', '#e583ad'];

export let X3tok = 0;

export const x3hx = n => '#' + (n >>> 0).toString(16).padStart(6, '0');

function x3PalBase(dk) {
  return dk
    ? {
        dark: 1,
        sky1: 0x1c1650,
        sky2: 0x6b55b3,
        fog: 0x3b3078,
        ground: '#33705e',
        ground2: '#3f806b',
        ground3: '#2a5f50',
        gline: 'rgba(185,168,255,.30)',
        path: '#6a5fb8',
        pathA: 0.7,
        plat: 0x3c3573,
        plat2: 0x2a2460,
        rim: 0xe8c67e,
        glow: 0xe8b560,
        hill: 0x2f5f66,
        hill2: 0x3b6f78,
        ambC: 0xb4aaee,
        amb: 0.52,
        sunC: 0xd3d6ff,
        sun: 0.66,
        hemiS: 0x9a8ae8,
        hemiG: 0x3a6a60,
        hemi: 0.56,
        fillC: 0xff8fd0,
        fill: 0.22,
        cT: '#d9ccff',
        cB: '#7b66cf',
        trees: ['#3b8a76', '#46997f', '#34786e', '#40899a'],
        tree2: 0x081a18,
        flowers: ['#ff9fd0', '#ffd36b', '#b9a8ff', '#9ff0e0', '#ffffff'],
        cloud: 0xa793e6,
        cloudE: 0x3d2f86,
        cloud2: '#b7a6f2',
        cloudEdge: '#7d68c9',
        lbl: '#f3dcff',
        lblFg: '#2a2050',
        spark: ['#ffe27a', '#fff2b0', '#d7c8ff', '#9ff0e0'],
        trunk: '#4a3a5c',
        crown: '#3a8f7c',
      }
    : {
        dark: 0,
        sky1: 0x7fc0e8,
        sky2: 0xefe3bf,
        fog: 0xcfe2d4,
        ground: '#8fc583',
        ground2: '#a0d293',
        ground3: '#74b95f',
        gline: 'rgba(255,255,255,.35)',
        path: '#e8dba2',
        pathA: 0.95,
        plat: 0xe7d5a1,
        plat2: 0xe0a173,
        rim: 0xffa94d,
        glow: 0xffffff,
        hill: 0x95d490,
        hill2: 0xb0e0a4,
        ambC: 0xffffff,
        amb: 0.3,
        sunC: 0xffeccb,
        sun: 0.52,
        hemiS: 0xd2e8f8,
        hemiG: 0xa6d08e,
        hemi: 0.38,
        fillC: 0xffd2c2,
        fill: 0.22,
        cT: '#f8f6fb',
        cB: '#c9d3ea',
        trees: ['#5fbd86', '#52ad80', '#7fcf98', '#58aa98'],
        tree2: 0x000000,
        flowers: ['#ff8fb8', '#ffd34d', '#ffffff', '#ff9a7a', '#c9a7ff'],
        cloud: 0xffffff,
        cloudE: 0x6b8fb0,
        cloud2: '#ffffff',
        cloudEdge: '#cfe3f5',
        lbl: '#ffffff',
        lblFg: '#1f2b22',
        spark: ['#ff8fb8', '#ffd34d', '#7fd6ff', '#9be8a8', '#c9a7ff'],
        trunk: '#8a5a3a',
        crown: '#5cc487',
      };
}

const X3STY = {
  candy: {
    L: {
      sky1: 0xf9b6d3,
      sky2: 0xfff0d8,
      fog: 0xf6dce9,
      ground: '#9fe0b0',
      ground2: '#b3ecc2',
      ground3: '#8dd3a0',
      path: '#ffe4bd',
      plat: 0xffe3c2,
      plat2: 0xf2a0b8,
      rim: 0xff8fb8,
      hill: 0xb4e8c0,
      hill2: 0xcdf0d4,
      cT: '#fff6fa',
      cB: '#f3c9df',
      trees: ['#7bd8a0', '#69cd98', '#f9a8c8', '#b79df0'],
      flowers: ['#ff8fb8', '#ffd34d', '#ffffff', '#ffb38a', '#c9a7ff'],
      cloud2: '#fff3f8',
      cloudEdge: '#f6cfe3',
      crown: '#6fd29a',
    },
    D: {
      sky1: 0x2a1038,
      sky2: 0xa65bb3,
      fog: 0x5a2f7c,
      ground: '#4f5a8a',
      ground2: '#5c6a9a',
      ground3: '#444e7c',
      path: '#7a62b8',
      plat: 0x4a2d78,
      plat2: 0x34205c,
      rim: 0xffa6d2,
      glow: 0xffa6d2,
      hill: 0x3f4f86,
      hill2: 0x4b5d96,
      cT: '#f3d6ff',
      cB: '#9a6ad0',
      trees: ['#4f9a8a', '#5aa898', '#c46aa8', '#7a6ad0'],
      cloud2: '#d9b6f2',
      cloudEdge: '#9a6ad0',
      crown: '#4f9a8a',
    },
  },
  lagoon: {
    L: {
      sky1: 0x6fd0e8,
      sky2: 0xfff1c8,
      fog: 0xcdeee8,
      ground: '#86dbc2',
      ground2: '#9ae6cf',
      ground3: '#74cdb2',
      path: '#f6e6b4',
      plat: 0xf6e6b4,
      plat2: 0x5ec6c8,
      rim: 0x4fc0cc,
      hill: 0x8fe0cc,
      hill2: 0xaaecd9,
      cT: '#f4fcff',
      cB: '#bfe1ea',
      trees: ['#4fc9a8', '#3fb9b0', '#79d9b8', '#59b9d8'],
      flowers: ['#ff9a7a', '#ffffff', '#ffd37a', '#7fd6ff', '#ff8fb8'],
      cloudEdge: '#cdeef2',
      crown: '#52c8a8',
    },
    D: {
      sky1: 0x082a3a,
      sky2: 0x2a8aa0,
      fog: 0x145066,
      ground: '#1f7a78',
      ground2: '#2a8a86',
      ground3: '#196a68',
      path: '#3f9aa2',
      plat: 0x14566a,
      plat2: 0x0c3a4c,
      rim: 0x6fe3e1,
      glow: 0x6fe3e1,
      hill: 0x1b6f78,
      hill2: 0x25808a,
      cT: '#c8f2f8',
      cB: '#3a9ab0',
      trees: ['#2fb09a', '#3cc0aa', '#2a9ab8', '#58d0c0'],
      cloud2: '#8fd8e8',
      cloudEdge: '#3a9ab0',
      crown: '#2fb09a',
    },
  },
};

/* My World time of day: follows the real clock, or the child/grown-up can pick */
export const WTIME = [
  ['auto', 'Auto', 'Follows the clock'],
  ['day', 'Day', 'Sunny and bright'],
  ['sunset', 'Sunset', 'Warm and golden'],
  ['night', 'Night', 'Moon and stars'],
];

export const wtMode = () => {
  const v = lsGet('ll.wtime');
  return WTIME.some(x => x[0] === v) ? v : 'auto';
};

export function x3T() {
  const m = wtMode();
  if (m === 'day') return 0;
  if (m === 'sunset') return 0.55;
  if (m === 'night') return 1;
  const d = new Date(),
    h = d.getHours() + d.getMinutes() / 60,
    sm = (a, b, x) => {
      x = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return x * x * (3 - 2 * x);
    };
  return h < 12 ? 1 - sm(5, 7.5, h) : sm(17, 19.5, h);
}

const X3COL = [
  'sky1',
  'sky2',
  'fog',
  'plat',
  'plat2',
  'rim',
  'glow',
  'hill',
  'hill2',
  'ambC',
  'sunC',
  'hemiS',
  'hemiG',
  'fillC',
  'cloud',
  'cloudE',
  'tree2',
];

const x3mixN = (a, b, t) => {
  const r = ((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t,
    g = ((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t,
    bl = (a & 255) * (1 - t) + (b & 255) * t;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
};

const x3mixS = (a, b, t) => {
  const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)),
    A = p(a),
    B = p(b);
  return (
    '#' +
    A.map((v, i) =>
      Math.round(v * (1 - t) + B[i] * t)
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  );
};

export function x3Pal() {
  const t = x3T(),
    mk = dk => {
      const b = x3PalBase(dk),
        o = X3STY[styleKey()];
      return o ? Object.assign({}, b, o[dk ? 'D' : 'L']) : b;
    };
  if (t <= 0.02) {
    const p = mk(false);
    p.t = 0;
    p.mood = 'day';
    return p;
  }
  if (t >= 0.98) {
    const p = mk(true);
    p.t = 1;
    p.mood = 'night';
    return p;
  }
  const L = mk(false),
    D = mk(true),
    o = {};
  for (const k in L) {
    const a = L[k],
      b = D[k];
    if (typeof a === 'number') o[k] = X3COL.includes(k) ? x3mixN(a, b, t) : a + (b - a) * t;
    else if (typeof a === 'string' && a[0] === '#' && typeof b === 'string' && b[0] === '#') o[k] = x3mixS(a, b, t);
    else o[k] = t > 0.5 ? b : a;
  }
  const w = Math.sin(Math.PI * t);
  o.sky2 = x3mixN(o.sky2, 0xffa970, w * 0.85);
  o.sky1 = x3mixN(o.sky1, 0x6f5fb8, w * 0.5);
  o.fog = x3mixN(o.fog, 0xe8a98a, w * 0.6);
  o.sunC = x3mixN(o.sunC, 0xff9a5a, w * 0.8);
  o.dark = t > 0.5 ? 1 : 0;
  o.t = t;
  o.mood = t < 0.3 ? 'day' : t > 0.7 ? 'night' : 'dusk';
  return o;
}

export function setX3tok(value) {
  return (X3tok = value);
}
