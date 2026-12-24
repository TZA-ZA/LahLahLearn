import { TAU, rand } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { FX } from './magic.js';
import { zoneSpot } from './platforms.js';
import { T, W, add, basic, camera, canvasTex, dataTex, glowTex, scene, sprite, std } from '../three/core.js';
import { WSC, Y_W, ZONES } from '../world/zones.js';

export function tmpCol(a) {
  return (tmpCol.c || (tmpCol.c = new T.Color())).copy(a.color).multiplyScalar(a.intensity);
}

function wingBird() {
  const g = new T.Group(),
    m = basic('#3a3a48', { side: T.DoubleSide }),
    w = [1, -1].map(s => {
      const p = new T.Group();
      const t = new T.Mesh(
        new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.2, 0, 0, 0.2, s * 1, 0, 0], 3)),
        m,
      );
      p.add(t);
      g.add(p);
      return p;
    });
  g.userData.w = w;
  return g;
}

export function buildBirds() {
  FX.birds = [];
  for (let f = 0; f < 3; f++) {
    const fl = { birds: [], cx: 0, cz: 0, r: rand(20, 30), h: rand(20, 30), sp: rand(0.12, 0.2) * (f % 2 ? 1 : -1), ph: rand(0, TAU) };
    for (let k = 0; k < 5; k++) {
      const b = wingBird();
      scene.add(b);
      fl.birds.push({ g: b, ox: (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.4, oz: -Math.ceil(k / 2) * 1.2 });
    }
    FX.birds.push(fl);
  }
}

export function buildFlies() {
  const n = 70,
    pos = new Float32Array(n * 3);
  FX.fly = [];
  for (let i = 0; i < n; i++) FX.fly.push({ x: rand(-15, 15), y: rand(0.5, 2.6), z: rand(-15, 15), ph: rand(0, TAU) });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  FX.flies = new T.Points(
    g,
    new T.PointsMaterial({
      color: 0xfff27a,
      size: 0.35,
      map: glowTex(255, 240, 120),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0,
    }),
  );
  FX.flies.frustumCulled = false;
  scene.add(FX.flies);
  FX.leafs = [];
  const lt = canvasTex(32, 32, x => {
    x.fillStyle = '#e8a33a';
    x.beginPath();
    x.ellipse(16, 16, 12, 6, 0.6, 0, TAU);
    x.fill();
  });
  for (let i = 0; i < 26; i++) {
    const s = sprite(lt, 0.45);
    s.visible = false;
    scene.add(s);
    FX.leafs.push({ s, x: 0, y: -1, z: 0, ph: rand(0, TAU) });
  }
}

export function buildRays() {
  FX.rays = [];
  const t = canvasTex(16, 128, x => {
    const g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(255,255,230,.5)');
    g.addColorStop(1, 'rgba(255,255,230,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 16, 128);
  });
  for (let k = 0; k < 18; k++) {
    const zi = k < 12 ? 3 : 2,
      p = zoneSpot(zi, {
        water: 1,
        hmin: -3,
        hmax: -1.1,
        d0: ZONES[zi].r + (zi === 3 ? 2 : 3),
        d1: ZONES[zi].r + (zi === 3 ? 24 : 14),
        clear: 0.2,
      }),
      m = add(
        new T.PlaneGeometry(1.4, 4.5),
        basic(0xffffff, { map: t, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, opacity: 0.35 }),
        p[0],
        Y_W - 2.2,
        p[1],
      );
    m.rotation.set(0, rand(0, TAU), 0.2);
    m.renderOrder = -2;
    FX.rays.push(m);
  }
  W.jellies = [];
  for (let k = 0; k < 6; k++) {
    const p = zoneSpot(3, { water: 1, hmin: -2.7, hmax: -2.2, d0: ZONES[3].r + 6, d1: ZONES[3].r + 30, clear: 1 }),
      g = new T.Group();
    g.position.set(p[0], Y_W - 1.4, p[1]);
    scene.add(g);
    const bell = add(
      new T.SphereGeometry(0.45, 14, 10, 0, TAU, 0, Math.PI / 2),
      std('#ff9fe0', { transparent: true, opacity: 0.75, emissive: 0xaa3388, emissiveIntensity: 0.5, roughness: 0.2 }),
      0,
      0,
      0,
      g,
    );
    for (let q = 0; q < 5; q++) {
      const a = (q / 5) * TAU;
      add(
        new T.CylinderGeometry(0.02, 0.01, 0.9, 4),
        std('#ffc4ef', { transparent: true, opacity: 0.7 }),
        Math.cos(a) * 0.25,
        -0.45,
        Math.sin(a) * 0.25,
        g,
      );
    }
    const gl = sprite(glowTex(255, 140, 220), 1.8, { blending: T.AdditiveBlending, opacity: 0.5 });
    gl.renderOrder = -2;
    g.add(gl);
    g.traverse(o => {
      if (o.isMesh) o.renderOrder = -2;
    });
    W.jellies.push({ g, bell, x: p[0], z: p[1], y: Y_W - 1.4, ph: rand(0, 6) });
  }
}

export function buildRain() {
  const n = 600,
    pos = new Float32Array(n * 6);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  FX.rain = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0, depthWrite: false }));
  FX.rain.frustumCulled = false;
  scene.add(FX.rain);
  FX.drops = [];
  for (let i = 0; i < n; i++) FX.drops.push([rand(-25, 25), rand(0, 22), rand(-25, 25)]);
  FX.rainbow = new T.Group();
  ['#ff6b6b', '#ffb347', '#ffe066', '#7bd389', '#6ec6ff', '#7a7ff0', '#c792ea'].forEach((c, k) => {
    const m = add(
      new T.TorusGeometry(140 - k * 3.2, 1.6, 6, 60, Math.PI),
      basic(c, { transparent: true, opacity: 0, depthWrite: false, fog: false }),
      0,
      0,
      0,
      FX.rainbow,
    );
    m.renderOrder = -4;
  });
  scene.add(FX.rainbow);
  FX.rainbow.visible = false;
}

