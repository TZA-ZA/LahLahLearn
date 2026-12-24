import { TAU, rand } from '../core/helpers.js';
import { T, UT, W, canvasTex, scene, setSkyMat, skyMat, sprite } from '../three/core.js';
import { WC, WEXT, WSC } from '../world/zones.js';

/* ================= sky ================= */
const SKY_FS = `uniform vec3 uTop;uniform vec3 uHor;uniform vec3 uBot;uniform vec3 uSunDir;uniform vec3 uSunCol;uniform float uNight;uniform float uT;
varying vec3 vDir;
void main(){
 vec3 d=normalize(vDir);float h=d.y;
 vec3 col=h>0.0?mix(uHor,uTop,pow(clamp(h,0.0,1.0),0.55)):mix(uHor,uBot,pow(clamp(-h*3.0,0.0,1.0),0.6));
 float s=max(dot(d,normalize(uSunDir)),0.0);
 col+=uSunCol*(pow(s,900.0)*2.5*(1.0-uNight)+pow(s,14.0)*0.32+pow(s,3.0)*0.10);
 if(uNight>0.01&&h>0.0){vec3 p=floor(d*170.0);float n=fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);
  float st=step(0.9962,n)*(0.65+0.35*sin(uT*2.0+n*60.0));col+=vec3(st)*uNight*smoothstep(0.0,0.2,h);}
 gl_FragColor=linearToOutputTexel(vec4(col,1.0));
}`;

export function buildSky() {
  setSkyMat(
    new T.ShaderMaterial({
      uniforms: {
        uTop: { value: new T.Color('#4aa3e8') },
        uHor: { value: new T.Color('#d6f1fb') },
        uBot: { value: new T.Color('#a8dcef') },
        uSunDir: { value: new T.Vector3(0.35, 0.55, -0.75).normalize() },
        uSunCol: { value: new T.Color('#fff2c8') },
        uNight: { value: 0 },
        uT: UT,
      },
      vertexShader:
        'varying vec3 vDir;\nvoid main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: SKY_FS,
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  W.sky = new T.Mesh(new T.SphereGeometry(300, 96, 60), skyMat);
  W.sky.renderOrder = -10;
  W.sky.frustumCulled = false;
  scene.add(W.sky);
  const cl = [1, 2, 3].map(seed =>
    canvasTex(256, 128, x => {
      let s = seed * 77;
      const r = () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
      };
      for (let i = 0; i < 10; i++) {
        const cx = 36 + r() * 184,
          cy = 74 + r() * 18 - Math.abs(cx - 128) * 0.12,
          rad = 22 + r() * 28;
        const g = x.createRadialGradient(cx, cy - rad * 0.2, rad * 0.1, cx, cy, rad);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.65, 'rgba(250,252,255,.95)');
        g.addColorStop(1, 'rgba(235,242,252,0)');
        x.fillStyle = g;
        x.beginPath();
        x.arc(cx, cy, rad, 0, TAU);
        x.fill();
      }
    }),
  );
  W.clouds = [];
  for (let i = 0; i < 48; i++) {
    const sp = new T.Sprite(new T.SpriteMaterial({ map: cl[i % 3], transparent: true, depthWrite: false, fog: false, opacity: 0.95 }));
    const s = rand(40, 80);
    sp.scale.set(s, s / 2, 1);
    const a = rand(0, TAU),
      r = rand(120, 330) * WSC;
    sp.position.set(
      WC[0] + Math.cos(a) * r * 0.7,
      rand(40, 85),
      WC[1] + ((Math.sin(a) * r) / (330 * WSC)) * ((WEXT.z1 - WEXT.z0) / 2 + 190),
    );
    sp.renderOrder = -5;
    scene.add(sp);
    W.clouds.push({ sp, x0: sp.position.x, ph: rand(0, TAU) });
  }
  W.anims.push((dt, t) => {
    W.clouds.forEach(c => {
      c.sp.position.x = c.x0 + Math.sin(t * 0.015 + c.ph) * 20;
    });
  });
  W.moon = sprite(
    canvasTex(128, 128, x => {
      const g = x.createRadialGradient(64, 64, 20, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,250,220,1)');
      g.addColorStop(0.42, 'rgba(255,246,210,1)');
      g.addColorStop(0.5, 'rgba(220,230,255,.35)');
      g.addColorStop(1, 'rgba(200,210,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
    }),
    60,
    { fog: false },
  );
  W.moon.renderOrder = -6;
  W.moon.visible = false;
  scene.add(W.moon);
}
