import { emo } from '../art/pics';
import { TAU } from '../core/helpers.js';
import { T_ } from '../core/language.js';
import { S, nextStop, stopOpen } from '../core/save.js';
import { PL } from '../player/player.js';
import { woodMat } from './path.js';
import { T, W, add, basic, camera, canvasTex, rr, scene, shadowed, starPath, std } from '../three/core.js';
import { collider, reserve } from '../three/paths.js';
import { STOPS } from '../world/stops-plan.js';
import { CASTLE, NZ, START, TRANS, ZONES, terrainH } from '../world/zones.js';

/* ================= stops ================= */
export function drawStopSign(i) {
  const s = W.stops[i];
  if (!s) return;
  const x = s.tex.userData.x,
    st = STOPS[i],
    Z = ZONES[st.zone],
    done = i in S.done,
    open = stopOpen(i),
    nx = i === nextStop() && !done;
  x.clearRect(0, 0, 256, 300);
  const edge = done ? '#f2b51d' : nx ? Z.stone : '#c8d0cb';
  x.fillStyle = edge;
  x.beginPath();
  x.moveTo(104, 226);
  x.lineTo(128, 290);
  x.lineTo(152, 226);
  x.closePath();
  x.fill();
  rr(x, 10, 10, 236, 226, 48);
  const gr = x.createLinearGradient(0, 10, 0, 236);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(1, nx ? '#fff4cf' : '#f3f6f4');
  x.fillStyle = gr;
  x.fill();
  x.lineWidth = 12;
  x.strokeStyle = edge;
  x.stroke();
  x.globalAlpha = open ? 1 : 0.4;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  emo(x, st.i, 128, 100, 122);
  x.globalAlpha = 1;
  if (done) {
    for (let k = 0; k < 3; k++) {
      starPath(x, 74 + k * 54, 190, 24, 11);
      x.fillStyle = k < S.done[i] ? '#ffc21a' : '#dfe4e1';
      x.fill();
      x.lineWidth = 3;
      x.strokeStyle = k < S.done[i] ? '#d18e00' : '#c5ccc8';
      x.stroke();
    }
  } else if (nx) {
    x.font = '800 44px Fredoka,system-ui,sans-serif';
    x.fillStyle = Z.stone;
    x.fillText(T_('PLAY!'), 128, 192, 220);
  } else {
    emo(x, '🔒', 128, 190, 54);
  }
  x.fillStyle = Z.stone;
  x.beginPath();
  x.arc(46, 46, 34, 0, TAU);
  x.fill();
  x.lineWidth = 6;
  x.strokeStyle = '#fff';
  x.stroke();
  x.fillStyle = '#fff';
  x.font = `800 ${i >= 9 ? 32 : 38}px Fredoka,system-ui,sans-serif`;
  x.fillText(st.last && (st.zone === CASTLE || st.zone === NZ - 1) ? '★' : String(i + 1), 46, 49);
  s.tex.needsUpdate = true;
  s.ring.material.color.set(done ? '#ffc21a' : nx ? '#ffffff' : '#b9c2bd');
}

function raftMesh(g) {
  const wm = [woodMat(0), woodMat(1)];
  for (let k = -4; k <= 4; k++) {
    const p = add(new T.CylinderGeometry(0.24, 0.24, 4.6, 10), wm[(k + 4) % 2], k * 0.5, -0.05, 0, g);
    p.rotation.x = Math.PI / 2;
  }
  [-1.6, 1.6].forEach(z => {
    add(new T.BoxGeometry(4.7, 0.12, 0.3), woodMat(1), 0, 0.2, z, g);
  });
  [
    [-2, -2],
    [2, 2],
  ].forEach(([x, z]) => {
    add(new T.CylinderGeometry(0.36, 0.36, 0.7, 12), std('#ffb347'), x, 0.2, z, g);
  });
  add(new T.CylinderGeometry(0.05, 0.05, 2.2, 6), std('#ffffff'), 1.9, 1.2, -1.9, g);
  const f = add(new T.PlaneGeometry(0.8, 0.5), std('#ff5a8a', { side: T.DoubleSide }), 2.3, 2, -1.9, g);
  return f;
}

