import { BUD_IMG } from '../core/buddy.js';
import { calmMotion } from '../core/theme.js';
import { tr } from '../i18n/translate.js';
import { loadThree } from '../world3d/loader.js';

/* ---- Spiral3DSlider (vanilla three.js port) ---- */
const SPIRAL_VS =
  'uniform float uBend;varying vec2 vUv;void main(){vUv=uv;vec3 t=position;float c=1.0-cos(position.x*3.14159265);t.z-=c*uBend;gl_Position=projectionMatrix*modelViewMatrix*vec4(t,1.0);}';

const SPIRAL_FS =
  'uniform sampler2D uTexture;uniform float uImageAspect;uniform float uPlaneAspect;uniform float uBlur;varying vec2 vUv;' +
  'vec2 coverUv(vec2 uv){vec2 s=vec2(1.0);if(uImageAspect>uPlaneAspect){s.x=uPlaneAspect/uImageAspect;}else{s.y=uImageAspect/uPlaneAspect;}return (uv-0.5)*s+0.5;}' +
  'void main(){vec2 uv=coverUv(vUv);vec2 st=vec2(0.0065)*uBlur;vec4 c=texture2D(uTexture,uv)*0.23;' +
  'c+=texture2D(uTexture,uv+vec2(st.x,0.))*0.12;c+=texture2D(uTexture,uv-vec2(st.x,0.))*0.12;c+=texture2D(uTexture,uv+vec2(st.x*2.,0.))*0.06;c+=texture2D(uTexture,uv-vec2(st.x*2.,0.))*0.06;' +
  'c+=texture2D(uTexture,uv+vec2(0.,st.y))*0.12;c+=texture2D(uTexture,uv-vec2(0.,st.y))*0.12;c+=texture2D(uTexture,uv+vec2(0.,st.y*2.))*0.06;c+=texture2D(uTexture,uv-vec2(0.,st.y*2.))*0.06;' +
  'c+=texture2D(uTexture,uv+st)*0.025;c+=texture2D(uTexture,uv-st)*0.025;float l=dot(c.rgb,vec3(0.2126,0.7152,0.0722));c.rgb=mix(vec3(l),c.rgb,1.18);c.rgb=(c.rgb-0.5)*1.08+0.5;float b=1.04-min(uBlur*0.025,0.07);' +
  'vec2 p=(vUv-0.5)*vec2(uPlaneAspect,1.0);vec2 bx=vec2(uPlaneAspect,1.0)*0.5-0.07;float d=length(max(abs(p)-bx,0.0))-0.07;float a=1.0-smoothstep(0.0,0.008,d);' +
  'gl_FragColor=vec4(clamp(c.rgb*b,0.0,1.0),a);if(a<0.01)discard;}';

export function spiralCards() {
  const F = BUD_IMG.fox,
    C = BUD_IMG.cloud;
  return [
    [F.hello, 'Hello, friend', 'Every lesson starts with a smile.', '#2f6f5b', '#9fd3bd'],
    [C.read, 'Picture stories', 'Big pictures, one idea at a time.', '#3d5f9a', '#a9c4f0'],
    [F.teach, 'Step by step', 'Three choices at most.', '#8a4a2a', '#f2c39a'],
    [C.calm, 'Calm Corner', 'Breathe slowly when it feels too much.', '#4b4a8a', '#c8c3f2'],
    [F.cheer, 'Stars, never scores', 'Praise for effort, every time.', '#8a6a12', '#f6dc8a'],
    [C.hello, 'A friend beside you', 'Cloud and Fox learn with you.', '#2c6a7a', '#a6dbe6'],
    [F.read, 'Read together', 'Words, letters and sounds.', '#6a3a5a', '#eab5cf'],
    [C.teach, 'Hand signs', 'Every child can say it their way.', '#3a6a3a', '#b8dcae'],
    [F.calm, 'Quiet sound', 'Soft colours, gentle music.', '#4a5a6a', '#c6d2dc'],
    [C.cheer, 'Small wins', 'Little steps, big smiles.', '#7a4a2a', '#f0c8a4'],
  ];
}

