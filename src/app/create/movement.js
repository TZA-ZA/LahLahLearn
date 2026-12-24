/* ---- Animated movement videos: a small kid character that performs each move, drawn live (no files to download) ---- */
const RIG_D = { x: 0, y: 0, r: 0, sx: 1, side: 0, la1: 10, la2: 0, ra1: -10, ra2: 0, ll1: 3, ll2: 0, rl1: -3, rl2: 0, h: 0 };

/* each move: [loop ms, side view 0/1, keyframes [[t 0..1, pose]...]]; angles in degrees, 0 = limb hanging down, + turns clockwise */
const RIG_MV = (() => {
  const st = {},
    m = {};
  const P = o => Object.assign({}, o);
  const crouch = { y: 9, ll1: 20, ll2: -40, rl1: -20, rl2: 40 };
  m.stand = [
    2400,
    0,
    [
      [0, {}],
      [0.5, { y: 1, h: 3 }],
      [1, {}],
    ],
  ];
  m.clap = [
    900,
    0,
    [
      [0, { la1: 70, la2: -230, ra1: -70, ra2: 230 }],
      [0.5, { la1: 20, la2: -154, ra1: -20, ra2: 154, y: 1 }],
      [1, { la1: 70, la2: -230, ra1: -70, ra2: 230 }],
    ],
  ];
  m.jump = [
    1000,
    0,
    [
      [0, {}],
      [0.25, Object.assign({ la1: 25, ra1: -25 }, crouch)],
      [0.5, { y: -32, la1: 165, ra1: -165 }],
      [0.75, Object.assign({ la1: 25, ra1: -25 }, crouch)],
      [1, {}],
    ],
  ];
  m.sway = [
    1600,
    0,
    [
      [0, { r: -8, ll1: 11, rl1: 5, la1: 150, la2: -10, ra1: -150, ra2: 10, h: -6 }],
      [0.5, { r: 8, ll1: -5, rl1: -11, la1: 150, la2: -10, ra1: -150, ra2: 10, h: 6 }],
      [1, { r: -8, ll1: 11, rl1: 5, la1: 150, la2: -10, ra1: -150, ra2: 10, h: -6 }],
    ],
  ];
  m.spin = [
    1600,
    0,
    [
      [0, { sx: 1, la1: 85, ra1: -85 }],
      [0.25, { sx: 0.06, la1: 85, ra1: -85, y: -3 }],
      [0.5, { sx: -1, la1: 85, ra1: -85 }],
      [0.75, { sx: 0.06, la1: 85, ra1: -85, y: -3 }],
      [1, { sx: 1, la1: 85, ra1: -85 }],
    ],
  ];
  m.freeze = [
    2200,
    0,
    [
      [0, { la1: 150, la2: -25, ra1: -70, ra2: -50, rl1: -38, rl2: 72, h: 8 }],
      [0.5, { la1: 152, la2: -25, ra1: -70, ra2: -50, rl1: -38, rl2: 72, h: 8, y: 1 }],
      [1, { la1: 150, la2: -25, ra1: -70, ra2: -50, rl1: -38, rl2: 72, h: 8 }],
    ],
  ];
  m.flap = [
    620,
    0,
    [
      [0, { la1: 62, ra1: -62, la2: 10, ra2: -10 }],
      [0.5, { la1: 118, ra1: -118, la2: -10, ra2: 10, y: -6 }],
      [1, { la1: 62, ra1: -62, la2: 10, ra2: -10 }],
    ],
  ];
  m.wave = [
    900,
    0,
    [
      [0, { la1: 100, la2: 58, ra1: -10 }],
      [0.5, { la1: 100, la2: 98, ra1: -10, h: -4 }],
      [1, { la1: 100, la2: 58, ra1: -10 }],
    ],
  ];
  m.star = [
    760,
    0,
    [
      [0, {}],
      [0.5, { y: -12, la1: 150, ra1: -150, ll1: 22, rl1: -22 }],
      [1, {}],
    ],
  ];
  m.robot = [
    1200,
    0,
    [
      [0, { la1: 90, la2: -90, ra1: -10, ra2: 0, h: -10 }],
      [0.25, { la1: 90, la2: -90, ra1: -10, ra2: 0, h: -10 }],
      [0.5, { la1: 10, la2: 0, ra1: -90, ra2: 90, h: 10 }],
      [0.75, { la1: 10, la2: 0, ra1: -90, ra2: 90, h: 10 }],
      [1, { la1: 90, la2: -90, ra1: -10, ra2: 0, h: -10 }],
    ],
  ];
  m.reach = [
    2600,
    0,
    [
      [0, {}],
      [0.45, { la1: 172, ra1: -172, y: -4, h: 0 }],
      [0.6, { la1: 172, ra1: -172, y: -4 }],
      [1, {}],
    ],
  ];
  m.heart = [
    2400,
    0,
    [
      [0, { la1: 30, la2: -125, ra1: -30, ra2: 125 }],
      [0.5, { la1: 30, la2: -125, ra1: -30, ra2: 125, y: 1, h: 4 }],
      [1, { la1: 30, la2: -125, ra1: -30, ra2: 125 }],
    ],
  ];
  m.hug = [
    2400,
    0,
    [
      [0, { la1: 60, la2: -200, ra1: -60, ra2: 200 }],
      [0.4, { la1: 10, la2: -168, ra1: -10, ra2: 168, y: 1 }],
      [0.6, { la1: 10, la2: -168, ra1: -10, ra2: 168, y: 2, h: 10 }],
      [1, { la1: 60, la2: -200, ra1: -60, ra2: 200 }],
    ],
  ];
  m.breathe = [
    4000,
    0,
    [
      [0, { la1: 20, ra1: -20 }],
      [0.45, { la1: 100, la2: -30, ra1: -100, ra2: 30, y: -3 }],
      [0.55, { la1: 100, la2: -30, ra1: -100, ra2: 30, y: -3 }],
      [1, { la1: 20, ra1: -20 }],
    ],
  ];
  m.tree = [
    3000,
    0,
    [
      [0, { la1: 175, la2: -20, ra1: -175, ra2: 20, rl1: -48, rl2: 110, r: -2, ll1: 5 }],
      [0.5, { la1: 175, la2: -20, ra1: -175, ra2: 20, rl1: -48, rl2: 110, r: 2, ll1: 1 }],
      [1, { la1: 175, la2: -20, ra1: -175, ra2: 20, rl1: -48, rl2: 110, r: -2, ll1: 5 }],
    ],
  ];
  m.flamingo = [
    2600,
    0,
    [
      [0, { la1: 95, ra1: -95, rl1: -30, rl2: 95, r: -3, ll1: 6 }],
      [0.5, { la1: 88, ra1: -102, rl1: -30, rl2: 95, r: 3, ll1: 0 }],
      [1, { la1: 95, ra1: -95, rl1: -30, rl2: 95, r: -3, ll1: 6 }],
    ],
  ];
  m.toes = [
    3000,
    1,
    [
      [0, { side: 1 }],
      [0.5, { side: 1, r: 85, y: 4, la1: -85, ra1: -85, h: 10, ll1: -85, rl1: -85 }],
      [1, { side: 1 }],
    ],
  ];
  m.wiggle = [
    1400,
    0,
    [
      [0, { r: -10, ll1: 13, rl1: 7, la1: 60, la2: 60, ra1: -60, ra2: -60, y: 6 }],
      [0.5, { r: 10, ll1: -7, rl1: -13, la1: 60, la2: 60, ra1: -60, ra2: -60, y: 6 }],
      [1, { r: -10, ll1: 13, rl1: 7, la1: 60, la2: 60, ra1: -60, ra2: -60, y: 6 }],
    ],
  ];
  m.stretch = [
    2800,
    0,
    [
      [0, {}],
      [0.5, { la1: 160, ra1: -160, r: -14, ll1: 17, rl1: 11, h: -10 }],
      [1, {}],
    ],
  ];
  m.curl = [
    3000,
    0,
    [
      [0, Object.assign({ y: 42, la1: 40, la2: -120, ra1: -40, ra2: 120, h: 14 }, { ll1: 60, ll2: -150, rl1: -60, rl2: 150 })],
      [0.5, Object.assign({ y: 43, la1: 40, la2: -120, ra1: -40, ra2: 120, h: 18 }, { ll1: 60, ll2: -150, rl1: -60, rl2: 150 })],
      [1, Object.assign({ y: 42, la1: 40, la2: -120, ra1: -40, ra2: 120, h: 14 }, { ll1: 60, ll2: -150, rl1: -60, rl2: 150 })],
    ],
  ];
  m.turtle = m.curl;
  /* side view moves, facing right: forward = negative angle */
  const S = o => Object.assign({ side: 1 }, o);
  m.march = [
    1100,
    1,
    [
      [0, S({ ll1: -88, ll2: 92, rl1: 4, la1: 40, la2: -50, ra1: -40, ra2: -50, y: -2 })],
      [0.25, S({ ll1: -10, ll2: 10, rl1: -4, la1: 0, la2: -40, ra1: 0, ra2: -40, y: 1 })],
      [0.5, S({ rl1: -88, rl2: 92, ll1: 4, la1: -40, la2: -50, ra1: 40, ra2: -50, y: -2 })],
      [0.75, S({ rl1: -10, rl2: 10, ll1: -4, la1: 0, la2: -40, ra1: 0, ra2: -40, y: 1 })],
      [1, S({ ll1: -88, ll2: 92, rl1: 4, la1: 40, la2: -50, ra1: -40, ra2: -50, y: -2 })],
    ],
  ];
  m.stomp = [
    1300,
    1,
    [
      [0, S({ ll1: -70, ll2: 80, rl1: 6, la1: 30, la2: -70, ra1: -30, ra2: -70, y: -3 })],
      [0.25, S({ ll1: -5, rl1: 6, la1: 0, la2: -70, ra1: 0, ra2: -70, y: 3 })],
      [0.5, S({ rl1: -70, rl2: 80, ll1: 6, la1: -30, la2: -70, ra1: 30, ra2: -70, y: -3 })],
      [0.75, S({ rl1: -5, ll1: 6, la1: 0, la2: -70, ra1: 0, ra2: -70, y: 3 })],
      [1, S({ ll1: -70, ll2: 80, rl1: 6, la1: 30, la2: -70, ra1: -30, ra2: -70, y: -3 })],
    ],
  ];
  m.elephant = [
    1900,
    1,
    [
      [0, S({ r: 14, ll1: -54, ll2: 50, rl1: -6, la1: -30, la2: 10, ra1: -14, ra2: -10, h: 16, y: 2 })],
      [0.25, S({ r: 14, ll1: -20, rl1: -20, la1: -8, la2: 20, ra1: -14, ra2: -10, h: 16, y: 5 })],
      [0.5, S({ r: 14, rl1: -54, rl2: 50, ll1: -6, la1: -40, la2: 0, ra1: -14, ra2: -10, h: 16, y: 2 })],
      [0.75, S({ r: 14, ll1: -20, rl1: -20, la1: -8, la2: 20, ra1: -14, ra2: -10, h: 16, y: 5 })],
      [1, S({ r: 14, ll1: -54, ll2: 50, rl1: -6, la1: -30, la2: 10, ra1: -14, ra2: -10, h: 16, y: 2 })],
    ],
  ];
  m.cross = [
    1700,
    0,
    [
      [0, { ll1: -100, ll2: 110, ra1: -12, ra2: 148, la1: 55, la2: -20, r: -6, h: 6, y: -2 }],
      [0.25, { la1: 20, ra1: -20, y: 1 }],
      [0.5, { rl1: 100, rl2: -110, la1: 12, la2: -148, ra1: -55, ra2: 20, r: 6, h: -6, y: -2 }],
      [0.75, { la1: 20, ra1: -20, y: 1 }],
      [1, { ll1: -100, ll2: 110, ra1: -12, ra2: 148, la1: 55, la2: -20, r: -6, h: 6, y: -2 }],
    ],
  ];
  m.bear = [
    1300,
    1,
    [
      [0, S({ r: 100, y: 3, la1: -118, ra1: -86, ll1: -86, rl1: -118, h: -60 })],
      [0.5, S({ r: 100, y: 3, la1: -86, ra1: -118, ll1: -118, rl1: -86, h: -60 })],
      [1, S({ r: 100, y: 3, la1: -118, ra1: -86, ll1: -86, rl1: -118, h: -60 })],
    ],
  ];
  m.puppy = [
    1200,
    1,
    [
      [0, S({ r: 90, y: 30, la1: -140, ra1: -118, ll1: -90, ll2: 90, rl1: -78, rl2: 90, h: -70 })],
      [0.5, S({ r: 90, y: 30, la1: -118, ra1: -140, ll1: -78, ll2: 90, rl1: -90, rl2: 90, h: -70 })],
      [1, S({ r: 90, y: 30, la1: -140, ra1: -118, ll1: -90, ll2: 90, rl1: -78, rl2: 90, h: -70 })],
    ],
  ];
  m.superman = [
    2600,
    1,
    [
      [0, S({ r: 90, y: 52, la1: 178, ra1: 178, ll1: 4, rl1: -4, h: -80 })],
      [0.5, S({ r: 84, y: 50, la1: 165, ra1: 165, ll1: 18, rl1: 14, h: -90 })],
      [1, S({ r: 90, y: 52, la1: 178, ra1: 178, ll1: 4, rl1: -4, h: -80 })],
    ],
  ];
  m.wallpush = [
    1600,
    1,
    [
      [0, S({ r: 24, x: -6, la1: -66, ra1: -66, la2: 0, ra2: 0, ll1: -20, rl1: -24, h: -14 })],
      [0.5, S({ r: 34, x: 2, la1: -40, ra1: -40, la2: -62, ra2: -62, ll1: -30, rl1: -34, h: -20 })],
      [1, S({ r: 24, x: -6, la1: -66, ra1: -66, la2: 0, ra2: 0, ll1: -20, rl1: -24, h: -14 })],
    ],
    'wall',
  ];
  m.rocket = [
    1600,
    0,
    [
      [0, { y: 22, ll1: 42, ll2: -64, rl1: -42, rl2: 64, la1: 20, la2: -40, ra1: -20, ra2: 40 }],
      [0.35, { y: 24, ll1: 44, ll2: -66, rl1: -44, rl2: 66, la1: 20, la2: -40, ra1: -20, ra2: 40 }],
      [0.55, { y: -36, la1: 178, ra1: -178 }],
      [0.75, { y: 0, la1: 178, ra1: -178 }],
      [1, { y: 22, ll1: 42, ll2: -64, rl1: -42, rl2: 64, la1: 20, la2: -40, ra1: -20, ra2: 40 }],
    ],
  ];
  m.frog = [
    1200,
    0,
    [
      [0, { y: 30, ll1: 62, ll2: -92, rl1: -62, rl2: 92, la1: -8, la2: 0, ra1: 8, ra2: 0 }],
      [0.3, { y: 30, ll1: 62, ll2: -92, rl1: -62, rl2: 92, la1: -8, ra1: 8 }],
      [0.55, { y: -30, la1: 120, ra1: -120, ll1: 30, ll2: -40, rl1: -30, rl2: 40 }],
      [0.8, { y: 20, ll1: 40, ll2: -80, rl1: -40, rl2: 80, la1: 10, ra1: -10 }],
      [1, { y: 30, ll1: 62, ll2: -92, rl1: -62, rl2: 92, la1: -8, la2: 0, ra1: 8, ra2: 0 }],
    ],
  ];
  m.bunny = [
    700,
    0,
    [
      [0, { y: 6, ll1: 14, ll2: -28, rl1: -14, rl2: 28, la1: 30, la2: -150, ra1: -30, ra2: 150 }],
      [0.5, { y: -20, la1: 30, la2: -150, ra1: -30, ra2: 150 }],
      [1, { y: 6, ll1: 14, ll2: -28, rl1: -14, rl2: 28, la1: 30, la2: -150, ra1: -30, ra2: 150 }],
    ],
  ];
  m.penguin = [
    1000,
    0,
    [
      [0, { r: -9, ll1: 12, rl1: 6, la1: 24, la2: -10, ra1: -24, ra2: 10, x: -4 }],
      [0.5, { r: 9, ll1: -6, rl1: -12, la1: 24, la2: -10, ra1: -24, ra2: 10, x: 4 }],
      [1, { r: -9, ll1: 12, rl1: 6, la1: 24, la2: -10, ra1: -24, ra2: 10, x: -4 }],
    ],
  ];
  m.kangaroo = [
    800,
    0,
    [
      [0, { y: 8, ll1: 20, ll2: -40, rl1: -20, rl2: 40, la1: 40, la2: -110, ra1: -40, ra2: 110 }],
      [0.5, { y: -34, la1: 40, la2: -110, ra1: -40, ra2: 110 }],
      [1, { y: 8, ll1: 20, ll2: -40, rl1: -20, rl2: 40, la1: 40, la2: -110, ra1: -40, ra2: 110 }],
    ],
  ];
  m.rest = [
    3200,
    0,
    [
      [0, { la1: 8, ra1: -8 }],
      [0.5, { la1: 8, ra1: -8, y: 1, h: 5 }],
      [1, { la1: 8, ra1: -8 }],
    ],
  ];
  return m;
})();

