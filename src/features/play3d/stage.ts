/* The stage of the small 3D games: a round table in a meadow. The camera steps back until everything on the table
   fits between the card at the top and the buttons at the bottom of the screen. */
import type * as Three from 'three';
import { calmOpen } from '../../app/calm/state.js';
import { calmMotion } from '../../app/core/theme.js';
import { x3Pal } from '../../app/world3d/palette.js';
import { drawn, fitText, type T3 } from '../meadow/canvas';
import { sky, type SkyWorld } from '../meadow/sky';
import { plant } from '../meadow/trees';

interface Colours extends Record<string, unknown> {
  dark: 0 | 1;
  ground: string;
  ground2: string;
  plat: number;
  plat2: number;
  rim: number;
  hill: number;
  hill2: number;
  trees: string[];
  tree2: number;
  trunk: string;
  flowers: string[];
}
/** Something on the table. It glides to `at` and grows to `size`. */
export interface Item {
  id: string;
  g: Three.Object3D;
  at: Three.Vector3;
  size: number;
  /** how far it floats up and down */
  bob: number;
  /** seconds left of shaking its head */
  no: number;
  gone: boolean;
}
export interface Shot {
  /** what has to fit: from side to side, from the table to the top, from front to back */
  w: number;
  h: number;
  d: number;
  /** how much the camera looks down, in degrees */
  look?: number;
}
const FOV = 38;

export class Stage {
  readonly scene: Three.Scene;
  readonly dark: boolean;
  readonly items: Item[] = [];
  tap: ((id: string) => void) | null = null;
  /** no confetti when the answer had to be shown */
  quiet = false;
  /** upright screens show more than three things in two rows */
  tall = false;
  private readonly camera: Three.PerspectiveCamera;
  private readonly renderer: Three.WebGLRenderer;
  private readonly table: Three.Group;
  private readonly round: Three.Group;
  private readonly mark: Three.Mesh;
  private readonly every: ((dt: number, t: number) => void)[] = [];
  private live: ((dt: number, t: number) => void)[] = [];
  private readonly bits: { m: Three.Mesh; v: Three.Vector3; life: number }[] = [];
  private shot: Shot = { w: 6, h: 2, d: 2 };
  private top = 100;
  private bottom = 100;
  private raf = 0;
  private dead = false;
  private readonly seen: ResizeObserver;

