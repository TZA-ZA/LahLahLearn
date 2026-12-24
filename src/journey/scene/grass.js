import { TAU } from '../core/helpers.js';
import { S } from '../core/save.js';
import { PL } from '../player/player.js';
import { tmpCol } from './air-life.js';
import { GARDEN } from './garden.js';
import { FX, GFX } from './magic.js';
import { T, W, ambL, camera, hemiL, scene, sunL } from '../three/core.js';
import { pathDist } from '../three/paths.js';
import { modeKey } from '../ui/settings.js';
import { STOPS } from '../world/stops-plan.js';
import { ZONES } from '../world/zones.js';

/* ===== Grass: a real meadow. Thin blades in many greens, some dry, in clumps of different heights.
   Each blade is a curved strip shaped and lit on the GPU: rounded so light rolls across it, dark at the roots,
   a soft shine and glow from the sun, real shadows from trees, the car and the player, and wind that moves in gusts.
   Built in 8 m squares near the camera. Each square holds its blades in random order, so drawing only the first part
   gives a thinner, even spread further away. ===== */
const GR = { chunks: [], mat: null, geo: null, dens: 0, far: 30, t: 0, tick: 0, bl: null };

export const grassOn = () => GFX() !== 'low' && (S.settings.grass || 'off') !== 'off' && modeKey() !== 'simple';

export function grassClear() {
  GR.chunks.forEach(c => {
    if (c.m) {
      scene.remove(c.m);
      c.m.geometry.dispose();
    }
  });
  GR.chunks = [];
  FX.grass = null;
}

