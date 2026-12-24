import { dress } from '../../shared/outfits';
import { buddy3D, pipMesh } from './mascots.js';
import { S } from '../core/save.js';
import { T, add, std } from '../three/core.js';

/* the clothes chosen in the wardrobe */
export function wearNow() {
  try {
    return JSON.parse(localStorage.getItem('ll.wear') || '{}') || {};
  } catch (e) {
    return {};
  }
}

/* ================= the buddy: Pip, Cloud and Fox from LahLahLearn ================= */
export const MASCOT = {
  'b-pip': { k: 'pip', hat: [0, 1.4, 0.02], hs: 1, mask: [0, 0.98, 0.56, 1], flo: [0.62, 0.62] },
  'b-fox': { k: 'fox', hat: [0, 2.0, 0.04], hs: 1.55, mask: [0, 1.28, 0.7, 1.5], flo: [0.66, 0.58] },
  'b-cloud': { k: 'cloud', sc: 0.66, hat: [0, 2.12, 0], hs: 1.45, mask: [0, 1.55, 0.62, 1.4], flo: [0.6, 0.8] },
};

export function buildBuddy() {
  const M = MASCOT[S.equip.buddy] || MASCOT['b-pip'],
    g0 = new T.Group(),
    g = new T.Group(),
    bod = new T.Group();
  g0.add(g);
  g.scale.setScalar(M.sc || 1);
  g.add(bod);
  let app, u;
  if (M.k === 'pip') {
    app = pipMesh(T);
    u = app.userData;
  } else {
    const B = buddy3D(T, M.k);
    app = B.root;
    u = B;
  }
  bod.add(app);
  const on = wearNow();
  dress(T, M.k, u, on);
  app.traverse(o => {
    if (!o.isMesh || !o.material) return;
    if (o.userData.ns || o.material.transparent || o.material.isMeshBasicMaterial) {
      o.castShadow = false;
      return;
    }
    o.castShadow = true;
  });
  const P = (c, o) => std(c, Object.assign({ roughness: 0.4 }, o || {}));
  const hat = new T.Group();
  hat.position.set(M.hat[0], M.hat[1], M.hat[2]);
  hat.scale.setScalar(M.hs);
  bod.add(hat);
  const flo = new T.Group();
  g.add(flo);
  const ft = add(new T.TorusGeometry(M.flo[1], 0.2, 12, 28), P('#ffd23f'), 0, M.flo[0], 0, flo);
  ft.rotation.x = Math.PI / 2;
  add(new T.SphereGeometry(0.2, 12, 10), P('#ffd23f'), 0, M.flo[0] + 0.2, M.flo[1] + 0.1, flo);
  const bk = add(new T.ConeGeometry(0.08, 0.18, 8), P('#ff8a2e'), 0, M.flo[0] + 0.18, M.flo[1] + 0.33, flo);
  bk.rotation.x = Math.PI / 2;
  flo.visible = false;
  const feet = (u.walk || []).filter(w => w.k === 'foot').map(w => w.m);
  const fins = feet.map(f => {
    const m = add(new T.ConeGeometry(0.2, 0.5, 4), P('#3f8cff'), 0, 0, 0.35, f);
    m.rotation.x = Math.PI / 2;
    m.scale.set(1.4, 1, 0.25);
    m.visible = false;
    return m;
  });
  const mask = new T.Group();
  mask.position.set(M.mask[0], M.mask[1], M.mask[2]);
  mask.scale.setScalar(M.mask[3]);
  bod.add(mask);
  add(new T.TorusGeometry(0.2, 0.05, 8, 18), P('#ff6b6b'), 0, 0, 0.04, mask).scale.set(1.6, 1, 1);
  add(new T.CircleGeometry(0.2, 16), std('#bfeaff', { transparent: true, opacity: 0.5 }), 0, 0, 0.06, mask).scale.set(1.6, 1, 1);
  add(new T.CylinderGeometry(0.035, 0.035, 0.7, 6), P('#ffd23f'), 0.38, 0.22, -0.15, mask);
  mask.visible = false;
  g0.userData = { bod, app, mBody: u.body, ears: u.ears || [], walk: u.walk || [], fx: u.fx, hat, flo, fins, mask, kind: M.k, wa: 0 };
  return g0;
}
