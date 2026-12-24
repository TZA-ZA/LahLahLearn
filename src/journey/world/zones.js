import { clamp } from '../core/helpers.js';

/* ================= the world ================= */
export const Y_W = -0.45;

/* water surface */
export const SWIM_Y = Y_W - 0.62;

/* feet height while swimming */
export const ZONES = [
  {
    id: 'meadow',
    name: 'Sunny Meadow',
    icon: '🌼',
    c: [0, 0],
    r: 26,
    deep: 6,
    ground: '#8fd47a',
    edge: '#7cc468',
    sand: '#f3dfa2',
    path: '#f7e7b0',
    pathB: '#dcc483',
    stone: '#ffc94d',
    plat: 'stump',
    grass: '#6fbf5c',
    baby: 'chick',
  },
  {
    id: 'woods',
    name: 'Whisper Woods',
    icon: '🍄',
    c: [60, -50],
    r: 26,
    deep: 6,
    ground: '#6cbf72',
    edge: '#5aab62',
    sand: '#e6d3a0',
    path: '#e2c896',
    pathB: '#bb9d68',
    stone: '#ff8a65',
    plat: 'stump',
    grass: '#4f9f58',
    baby: 'bunny',
  },
  {
    id: 'beach',
    name: 'Sparkle Beach',
    icon: '🐚',
    c: [12, -110],
    r: 24,
    deep: 5,
    ground: '#f7e4ab',
    edge: '#efd89a',
    sand: '#f2d895',
    path: '#fff6dc',
    pathB: '#e3c98e',
    stone: '#4fc3f7',
    plat: 'tower',
    baby: 'crab',
  },
  {
    id: 'lagoon',
    name: 'Coral Lagoon',
    icon: '🐠',
    c: [-50, -158],
    r: 19,
    deep: 2.6,
    ground: '#f8ecc4',
    edge: '#f1e2b4',
    sand: '#f6e7b8',
    path: '#fffaf0',
    pathB: '#e8d9b0',
    stone: '#26c6da',
    plat: 'rock',
    baby: 'turtle',
  },
  {
    id: 'candy',
    name: 'Candy Hills',
    icon: '🍭',
    c: [6, -214],
    r: 24,
    deep: 6,
    ground: '#f9c9df',
    edge: '#f1b0cd',
    sand: '#ffe6f1',
    path: '#fff7fb',
    pathB: '#f08db8',
    stone: '#f06292',
    plat: 'gum',
    baby: 'bear',
  },
  {
    id: 'snow',
    name: 'Snowy Peaks',
    icon: '❄️',
    c: [66, -266],
    r: 26,
    deep: 6,
    ground: '#f2f7ff',
    edge: '#e2ecf8',
    sand: '#d9e6f2',
    path: '#d6e8fa',
    pathB: '#a9c7e6',
    stone: '#64b5f6',
    plat: 'ice',
    baby: 'penguin',
  },
  {
    id: 'dino',
    name: 'Dino Jungle',
    icon: '🦕',
    c: [10, -328],
    r: 28,
    deep: 6,
    ground: '#7cbf5a',
    edge: '#69ad4a',
    sand: '#d9c08a',
    path: '#e0c48e',
    pathB: '#b89a63',
    stone: '#8bc34a',
    plat: 'rock',
    grass: '#5a9e3c',
    baby: 'dino',
  },
  {
    id: 'castle',
    name: 'Rainbow Castle',
    icon: '🏰',
    c: [-50, -382],
    r: 22,
    deep: 6,
    ground: '#d7c8f6',
    edge: '#c3b0ee',
    sand: '#efe3ff',
    path: '#fff1b8',
    pathB: '#e6c45c',
    stone: '#9575cd',
    plat: 'cloud',
    grass: '#b49ae8',
    baby: 'unicorn',
  },
  /* the second chapter: beyond the rainbow */
  {
    id: 'kampung',
    name: 'Kampung Bay',
    icon: '🪁',
    c: [10, -436],
    r: 26,
    deep: 6,
    ground: '#93d06f',
    edge: '#7fbd5d',
    sand: '#f1dfae',
    path: '#f0dcab',
    pathB: '#cfae72',
    stone: '#f08a34',
    plat: 'stump',
    grass: '#6fb74f',
    baby: 'buffalo',
  },
  {
    id: 'forest',
    name: 'Hornbill Forest',
    icon: '🦜',
    c: [66, -492],
    r: 27,
    deep: 6,
    ground: '#57a860',
    edge: '#458f4f',
    sand: '#d8c592',
    path: '#d6bd90',
    pathB: '#a58a5c',
    stone: '#1f9e8f',
    plat: 'rock',
    grass: '#3f8f4b',
    baby: 'orangutan',
  },
  {
    id: 'dunes',
    name: 'Golden Dunes',
    icon: '🐪',
    c: [8, -548],
    r: 26,
    deep: 6,
    ground: '#f3cf86',
    edge: '#e8bd6c',
    sand: '#f5dca4',
    path: '#fff0cc',
    pathB: '#d6ac69',
    stone: '#e8673c',
    plat: 'sandstone',
    baby: 'camel',
  },
  {
    id: 'moon',
    name: 'Moon Harbour',
    icon: '🚀',
    c: [-52, -602],
    r: 25,
    deep: 6,
    ground: '#c6c3dc',
    edge: '#aeaacb',
    sand: '#dedbee',
    path: '#f3f1ff',
    pathB: '#958fc0',
    stone: '#7a57c9',
    plat: 'saucer',
    baby: 'alien',
  },
];