const GR_VS = `attribute vec4 aP;attribute vec4 aV;attribute vec3 aC;
uniform float uT,uFar,uWind;uniform vec3 uPl,uCam;
varying float vH,vG,vX;varying vec3 vC,vN,vWP,vSide;
#include <common>
#include <shadowmap_pars_vertex>
#include <fog_pars_vertex>
void main(){
 float h=position.y;vec2 b=aP.xy;float d=distance(b,uCam.xz);float fade=1.0-smoothstep(uFar*.7,uFar,d);float ht=aP.w*fade;
 float c=cos(aP.z),s=sin(aP.z);vec3 side=vec3(c,0.,-s),fwd=vec3(s,0.,c);
 float g=sin(uT*.7-dot(b,vec2(.09,.04)))*.5+.5;g=g*g*(3.-2.*g);g*=g;
 float g2=sin(uT*1.9+b.x*.31-b.y*.23)*.5+.5;
 float fl=sin(uT*(2.4+aV.w*1.6)+aV.w*6.2831)*.05;
 vec3 bend=vec3(.93,0.,.37)*(uWind*(.10+g*.55+g2*.12)+fl)+fwd*aV.y;
 vec2 dp=b-uPl.xz;float pd=length(dp);float push=(1.-smoothstep(.15,1.2,pd))*(1.-step(1.8,abs(uPl.y)));
 bend+=vec3(dp.x,0.,dp.y)/max(pd,.05)*push*1.4;
 float bl=length(bend),ys=inversesqrt(1.+bl*bl*h*h);
 float wd=aV.x*(1.0+fade*.0)*(1.0+smoothstep(uFar*.35,uFar,d)*1.6);
 vec3 p=vec3(b.x,0.,b.y)+side*position.x*wd+(vec3(0.,h,0.)+bend*h*h)*ht*ys;
 vN=normalize(cross(side,vec3(bend.x*2.*h,1.,bend.z*2.*h)));vSide=side;vX=position.x/max(abs(position.x),1e-3)*min(1.,abs(position.x)*4.);
 vH=h;vC=aC;vG=g;vWP=p;
 vec4 worldPosition=vec4(p,1.);vec3 transformedNormal=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
 #include <shadowmap_vertex>
 vec4 mvPosition=viewMatrix*worldPosition;gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;

const GR_FS = `uniform vec3 uSunDir,uSunCol,uSky,uGnd;uniform float uT;uniform vec3 uBl[12];
varying float vH,vG,vX;varying vec3 vC,vN,vWP,vSide;
#include <common>
#include <packing>
#include <shadowmap_pars_fragment>
#include <fog_pars_fragment>
void main(){
 vec3 col=vC;
 vec3 tip=mix(col,col*vec3(1.12,1.1,.82)+vec3(.02,.02,0.),.6);
 col=mix(col*.7,col,smoothstep(0.,.45,vH));col=mix(col,tip,smoothstep(.6,1.,vH));
 vec3 V=normalize(cameraPosition-vWP);vec3 N=normalize(vN);if(dot(N,V)<0.)N=-N;
 N=normalize(N+vSide*vX*.55+vec3(0.,.35,0.));
 float shd=1.;
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
 shd=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
 #endif
 float cl=sin(vWP.x*.035+uT*.05)*sin(vWP.z*.042-uT*.04)+sin(vWP.x*.011-vWP.z*.013+uT*.02);float sh=mix(.72,1.,smoothstep(-.6,.4,cl))*mix(.38,1.,shd);
 for(int i=0;i<12;i++){vec3 q=uBl[i];if(q.z>0.){float dd=distance(vWP.xz,q.xy)/q.z;sh*=mix(.55,1.,smoothstep(.55,1.05,dd));}}
 float ndl=max(dot(N,uSunDir),0.)*.85+.15;vec3 amb=mix(uGnd,uSky,N.y*.5+.5);
 vec3 lit=col*(amb*.85+uSunCol*ndl*sh*1.08);
 vec3 H=normalize(uSunDir+V);float spec=pow(max(dot(N,H),0.),28.)*.18*sh*smoothstep(.2,.9,vH);lit+=uSunCol*spec*vec3(.9,1.,.8);
 float tr=pow(max(dot(-V,uSunDir),0.),4.)*smoothstep(.3,1.,vH)*sh;lit+=col*vec3(1.,1.15,.6)*uSunCol*tr*.55;
 lit+=uSunCol*col*vH*vH*vG*.12*sh;
 lit*=mix(.42,1.,smoothstep(0.,.4,vH));
 gl_FragColor=vec4(lit,1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
 #include <fog_fragment>
}`;

function grassInit() {
  if (!GR.geo) {
    const Wd = [1, 0.92, 0.8, 0.62, 0.4, 0.18],
      pos = [],
      idx = [];
    Wd.forEach((w, i) => {
      const y = i / 5.6;
      pos.push(-0.5 * w, y, 0, 0.5 * w, y, 0);
    });
    pos.push(0, 1, 0);
    for (let i = 0; i < 5; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
    idx.push(10, 11, 12);
    GR.geo = new T.BufferGeometry();
    GR.geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    GR.geo.setIndex(idx);
  }
  if (!GR.mat) {
    const bl = [];
    for (let i = 0; i < 12; i++) bl.push(new T.Vector3(0, 0, 0));
    GR.bl = bl;
    GR.mat = new T.ShaderMaterial({
      uniforms: T.UniformsUtils.merge([
        T.UniformsLib.lights,
        T.UniformsLib.fog,
        {
          uT: { value: 0 },
          uPl: { value: new T.Vector3() },
          uCam: { value: new T.Vector3() },
          uFar: { value: 30 },
          uWind: { value: 0.35 },
          uSunDir: { value: new T.Vector3(0.3, 0.8, 0.4) },
          uSunCol: { value: new T.Color(1, 1, 1) },
          uSky: { value: new T.Color(0.6, 0.7, 0.8) },
          uGnd: { value: new T.Color(0.3, 0.4, 0.2) },
          uBl: { value: bl },
        },
      ]),
      vertexShader: GR_VS,
      fragmentShader: GR_FS,
      fog: true,
      lights: true,
      side: T.DoubleSide,
    });
    GR.mat.uniforms.uBl.value = bl;
  }
}

export function buildGrass() {
  grassClear();
  if (!grassOn()) return;
  grassInit();
  FX.grass = GR.chunks;
  const q = GFX(),
    gs = S.settings.grass || 'off';
  GR.dens = (q === 'high' ? 52 : 26) * (gs === 'light' ? 0.4 : 1);
  GR.far = q === 'high' ? 28 : 20;
  GR.mat.uniforms.uFar.value = GR.far;
  const C = 8;
  ZONES.forEach((Z, zi) => {
    if (!Z.grass) return;
    const r = Z.r - 0.9,
      n = Math.ceil(r / C);
    for (let a = -n; a < n; a++)
      for (let b = -n; b < n; b++) {
        const x0 = Z.c[0] + a * C,
          z0 = Z.c[1] + b * C,
          cx = x0 + C / 2,
          cz = z0 + C / 2;
        const nx = Math.max(x0, Math.min(Z.c[0], x0 + C)),
          nz = Math.max(z0, Math.min(Z.c[1], z0 + C));
        if (Math.hypot(nx - Z.c[0], nz - Z.c[1]) > r) continue;
        GR.chunks.push({ zi, x0, z0, cx, cz, m: null, built: false, n: 0 });
      }
  });
  if (camera) {
    const cp = camera.position;
    GR.chunks.forEach(ch => {
      if (Math.hypot(ch.cx - cp.x, ch.cz - cp.z) < GR.far + 7) grassChunk(ch);
    });
  }
}

/* the meadow's colours: deep, fresh and yellow greens, with a few dry and straw blades, all leaning towards the island's own grass colour */
const GR_PAL = ['#4c7a2a', '#5b8a2f', '#6a9a35', '#7aa83c', '#8cb246', '#9fb853', '#b5b462', '#c2ab6c'];

function grassChunk(ch) {
  ch.built = true;
  const Z = ZONES[ch.zi],
    C = 8,
    r = Z.r - 0.9,
    N = Math.round(GR.dens * C * C),
    base = new T.Color(Z.grass),
    tmp = new T.Color(),
    pal = GR_PAL.map(h => new T.Color(h)),
    lilac = base.r > base.g;
  const G = 16,
    mk = new Float32Array(G * G);
  for (let gy = 0; gy < G; gy++)
    for (let gx = 0; gx < G; gx++) {
      const x = ch.x0 + ((gx + 0.5) * C) / G,
        z = ch.z0 + ((gy + 0.5) * C) / G;
      let v = 1;
      if (Math.hypot(x - Z.c[0], z - Z.c[1]) > r) v = 0;
      else {
        const pd = pathDist(x, z, 3);
        if (pd < 1.75) v = 0;
        else if (pd < 3.2) v = Math.pow((pd - 1.75) / 1.45, 1.4);
        if (v > 0 && STOPS.some(s => s.zone === ch.zi && Math.hypot(s.pos[0] - x, s.pos[1] - z) < 2.6)) v = 0;
        if (v > 0 && ch.zi === 0 && Math.hypot(x - GARDEN.c[0], z - GARDEN.c[1]) < GARDEN.r) v = 0;
      }
      mk[gy * G + gx] = v;
    }
  const P = [],
    V = [],
    Cc = [];
  for (let i = 0; i < N; i++) {
    const x = ch.x0 + Math.random() * C,
      z = ch.z0 + Math.random() * C,
      v = mk[Math.min(G - 1, Math.floor(((z - ch.z0) / C) * G)) * G + Math.min(G - 1, Math.floor(((x - ch.x0) / C) * G))];
    if (v <= 0 || Math.random() > v) continue;
    /* clumps: a slow wave for tall and short areas, a faster one for tufts, and a third for drier patches */
    const n1 = Math.sin(x * 0.21 + Math.cos(z * 0.17) * 1.8) * Math.cos(z * 0.19 - x * 0.07),
      n2 = Math.sin(x * 1.3 + z * 0.9) * Math.sin(z * 1.1 - x * 0.6),
      n3 = Math.sin(x * 0.09 - z * 0.06 + 1.7) * Math.cos(z * 0.08 + x * 0.05);
    const tall = Math.max(0, Math.min(1, (n1 + 0.4) / 0.9)),
      tuft = n2 * 0.5 + 0.5,
      dry = Math.max(0, n3 - 0.25) * 1.6;
    if (Math.random() > 0.25 + 0.6 * tall) continue;
    const h = (0.1 + tall * 0.22 + tuft * 0.07 + Math.pow(Math.random(), 2) * 0.12) * (0.45 + 0.55 * v);
    P.push(x, z, Math.random() * TAU, h);
    V.push(0.022 + Math.random() * 0.022 + tall * 0.008, (Math.random() - 0.5) * 0.55, Math.random(), Math.random());
    let k = Math.floor(Math.pow(Math.random(), 1.3) * 5 + tall * 1.2 + dry * 3);
    k = Math.max(0, Math.min(pal.length - 1, k));
    if (Math.random() < 0.04 + dry * 0.15) k = pal.length - 1 - Math.floor(Math.random() * 2);
    tmp.copy(pal[k]);
    if (lilac) tmp.lerp(base, 0.75);
    else tmp.lerp(base, 0.18);
    tmp.offsetHSL((Math.random() - 0.5) * 0.02, (Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.05);
    Cc.push(tmp.r, tmp.g, tmp.b);
  }
  const n = P.length / 4;
  if (!n) return;
  const g = new T.InstancedBufferGeometry();
  g.index = GR.geo.index;
  g.setAttribute('position', GR.geo.attributes.position);
  g.setAttribute('aP', new T.InstancedBufferAttribute(new Float32Array(P), 4));
  g.setAttribute('aV', new T.InstancedBufferAttribute(new Float32Array(V), 4));
  g.setAttribute('aC', new T.InstancedBufferAttribute(new Float32Array(Cc), 3));
  g.instanceCount = n;
  ch.n = n;
  g.boundingSphere = new T.Sphere(new T.Vector3(ch.cx, 0.4, ch.cz), C * 0.75 + 1.5);
  g.boundingBox = new T.Box3(new T.Vector3(ch.x0 - 1, 0, ch.z0 - 1), new T.Vector3(ch.x0 + C + 1, 1.2, ch.z0 + C + 1));
  const m = new T.Mesh(g, GR.mat);
  m.frustumCulled = true;
  m.castShadow = false;
  m.receiveShadow = true;
  m.matrixAutoUpdate = false;
  m.updateMatrix();
  scene.add(m);
  ch.m = m;
  grassLod(ch);
}

/* full thickness close by, thinning to about a fifth at the far edge */
function grassLod(ch) {
  if (!ch.m || !camera) return;
  const cp = camera.position,
    d = Math.max(0, Math.hypot(ch.cx - cp.x, ch.cz - cp.z) - 5.7),
    f = d < 10 ? 1 : Math.max(0.2, 1 - ((d - 10) / (GR.far - 10)) * 0.8);
  ch.m.geometry.instanceCount = Math.max(1, Math.round(ch.n * f));
}

export function updGrass(dt) {
  if (!GR.chunks.length || !camera) return;
  const U = GR.mat.uniforms;
  GR.t += dt;
  U.uT.value = GR.t;
  if (PL) U.uPl.value.set(PL.x, PL.y - (PL.vk ? 9 : 0), PL.z);
  const cp = camera.position;
  U.uCam.value.copy(cp);
  if (sunL) {
    U.uSunDir.value.copy(sunL.position).sub(sunL.target.position).normalize();
    U.uSunCol.value.copy(sunL.color).multiplyScalar(sunL.intensity);
  }
  if (hemiL && ambL) {
    U.uSky.value.copy(hemiL.color).multiplyScalar(hemiL.intensity).add(tmpCol(ambL));
    U.uGnd.value.copy(hemiL.groundColor).multiplyScalar(hemiL.intensity).add(tmpCol(ambL));
  }
  U.uWind.value = S.settings.mode === 'calm' ? 0.15 : 0.35;
  if ((GR.tick -= dt) > 0) return;
  GR.tick = 0.25;
  const lim = GR.far + 7;
  const todo2 = [];
  GR.chunks.forEach(ch => {
    const d = Math.hypot(ch.cx - cp.x, ch.cz - cp.z);
    if (ch.m) {
      ch.m.visible = d < lim;
      if (ch.m.visible) grassLod(ch);
    } else if (!ch.built && d < lim + 10) todo2.push([d, ch]);
  });
  todo2
    .sort((a, b) => a[0] - b[0])
    .slice(0, 3)
    .forEach(x => grassChunk(x[1]));
  if (W.blobs && PL) {
    const nb = W.blobs
      .map(b => [b, Math.hypot(b[0] - PL.x, b[1] - PL.z)])
      .filter(x => x[1] < GR.far)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 12);
    GR.bl.forEach((v, i) => {
      const b = nb[i];
      if (b) v.set(b[0][0], b[0][1], b[0][2] * 0.9);
      else v.set(0, 0, 0);
    });
  }
}