export const RIG_SKIN = ['#f3c7a0', '#d9a273', '#a86b45', '#7a4a2e'];

export function rigSVG(o = {}) {
  const shirt = o.shirt || '#ff8a3d',
    pants = o.pants || '#3d6fd6',
    skin = o.skin || RIG_SKIN[1],
    hair = o.hair || '#3a2a1f';
  return `<svg class="rig" viewBox="0 0 200 200" aria-hidden="true">
   <ellipse class="rg-sh" cx="100" cy="184" rx="34" ry="6" fill="rgba(0,0,0,.18)"/>
   <g class="rg-prop"></g>
   <g stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path class="rg-l rg-lb" stroke="${pants}" stroke-width="13" style="filter:brightness(.85)"/><path class="rg-l rg-lf" stroke="${pants}" stroke-width="13"/>
    <path class="rg-sk rg-skb" stroke="${skin}" stroke-width="10" style="filter:brightness(.9)"/><path class="rg-sk rg-skf" stroke="${skin}" stroke-width="10"/>
    <path class="rg-a rg-ab" stroke="${skin}" stroke-width="10" style="filter:brightness(.88)"/><path class="rg-sv rg-sb" stroke="${shirt}" stroke-width="14" style="filter:brightness(.88)"/>
    <line class="rg-t" stroke="${shirt}" stroke-width="31"/><path class="rg-belt" stroke="${pants}" stroke-width="9"/><path class="rg-col" stroke="rgba(255,255,255,.55)" stroke-width="3"/>
    <path class="rg-a rg-af" stroke="${skin}" stroke-width="10"/><path class="rg-sv rg-sf" stroke="${shirt}" stroke-width="14"/>
   </g>
   <g class="rg-feet" fill="#3a3f4a" stroke="#fff" stroke-width="1.5"><ellipse class="rg-fb" rx="9" ry="6"/><ellipse class="rg-ff" rx="9" ry="6"/></g>
   <g class="rg-hands" fill="${skin}"><circle class="rg-hb" r="6.5"/><circle class="rg-hf" r="6.5"/></g>
   <g class="rg-hd"><circle class="rg-hair" r="21" fill="${hair}"/><circle class="rg-ear1" r="4.5" fill="${skin}"/><circle class="rg-ear2" r="4.5" fill="${skin}"/><circle class="rg-face" r="18.5" fill="${skin}"/><circle class="rg-cheek1" r="3.4" fill="#ff9aa8" opacity=".6"/><circle class="rg-cheek2" r="3.4" fill="#ff9aa8" opacity=".6"/><circle class="rg-e1" r="2.6" fill="#222"/><circle class="rg-e2" r="2.6" fill="#222"/><path class="rg-m" stroke="#7a2d2d" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>
  </svg>`;
}

