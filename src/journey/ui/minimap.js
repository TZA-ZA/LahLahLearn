import { friendPlaces } from '../player/friends.js';
import { CH } from '../challenges/pieces.js';
import { $, TAU, clamp } from '../core/helpers.js';
import { S, nextStop } from '../core/save.js';
import { trailTex } from '../effects/particles.js';
import { CAM, PL } from '../player/player.js';
import { EMOJI_FONT, T, W, scene, sprite } from '../three/core.js';
import { TIME } from '../three/loop.js';
import { nearestIdx } from '../three/paths.js';
import { STOPS } from '../world/stops-plan.js';
import { TRANS, Y_W, ZONES, terrainH } from '../world/zones.js';

let CRUMBS = null;

export function updCrumbs() {
  if (!CRUMBS) {
    CRUMBS = [];
    const tx = trailTex('t-sparkle');
    for (let i = 0; i < 34; i++) {
      const s = sprite(tx, 0.7, { blending: T.AdditiveBlending, color: 0xfff2a8 });
      s.visible = false;
      scene.add(s);
      CRUMBS.push(s);
    }
  }
  const P = PL,
    n = nextStop(),
    show = !CH && !CAM.close;
  let i0 = nearestIdx(P.x, P.z, PL.lastIdx - 40, PL.lastIdx + 40);
  if (Math.hypot(W.path[i0][0] - P.x, W.path[i0][1] - P.z) > 6) i0 = nearestIdx(P.x, P.z);
  if (!PL.walk) PL.lastIdx = i0;
  const t = W.stopIdx[n],
    dir = Math.sign(t - i0),
    phase = (TIME * 12) % 4,
    far = Math.hypot(W.path[i0][0] - P.x, W.path[i0][1] - P.z) > 14;
  CRUMBS.forEach((s, k) => {
    const idx = i0 + dir * (k * 4 + 4 - phase);
    if (!show || far || dir === 0 || (dir > 0 ? idx >= t - 3 : idx <= t + 3)) {
      s.visible = false;
      return;
    }
    const a = W.path[Math.floor(idx)],
      b = W.path[Math.min(W.path.length - 1, Math.floor(idx) + 1)],
      f = idx - Math.floor(idx);
    if (!a || !b) {
      s.visible = false;
      return;
    }
    s.visible = true;
    const x = a[0] + (b[0] - a[0]) * f,
      z = a[1] + (b[1] - a[1]) * f;
    s.position.set(x, Math.max(terrainH(x, z), Y_W) + 0.35, z);
    const fade = Math.min(1, k / 3) * (1 - k / CRUMBS.length);
    s.material.opacity = 0.9 * fade;
    const sc = 0.55 + 0.25 * fade;
    s.scale.set(sc, sc, 1);
  });
}

/* ================= minimap + big map ================= */
export let mmT = 0;

