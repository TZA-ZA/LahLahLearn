import { WEXT } from '../world/zones.js';

export let BOUND;

/* ================= 3D world: core ================= */
/** three.js itself, once it has loaded @type {typeof import('three')} */
export let T = null;

export let renderer = null;

/** @type {import('three').Scene} */
export let scene = null;

/** @type {import('three').PerspectiveCamera} */
export let camera = null;

export let sunL = null;

export let hemiL = null;

export let ambL = null;

export let skyMat = null;

export let waterMat = null;

export let SHADER_FAIL = false;

export const UT = { value: 0 };

/** Everything that is in the world, by kind. @type {Record<string, any>} */
export const W = {
  stops: [],
  coins: [],
  babies: [],
  parents: [],
  chests: [],
  pearls: [],
  trans: [],
  anims: [],
  col: [],
  res: [],
  plats: [],
  path: [],
  stopIdx: [],
  decor: {},
  gift: null,
  animals: [],
  homeM: null,
  sway: [],
  uw: [],
  swayMats: [],
  blobs: [],
};

export const EMOJI_FONT = '"OpenMojiColor","Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

export function std(c, o) {
  return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.62, metalness: 0 }, o || {}));
}

export function lam(c, o) {
  return new T.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
}

export function basic(c, o) {
  return new T.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
}

export function add(geo, m, x, y, z, par) {
  const o = new T.Mesh(geo, m);
  o.position.set(x || 0, y || 0, z || 0);
  (par || scene).add(o);
  return o;
}

export function shadowed(o, cast, recv) {
  o.traverse(n => {
    if (n.isMesh) {
      n.castShadow = cast !== false;
      n.receiveShadow = !!recv;
    }
  });
  return o;
}

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  draw(x, w, h);
  const t = new T.CanvasTexture(c);
  t.anisotropy = 4;
  t.encoding = T.sRGBEncoding;
  t.userData = { cv: c, x };
  return t;
}

/* procedural textures made from pixels (sharp on every screen, no canvas needed) */
export function dataTex(n, fn) {
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = fn(((x + 0.5) / n) * 2 - 1, ((y + 0.5) / n) * 2 - 1),
        i = (y * n + x) * 4;
      d[i] = v[0];
      d[i + 1] = v[1];
      d[i + 2] = v[2];
      d[i + 3] = v[3];
    }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat);
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearFilter;
  t.encoding = T.sRGBEncoding;
  t.needsUpdate = true;
  return t;
}

export function rr(x, X, Y, w, h, r) {
  x.beginPath();
  x.moveTo(X + r, Y);
  x.arcTo(X + w, Y, X + w, Y + h, r);
  x.arcTo(X + w, Y + h, X, Y + h, r);
  x.arcTo(X, Y + h, X, Y, r);
  x.arcTo(X, Y, X + w, Y, r);
  x.closePath();
}

export function starPath(x, cx, cy, R, r) {
  x.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5,
      q = i % 2 ? r : R;
    x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q);
  }
  x.closePath();
}

const GLOWS = {};

export function glowTex(r, g, b) {
  const k = r + ',' + g + ',' + b;
  if (GLOWS[k]) return GLOWS[k];
  return (GLOWS[k] = dataTex(64, (x, y) => {
    const q = Math.sqrt(x * x + y * y);
    if (q < 0.3) {
      const t = q / 0.3;
      return [255 + (r - 255) * t, 255 + (g - 255) * t, 255 + (b - 255) * t, 255 * (1 - 0.25 * t)];
    }
    const t = Math.min(1, (q - 0.3) / 0.7);
    return [r, g, b, 191 * (1 - t) * (1 - t)];
  }));
}

let BLOB = null;

export const blobTex = () =>
  BLOB ||
  (BLOB = dataTex(64, (x, y) => {
    const q = Math.min(1, Math.sqrt(x * x + y * y));
    const a = Math.pow(1 - q, 1.6);
    return [255, 255, 255, 255 * a];
  }));

/* soft ambient occlusion: darker at the bottom of a shape, lighter on top */
export function aoGeo(geo, lo, hi) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox,
    p = geo.attributes.position,
    c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) - bb.min.y) / Math.max(1e-4, bb.max.y - bb.min.y),
      v = lo + (hi - lo) * Math.pow(t, 0.8);
    c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v;
  }
  geo.setAttribute('color', new T.BufferAttribute(c, 3));
  return geo;
}

export function sprite(tex, s, o) {
  const sp = new T.Sprite(new T.SpriteMaterial(Object.assign({ map: tex, transparent: true, depthWrite: false }, o || {})));
  sp.scale.set(s, s, 1);
  return sp;
}

export function starShape(R, r) {
  const s = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5,
      q = i % 2 ? r : R;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
  }
  return s;
}

export const STAR_GEO = () => {
  if (!W._sg) {
    const g = new T.ExtrudeGeometry(starShape(0.55, 0.24), {
      depth: 0.18,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 2,
    });
    g.center();
    W._sg = g;
  }
  return W._sg;
};

/** @type {{ o?: import('three').Object3D, c?: import('three').Color }} */
export const dummy = {};

export function inst(geo, mat, list, set) {
  const m = new T.InstancedMesh(geo, mat, Math.max(1, list.length)),
    o = dummy.o || (dummy.o = new T.Object3D()),
    c = dummy.c || (dummy.c = new T.Color());
  list.forEach((p, i) => {
    o.position.set(0, 0, 0);
    o.rotation.set(0, 0, 0);
    o.scale.set(1, 1, 1);
    const col = set(o, p, i);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    if (col) {
      c.set(col);
      m.setColorAt(i, c);
    }
  });
  if (!list.length) m.count = 0;
  m.castShadow = true;
  m.receiveShadow = true;
  m.frustumCulled = false;
  scene.add(m);
  return m;
}

/* plants sway in the wind (vertex shader tweak on a normal material) */
const SWAY_VS = `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
mvPosition = instanceMatrix * mvPosition;
#endif
float swH = max( position.y, 0.0 );
mvPosition.x += sin( uT * 1.7 + mvPosition.x * 0.31 + mvPosition.z * 0.17 ) * swH * uSw;
mvPosition.z += cos( uT * 1.3 + mvPosition.x * 0.13 + mvPosition.z * 0.29 ) * swH * uSw * 0.7;
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`;

export function swayMat(m, amt) {
  m.userData.sw = { value: amt };
  m.userData.sw0 = amt;
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = UT;
    sh.uniforms.uSw = m.userData.sw;
    sh.vertexShader = 'uniform float uT;\nuniform float uSw;\n' + sh.vertexShader.replace('#include <project_vertex>', SWAY_VS);
  };
  m.customProgramCacheKey = () => 'sway';
  W.swayMats.push(m);
  return m;
}

export function set_T(value) {
  return (T = value);
}
export function setRenderer(value) {
  return (renderer = value);
}
export function setScene(value) {
  return (scene = value);
}
export function setCamera(value) {
  return (camera = value);
}
export function setSunL(value) {
  return (sunL = value);
}
export function setHemiL(value) {
  return (hemiL = value);
}
export function setAmbL(value) {
  return (ambL = value);
}
export function setSkyMat(value) {
  return (skyMat = value);
}
export function setWaterMat(value) {
  return (waterMat = value);
}
export function set_SHADER_FAIL(value) {
  return (SHADER_FAIL = value);
}

export function init() {
  BOUND = { x0: WEXT.x0 - 50, x1: WEXT.x1 + 50, z0: WEXT.z0 - 50, z1: WEXT.z1 + 55 };
}