  constructor(
    private readonly box: HTMLElement,
    readonly T: T3,
  ) {
    const p = x3Pal() as Colours;
    this.dark = !!p.dark;
    const renderer = (this.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }));
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const cv = renderer.domElement;
    cv.className = 'p3-canvas';
    cv.setAttribute('aria-hidden', 'true');
    box.append(cv);

    const scene = (this.scene = new T.Scene());
    this.camera = new T.PerspectiveCamera(FOV, 1, 0.1, 190);
    scene.fog = new T.Fog(0xffffff, 30, 120);
    const light = (c: number, k: number): number => (this.dark ? c * k : c);
    scene.add(new T.AmbientLight(0xffffff, light(0.3, 1.5)));
    scene.add(new T.HemisphereLight(this.dark ? 0x9a8ae8 : 0xe4f3ff, this.dark ? 0x3a6a60 : 0xb9d7a2, 0.4));
    const sun = new T.DirectionalLight(this.dark ? 0xd3d6ff : 0xfff0d6, 0.58);
    sun.position.set(6, 15, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);
    const back = new T.DirectionalLight(this.dark ? 0xff8fd0 : 0xffe0d2, 0.2);
    back.position.set(-14, 8, -6);
    scene.add(back);
    this.meadow(p);

    this.table = new T.Group();
    this.round = new T.Group();
    scene.add(this.table, this.round);
    const slab = (r1: number, r2: number, h: number, y: number, c: number): void => {
      const m = new T.Mesh(
        new T.CylinderGeometry(r1, r2, h, 64),
        new T.MeshStandardMaterial({ color: new T.Color(c).multiplyScalar(0.9), roughness: 0.85 }),
      );
      m.position.y = y;
      m.receiveShadow = true;
      this.table.add(m);
    };
    slab(1, 1.02, 0.3, -0.15, p.plat);
    slab(1.07, 1.11, 0.26, -0.4, p.plat2);

    this.mark = new T.Mesh(new T.TorusGeometry(1, 0.07, 10, 48), new T.MeshBasicMaterial({ color: this.dark ? 0xffe27a : 0x1a9152 }));
    this.mark.rotation.x = Math.PI / 2;
    this.mark.visible = false;
    scene.add(this.mark);
    const bit = new T.SphereGeometry(0.09, 8, 6);
    for (let i = 0; i < 36; i++) {
      const m = new T.Mesh(bit, new T.MeshBasicMaterial({ color: 0xffffff }));
      m.visible = false;
      scene.add(m);
      this.bits.push({ m, v: new T.Vector3(), life: 0 });
    }

    this.touch(cv);
    this.seen = new ResizeObserver(() => this.fit());
    this.seen.observe(box);
    this.fit();
    this.loop();
  }

  /** How much of the screen the card and the buttons take. */
  room(top: number, bottom: number): void {
    if (Math.abs(top - this.top) < 2 && Math.abs(bottom - this.bottom) < 2) return;
    this.top = top;
    this.bottom = bottom;
    this.fit();
  }
  /** What has to be seen in this round. */
  see(shot: Shot): void {
    this.shot = shot;
    const r = Math.max(3.1, Math.hypot(shot.w / 2, shot.d / 2) + 0.55);
    this.table.scale.set(r, 1, r);
    this.fit();
  }
  put(g: Three.Object3D, x: number, y: number, z: number, id = '', bob = 0): Item {
    g.position.set(x, y, z);
    const it: Item = { id, g, at: g.position.clone(), size: g.scale.x, bob, no: 0, gone: false };
    g.traverse(o => {
      const m = o as Three.Mesh;
      if (m.isMesh && !m.userData.flat) m.castShadow = m.receiveShadow = true;
    });
    this.round.add(g);
    this.items.push(it);
    return it;
  }
  item(id: string): Item | undefined {
    return this.items.find(x => x.id === id);
  }
  each(f: (dt: number, t: number) => void): void {
    this.live.push(f);
  }
  /** A ring round one thing, for children who choose with keys or a switch. */
  point(id: string | null): void {
    const it = id === null ? undefined : this.item(id);
    this.mark.visible = !!it;
    if (it) this.mark.position.set(it.at.x, 0.09, it.at.z);
  }
  burst(at: Three.Vector3, colour: string, n = 20): void {
    if (this.quiet || calmMotion()) return;
    let k = 0;
    for (const b of this.bits) {
      if (b.life > 0) continue;
      b.m.visible = true;
      b.m.position.copy(at);
      (b.m.material as Three.MeshBasicMaterial).color.set(colour);
      const a = Math.random() * 6.283,
        s = 0.8 + Math.random() * 1.9;
      b.v.set(Math.cos(a) * s, 2.2 + Math.random() * 2.4, Math.sin(a) * s);
      b.life = 0.9;
      if (++k >= n) break;
    }
  }
  /** Take everything off the table. */
  clear(): void {
    this.tap = null;
    this.live = [];
    this.items.length = 0;
    this.point(null);
    for (const g of [...this.round.children]) {
      this.round.remove(g);
      free(g);
    }
  }
  dispose(): void {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.seen.disconnect();
    free(this.scene);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  private meadow(p: Colours): void {
    const { T, scene } = this,
      ground = new T.Mesh(
        new T.CircleGeometry(110, 48),
        new T.MeshLambertMaterial({
          map: drawn(T, 512, 512, (c, W) => {
            c.fillStyle = p.ground;
            c.fillRect(0, 0, W, W);
            for (let i = 0; i < 16; i++) {
              const r = 30 + ((i * 0.618) % 1) * 46,
                x = ((i * 0.733) % 1) * W,
                y = ((i * 0.377) % 1) * W,
                g = c.createRadialGradient(x, y, 0, x, y, r);
              g.addColorStop(0, p.ground2);
              g.addColorStop(1, p.ground2 + '00');
              c.fillStyle = g;
              c.fillRect(x - r, y - r, r * 2, r * 2);
            }
          }),
        }),
      );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.55;
    ground.receiveShadow = true;
    scene.add(ground);
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (1.02 + (i / 8) * 0.96),
        m = new T.Mesh(new T.SphereGeometry(1, 28, 18), new T.MeshLambertMaterial({ color: i % 2 ? p.hill : p.hill2 }));
      m.scale.set(11 + (i % 3) * 3, 4.6 + ((i * 0.618) % 1) * 4.4, 9);
      m.position.set(Math.cos(a) * 46, -1, Math.sin(a) * 40 - 4);
      scene.add(m);
    }
    const at: [number, number][] = [];
    for (let i = 0; i < 40 && at.length < 13; i++) {
      const x = -24 + ((i * 0.618 * 48) % 48),
        z = -11 - ((i * 0.414 * 17) % 17);
      if (at.every(q => Math.hypot(q[0] - x, q[1] - z) > 4)) at.push([x, z]);
    }
    const w = { T, scene, camera: this.camera, p };
    plant(w, at, -0.55);
    sky(w as unknown as SkyWorld, 150, f => this.every.push(f));
  }

  private fit(): void {
    const w = this.box.clientWidth || 1,
      h = this.box.clientHeight || 1,
      free = Math.max(h * 0.28, h - this.top - this.bottom - 12);
    this.tall = w / free < 1.02;
    const { shot, camera } = this,
      a = ((shot.look ?? 22) * Math.PI) / 180,
      half = Math.tan((FOV * Math.PI) / 360),
      up = shot.h * Math.cos(a) + shot.d * Math.sin(a) + 0.35,
      far = Math.max(up / ((2 * half * free) / h), (shot.w + 0.5) / (2 * half * (w / h))) + (shot.d / 2) * Math.cos(a);
    this.renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, shot.h / 2 + Math.sin(a) * far, Math.cos(a) * far);
    camera.lookAt(0, shot.h / 2, 0);
    camera.setViewOffset(w, h, 0, Math.round((this.bottom - this.top) / 2), w, h);
  }

  private touch(cv: HTMLCanvasElement): void {
    const { T } = this,
      ray = new T.Raycaster(),
      v = new T.Vector2();
    let from: [number, number] | null = null;
    cv.addEventListener('pointerdown', e => (from = [e.clientX, e.clientY]));
    cv.addEventListener('pointercancel', () => (from = null));
    cv.addEventListener('pointerup', e => {
      if (!from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 24) return;
      from = null;
      const r = cv.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      v.set((x / r.width) * 2 - 1, 1 - (y / r.height) * 2);
      ray.setFromCamera(v, this.camera);
      const hit = ray.intersectObjects(
        this.items.filter(i => i.id && !i.gone).map(i => i.g),
        true,
      )[0];
      let id = '';
      for (let o: Three.Object3D | null = hit?.object ?? null; o && !id; o = o.parent) id = this.items.find(i => i.g === o)?.id ?? '';
      // a finger is wide: the nearest thing counts too
      if (!id) {
        let near = 58;
        for (const i of this.items) {
          if (!i.id || i.gone) continue;
          const q = i.g.position
              .clone()
              .setY(i.g.position.y + 0.6 * i.size)
              .project(this.camera),
            d = Math.hypot(((q.x + 1) / 2) * r.width - x, ((1 - q.y) / 2) * r.height - y);
          if (d < near) {
            near = d;
            id = i.id;
          }
        }
      }
      if (id) this.tap?.(id);
    });
  }

  private loop(): void {
    const clock = new this.T.Clock();
    let t = 0;
    const step = (): void => {
      if (this.dead) return;
      this.raf = requestAnimationFrame(step);
      if (document.hidden || calmOpen) return;
      const dt = Math.min(clock.getDelta(), 0.05),
        still = calmMotion() as boolean,
        k = still ? 1 : 1 - Math.pow(0.0006, dt);
      t += dt;
      this.items.forEach((i, n) => {
        const { g, at } = i;
        g.position.x += (at.x - g.position.x) * k;
        g.position.z += (at.z - g.position.z) * k;
        g.position.y += (at.y + (still ? 0 : Math.sin(t * 1.3 + n * 1.7) * i.bob) - g.position.y) * k;
        g.scale.setScalar(g.scale.x + (i.size - g.scale.x) * k);
        if (i.no > 0) {
          i.no -= dt;
          g.rotation.z = i.no > 0 ? Math.sin(i.no * 26) * 0.13 : 0;
        }
        if (i.gone && g.scale.x < 0.03) g.visible = false;
      });
      for (const b of this.bits) {
        if (b.life <= 0) continue;
        b.life -= dt;
        b.v.y -= 8 * dt;
        b.m.position.addScaledVector(b.v, dt);
        b.m.scale.setScalar(Math.max(0.01, b.life / 0.9));
        if (b.life <= 0) b.m.visible = false;
      }
      this.live.forEach(f => f(dt, t));
      this.every.forEach(f => f(dt, t));
      this.renderer.render(this.scene, this.camera);
    };
    step();
  }
}

