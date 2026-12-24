import { causticMat } from './caustics.js';
import { T, UT, W, add, basic, camera, lam, scene, setWaterMat, waterMat } from '../three/core.js';
import { WC, Y_W, ZONES } from '../world/zones.js';

/* the sea only needs to know the islands near the camera, however many there are */
const NEAR = 8;

/* ================= water ================= */
const ISL_GLSL = `uniform vec4 uIsl[${NEAR}];
float hIsl(vec2 p,vec4 I){
 float d=length(p-I.xy)-I.z;
 if(d<=0.0)return 0.0;
 if(d<=4.5)return -1.4*pow(d/4.5,1.3);
 float sh=I.w>4.0?16.0:30.0;
 if(d<=4.5+sh){float u=clamp((d-4.5)/sh,0.0,1.0);u=u*u*(3.0-2.0*u);return -1.4-(I.w-1.4)*u;}
 float u2=clamp((d-4.5-sh)/10.0,0.0,1.0);
 return -I.w-(6.0-I.w)*u2;
}
float terr(vec2 p){float h=-6.0;for(int i=0;i<${NEAR};i++){h=max(h,hIsl(p,uIsl[i]));}return h;}
`;

const WATER_VS =
  `uniform float uT;varying vec3 vW;
` +
  ISL_GLSL +
  `
void main(){vec4 w=modelMatrix*vec4(position,1.0);
 float a=sin(w.x*0.11+uT*0.9)*0.5+sin(w.z*0.13+uT*1.1)*0.5+sin((w.x+w.z)*0.07+uT*0.6)*0.6;
 float dp=-0.45-terr(w.xz);w.y+=a*0.08*smoothstep(0.2,2.5,dp);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

const WATER_FS =
  `uniform float uT;uniform float uSparkle;uniform float uLight;uniform float uFogN;uniform float uFogF;
