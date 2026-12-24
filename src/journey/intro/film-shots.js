import { ART } from '../art/icons.js';
import { MASCOT } from '../characters/buddy.js';
import { buddy3D, pipMesh } from '../characters/mascots.js';
import { T } from '../three/core.js';

let FM_SHOTS;

/* the intro film shows the very same 3D friends the child meets in the world: each one is rendered once to a picture and cached */
export function fmBuddyShots(raw) {
  const KEY = 'lahlah.fmbuds.v2';
  let shots = null;
  try {
    shots = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch (e) {}
  if (!shots) {
    shots = {};
    let r;
    try {
      r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setPixelRatio(1);
      r.setSize(300, 360);
      {
        r.outputEncoding = T.sRGBEncoding;
        r.toneMapping = T.ACESFilmicToneMapping;
        r.toneMappingExposure = 1.1;
      }
      ['b-cloud', 'b-pip', 'b-fox'].forEach((id, i) => {
        const M = MASCOT[id],
          sc = new T.Scene(),
          cam = new T.PerspectiveCamera(30, 300 / 360, 0.1, 50);
        sc.add(new T.HemisphereLight(0xffffff, 0xb9e3a8, 0.75), new T.AmbientLight(0xffffff, 0.25));
        const d = new T.DirectionalLight(0xfff4e0, 1.05);
        d.position.set(3, 5, 6);
        sc.add(d);
        const d2 = new T.DirectionalLight(0xcfe8ff, 0.35);
        d2.position.set(-4, 2, -3);
        sc.add(d2);
        const app = M.k === 'pip' ? pipMesh(T) : buddy3D(T, M.k).root;
        app.rotation.y = (i - 1) * -0.32;
        sc.add(app);
        /* before the world starts, colours are still sRGB: convert them here so the picture matches the 3D world */
        if (raw)
          app.traverse(o => {
            const ms = o.material ? [].concat(o.material) : [];
            ms.forEach(m => {
              if (m._lin) return;
              m._lin = 1;
              ['color', 'emissive'].forEach(k => m[k] && m[k].convertSRGBToLinear());
            });
            const ca = o.geometry && o.geometry.attributes.color;
            if (ca && !ca._lin) {
              ca._lin = 1;
              const c = new T.Color();
              for (let j = 0; j < ca.count; j++) {
                c.setRGB(ca.getX(j), ca.getY(j), ca.getZ(j)).convertSRGBToLinear();
                ca.setXYZ(j, c.r, c.g, c.b);
              }
            }
          });
        const bx = new T.Box3().setFromObject(app),
          sz = bx.getSize(new T.Vector3()),
          c = bx.getCenter(new T.Vector3()),
          dist =
            Math.max(sz.y / (2 * Math.tan((15 * Math.PI) / 180)), (sz.x * 1.25) / ((2 * Math.tan((15 * Math.PI) / 180) * 300) / 360)) *
            1.08;
        cam.position.set(c.x, c.y + sz.y * 0.06, c.z + dist);
        cam.lookAt(c);
        r.render(sc, cam);
        shots[id] = r.domElement.toDataURL('image/png');
        sc.traverse(o => {
          if (o.geometry) o.geometry.dispose();
        });
      });
      r.dispose();
      try {
        r.forceContextLoss();
      } catch (e) {}
      try {
        localStorage.setItem(KEY, JSON.stringify(shots));
      } catch (e) {}
    } catch (e) {
      try {
        r && r.dispose();
      } catch (_) {}
      return;
    }
  }
  FM_SHOTS = shots;
  document.querySelectorAll('.fm-buds span[data-b]').forEach(sp => {
    const u = shots[sp.dataset.b];
    if (u) sp.innerHTML = `<img src="${u}" alt="">`;
  });
}

export const FMB = (id, w, h) => (FM_SHOTS && FM_SHOTS[id] ? `<img src="${FM_SHOTS[id]}" alt="">` : ART(id, w, h));

export function init() {
  FM_SHOTS = (() => {
    try {
      return JSON.parse(localStorage.getItem('lahlah.fmbuds.v2') || 'null');
    } catch (e) {
      return null;
    }
  })();
}