export function drawMini() {
  const cv = $('#mini'),
    s = cv.clientWidth;
  if (!s) return;
  const d = Math.min(devicePixelRatio || 1, 2);
  if (cv.width !== Math.round(s * d)) {
    cv.width = Math.round(s * d);
    cv.height = Math.round(s * d);
  }
  const x = cv.getContext('2d');
  x.setTransform(d, 0, 0, d, 0, 0);
  const R = 52,
    k = s / 2 / R,
    cy = Math.cos(CAM.yaw),
    sy = Math.sin(CAM.yaw),
    P = PL;
  const tr = (wx, wz) => {
    const dx = wx - P.x,
      dz = wz - P.z;
    return [s / 2 + (dx * cy - dz * sy) * k, s / 2 + (dx * sy + dz * cy) * k];
  };
  x.clearRect(0, 0, s, s);
  x.save();
  x.beginPath();
  x.arc(s / 2, s / 2, s / 2, 0, TAU);
  x.clip();
  x.fillStyle = '#4fb6e0';
  x.fillRect(0, 0, s, s);
  ZONES.forEach(Z => {
    if (Math.abs(Z.c[0] - P.x) > R + Z.r + 10 || Math.abs(Z.c[1] - P.z) > R + Z.r + 10) return;
    const [a, b] = tr(Z.c[0], Z.c[1]);
    x.fillStyle = '#7fd8e8';
    x.beginPath();
    x.arc(a, b, (Z.r + 6) * k, 0, TAU);
    x.fill();
    x.fillStyle = Z.sand;
    x.beginPath();
    x.arc(a, b, (Z.r + 2.5) * k, 0, TAU);
    x.fill();
    x.fillStyle = Z.ground;
    x.beginPath();
    x.arc(a, b, Z.r * k, 0, TAU);
    x.fill();
  });
  x.lineCap = 'round';
  TRANS.forEach(b => {
    const [a1, b1] = tr(b.A[0], b.A[1]),
      [a2, b2] = tr(b.B[0], b.B[1]);
    x.strokeStyle = b.k < S.bridges ? (b.type === 'swim' ? '#ff7a7a' : '#b57a44') : 'rgba(255,255,255,.5)';
    x.lineWidth = (b.type === 'swim' ? 1.4 : 3) * k;
    x.setLineDash(b.k < S.bridges && b.type === 'bridge' ? [] : [3, 4]);
    x.beginPath();
    x.moveTo(a1, b1);
    x.lineTo(a2, b2);
    x.stroke();
  });
  x.setLineDash([]);
  x.strokeStyle = 'rgba(255,255,255,.95)';
  x.lineWidth = Math.max(2, 1.4 * k);
  x.beginPath();
  let pen = false;
  W.path.forEach((p, i) => {
    if (i % 3) return;
    if (Math.abs(p[0] - P.x) > R * 1.5 || Math.abs(p[1] - P.z) > R * 1.5) {
      pen = false;
      return;
    }
    const [a, b] = tr(p[0], p[1]);
    if (pen) x.lineTo(a, b);
    else x.moveTo(a, b);
    pen = true;
  });
  x.stroke();
  const n = nextStop();
  STOPS.forEach((st, i) => {
    const [a, b] = tr(st.pos[0], st.pos[1]);
    if (a < -10 || a > s + 10 || b < -10 || b > s + 10) return;
    x.fillStyle = i in S.done ? '#ffc21a' : i === n ? '#ff5a6a' : '#ffffff';
    x.strokeStyle = '#fff';
    x.lineWidth = 2;
    x.beginPath();
    x.arc(a, b, i === n ? 6 + Math.sin(TIME * 5) : 4.2, 0, TAU);
    x.fill();
    x.stroke();
  });
  x.font = '13px ' + EMOJI_FONT;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  if (W.gift && W.gift.visible) {
    const [a, b] = tr(W.gift.position.x, W.gift.position.z);
    x.fillText('🎁', a, b);
  }
  W.parents.forEach(p => {
    if (!p.bub.visible) return;
    const [a, b] = tr(p.x, p.z);
    if (a > 0 && a < s && b > 0 && b < s) x.fillText('💞', a, b);
  });
  if (CH)
    CH.items.forEach(it => {
      if (!it.mm || !it.on) return;
      const [a, b] = tr(it.x, it.z);
      x.fillStyle = '#ffd23f';
      x.strokeStyle = '#a86a00';
      x.beginPath();
      x.arc(clamp(a, 6, s - 6), clamp(b, 6, s - 6), 4, 0, TAU);
      x.fill();
      x.stroke();
    });
  friendPlaces().forEach(f => {
    const [a, b] = tr(f.x, f.z);
    x.fillStyle = '#4d8fe0';
    x.strokeStyle = '#fff';
    x.lineWidth = 2;
    x.beginPath();
    x.arc(clamp(a, 8, s - 8), clamp(b, 8, s - 8), 5.5, 0, TAU);
    x.fill();
    x.stroke();
  });
  x.save();
  x.translate(s / 2, s / 2);
  x.rotate(-(PL.face - CAM.yaw) + Math.PI);
  x.fillStyle = '#e0594a';
  x.strokeStyle = '#fff';
  x.lineWidth = 2;
  x.beginPath();
  x.moveTo(0, -8);
  x.lineTo(6, 7);
  x.lineTo(0, 3.5);
  x.lineTo(-6, 7);
  x.closePath();
  x.fill();
  x.stroke();
  x.restore();
  x.restore();
}

export function set_mmT(value) {
  return (mmT = value);
}
