/* The little 3D stage in the wardrobe: one buddy to dress, and small pictures of every item. */
import type * as Three from 'three';
import { buddy3D, pipMesh } from '../../shared/buddies.js';
import { dress, type Item, type Kind, type Slot, type Wear } from '../../shared/outfits';
import { REDUCED } from '../kit/app';

type THREE = typeof Three;
interface Parts {
  torso: Three.Object3D;
  head: Three.Object3D;
  extras: Three.Object3D[];
  ears: Three.Object3D[];
  body: Three.Object3D;
  fx?: (t: number, moving: boolean, calm: boolean) => void;
}

export function makeBuddy(T: THREE, kind: Kind): { root: Three.Group; parts: Parts } {
  if (kind === 'pip') {
    const root = pipMesh(T) as Three.Group;
    return { root, parts: root.userData as Parts };
  }
  const b = buddy3D(T, kind, false) as unknown as Parts & { root: Three.Group };
  return { root: b.root, parts: b };
}

const FRAME: Record<Kind, { y: number; far: number }> = {
  pip: { y: 0.92, far: 5.4 },
  fox: { y: 1.02, far: 6.1 },
  cloud: { y: 1.36, far: 6.6 },
};

function lights(T: THREE, scene: Three.Scene) {
  scene.add(new T.HemisphereLight('#ffffff', '#c9d6b8', 0.74));
  const sun = new T.DirectionalLight('#fff3dc', 0.52);
  sun.position.set(2.5, 5, 6);
  scene.add(sun);
  const rim = new T.DirectionalLight('#cfe4ff', 0.3);
  rim.position.set(-4, 3, -4);
  scene.add(rim);
}

export class Stage {
  private readonly r: Three.WebGLRenderer;
  private readonly scene: Three.Scene;
  private readonly cam: Three.PerspectiveCamera;
  private readonly turn: Three.Group;
  private now: ReturnType<typeof makeBuddy> | null = null;
  private raf = 0;
  private angle = -0.28;
  private goal = -0.28;
  private hop = 0;
  private readonly watch: ResizeObserver;
  kind: Kind = 'pip';

  constructor(
    private readonly T: THREE,
    private readonly box: HTMLElement,
  ) {
    this.r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.scene = new T.Scene();
    lights(T, this.scene);
    this.cam = new T.PerspectiveCamera(26, 1, 0.1, 60);
    this.turn = new T.Group();
    this.scene.add(this.turn);
    const spot = new T.Mesh(
      new T.CircleGeometry(1.35, 48),
      new T.MeshBasicMaterial({ color: '#1c3a2b', transparent: true, opacity: 0.12 }),
    );
    spot.rotation.x = -Math.PI / 2;
    spot.position.y = 0.005;
    this.scene.add(spot);
    box.append(this.r.domElement);
    this.watch = new ResizeObserver(() => this.size());
    this.watch.observe(box);
    this.size();
    const cv = this.r.domElement;
    let from: number | null = null,
      start = 0;
    cv.addEventListener('pointerdown', e => {
      from = e.clientX;
      start = this.goal;
      cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', e => {
      if (from !== null) this.goal = start + (e.clientX - from) * 0.011;
    });
    const end = () => (from = null);
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    const loop = (ms: number) => {
      this.raf = requestAnimationFrame(loop);
      this.draw(ms / 1000);
    };
    this.raf = requestAnimationFrame(loop);
  }

  private size() {
    const w = this.box.clientWidth || 300,
      h = this.box.clientHeight || 300;
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }

  private draw(t: number) {
    const f = FRAME[this.kind];
    this.angle += (this.goal - this.angle) * 0.14;
    this.turn.rotation.y = this.angle;
    this.hop = Math.max(0, this.hop - 0.04);
    if (this.now) {
      this.now.root.position.y = REDUCED ? 0 : Math.sin(this.hop * Math.PI) * 0.22;
      this.now.parts.fx?.(t, false, REDUCED);
      if (!REDUCED && this.kind === 'pip') this.now.parts.ears.forEach((e, i) => (e.rotation.x = Math.sin(t * 1.5 + i) * 0.04));
    }
    const wide = Math.max(1, 1.02 / this.cam.aspect);
    this.cam.position.set(0, f.y + 0.45, f.far * wide);
    this.cam.lookAt(0, f.y, 0);
    this.r.render(this.scene, this.cam);
  }