export function buildStops() {
  STOPS.forEach((st, i) => {
    const Z = ZONES[st.zone],
      [x, z] = st.pos,
      g = new T.Group();
    g.position.set(x, 0, z);
    scene.add(g);
    let top = 0.37;
    if (st.raft) {
      top = 0.15;
      const flag = raftMesh(g);
      W.anims.push((dt, t) => {
        flag.rotation.y = Math.sin(t * 3 + i) * 0.3;
      });
    } else {
      add(new T.CylinderGeometry(2.2, 2.45, 0.32, 44), std(Z.stone, { roughness: 0.45 }), 0, 0.16, 0, g);
      add(new T.CylinderGeometry(1.95, 1.95, 0.06, 44), std('#fffaf0', { roughness: 0.6 }), 0, 0.34, 0, g);
    }
    const nt = canvasTex(128, 128, c => {
      c.fillStyle = Z.stone;
      c.beginPath();
      c.arc(64, 64, 60, 0, TAU);
      c.fill();
      c.fillStyle = '#fff';
      c.font = `800 ${i >= 9 ? 56 : 70}px Fredoka,system-ui,sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(st.last && (st.zone === CASTLE || st.zone === NZ - 1) ? '★' : String(i + 1), 64, 70);
    });
    const disk = add(new T.CircleGeometry(1.1, 40), basic(0xffffff, { map: nt, transparent: true }), 0, top + 0.02, 0, g);
    disk.rotation.x = -Math.PI / 2;
    const ring = add(new T.TorusGeometry(2.36, 0.13, 8, 56), basic(0xffffff), 0, st.raft ? 0.3 : 0.3, 0, g);
    ring.rotation.x = Math.PI / 2;
    const tex = canvasTex(256, 300, () => {});
    const sg = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sg.scale.set(2.3, 2.7, 1);
    sg.position.y = 3.8;
    g.add(sg);
    shadowed(g, true, true);
    W.stops.push({ g, ring, sign: sg, tex, ph: Math.random() * 6 });
    W.plats.push({ x, z, r: st.raft ? 2.4 : 2.3, top, kind: st.raft ? 'raft' : 'stone' });
    reserve(x, z, st.t === 'sled' ? 14.5 : st.t === 'plant' ? 9.5 : 5.4);
    drawStopSign(i);
  });
  const bt = canvasTex(16, 128, x => {
    const g = x.createLinearGradient(0, 128, 0, 0);
    g.addColorStop(0, 'rgba(255,226,120,.75)');
    g.addColorStop(0.55, 'rgba(255,232,150,.28)');
    g.addColorStop(1, 'rgba(255,240,170,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 16, 128);
  });
  W.beam = add(
    new T.CylinderGeometry(1.5, 1.7, 9, 32, 1, true),
    basic(0xffffff, { map: bt, transparent: true, depthWrite: false, side: T.DoubleSide }),
    0,
    4.5,
    0,
  );
  W.arrow = new T.Group();
  scene.add(W.arrow);
  const ag = std('#ffcf2e', { emissive: 0x664400, emissiveIntensity: 0.5, roughness: 0.35 });
  add(new T.ConeGeometry(0.7, 1.1, 4), ag, 0, 0, 0, W.arrow).rotation.x = Math.PI;
  add(new T.BoxGeometry(0.5, 0.9, 0.5), ag, 0, 0.9, 0, W.arrow);
  W.arrow.children.forEach(m => (m.castShadow = true));
  W.arena = add(new T.TorusGeometry(9, 0.1, 8, 90), basic(0xffd84d, { transparent: true, opacity: 0.8 }), 0, 0.08, 0);
  W.arena.rotation.x = Math.PI / 2;
  W.arena.visible = false;
}

function signBoard(x, z, ang, text, icon) {
  const g = new T.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ang;
  scene.add(g);
  const wm = woodMat(1);
  add(new T.CylinderGeometry(0.12, 0.14, 2.4, 8), wm, 0, 1.2, 0, g).castShadow = true;
  const tx = canvasTex(512, 180, c => {
    c.fillStyle = '#c48a52';
    c.fillRect(0, 0, 512, 180);
    c.fillStyle = '#fff6df';
    rr(c, 16, 16, 480, 148, 22);
    c.fill();
    c.textBaseline = 'middle';
    emo(c, icon, 76, 90, 84);
    c.font = `700 ${text.length > 14 ? 44 : 52}px Fredoka,system-ui,sans-serif`;
    c.fillStyle = '#5a3d1f';
    c.textAlign = 'left';
    c.fillText(T_(text), 128, 96, 350);
  });
  const b = add(new T.BoxGeometry(3.6, 1.2, 0.16), [wm, wm, wm, wm, basic(0xffffff, { map: tx }), wm], 0, 2.3, 0.18, g);
  b.castShadow = true;
  collider(x, z, 0.4);
  reserve(x, z, 1.4);
  return g;
}

export function buildSigns() {
  const a0 = Math.atan2(W.path[6][0] - W.path[0][0], W.path[6][1] - W.path[0][1]);
  signBoard(START[0] + 2.8, START[1] + 1, a0 + Math.PI, 'Start the journey!', '🗺️');
  TRANS.forEach((b, k) => {
    const Z = ZONES[k + 1],
      px = -b.uz,
      pz = b.ux,
      x = b.B[0] + b.ux * 2.4 + px * 3,
      z = b.B[1] + b.uz * 2.4 + pz * 3;
    if (terrainH(x, z) > -0.05) signBoard(x, z, Math.atan2(-b.ux, -b.uz), Z.name, Z.icon);
  });
  const P = W.path,
    i = 3,
    dx = P[i + 1][0] - P[i - 1][0],
    dz = P[i + 1][1] - P[i - 1][1],
    ang = Math.atan2(dx, dz),
    g = new T.Group();
  g.position.set(P[i][0], 0, P[i][1]);
  g.rotation.y = ang;
  scene.add(g);
  const pm = std('#ff8fb8', { transparent: true }),
    am = [pm],
    pts = [];
  [-2, 2].forEach(x => {
    add(new T.CylinderGeometry(0.16, 0.18, 3.4, 10), pm, x, 1.7, 0, g).castShadow = true;
    const wx = P[i][0] + Math.cos(ang) * x,
      wz = P[i][1] - Math.sin(ang) * x;
    pts.push([wx, wz]);
    collider(wx, wz, 0.3);
  });
  ['#ff6b6b', '#ffb347', '#ffe066', '#7bd389', '#6ec6ff', '#b39ddb'].forEach((c, k) => {
    const m = std(c, { transparent: true });
    am.push(m);
    const t = add(new T.TorusGeometry(2, 0.09, 8, 30, Math.PI), m, 0, 3.4 + k * 0.17, 0, g);
    t.scale.set(1 + k * 0.04, 1 + k * 0.04, 1);
  });
  // `at`: close to the camera the arch above would fill the whole picture
  W.fades = (W.fades || []).concat([{ pts, at: P[i], mats: am, o: 1 }]);
}

/* anything standing between the camera and the child fades out, so the player is never hidden behind a pole */
export function fadeOccluders(dt) {
  if (!W.fades || !PL || !camera) return;
  const cx = camera.position.x,
    cz = camera.position.z,
    px = PL.x,
    pz = PL.z,
    dx = px - cx,
    dz = pz - cz,
    L2 = dx * dx + dz * dz || 1;
  W.fades.forEach(f => {
    let hide = !!f.at && Math.hypot(cx - f.at[0], cz - f.at[1]) < 5;
    for (const [x, z] of f.pts) {
      const t = ((x - cx) * dx + (z - cz) * dz) / L2;
      if (t <= 0 || t >= 1.02) continue;
      const qx = cx + dx * t,
        qz = cz + dz * t;
      if (Math.hypot(x - qx, z - qz) < 1.1) {
        hide = true;
        break;
      }
    }
    const tg = hide ? 0.22 : 1;
    f.o += (tg - f.o) * Math.min(1, dt * 8);
    f.mats.forEach(m => {
      m.opacity = f.o;
      m.depthWrite = f.o > 0.95;
    });
  });
}
