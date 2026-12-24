import { T_ } from '../core/language.js';

/* the "how to play" chapter: a car seen from above does what each key does, on the same beat as the key presses */
/* the little top-down car is driven by a tiny physics sim: throttle, brake, reverse, steering and a drift, all with real acceleration so nothing jumps */
/* the road as points with running length, sampled from its line and curve pieces (works even before the scene is on screen) */
function fmRoadPts() {
  const segs = [
      ['L', [14, 64], [14, 22]],
      ['Q', [14, 22], [14, 8], [30, 8]],
      ['L', [30, 8], [72, 8]],
      ['Q', [72, 8], [88, 8], [88, 24]],
      ['L', [88, 24], [88, 40]],
      ['Q', [88, 40], [88, 52], [76, 52]],
      ['L', [76, 52], [56, 52]],
    ],
    pts = [];
  segs.forEach(sg => {
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      let x, y;
      if (sg[0] === 'L') {
        x = sg[1][0] + (sg[2][0] - sg[1][0]) * t;
        y = sg[1][1] + (sg[2][1] - sg[1][1]) * t;
      } else {
        const a = sg[1],
          b = sg[2],
          c = sg[3],
          u = 1 - t;
        x = u * u * a[0] + 2 * u * t * b[0] + t * t * c[0];
        y = u * u * a[1] + 2 * u * t * b[1] + t * t * c[1];
      }
      const q = pts[pts.length - 1];
      if (q && Math.hypot(x - q[0], y - q[1]) < 1e-6) continue;
      pts.push([x, y, q ? q[2] + Math.hypot(x - q[0], y - q[1]) : 0]);
    }
  });
  return pts;
}

function fmSim() {
  const R = fmRoadPts(),
    L = R[R.length - 1][2],
    out = [];
  let s = 0,
    v = 0,
    lat = 0,
    dr = 0,
    phase = 0;
  const dt = 10;
  const P = d => {
      d = Math.max(0, Math.min(L, d));
      let i = 1;
      while (i < R.length - 1 && R[i][2] < d) i++;
      const a = R[i - 1],
        b = R[i],
        u = (d - a[2]) / Math.max(1e-6, b[2] - a[2]);
      return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u };
    },
    tan = d => {
      const a = P(d - 0.8),
        b = P(d + 0.8);
      return Math.atan2(b.y - a.y, b.x - a.x);
    };
  for (let t = 0; t <= 12000; t += dt) {
    let tv = 0,
      acc = 40,
      tl = 0,
      td = 0,
      keys = '';
    if (t < 6000) {
      tv = 0;
    } else if (t < 7100) {
      tv = 28;
      keys = 'w';
    } else if (t < 7700) {
      tv = -9;
      acc = 70;
      keys = 's';
    } else if (t < 8400) {
      tv = 24;
      tl = -3.2;
      keys = 'w a';
    } else if (phase === 0 && s < 96) {
      tv = 40;
      keys = 'w d';
    } else if (phase < 2 && s < 134) {
      phase = 1;
      tv = 15;
      acc = 55;
      td = 32;
      keys = 'sp d';
    } else {
      phase = 2;
      tv = s > L - 26 ? 0 : 20;
      acc = s > L - 26 ? 40 : 30;
      keys = tv ? 'w' : '';
    }
    const dv = tv - v,
      mx = (acc * dt) / 1000;
    v += Math.max(-mx, Math.min(mx, dv));
    s = Math.max(0, Math.min(L - 3, s + (v * dt) / 1000));
    if (s >= L - 3) v = 0;
    const k = 1 - Math.exp(-dt / 220);
    const plat = lat;
    lat += (tl - lat) * k;
    dr += (td - dr) * (1 - Math.exp(-dt / (td ? 260 : 420)));
    const p = P(s),
      h = tan(s),
      nx = -Math.sin(h),
      ny = Math.cos(h),
      steer = Math.atan2(((lat - plat) * 1000) / dt, Math.max(4, Math.abs(v))) * 1.4;
    out.push([p.x + nx * lat, p.y + ny * lat, (h * 180) / Math.PI + 90 + dr + steer * 57.3, keys, dr]);
  }
  return out;
}