  show(kind: Kind, wear: Wear) {
    if (!this.now || this.kind !== kind) {
      if (this.now) this.turn.remove(this.now.root);
      this.kind = kind;
      this.now = makeBuddy(this.T, kind);
      this.turn.add(this.now.root);
    } else this.hop = 1;
    dress(this.T, kind, this.now.parts, wear, false);
  }

  spin(by: number) {
    this.goal += by;
  }

  /** a square picture with a soft background, for saving */
  picture(back: string): string {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 900;
    const g = cv.getContext('2d')!;
    g.fillStyle = back;
    g.fillRect(0, 0, 900, 900);
    this.draw(performance.now() / 1000);
    const s = this.r.domElement,
      k = Math.min(900 / s.width, 900 / s.height);
    g.drawImage(s, (900 - s.width * k) / 2, (900 - s.height * k) / 2, s.width * k, s.height * k);
    return cv.toDataURL('image/png');
  }

  close() {
    cancelAnimationFrame(this.raf);
    this.watch.disconnect();
    this.r.dispose();
    this.r.domElement.remove();
  }
}

/* small pictures: one shared renderer, one picture at a time so the page stays smooth */
let small: { r: Three.WebGLRenderer; scene: Three.Scene; cam: Three.PerspectiveCamera } | null = null;
const made = new Map<string, string>();
let line: Promise<unknown> = Promise.resolve();
const VIEW: Record<Slot, Record<Kind, [y: number, far: number, turn: number]>> = {
  outfit: { pip: [0.56, 3.5, -0.3], fox: [0.74, 3.7, -0.25], cloud: [1.08, 3.2, -0.25] },
  back: { pip: [0.62, 4.6, 2.6], fox: [0.82, 5, 2.6], cloud: [1.2, 4.6, 2.6] },
  hat: { pip: [1.45, 3.3, -0.3], fox: [1.85, 3.6, -0.25], cloud: [2.25, 3.6, -0.2] },
  face: { pip: [1, 2.7, -0.2], fox: [1.32, 3.4, -0.18], cloud: [1.82, 3.4, -0.15] },
};

/** Draws one buddy in its clothes, once; the same picture is used again after that. */
function shoot(T: THREE, kind: Kind, wear: Wear, [y, far, turn]: [number, number, number], px: number): Promise<string> {
  const key = [kind, px, turn, ...Object.entries(wear).flat()].join();
  const had = made.get(key);
  if (had) return Promise.resolve(had);
  const job = line.then(async () => {
    const again = made.get(key);
    if (again) return again;
    await new Promise(r => setTimeout(r, 0));
    if (!small) {
      const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      const scene = new T.Scene();
      lights(T, scene);
      small = { r, scene, cam: new T.PerspectiveCamera(26, 1, 0.1, 40) };
    }
    small.r.setSize(px, px, false);
    const { root, parts } = makeBuddy(T, kind);
    parts.fx?.(1, false, true);
    dress(T, kind, parts, wear, false);
    root.rotation.y = turn;
    small.scene.add(root);
    small.cam.position.set(0, y + 0.3, far);
    small.cam.lookAt(0, y, 0);
    small.r.render(small.scene, small.cam);
    const url = small.r.domElement.toDataURL('image/webp', 0.86);
    small.scene.remove(root);
    root.traverse(o => (o as Three.Mesh).geometry?.dispose?.());
    made.set(key, url);
    return url;
  });
  line = job.catch(() => undefined);
  return job;
}

/** A small picture of one thing from the wardrobe, worn by this buddy. */
export const picture = (T: THREE, kind: Kind, item: Item): Promise<string> =>
  shoot(T, kind, { [item.slot]: item.id }, VIEW[item.slot][kind], 200);

const WHOLE: Record<Kind, [number, number, number]> = { pip: [0.98, 5.3, -0.22], fox: [1.06, 6, -0.2], cloud: [1.4, 6.6, -0.18] };
/** The whole buddy with everything it is wearing. */
export const portrait = (T: THREE, kind: Kind, wear: Wear, px = 320): Promise<string> => shoot(T, kind, wear, WHOLE[kind], px);