function rigPose(svg, p) {
  const q = sel => svg.querySelector(sel),
    rad = d => (d * Math.PI) / 180;
  const rot = (v, a) => {
    const c = Math.cos(rad(a)),
      s = Math.sin(rad(a));
    return [v[0] * c - v[1] * s, v[0] * s + v[1] * c];
  };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
  const sd = 1 - p.side,
    H = [100 + p.x, 118 + p.y],
    up = rot([0, -1], p.r),
    rt = rot([1, 0], p.r),
    dn = [-up[0], -up[1]];
  const dir = a => rot(dn, a);
  const sxp = v => [H[0] + (v[0] - H[0]) * p.sx, v[1]];
  const neck = add(H, up, 44),
    sL = add(add(H, up, 37), rt, -13 * sd),
    sR = add(add(H, up, 37), rt, 13 * sd),
    hL = add(H, rt, -7 * sd),
    hR = add(H, rt, 7 * sd);
  const eL = add(sL, dir(p.la1), 27),
    wL = add(eL, dir(p.la1 + p.la2), 25),
    eR = add(sR, dir(p.ra1), 27),
    wR = add(eR, dir(p.ra1 + p.ra2), 25);
  const kL = add(hL, dir(p.ll1), 28),
    fL = add(kL, dir(p.ll1 + p.ll2), 30),
    kR = add(hR, dir(p.rl1), 28),
    fR = add(kR, dir(p.rl1 + p.rl2), 30);
  const hc = add(neck, rot(up, p.h), 19);
  const P = v => {
    const w = sxp(v);
    return w[0].toFixed(1) + ' ' + w[1].toFixed(1);
  };
  const lim = (a, b, c) => `M${P(a)}L${P(b)}L${P(c)}`;
  /* in side view the far limbs sit behind the body */
  q('.rg-lb').setAttribute('d', lim(hR, kR, fR));
  q('.rg-lf').setAttribute('d', lim(hL, kL, fL));
  q('.rg-ab').setAttribute('d', lim(sR, eR, wR));
  q('.rg-af').setAttribute('d', lim(sL, eL, wL));
  {
    const ab = q('.rg-ab'),
      sb = q('.rg-sb'),
      tt = q('.rg-t'),
      front = p.side < 0.5;
    if (svg._front !== front) {
      svg._front = front;
      if (front) {
        tt.after(ab);
        ab.after(sb);
      } else {
        tt.before(ab);
        ab.after(sb);
      }
    }
  }
  /* short sleeves over the top of each arm, socks/shins below the shorts, a belt and a collar */
  const mixp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  q('.rg-sb').setAttribute('d', `M${P(sR)}L${P(mixp(sR, eR, 0.55))}`);
  q('.rg-sf').setAttribute('d', `M${P(sL)}L${P(mixp(sL, eL, 0.55))}`);
  q('.rg-skb').setAttribute('d', `M${P(mixp(kR, fR, 0.35))}L${P(fR)}`);
  q('.rg-skf').setAttribute('d', `M${P(mixp(kL, fL, 0.35))}L${P(fL)}`);
  {
    const bl = add(H, rt, -15 * sd),
      br = add(H, rt, 15 * sd),
      b1 = add(bl, up, 6),
      b2 = add(br, up, 6);
    q('.rg-belt').setAttribute('d', `M${P(b1)}L${P(b2)}`);
    const c1 = add(add(H, up, 36), rt, -6 * sd),
      c2 = add(add(H, up, 36), rt, 6 * sd),
      c3 = add(H, up, 31);
    q('.rg-col').setAttribute('d', `M${P(c1)}L${P(c3)}L${P(c2)}`);
  }
  const t = q('.rg-t'),
    a = sxp(add(H, up, 4)),
    b = sxp(add(H, up, 35));
  t.setAttribute('x1', a[0]);
  t.setAttribute('y1', a[1]);
  t.setAttribute('x2', b[0]);
  t.setAttribute('y2', b[1]);
  const set = (sel, v) => {
    const e = q(sel),
      w = sxp(v);
    e.setAttribute('cx', w[0].toFixed(1));
    e.setAttribute('cy', w[1].toFixed(1));
  };
  set('.rg-fb', fR);
  set('.rg-ff', fL);
  set('.rg-hb', wR);
  set('.rg-hf', wL);
  const hf = Math.sign(p.sx) || 1,
    fx = p.side * 6 * hf;
  set('.rg-hair', add(hc, up, -1.5));
  set('.rg-face', add(hc, up, -3.2));
  {
    const fr0 = rot([1, 0], p.r + p.h);
    set('.rg-ear1', add(add(hc, up, -4), fr0, -18.5 * sd));
    set('.rg-ear2', add(add(hc, up, -4), fr0, 18.5 * sd));
    q('.rg-ear1').style.opacity = q('.rg-ear2').style.opacity = sd < 0.4 ? 0 : 1;
  }
  const fr = rot([1, 0], p.r + p.h),
    fu = rot([0, -1], p.r + p.h),
    fc = add(hc, fu, -3);
  const e1 = add(add(fc, fr, (-7 * sd + fx) * (p.sx < 0 ? -1 : 1)), fu, 2),
    e2 = add(add(fc, fr, (7 * sd + fx + p.side * 3) * (p.sx < 0 ? -1 : 1)), fu, 2);
  set('.rg-e1', e1);
  set('.rg-e2', e2);
  q('.rg-e1').style.opacity = p.side > 0.5 ? 0 : 1;
  set('.rg-cheek1', add(add(fc, fr, (-11 * sd + fx) * (p.sx < 0 ? -1 : 1)), fu, -4));
  set('.rg-cheek2', add(add(fc, fr, (11 * sd + fx) * (p.sx < 0 ? -1 : 1)), fu, -4));
  const m1 = sxp(add(add(fc, fr, -5 + fx), fu, -6)),
    m2 = sxp(add(add(fc, fr, 5 + fx), fu, -6)),
    mc = sxp(add(add(fc, fr, fx), fu, -10));
  q('.rg-m').setAttribute(
    'd',
    `M${m1[0].toFixed(1)} ${m1[1].toFixed(1)}Q${mc[0].toFixed(1)} ${mc[1].toFixed(1)} ${m2[0].toFixed(1)} ${m2[1].toFixed(1)}`,
  );
  const sh = q('.rg-sh');
  sh.setAttribute('cx', H[0]);
  sh.setAttribute('rx', Math.max(14, 34 - Math.max(0, -p.y) * 0.5));
}