uniform vec3 uShallow;uniform vec3 uDeep;uniform vec3 uFoam;uniform vec3 uSunDir;uniform vec3 uSunCol;uniform vec3 uSky;uniform vec3 uSkyTop;uniform vec3 uFogC;
varying vec3 vW;
` +
  ISL_GLSL +
  `
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 wv(vec2 p,vec2 d,float f,float s,float a){float ph=dot(p,d)*f+uT*s;return d*cos(ph)*a*f*3.0;}
void main(){
 float depth=-0.45-terr(vW.xz);
 vec3 V=normalize(cameraPosition-vW);
 vec2 nn=vec2(0.0);
 nn+=wv(vW.xz,vec2(0.87,0.49),0.11,0.9,0.05);nn+=wv(vW.xz,vec2(-0.42,0.91),0.14,1.1,0.045);nn+=wv(vW.xz,vec2(0.29,-0.96),0.37,1.7,0.022);
 nn+=wv(vW.xz,vec2(-0.83,-0.55),0.61,2.3,0.016);nn+=wv(vW.xz,vec2(0.64,-0.77),1.13,3.1,0.010);nn+=wv(vW.xz,vec2(-0.12,0.99),1.71,3.9,0.007);
 vec3 N=normalize(vec3(nn.x,1.0,nn.y));
 float sh=smoothstep(0.0,4.2,depth);
 vec3 col=mix(uShallow,uDeep,sh);
 float fres=pow(1.0-max(dot(N,V),0.0),3.0);
 vec3 R=reflect(-V,N);col=mix(col,mix(uSky,uSkyTop,clamp(R.y*1.6,0.0,1.0)),fres*0.55);
 vec3 H=normalize(V+normalize(uSunDir));
 float nh=max(dot(N,H),0.0);
 col+=uSunCol*(pow(nh,260.0)*0.9+pow(nh,24.0)*0.06);
 if(uSparkle>0.5){vec2 g=floor(vW.xz*2.2);float r=hash(g+floor(uT*2.5));col+=vec3(step(0.985,r)*pow(nh,18.0)*1.1);}
 float f=(1.0-smoothstep(0.0,0.32+0.08*sin(uT*1.3+vW.x*0.5+vW.z*0.3),depth))*0.85;
 float f2=smoothstep(0.75,0.98,sin(depth*7.0-uT*1.6+sin(vW.x*0.21)*1.3+sin(vW.z*0.17)*1.1)*0.5+0.5)*(1.0-smoothstep(0.1,0.9,depth))*0.32;
 col=mix(col,uFoam,clamp(f+f2,0.0,1.0));
 col*=uLight;
 float alpha=mix(0.62,0.93,sh)+fres*0.05;
 alpha=max(alpha,clamp(f,0.0,1.0));
 if(!gl_FrontFacing){col=mix(uShallow,vec3(0.8,0.97,1.0),0.4)*uLight;alpha=0.5;}
 float fd=length(cameraPosition-vW);
 col=mix(col,uFogC,clamp((fd-uFogN)/(uFogF-uFogN),0.0,1.0));
 #ifdef TONE_MAPPING
 col=toneMapping(col);
 #endif
 gl_FragColor=linearToOutputTexel(vec4(col,alpha));
}`;

export function buildWater() {
  setWaterMat(
    new T.ShaderMaterial({
      uniforms: {
        uT: UT,
        uIsl: { value: ZONES.slice(0, NEAR).map(Z => new T.Vector4(Z.c[0], Z.c[1], Z.r, Z.deep)) },
        uShallow: { value: new T.Color('#5fe3df') },
        uDeep: { value: new T.Color('#1f7fcf') },
        uFoam: { value: new T.Color('#ffffff') },
        uSunDir: { value: new T.Vector3(0.35, 0.55, -0.75).normalize() },
        uSunCol: { value: new T.Color('#fff2c8') },
        uSky: { value: new T.Color('#d2efff') },
        uSkyTop: { value: new T.Color('#6fb6ee') },
        uFogC: { value: new T.Color('#cdebf4') },
        uFogN: { value: 90 },
        uFogF: { value: 320 },
        uSparkle: { value: 0 },
        uLight: { value: 1 },
      },
      vertexShader: WATER_VS,
      fragmentShader: WATER_FS,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  const g = new T.PlaneGeometry(760, 760, 256, 256);
  g.rotateX(-Math.PI / 2);
  W.water = new T.Mesh(g, waterMat);
  W.water.position.set(WC[0], Y_W, WC[1]);
  W.water.renderOrder = -1;
  W.water.frustumCulled = false;
  scene.add(W.water);
  /* a coarse ring of sea out to the horizon (only seen through the haze) */
  const g2 = new T.RingGeometry(350, 2400, 72, 3);
  g2.rotateX(-Math.PI / 2);
  W.water2 = new T.Mesh(g2, waterMat);
  W.water2.renderOrder = -1;
  W.water2.frustumCulled = false;
  scene.add(W.water2);
  const bed = add(new T.PlaneGeometry(800, 800, 80, 80), causticMat(lam('#5b9fae')), WC[0], -6.45, WC[1]);
  bed.rotation.x = -Math.PI / 2;
  bed.receiveShadow = false;
  W.bed = bed;
}

/* the sea surface and the seabed travel with the camera in whole steps, so the waves stay put and the mesh stays fine near you */
let seaFrom = [1e9, 1e9];

function nearIslands(c) {
  if (!waterMat || !waterMat.uniforms || Math.hypot(c.x - seaFrom[0], c.z - seaFrom[1]) < 12) return;
  seaFrom = [c.x, c.z];
  const far = Z => Math.hypot(Z.c[0] - c.x, Z.c[1] - c.z) - Z.r;
  ZONES.slice()
    .sort((a, b) => far(a) - far(b))
    .slice(0, NEAR)
    .forEach((Z, i) => waterMat.uniforms.uIsl.value[i].set(Z.c[0], Z.c[1], Z.r, Z.deep));
}

export function followSea() {
  const c = camera.position;
  nearIslands(c);
  if (W.water) {
    W.water.position.set(Math.round(c.x / 2.5) * 2.5, Y_W, Math.round(c.z / 2.5) * 2.5);
    if (W.water2) W.water2.position.copy(W.water.position);
  }
  if (W.bed) W.bed.position.set(Math.round(c.x / 10) * 10, -6.45, Math.round(c.z / 10) * 10);
}

export function useFallbackMaterials() {
  if (W._fb) return;
  W._fb = 1;
  console.warn('Shader fallback in use');
  if (W.sky) W.sky.material = basic('#9fd8f0', { side: T.BackSide, fog: false, depthWrite: false });
  if (W.water) {
    W.water.material = lam('#3fb6e0', { transparent: true, opacity: 0.86, side: T.DoubleSide, depthWrite: false });
    if (W.water2) W.water2.material = W.water.material;
  }
  W.swayMats.forEach(m => {
    m.onBeforeCompile = () => {};
    m.customProgramCacheKey = () => 'plain';
    m.needsUpdate = true;
  });
}