/* chapter 1 ends at the castle, chapter 2 at the rocket */
export const CASTLE = 7;

export const MOON = 11;

export const NZ = ZONES.length;

/* every island is bigger than drawn above (more room between things); the sea gaps grow only a little */
export const WSC = 1.42;

const WSR = 1.55;

/* done here and not in an init(): everything below is worked out from the full-size islands */
for (const Z of ZONES) {
  Z.c = [Z.c[0] * WSC, Z.c[1] * WSC];
  Z.r = Math.round(Z.r * WSR * 10) / 10;
}

export const WEXT = ZONES.reduce(
  (e, Z) => ({
    x0: Math.min(e.x0, Z.c[0] - Z.r),
    x1: Math.max(e.x1, Z.c[0] + Z.r),
    z0: Math.min(e.z0, Z.c[1] - Z.r),
    z1: Math.max(e.z1, Z.c[1] + Z.r),
  }),
  { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 },
);

export const WC = [(WEXT.x0 + WEXT.x1) / 2, (WEXT.z0 + WEXT.z1) / 2];

/* island shape: flat top, sandy beach, underwater shelf, deep sea (same formula runs in the water shader) */
export function hIsl(x, z, Z) {
  const d = Math.hypot(x - Z.c[0], z - Z.c[1]) - Z.r;
  if (d <= 0) return 0;
  if (d <= 4.5) return -1.4 * Math.pow(d / 4.5, 1.3);
  const sh = Z.deep > 4 ? 16 : 30;
  if (d <= 4.5 + sh) {
    let u = clamp((d - 4.5) / sh, 0, 1);
    u = u * u * (3 - 2 * u);
    return -1.4 - (Z.deep - 1.4) * u;
  }
  const u2 = clamp((d - 4.5 - sh) / 10, 0, 1);
  return -Z.deep - (6 - Z.deep) * u2;
}

export function terrainH(x, z) {
  let h = -6;
  for (let i = 0; i < NZ; i++) {
    const Z = ZONES[i];
    if (Math.abs(x - Z.c[0]) > Z.r + 62 || Math.abs(z - Z.c[1]) > Z.r + 62) continue;
    const v = hIsl(x, z, Z);
    if (v > h) h = v;
  }
  return h;
}

export const zoneAt = (x, z, m) => {
  m = m || 0;
  for (let i = 0; i < NZ; i++) {
    const Z = ZONES[i];
    if (Math.hypot(x - Z.c[0], z - Z.c[1]) < Z.r - m) return i;
  }
  return -1;
};

export const zoneNear = (x, z) => {
  let b = 0,
    bd = 1e9;
  ZONES.forEach((Z, i) => {
    const d = Math.hypot(x - Z.c[0], z - Z.c[1]) - Z.r;
    if (d < bd) {
      bd = d;
      b = i;
    }
  });
  return b;
};

export const START = [-3 * WSR, 21 * WSR];

export const TRANS = ZONES.slice(1).map((_, k) => {
  const a = ZONES[k],
    b = ZONES[k + 1],
    dx = b.c[0] - a.c[0],
    dz = b.c[1] - a.c[1],
    L = Math.hypot(dx, dz),
    ux = dx / L,
    uz = dz / L;
  return {
    k,
    type: k === 2 ? 'swim' : 'bridge',
    A: [a.c[0] + ux * (a.r - 1.5), a.c[1] + uz * (a.r - 1.5)],
    B: [b.c[0] - ux * (b.r - 1.5), b.c[1] - uz * (b.r - 1.5)],
    ux,
    uz,
  };
});

export const CASTLE_POS = [ZONES[CASTLE].c[0] - 4 * WSR, ZONES[CASTLE].c[1] - 9 * WSR];

export const ROCKET_POS = [ZONES[MOON].c[0] - 4 * WSR, ZONES[MOON].c[1] - 9 * WSR];
