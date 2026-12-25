import { PL } from '../player/player.js';
import { GFX } from '../scene/magic.js';
import { T, W, camera, renderer, scene } from './core.js';

/* ================= post-processing on high graphics: anti-aliased render, soft bloom on bright things, gentle colour grading and a vignette ================= */
export const PP = { on: false, fail: false };

const PP_VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';

function ppInit() {
  if (PP.ready || PP.fail) return;
  try {
    if (!renderer.capabilities.isWebGL2 || !T.WebGLMultisampleRenderTarget) {
      PP.fail = true;
      return;
    }
    const mk = o => {
      const r = new T.WebGLRenderTarget(
        4,
        4,
        Object.assign({ minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }, o || {}),
      );
      r.texture.generateMipmaps = false;
      return r;
    };
    PP.main = new T.WebGLMultisampleRenderTarget(4, 4, { samples: 4 });
    PP.main.texture.encoding = T.sRGBEncoding;
    PP.main.texture.generateMipmaps = false;
    PP.br = mk();
    PP.a = mk();
    PP.b = mk();
    PP.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    PP.sc = new T.Scene();
    PP.q = new T.Mesh(new T.PlaneGeometry(2, 2));
    PP.q.frustumCulled = false;
    PP.sc.add(PP.q);
    PP.bright = new T.ShaderMaterial({
      uniforms: { t: { value: null }, th: { value: 0.93 } },
      vertexShader: PP_VS,
      fragmentShader:
        'uniform sampler2D t;uniform float th;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,1.,l),1.);}',
      depthTest: false,
      depthWrite: false,
    });
    PP.blur = new T.ShaderMaterial({
      uniforms: { t: { value: null }, d: { value: new T.Vector2() } },
      vertexShader: PP_VS,
      fragmentShader:
        'uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}',
      depthTest: false,
      depthWrite: false,
    });
    PP.comp = new T.ShaderMaterial({
      uniforms: {
        t: { value: null },
        bl: { value: null },
        k: { value: 0.15 },
        sat: { value: 1.05 },
        con: { value: 1.05 },
        vig: { value: 0.08 },
        uw: { value: 0 },
      },
      vertexShader: PP_VS,
      fragmentShader:
        'uniform sampler2D t,bl;uniform float k,sat,con,vig,uw;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb+texture2D(bl,vUv).rgb*k;float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);c=(c-.5)*con+.5;c=mix(c,c*vec3(.85,1.,1.08),uw);vec2 q=vUv-.5;c*=1.-vig*smoothstep(.25,.85,dot(q,q)*2.2);gl_FragColor=vec4(clamp(c,0.,1.),1.);}',
      depthTest: false,
      depthWrite: false,
    });
    PP.ready = true;
    ppSize();
  } catch (e) {
    console.warn('post off', e);
    PP.fail = true;
  }
}

export function ppSize() {
  if (!PP.ready) return;
  const v = new T.Vector2();
  renderer.getDrawingBufferSize(v);
  PP.main.setSize(v.x, v.y);
  PP.br.setSize(v.x >> 1, v.y >> 1);
  PP.a.setSize(v.x >> 2, v.y >> 2);
  PP.b.setSize(v.x >> 2, v.y >> 2);
}

function ppPass(mat, target) {
  PP.q.material = mat;
  renderer.setRenderTarget(target);
  renderer.render(PP.sc, PP.cam);
}

export function postRender() {
  PP.on = GFX() === 'high' && !PP.fail && !W._fb;
  if (!PP.on) {
    renderer.render(scene, camera);
    return;
  }
  try {
    ppInit();
    if (!PP.ready) {
      renderer.render(scene, camera);
      return;
    }
    renderer.setRenderTarget(PP.main);
    renderer.render(scene, camera);
    PP.bright.uniforms.t.value = PP.main.texture;
    ppPass(PP.bright, PP.br);
    PP.blur.uniforms.t.value = PP.br.texture;
    PP.blur.uniforms.d.value.set(1 / PP.a.width, 0);
    ppPass(PP.blur, PP.a);
    PP.blur.uniforms.t.value = PP.a.texture;
    PP.blur.uniforms.d.value.set(0, 1 / PP.a.height);
    ppPass(PP.blur, PP.b);
    PP.blur.uniforms.t.value = PP.b.texture;
    PP.blur.uniforms.d.value.set(2 / PP.a.width, 0);
    ppPass(PP.blur, PP.a);
    PP.blur.uniforms.t.value = PP.a.texture;
    PP.blur.uniforms.d.value.set(0, 2 / PP.a.height);
    ppPass(PP.blur, PP.b);
    PP.comp.uniforms.t.value = PP.main.texture;
    PP.comp.uniforms.bl.value = PP.b.texture;
    PP.comp.uniforms.uw.value = PL && PL.mode === 'dive' ? 1 : 0;
    ppPass(PP.comp, null);
  } catch (e) {
    console.warn('post failed', e);
    PP.fail = true;
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }
}
