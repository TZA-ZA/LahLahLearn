import { REDUCED, TAU, pick, rand } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { sfx } from '../sound/audio.js';
import { T, W, basic, canvasTex, glowTex, scene, starPath } from '../three/core.js';
import { Y_W } from '../world/zones.js';

const TRAIL_TEX = {};

export function trailTex(kind) {
  if (TRAIL_TEX[kind]) return TRAIL_TEX[kind];
  const t = canvasTex(64, 64, x => {
    if (kind === 't-heart') {
      x.fillStyle = '#ff6fa8';
      x.beginPath();
      x.moveTo(32, 54);
      x.bezierCurveTo(2, 32, 12, 8, 32, 22);
      x.bezierCurveTo(52, 8, 62, 32, 32, 54);
      x.fill();
    } else if (kind === 't-bubble') {
      x.strokeStyle = 'rgba(160,220,255,1)';
      x.lineWidth = 5;
      x.beginPath();
      x.arc(32, 32, 22, 0, TAU);
      x.stroke();
      x.fillStyle = 'rgba(255,255,255,.8)';
      x.beginPath();
      x.arc(24, 24, 6, 0, TAU);
      x.fill();
    } else if (kind === 't-star') {
      starPath(x, 32, 32, 28, 12);
      x.fillStyle = '#ffd23f';
      x.fill();
    } else if (kind === 't-leaf') {
      x.fillStyle = '#5cbf5c';
      x.beginPath();
      x.ellipse(32, 32, 24, 11, 0.7, 0, TAU);
      x.fill();
      x.strokeStyle = '#3a8a3a';
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(14, 48);
      x.lineTo(50, 16);
      x.stroke();
    } else if (kind === 't-note') {
      x.fillStyle = '#7a5af0';
      x.beginPath();
      x.ellipse(22, 46, 11, 8, -0.4, 0, TAU);
      x.fill();
      x.fillRect(30, 12, 5, 34);
      x.fillRect(30, 12, 18, 6);
    } else {
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.25, 'rgba(255,240,170,1)');
      g.addColorStop(1, 'rgba(255,240,170,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
    }
  });
  TRAIL_TEX[kind] =
    kind === 't-sparkle' || !['t-heart', 't-bubble', 't-star', 't-leaf', 't-note'].includes(kind) ? glowTex(255, 240, 170) : t;
  return TRAIL_TEX[kind];
}

const PARTS = [];

export function particle(tex, x, y, z, o) {
  let p = PARTS.find(q => !q.on);
  if (!p) {
    if (PARTS.length > 220) return;
    const sp = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false }));
    scene.add(sp);
    p = { sp, on: false };
    PARTS.push(p);
  }
  p.on = true;
  p.sp.visible = true;
  p.sp.material.map = tex;
  p.sp.material.color.set(o.col || '#ffffff');
  p.sp.material.blending = o.add ? T.AdditiveBlending : T.NormalBlending;
  p.sp.material.needsUpdate = true;
  p.sp.renderOrder = o.uw ? -2 : 0;
  p.sp.position.set(x, y, z);
  p.vx = o.vx || 0;
  p.vy = o.vy || 0;
  p.vz = o.vz || 0;
  p.g = o.g || 0;
  p.life = o.life || 1;
  p.age = 0;
  p.s0 = o.s || 0.4;
  p.s1 = o.s1 == null ? p.s0 : o.s1;
}

export function updParticles(dt) {
  PARTS.forEach(p => {
    if (!p.on) return;
    p.age += dt;
    const u = p.age / p.life;
    if (u >= 1) {
      p.on = false;
      p.sp.visible = false;
      return;
    }
    p.vy -= p.g * dt;
    p.sp.position.x += p.vx * dt;
    p.sp.position.y += p.vy * dt;
    p.sp.position.z += p.vz * dt;
    const s = p.s0 + (p.s1 - p.s0) * u;
    p.sp.scale.set(s, s, 1);
    p.sp.material.opacity = 1 - u * u;
  });
}

let CONF = null;

export function confetti(x, y, z, n) {
  n = Math.round((n || 40) * 0.7 * MODE().conf);
  if (REDUCED) n = Math.min(n, 14);
  if (n < 1) return;
  if (!CONF) {
    CONF = [];
    const g = new T.PlaneGeometry(0.18, 0.12);
    for (let i = 0; i < 90; i++) {
      const m = new T.Mesh(g, basic(0xffffff, { side: T.DoubleSide }));
      m.visible = false;
      scene.add(m);
      CONF.push({ m, on: false });
    }
  }
  const cols = ['#ff6b6b', '#ffd23f', '#7bd389', '#6ec6ff', '#c792ea', '#ff9fcb'];
  let k = 0;
  for (const c of CONF) {
    if (c.on) continue;
    if (k++ >= (n || 40)) break;
    c.on = true;
    c.m.visible = true;
    c.m.material.color.set(pick(cols));
    c.m.position.set(x, y, z);
    const a = rand(0, TAU),
      sp = rand(2, 6);
    c.v = [Math.cos(a) * sp, rand(5, 10), Math.sin(a) * sp];
    c.r = [rand(-8, 8), rand(-8, 8)];
    c.age = 0;
  }
}

export function updConfetti(dt) {
  if (!CONF) return;
  CONF.forEach(c => {
    if (!c.on) return;
    c.age += dt;
    c.v[1] -= 12 * dt;
    c.v[0] *= 0.985;
    c.v[2] *= 0.985;
    if (c.v[1] < -2.5) c.v[1] = -2.5;
    c.m.position.x += c.v[0] * dt;
    c.m.position.y += c.v[1] * dt;
    c.m.position.z += c.v[2] * dt;
    c.m.rotation.x += c.r[0] * dt;
    c.m.rotation.y += c.r[1] * dt;
    if (c.m.position.y < -1 || c.age > 4) {
      c.on = false;
      c.m.visible = false;
    }
  });
}

export function fireworks(x, z) {
  if (MODE().gentle) return;
  const gl = trailTex('t-sparkle');
  for (let b = 0; b < 6; b++)
    setTimeout(() => {
      const cx = x + rand(-8, 8),
        cy = rand(14, 20),
        cz = z + rand(-5, 5),
        col = pick(['#ff6b6b', '#ffd23f', '#7bd389', '#6ec6ff', '#c792ea']);
      sfx('firework');
      for (let i = 0; i < 34; i++) {
        const a = rand(0, TAU),
          e = rand(-1, 1),
          s = rand(4, 7);
        particle(gl, cx, cy, cz, {
          vx: Math.cos(a) * s * Math.sqrt(1 - e * e),
          vy: e * s,
          vz: Math.sin(a) * s * Math.sqrt(1 - e * e),
          g: 3,
          life: 1.4,
          s: 1,
          s1: 0.3,
          col,
          add: true,
        });
      }
    }, b * 450);
}

export function splash(x, z, big) {
  const t = trailTex('t-bubble');
  sfx('splash');
  const n = Math.round((big ? 14 : 7) * MODE().fx);
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU),
      s = rand(1.5, 3.5);
    particle(trailTex('t-sparkle'), x, Y_W + 0.1, z, {
      vx: Math.cos(a) * s * 0.5,
      vz: Math.sin(a) * s * 0.5,
      vy: rand(3, 6),
      g: 14,
      life: 0.7,
      s: 0.45,
      s1: 0.2,
      col: '#e8fbff',
    });
  }
  W.splashRing.position.set(x, Y_W + 0.03, z);
  W.splashRing.material.opacity = 0.9;
  W.splashRing.scale.setScalar(1.2);
}
