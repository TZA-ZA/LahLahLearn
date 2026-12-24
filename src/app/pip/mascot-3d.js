import { pipTalk } from './config.js';
import { sfxPop } from '../sound/effects.js';
import { pipMesh } from '../world3d/characters.js';
import { loadThree } from '../world3d/loader.js';

/* ---- 3D Pip mascot (falls back silently to the flat SVG if three.js can't load). Talking-Tom style: it doesn't track the pointer, but a tap makes it hop and squish, like poking a little pet ---- */
export function mountPipMascot(el, { onPoke } = {}) {
  if (!el) return () => {};
  let dead = false,
    raf = 0,
    renderer = null,
    poke = 0;
  const tap = () => {
    poke = 1;
    try {
      sfxPop && sfxPop();
    } catch (e) {}
    el.dispatchEvent(new CustomEvent('pip-hop'));
    onPoke && onPoke();
  };
  el.addEventListener('pointerdown', tap);
  el.style.cursor = 'pointer';
  el.style.touchAction = 'manipulation';
  loadThree()
    .then(T => {
      if (dead || !el || !el.isConnected) return;
      const w = el.clientWidth || 140,
        h = el.clientHeight || 140;
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
      renderer.setSize(w, h);
      renderer.domElement.style.cssText = 'width:100%;height:100%;display:block';
      el.innerHTML = '';
      el.appendChild(renderer.domElement);
      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(30, w / h, 0.1, 20);
      camera.position.set(0, 1.25, 5.6);
      camera.lookAt(0, 1.08, 0);
      scene.add(new T.HemisphereLight(0xffffff, 0x5fae72, 1.05));
      const sun = new T.DirectionalLight(0xffeccb, 0.85);
      sun.position.set(2, 4, 3);
      scene.add(sun);
      const mesh = pipMesh(T);
      mesh.scale.setScalar(1.18);
      scene.add(mesh);
      const disk = new T.Mesh(
        new T.CircleGeometry(1.05, 32),
        new T.MeshBasicMaterial({ color: 0x2f6a4a, transparent: true, opacity: 0.13 }),
      );
      disk.rotation.x = -Math.PI / 2;
      disk.position.y = -0.03;
      scene.add(disk);
      const ro = new ResizeObserver(() => {
        if (dead || !el.isConnected) return;
        const w2 = el.clientWidth || w,
          h2 = el.clientHeight || h;
        renderer.setSize(w2, h2);
        camera.aspect = w2 / h2;
        camera.updateProjectionMatrix();
      });
      try {
        ro.observe(el);
      } catch (e) {}
      const body = mesh.userData.body;
      const loop = now => {
        if (dead || !el.isConnected) {
          try {
            ro.disconnect();
          } catch (e) {}
          return;
        }
        const talk = pipTalk > 0;
        if (poke > 0) poke = Math.max(0, poke - 0.045);
        const pk = Math.sin(poke * Math.PI);
        mesh.rotation.y = Math.sin(now / 1500) * 0.2 + pk * 0.5;
        mesh.position.y = Math.sin(now / 430) * (talk ? 0.055 : 0.02) + pk * 0.22;
        if (body)
          body.scale.set(1 - pk * 0.08, 1.1 + (talk ? Math.sin(now / 85) * 0.05 : Math.sin(now / 1100) * 0.012) + pk * 0.14, 1 - pk * 0.08);
        renderer.render(scene, camera);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    })
    .catch(() => {
      /* offline or WebGL unavailable: keep the flat SVG already in the markup, which still responds to taps via the listener above */
    });
  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    el.removeEventListener('pointerdown', tap);
    try {
      renderer && renderer.dispose();
    } catch (e) {}
  };
}

/* ---- a still 3D Pip: same model as mountPipMascot, but rendered once and left alone - no idle bob, no rotation, no tap reaction. For spots like the "Meet the crew" card where Fox and Cloud are plain static images ---- */
export function mountPipStatic(el) {
  if (!el) return () => {};
  let dead = false,
    renderer = null;
  loadThree()
    .then(T => {
      if (dead || !el || !el.isConnected) return;
      const w = el.clientWidth || 140,
        h = el.clientHeight || 140;
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
      renderer.setSize(w, h);
      renderer.domElement.style.cssText = 'width:100%;height:100%;display:block';
      el.innerHTML = '';
      el.appendChild(renderer.domElement);
      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(30, w / h, 0.1, 20);
      camera.position.set(0, 1.25, 5.6);
      camera.lookAt(0, 1.08, 0);
      scene.add(new T.HemisphereLight(0xffffff, 0x5fae72, 1.05));
      const sun = new T.DirectionalLight(0xffeccb, 0.85);
      sun.position.set(2, 4, 3);
      scene.add(sun);
      const mesh = pipMesh(T);
      mesh.scale.setScalar(1.18);
      scene.add(mesh);
      const disk = new T.Mesh(
        new T.CircleGeometry(1.05, 32),
        new T.MeshBasicMaterial({ color: 0x2f6a4a, transparent: true, opacity: 0.13 }),
      );
      disk.rotation.x = -Math.PI / 2;
      disk.position.y = -0.03;
      scene.add(disk);
      renderer.render(scene, camera);
    })
    .catch(() => {
      /* offline or WebGL unavailable: keep the flat SVG already in the markup */
    });
  return () => {
    dead = true;
    try {
      renderer && renderer.dispose();
    } catch (e) {}
  };
}