export function buildBalloons() {
  FX.balloons = [];
  for (let k = 0; k < 5; k++) {
    const g = new T.Group(),
      c = ['#ff6b6b', '#ffd23f', '#7cc8ff', '#c792ea', '#7bd389'][k];
    const b = add(new T.SphereGeometry(2.2, 18, 14), std(c, { roughness: 0.5 }), 0, 2.6, 0, g);
    b.scale.y = 1.15;
    const st = canvasTex(64, 16, x => {
      x.fillStyle = '#fff';
      x.fillRect(0, 0, 64, 16);
      x.fillStyle = c;
      x.fillRect(0, 0, 32, 16);
    });
    add(new T.CylinderGeometry(2.25, 1.2, 1.4, 18, 1, true), std(0xffffff, { map: st, side: T.DoubleSide }), 0, 1, 0, g);
    add(new T.CylinderGeometry(0.55, 0.45, 0.6, 12), std('#a8743f'), 0, -1.2, 0, g);
    [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].forEach(([x, z]) => add(new T.CylinderGeometry(0.015, 0.015, 1.5, 4), std('#666'), x * 0.42, -0.3, z * 0.42, g));
    scene.add(g);
    FX.balloons.push({ g, a: rand(0, TAU), r: rand(40, 140) * WSC, h: rand(26, 46), sp: rand(0.008, 0.016) });
  }
}