const FM_LAB = { w: 'W  Go!', s: 'S  Back', 'w a': 'A  Turn left', 'w d': 'D  Turn right', 'sp d': 'Space  Brake and drift!' };

export function fmDrive(el, ct) {
  const g = el.querySelector('.fm-tcar');
  if (!g) return;
  if (!el._sim) el._sim = fmSim();
  const sim = el._sim,
    i = Math.max(0, Math.min(sim.length - 1, Math.round(ct / 10))),
    [x, y, an, keys, dr] = sim[i];
  g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${an.toFixed(1)})`);
  const ks = keys.split(' ');
  el.querySelectorAll('.fm-k').forEach(k => k.classList.toggle('dn', ks.includes(k.dataset.k)));
  const t0 = FM_LAB[keys] || '',
    txt = t0 ? t0.split('  ')[0] + '  ' + T_(t0.split('  ')[1]) : '',
    lab = el.querySelector('.fm-act');
  if (lab) {
    if (txt && lab.textContent !== txt) lab.textContent = txt;
    lab.classList.toggle('on', !!txt);
  }
  const sk = el.querySelector('.fm-skids');
  if (!sk) return;
  if (ct < 9000) {
    if (sk.getAttribute('d')) sk.setAttribute('d', '');
    return;
  }
  /* skid marks: rear wheels leave rubber while the car is sliding */
  const L = [[], []];
  for (let j = 900; j <= i; j += 3) {
    const q = sim[j];
    if (Math.abs(q[4]) < 6) continue;
    const r = (q[2] * Math.PI) / 180;
    [
      [-4.8, 5],
      [4.8, 5],
    ].forEach(([ox, oy], w) =>
      L[w].push((q[0] + ox * Math.cos(r) - oy * Math.sin(r)).toFixed(1) + ' ' + (q[1] + ox * Math.sin(r) + oy * Math.cos(r)).toFixed(1)),
    );
  }
  sk.setAttribute(
    'd',
    L.filter(l => l.length > 1)
      .map(l => 'M' + l.join(' L'))
      .join(' '),
  );
}

/* a burst of paper confetti for the finale */
export function fmConfetti(el) {
  const cv = el.querySelector('#fmConf');
  if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = cv.getBoundingClientRect();
  cv.width = r.width;
  cv.height = r.height;
  const x = cv.getContext('2d'),
    C = ['#ff6b6b', '#ffd23f', '#7bd389', '#6ec6ff', '#c3a6ff', '#ff9fd8'];
  const P = Array.from({ length: 140 }, () => ({
    x: r.width * (0.3 + Math.random() * 0.4),
    y: r.height * 0.55,
    vx: (Math.random() - 0.5) * 14,
    vy: -8 - Math.random() * 10,
    s: 5 + Math.random() * 7,
    a: Math.random() * 6,
    va: (Math.random() - 0.5) * 0.3,
    c: C[Math.floor(Math.random() * C.length)],
  }));
  let n = 0;
  const f = () => {
    if (!el.isConnected) return;
    x.clearRect(0, 0, cv.width, cv.height);
    P.forEach(p => {
      p.vy += 0.32;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.a += p.va;
      x.save();
      x.translate(p.x, p.y);
      x.rotate(p.a);
      x.fillStyle = p.c;
      x.fillRect(-p.s / 2, -p.s / 4, p.s, (p.s / 2) * Math.abs(Math.cos(p.a * 2)));
      x.restore();
    });
    if (++n < 240) requestAnimationFrame(f);
    else x.clearRect(0, 0, cv.width, cv.height);
  };
  f();
}