function spiralTex(T, [src, title, sub, c1, c2]) {
  const W = 720,
    H = 480,
    cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const tex = new T.CanvasTexture(cv);
  tex.minFilter = T.LinearFilter;
  tex.magFilter = T.LinearFilter;
  const x = cv.getContext('2d');
  const draw = img => {
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    const r = x.createRadialGradient(W * 0.72, H * 0.42, 10, W * 0.72, H * 0.42, H * 0.7);
    r.addColorStop(0, 'rgba(255,255,255,.55)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = r;
    x.fillRect(0, 0, W, H);
    if (img) {
      const h = H * 0.74,
        w = h * (img.width / img.height || 1);
      x.drawImage(img, W - w - 14, H - h - 10, w, h);
    }
    x.fillStyle = 'rgba(255,255,255,.92)';
    x.font = '700 15px Lexend, system-ui, sans-serif';
    x.fillText('LAHLAHLEARN', 40, 56);
    x.fillStyle = '#ffffff';
    x.font = '700 46px Fredoka, Lexend, system-ui, sans-serif';
    const words = tr(title).split(' ');
    let line = '',
      y = H - 150;
    const lines = [];
    words.forEach(w => {
      const t = line ? line + ' ' + w : w;
      if (x.measureText(t).width > W * 0.44 && line) {
        lines.push(line);
        line = w;
      } else line = t;
    });
    lines.push(line);
    y = H - 70 - lines.length * 50 - 34;
    x.shadowColor = 'rgba(0,0,0,.18)';
    x.shadowBlur = 12;
    lines.forEach((l, i) => x.fillText(l, 40, y + i * 50));
    x.shadowBlur = 0;
    x.fillStyle = 'rgba(255,255,255,.88)';
    x.font = '500 20px Lexend, system-ui, sans-serif';
    x.fillText(tr(sub).slice(0, 40), 40, H - 58);
    tex.needsUpdate = true;
  };
  draw(null);
  if (location.protocol !== 'file:') {
    const im = new Image();
    im.onload = () => {
      (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => draw(im));
    };
    im.src = src;
  } /* a file:// page can't put local pictures into a WebGL texture (browser security), so cards show without the picture when opened straight from disk; on the real website they appear */
  return tex;
}

export function spiral3D(stage, o = {}) {
  if (!stage) return () => {};
  const {
    radius = 235,
    verticalGap = 64,
    cardWidth = 255,
    cardAspectRatio = 3 / 2,
    autoRotate = true,
    autoSpeed = 0.13,
    scrollSensitivity = 0.0024,
    smoothing = 0.065,
    blurStrength = 1.65,
    bend = 0.17,
    fov = 44,
  } = o;
  let dead = false,
    raf = 0,
    ren = null,
    vis = false,
    io = null,
    last = performance.now(),
    lastInt = 0,
    lastWheel = 0,
    prevY = scrollY,
    target = 0,
    prog = 0;
  const offs = [];
  const stop = () => {
    dead = true;
    cancelAnimationFrame(raf);
    offs.forEach(f => {
      try {
        f();
      } catch (e) {}
    });
    try {
      if (ren) {
        ren.scene.traverse(q => {
          if (q.geometry) q.geometry.dispose();
          if (q.material) {
            if (q.material.uniforms && q.material.uniforms.uTexture) q.material.uniforms.uTexture.value.dispose();
            q.material.dispose();
          }
        });
        ren.r.dispose();
        ren.r.forceContextLoss && ren.r.forceContextLoss();
        ren.r.domElement.remove();
      }
    } catch (e) {}
  };
  try {
    const t = document.createElement('canvas');
    if (!(t.getContext('webgl') || t.getContext('experimental-webgl'))) {
      stage.classList.add('nogl');
      return stop;
    }
  } catch (e) {
    return stop;
  }
  loadThree()
    .then(T => {
      if (dead) return;
      try {
        build(T);
      } catch (e) {
        console.warn(e);
        stage.classList.add('nogl');
      }
    })
    .catch(() => stage.classList.add('nogl'));
  function build(T) {
    const W = () => stage.clientWidth || 800,
      H = () => stage.clientHeight || 640;
    const r = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    r.setSize(W(), H(), false);
    r.setClearColor(0x000000, 0);
    r.domElement.className = 'sp3-cv';
    stage.appendChild(r.domElement);
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(fov, W() / H(), 0.1, 100);
    cam.position.set(0, 0, 10);
    ren = { r, scene };
    const base = spiralCards(),
      count = Math.max(base.length, 16),
      items = Array.from({ length: count }, (_, i) => base[i % base.length]);
    const texCache = new Map(),
      geo = new T.PlaneGeometry(1, 1, 48, 2),
      meshes = items.map(it => {
        let tx = texCache.get(it);
        if (!tx) {
          tx = spiralTex(T, it);
          texCache.set(it, tx);
        }
        const m = new T.Mesh(
          geo,
          new T.ShaderMaterial({
            uniforms: {
              uTexture: { value: tx },
              uImageAspect: { value: 1.5 },
              uPlaneAspect: { value: cardAspectRatio },
              uBlur: { value: 0 },
              uBend: { value: 0 },
            },
            vertexShader: SPIRAL_VS,
            fragmentShader: SPIRAL_FS,
            side: T.DoubleSide,
            transparent: true,
            depthTest: true,
            depthWrite: true,
          }),
        );
        m.frustumCulled = false;
        scene.add(m);
        return m;
      });
    const rs = () => {
      r.setSize(W(), H(), false);
      cam.aspect = W() / H();
      cam.updateProjectionMatrix();
    };
    addEventListener('resize', rs);
    offs.push(() => removeEventListener('resize', rs));
    try {
      io = new IntersectionObserver(
        es => {
          vis = !!(es[0] && es[0].isIntersecting);
          if (vis && !raf) raf = requestAnimationFrame(loop);
        },
        { threshold: 0.08 },
      );
      io.observe(stage);
      offs.push(() => io.disconnect());
    } catch (e) {
      vis = true;
    }
    const onScroll = () => {
      const y = scrollY,
        d = y - prevY;
      prevY = y;
      if (vis && performance.now() - lastWheel > 80) {
        lastInt = performance.now();
        target += Math.sign(d) * Math.min(Math.abs(d), 160) * scrollSensitivity;
      }
    };
    const onWheel = e => {
      lastWheel = lastInt = performance.now();
      target += Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 160) * scrollSensitivity;
    };
    addEventListener('scroll', onScroll, { passive: true });
    stage.addEventListener('wheel', onWheel, { passive: true });
    offs.push(() => {
      removeEventListener('scroll', onScroll);
      stage.removeEventListener('wheel', onWheel);
    });
    let dn = null;
    const pd = e => {
        dn = { x: e.clientX, t: target };
        lastInt = performance.now();
      },
      pm = e => {
        if (!dn) return;
        target = dn.t - (e.clientX - dn.x) * 0.006;
        lastInt = performance.now();
      },
      pu = () => {
        dn = null;
      };
    stage.addEventListener('pointerdown', pd);
    stage.addEventListener('pointermove', pm);
    addEventListener('pointerup', pu);
    offs.push(() => {
      stage.removeEventListener('pointerdown', pd);
      stage.removeEventListener('pointermove', pm);
      removeEventListener('pointerup', pu);
    });
    const wrap = (v, l) => {
      const w = ((v % l) + l) % l;
      return w > l / 2 ? w - l : w;
    };
    function loop(now) {
      raf = 0;
      if (dead) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!vis) return;
      raf = requestAnimationFrame(loop);
      const red = calmMotion();
      if (autoRotate && !red && performance.now() - lastInt > 450) target += autoSpeed * dt;
      const ease = red ? 1 : 1 - Math.pow(1 - smoothing, Math.min(dt * 60, 3));
      prog += (target - prog) * ease;
      const vh = 2 * Math.tan((fov * Math.PI) / 360) * 10,
        vw = vh * cam.aspect,
        factor = Math.max(H() / vh, 1);
      const pw = Math.min(cardWidth / factor, vw * 0.225),
        ph = pw / cardAspectRatio,
        sr = Math.min(radius / factor, vw * 0.245),
        gap = Math.min(verticalGap / factor, vh * 0.082);
      meshes.forEach((m, i) => {
        const pos = wrap(i - prog, count),
          a = pos * 0.78,
          depth = (Math.cos(a) + 1) / 2,
          dist = Math.min(Math.abs(pos) / (count * 0.43), 1),
          sc = 0.74 + depth * 0.26;
        m.position.set(Math.sin(a) * sr, -pos * gap, Math.cos(a) * 2.55);
        m.rotation.set(0, Math.sin(a) * -1.12, 0);
        m.scale.set(pw * sc, ph * sc, 1);
        const u = m.material.uniforms;
        u.uBlur.value = Math.pow(dist, 1.28) * blurStrength;
        u.uBend.value = pw * bend;
        u.uPlaneAspect.value = cardAspectRatio;
      });
      r.render(scene, cam);
    }
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  return stop;
}