export function buildAurora() {
  FX.aurora = [];
  const t = canvasTex(256, 64, x => {
    const g = x.createLinearGradient(0, 64, 0, 0);
    g.addColorStop(0, 'rgba(80,255,170,.0)');
    g.addColorStop(0.3, 'rgba(80,255,170,.55)');
    g.addColorStop(0.7, 'rgba(150,120,255,.35)');
    g.addColorStop(1, 'rgba(150,120,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 64);
    /* the ribbon fades out at both ends */
    const e = x.createLinearGradient(0, 0, 256, 0);
    [
      [0, 1],
      [0.28, 0],
      [0.72, 0],
      [1, 1],
    ].forEach(([p, a]) => e.addColorStop(p, `rgba(0,0,0,${a})`));
    x.globalCompositeOperation = 'destination-out';
    x.fillStyle = e;
    x.fillRect(0, 0, 256, 64);
    x.globalCompositeOperation = 'source-over';
  });
  for (let k = 0; k < 3; k++) {
    const m = new T.Mesh(
      new T.PlaneGeometry(260, 50, 24, 1),
      basic(0xffffff, {
        map: t,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        fog: false,
        opacity: 0,
      }),
    );
    m.renderOrder = -4;
    scene.add(m);
    FX.aurora.push({ m, ph: k * 1.3, base: m.geometry.attributes.position.array.slice() });
  }
}

export function buildSparkle() {
  const n = 120,
    pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = rand(-30, 30);
    pos[i * 3 + 1] = rand(0.5, 8);
    pos[i * 3 + 2] = rand(-30, 30);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  FX.sparkle = new T.Points(
    g,
    new T.PointsMaterial({
      color: 0xffffff,
      size: 0.28,
      map: glowTex(255, 230, 250),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.7,
    }),
  );
  FX.sparkle.frustumCulled = false;
  scene.add(FX.sparkle);
}

export function buildShoot() {
  FX.shoot = [];
  const t = dataTex(64, (x, y) => {
    const a = Math.max(0, 1 - Math.abs(y) * 6) * Math.max(0, (x + 1) / 2);
    return [255, 250, 230, 255 * a * a];
  });
  for (let k = 0; k < 3; k++) {
    const m = new T.Mesh(
      new T.PlaneGeometry(26, 1.2),
      basic(0xffffff, {
        map: t,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        fog: false,
        side: T.DoubleSide,
        opacity: 0,
      }),
    );
    m.renderOrder = -4;
    scene.add(m);
    FX.shoot.push({ m, t: rand(2, 12) });
  }
}

export function updShoot(dt, night) {
  FX.shoot.forEach(s => {
    s.t -= dt;
    const m = s.m;
    if (s.t < 0 && s.t > -1.1 && night > 0.5) {
      if (!s.on) {
        s.on = 1;
        const a = rand(0, TAU);
        s.p = new T.Vector3(camera.position.x + Math.cos(a) * 220, rand(110, 160), camera.position.z + Math.sin(a) * 220);
        s.d = new T.Vector3(rand(-1, 1), -0.35, rand(-1, 1)).normalize();
      }
      s.p.addScaledVector(s.d, dt * 140);
      m.position.copy(s.p);
      m.lookAt(camera.position);
      m.rotateZ(Math.atan2(s.d.y, Math.hypot(s.d.x, s.d.z)));
      m.material.opacity = Math.sin((-s.t / 1.1) * Math.PI) * 0.9;
    } else {
      m.material.opacity = 0;
      if (s.t <= -1.1) {
        s.on = 0;
        s.t = rand(MODE().gentle ? 14 : 5, MODE().gentle ? 30 : 14);
      }
    }
  });
}

export function buildSnow() {
  const n = 500,
    pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = rand(-25, 25);
    pos[i * 3 + 1] = rand(0, 18);
    pos[i * 3 + 2] = rand(-25, 25);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  FX.snow = new T.Points(
    g,
    new T.PointsMaterial({ color: 0xffffff, size: 0.22, map: glowTex(255, 255, 255), transparent: true, depthWrite: false, opacity: 0 }),
  );
  FX.snow.frustumCulled = false;
  scene.add(FX.snow);
}