const RIG_SLOW = {
  clap: 2.1,
  jump: 2,
  sway: 2.1,
  spin: 2.3,
  freeze: 1.6,
  flap: 1.6,
  wave: 2.1,
  star: 1.5,
  robot: 1.5,
  march: 1.4,
  stomp: 1.4,
  elephant: 1.3,
  frog: 1.5,
  bunny: 1.6,
  kangaroo: 1.5,
  penguin: 1.5,
  cross: 1.4,
  bear: 1.5,
  puppy: 1.5,
  wiggle: 1.5,
  stretch: 1.2,
  rocket: 1.4,
  wallpush: 1.3,
};

export function rigPlay(svg, key) {
  const M = RIG_MV[key] || RIG_MV.stand,
    [per0, , K, prop] = M,
    per = per0 * (RIG_SLOW[key] || 1.2);
  let raf = 0,
    paused = false,
    t0 = performance.now(),
    acc = 0;
  const pr = svg.querySelector('.rg-prop');
  pr.innerHTML =
    prop === 'wall'
      ? '<rect x="166" y="40" width="22" height="144" rx="4" fill="#d9c4a5" stroke="#b39a78" stroke-width="3"/><path d="M166 70h22M166 100h22M166 130h22M166 160h22" stroke="#b39a78" stroke-width="2"/>'
      : '';
  /* ease with a short hold at both ends, so every pose is clear before the next one */
  const ease = x => {
    x = Math.min(1, Math.max(0, (x - 0.12) / 0.76));
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const bt = svg.parentNode && svg.parentNode.querySelector('.rg-beat');
  let lastB = -1;
  const frame = now => {
    if (!svg.isConnected) return;
    if (!paused) acc += now - t0;
    t0 = now;
    const f = (acc % per) / per;
    {
      const b = Math.floor(acc / per) % 4;
      if (bt && b !== lastB) {
        lastB = b;
        bt.textContent = b + 1;
        bt.classList.remove('pop');
        void bt.offsetWidth;
        bt.classList.add('pop');
      }
    }
    let i = 0;
    while (i < K.length - 2 && f > K[i + 1][0]) i++;
    const [ta, pa] = K[i],
      [tb, pb] = K[i + 1],
      u = ease(Math.min(1, Math.max(0, (f - ta) / (tb - ta || 1))));
    const p = {};
    for (const k in RIG_D) {
      const a = pa[k] ?? RIG_D[k],
        b = pb[k] ?? RIG_D[k];
      p[k] = a + (b - a) * u;
    }
    rigPose(svg, p);
    raf = requestAnimationFrame(frame);
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const p = Object.assign({}, RIG_D, K[Math.floor(K.length / 2)][1]);
    rigPose(svg, p);
    return { stop() {}, pause() {}, play() {} };
  }
  raf = requestAnimationFrame(frame);
  return {
    stop() {
      cancelAnimationFrame(raf);
    },
    pause() {
      paused = true;
    },
    play() {
      paused = false;
    },
  };
}

/* Move breaks: short movement activities that therapists use for calm, focus, balance and strength */
export const MOVE_TAGS = {
  calm: ['Calm', '#5b8fd6'],
  wake: ['Wake up', '#e8883a'],
  balance: ['Balance', '#9a62c7'],
  strong: ['Strong', '#c2453b'],
  focus: ['Focus', '#2f9e6b'],
};

export const MOVES = [
  {
    id: 'bear',
    t: 'Bear walk',
    e: '🐻',
    tag: 'strong',
    sc: [
      ['park', '🐻', 'Hands and feet on the floor. Bottom up high, like a bear.', 'bear'],
      ['park', '🐾', 'Walk slowly. One hand, then one foot.', 'bear'],
      ['park', '🔢', 'Count 10 bear steps. 1, 2, 3…', 'bear'],
      ['park', '😌', 'Stand up slowly. Shake out your hands.', 'rest'],
    ],
  },
  {
    id: 'puppy',
    t: 'Puppy crawl',
    e: '🐶',
    tag: 'strong',
    sc: [
      ['home', '🐶', 'Hands and knees on the floor, like a puppy.', 'puppy'],
      ['home', '🐾', 'Crawl forward. Keep your back flat.', 'puppy'],
      ['home', '🐕', 'Crawl to the door and back.', 'puppy'],
      ['home', '😊', 'Sit up tall. Good puppy!', 'rest'],
    ],
  },
  {
    id: 'frog',
    t: 'Frog jumps',
    e: '🐸',
    tag: 'wake',
    sc: [
      ['park', '🐸', 'Squat down low. Hands touch the floor.', 'frog'],
      ['park', '⬆️', 'Jump up high. Ribbit!', 'frog'],
      ['park', '🔢', 'Do 5 frog jumps.', 'frog'],
      ['park', '💧', 'Stand still. Breathe in and out.', 'rest'],
    ],
  },
  {
    id: 'bunny',
    t: 'Bunny hops',
    e: '🐰',
    tag: 'wake',
    sc: [
      ['park', '🐰', 'Hold your hands up like bunny paws.', 'bunny'],
      ['park', '🦶', 'Hop on two feet. Small hops.', 'bunny'],
      ['park', '🔢', 'Hop 10 times. Soft landings.', 'bunny'],
      ['park', '😌', 'Stop and stand like a tree.', 'rest'],
    ],
  },
  {
    id: 'star',
    t: 'Starfish jumps',
    e: '⭐',
    tag: 'wake',
    sc: [
      ['stage', '⭐', 'Feet together, arms down.', 'stand'],
      ['stage', '🌟', 'Jump! Arms and legs out like a star.', 'star'],
      ['stage', '🔢', 'Do 10 starfish jumps.', 'star'],
      ['stage', '😌', 'Slow breath. Well done!', 'breathe'],
    ],
  },
  {
    id: 'march',
    t: 'Marching band',
    e: '🥁',
    tag: 'focus',
    sc: [
      ['school', '🥁', 'Stand tall like a soldier.', 'stand'],
      ['school', '🦵', 'Lift your knees high. Left, right.', 'march'],
      ['school', '💪', 'Swing your arms as you march.', 'march'],
      ['school', '🛑', 'Stop! Stand still like a statue.', 'freeze'],
    ],
  },
  {
    id: 'cross',
    t: 'Cross crawl',
    e: '✖️',
    tag: 'focus',
    sc: [
      ['school', '✖️', 'Stand tall. Lift your left knee.', 'cross'],
      ['school', '🤚', 'Touch it with your right hand.', 'cross'],
      ['school', '🔁', 'Now the other side. Keep going.', 'cross'],
      ['school', '🔢', 'Do 10 slow touches.', 'cross'],
    ],
  },
  {
    id: 'elephant',
    t: 'Elephant stomp',
    e: '🐘',
    tag: 'strong',
    sc: [
      ['park', '🐘', 'Make a trunk with your arm.', 'elephant'],
      ['park', '🦶', 'Stomp slowly. Big heavy steps.', 'elephant'],
      ['park', '🔊', 'Stomp, stomp. Feel your feet.', 'stomp'],
      ['park', '😌', 'Stand still. Quiet elephant.', 'rest'],
    ],
  },
  {
    id: 'flamingo',
    t: 'Flamingo stand',
    e: '🦩',
    tag: 'balance',
    sc: [
      ['park', '🦩', 'Stand on one leg like a flamingo.', 'flamingo'],
      ['park', '👐', 'Arms out to help you balance.', 'flamingo'],
      ['park', '🔢', 'Count to 5. Then swap legs.', 'flamingo'],
      ['park', '😊', 'Both feet down. Great balance!', 'rest'],
    ],
  },
  {
    id: 'tree',
    t: 'Tree pose',
    e: '🌳',
    tag: 'balance',
    sc: [
      ['night', '🌳', 'Stand tall. Put one foot on your other leg.', 'tree'],
      ['night', '🙌', 'Hands up high like branches.', 'tree'],
      ['night', '🍃', 'Sway a little in the wind.', 'tree'],
      ['night', '😌', 'Slowly come back. Breathe.', 'breathe'],
    ],
  },
  {
    id: 'wall',
    t: 'Wall push',
    e: '🧱',
    tag: 'calm',
    sc: [
      ['home', '🧱', 'Stand facing a wall. Hands flat on it.', 'wallpush'],
      ['home', '💪', 'Push hard, like you move the wall.', 'wallpush'],
      ['home', '🔢', 'Push and count to 10.', 'wallpush'],
      ['home', '😌', 'Let go. Shake your arms. Feel calm.', 'rest'],
    ],
  },
  {
    id: 'rocket',
    t: 'Rocket blast-off',
    e: '🚀',
    tag: 'wake',
    sc: [
      ['night', '🚀', 'Crouch down small. 3, 2, 1…', 'rocket'],
      ['night', '💥', 'Blast off! Jump up, arms high.', 'rocket'],
      ['night', '🔢', 'Do 5 rocket jumps.', 'rocket'],
      ['night', '🌙', 'Float back down. Slow breath.', 'breathe'],
    ],
  },
  {
    id: 'hug',
    t: 'Big squeeze hug',
    e: '🤗',
    tag: 'calm',
    sc: [
      ['home', '🤗', 'Cross your arms over your chest.', 'hug'],
      ['home', '💛', 'Squeeze tight. Count to 5.', 'hug'],
      ['home', '🌬️', 'Let go. Breathe out slowly.', 'breathe'],
      ['home', '🔁', 'Do it 3 times. Nice and calm.', 'hug'],
    ],
  },
  {
    id: 'penguin',
    t: 'Penguin waddle',
    e: '🐧',
    tag: 'balance',
    sc: [
      ['pool', '🐧', 'Arms down by your sides.', 'penguin'],
      ['pool', '🦶', 'Take tiny steps. Rock side to side.', 'penguin'],
      ['pool', '🐟', 'Waddle across the room.', 'penguin'],
      ['pool', '😄', 'Flap your wings. Well done!', 'flap'],
    ],
  },
  {
    id: 'superman',
    t: 'Super flyer',
    e: '🦸',
    tag: 'strong',
    sc: [
      ['night', '🦸', 'Lie on your tummy.', 'superman'],
      ['night', '✈️', 'Lift your arms and legs. You are flying!', 'superman'],
      ['night', '🔢', 'Hold for 5. Then rest.', 'superman'],
      ['night', '😌', 'Roll over and relax.', 'curl'],
    ],
  },
  {
    id: 'turtle',
    t: 'Turtle rest',
    e: '🐢',
    tag: 'calm',
    sc: [
      ['night', '🐢', 'Kneel down and curl up small.', 'curl'],
      ['night', '🛡️', 'You are safe in your shell.', 'curl'],
      ['night', '🌬️', 'Breathe in. Breathe out. Slowly.', 'curl'],
      ['night', '🐢', 'Peek out slowly when you are ready.', 'rest'],
    ],
  },
];