/** A word on a small board that always looks at the child. */
export function board(T: T3, text: string, strong = false, width = 1.9): Three.Group {
  const map = drawn(T, 384, 128, (c, W, H) => {
      c.fillStyle = strong ? '#ffd95a' : '#ffffff';
      c.beginPath();
      c.roundRect(6, 12, W - 12, H - 24, (H - 24) / 2);
      c.fill();
      c.fillStyle = '#1f2b22';
      fitText(c, text, W / 2, H / 2, W - 64, 62);
    }),
    s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false }));
  s.scale.set(width, width / 3, 1);
  s.renderOrder = 9;
  const g = new T.Group();
  g.add(s);
  return g;
}

/** A number in a round badge. */
export function badge(T: T3, text: string, size = 0.72): Three.Group {
  const map = drawn(T, 128, 128, (c, W, H) => {
      c.fillStyle = '#ffd95a';
      c.beginPath();
      c.arc(W / 2, H / 2, W / 2 - 4, 0, 7);
      c.fill();
      c.fillStyle = '#1f2b22';
      fitText(c, text, W / 2, H / 2, W * 0.78, 92, 700);
    }),
    s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false })),
    g = new T.Group();
  s.scale.set(size, size, 1);
  s.renderOrder = 9;
  g.add(s);
  return g;
}

function free(root: Three.Object3D): void {
  root.traverse(o => {
    const m = o as Three.Mesh;
    m.geometry?.dispose();
    for (const x of m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : []) {
      (x as Three.MeshBasicMaterial).map?.dispose();
      x.dispose();
    }
  });
}

/** Places for n things: one row, or two when the screen is upright. */
export function rows(n: number, tall: boolean, gap: number, deep = gap): { at: [x: number, z: number][]; w: number; d: number } {
  const lines = (tall && n > 3) || n > 6 ? 2 : 1,
    per = Math.ceil(n / lines),
    at = Array.from({ length: n }, (_, k): [number, number] => {
      const row = Math.floor(k / per),
        here = row === lines - 1 ? n - row * per : per;
      return [((k % per) - (here - 1) / 2) * gap, (row - (lines - 1) / 2) * deep];
    });
  return { at, w: per * gap, d: (lines - 1) * deep + 1 };
}
