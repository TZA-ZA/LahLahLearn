/* Friends inside a 3D world: their buddy in their own clothes, a name above it, and picture reactions.
   The 3D World and the 3D Journey both use this. */
import type * as Three from 'three';
import { buddy3D, pipMesh, stride } from './buddies.js';
import { dress, type Kind, type Wear } from './outfits';

type THREE = typeof Three;

export interface Card {
  id: string;
  name: string;
  buddy: Kind;
  wear: Wear;
}
export interface Place {
  x: number;
  y: number;
  z: number;
  /** which way the buddy looks */
  h: number;
  go: boolean;
}
interface Visitor {
  card: string;
  root: Three.Group;
  inner: Three.Object3D;
  parts: Parameters<typeof dress>[2];
  tag: Three.Sprite;
  bubble: Three.Sprite | null;
  until: number;
  to: Place | null;
  still: number;
}
export interface Options {
  /** colours are written as sRGB in this scene */
  srgb: boolean;
  /** some worlds draw some buddies smaller */
  scaleOf?: (k: Kind) => number;
  /** the address of a reaction picture */
  pic: (emoji: string) => string;
  /** last touches, for example shadows */
  finish?: (o: Three.Object3D) => void;
}

const num = (v: unknown, lim: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0);
/** What another device sends is checked before it is used. */
export const cleanPlace = (p: Record<string, unknown>): Place => ({
  x: num(p.x, 5000),
  y: num(p.y, 500),
  z: num(p.z, 5000),
  h: num(p.h, 100),
  go: p.go === true || p.go === 1,
});

export class Visitors {
  private readonly all = new Map<string, Visitor>();
  constructor(
    private readonly T: THREE,
    private readonly scene: Three.Object3D,
    private readonly o: Options,
  ) {}

  set(cards: Card[]): void {
    for (const id of [...this.all.keys()]) if (!cards.some(c => c.id === id)) this.drop(id);
    for (const c of cards) {
      const key = JSON.stringify([c.name, c.buddy, c.wear]);
      const had = this.all.get(c.id);
      if (had?.card === key) continue;
      const at = had?.to ?? null;
      if (had) this.drop(c.id);
      const v = this.make(c, key);
      if (at) this.put(v, at);
      this.all.set(c.id, v);
    }
  }

  private make(c: Card, key: string): Visitor {
    const T = this.T;
    const root = new T.Group();
    const b = c.buddy === 'pip' ? null : (buddy3D(T, c.buddy, this.o.srgb) as { root: Three.Group });
    const inner = b ? b.root : (pipMesh(T) as Three.Group);
    const parts = (b ?? inner.userData) as unknown as Visitor['parts'];
    dress(T, c.buddy, parts, c.wear, this.o.srgb);
    const size = this.o.scaleOf?.(c.buddy) ?? 1;
    inner.scale.multiplyScalar(size);
    root.add(inner);
    const tag = this.label(c.name);
    tag.position.y = { pip: 2.45, fox: 2.75, cloud: 3.5 }[c.buddy] * size;
    root.add(tag);
    root.visible = false;
    this.o.finish?.(inner);
    this.scene.add(root);
    return { card: key, root, inner, parts, tag, bubble: null, until: 0, to: null, still: 0 };
  }

  private label(text: string): Three.Sprite {
    const c = document.createElement('canvas');
    const g = c.getContext('2d')!;
    const font = '600 44px Fredoka, Nunito, sans-serif';
    g.font = font;
    const w = Math.min(420, Math.ceil(g.measureText(text).width) + 56);
    c.width = w;
    c.height = 76;
    g.font = font;
    g.fillStyle = 'rgba(255,255,255,.94)';
    g.beginPath();
    g.roundRect(3, 3, w - 6, 70, 35);
    g.fill();
    g.fillStyle = '#17352a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, 41, w - 40);
    const map = new this.T.CanvasTexture(c);
    if (this.o.srgb) map.encoding = this.T.sRGBEncoding;
    const s = new this.T.Sprite(new this.T.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    const k = 0.0092;
    s.scale.set(w * k, 76 * k, 1);
    s.renderOrder = 12;
    return s;
  }

  private put(v: Visitor, p: Place) {
    v.to = p;
    v.root.visible = true;
    v.root.position.set(p.x, p.y, p.z);
    v.root.rotation.y = p.h;
  }

  move(id: string, p: Place): void {
    const v = this.all.get(id);
    if (!v) return;
    // first sight, or a jump to another island: no gliding across the sea
    if (!v.to || Math.hypot(v.root.position.x - p.x, v.root.position.z - p.z) > 26) return this.put(v, p);
    v.to = p;
  }

  react(id: string, emoji: string): void {
    const v = this.all.get(id);
    if (!v) return;
    if (v.bubble) v.root.remove(v.bubble);
    const map = new this.T.TextureLoader().load(this.o.pic(emoji));
    if (this.o.srgb) map.encoding = this.T.sRGBEncoding;
    const s = new this.T.Sprite(new this.T.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    s.position.y = v.tag.position.y + 1.05;
    s.renderOrder = 13;
    v.root.add(s);
    v.bubble = s;
    v.until = 2.6;
  }

  step(dt: number, t: number, calm: boolean): void {
    for (const v of this.all.values()) {
      if (!v.to) continue;
      const p = v.root.position,
        k = Math.min(1, dt * 9);
      const far = Math.hypot(v.to.x - p.x, v.to.z - p.z);
      p.x += (v.to.x - p.x) * k;
      p.y += (v.to.y - p.y) * k;
      p.z += (v.to.z - p.z) * k;
      const turn = v.to.h - v.root.rotation.y;
      v.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 9);
      v.still = far > 0.05 || v.to.go ? 0 : v.still + dt;
      stride(v.parts, t, dt, v.still < 0.12, calm);
      // the name faces the camera by itself; it must not turn with the buddy
      if (v.bubble) {
        v.until -= dt;
        const s = Math.min(1, (2.6 - v.until) * 5, Math.max(0, v.until * 3)) * 1.25;
        v.bubble.scale.set(s, s, 1);
        if (v.until <= 0) {
          v.root.remove(v.bubble);
          v.bubble = null;
        }
      }
    }
  }

  /** where everyone is, for the small map */
  places(): { id: string; x: number; z: number }[] {
    return [...this.all].filter(([, v]) => v.to).map(([id, v]) => ({ id, x: v.root.position.x, z: v.root.position.z }));
  }

  private drop(id: string) {
    const v = this.all.get(id);
    if (!v) return;
    this.scene.remove(v.root);
    v.root.traverse(o => {
      const m = o as Three.Mesh;
      m.geometry?.dispose?.();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const x of mats) {
        (x as Three.MeshBasicMaterial).map?.dispose();
        x.dispose();
      }
    });
    this.all.delete(id);
  }

  dispose(): void {
    for (const id of [...this.all.keys()]) this.drop(id);
  }
}
