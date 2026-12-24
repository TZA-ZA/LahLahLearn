/* What every place in the big meadow needs: where it stands, its colours, words on signs and small sounds. */
import type * as Three from 'three';
import { sfxCtx, uiSndOn } from '../../app/sound/effects.js';
import { award, chime, progress, save, today, todayStr, touchDay } from '../kit/app';

export type T3 = typeof Three;
/** The palette of the 3D World changes with the time of day and the child's style. */
export interface Palette {
  dark: 0 | 1;
  ground: string;
  ground2: string;
  path: string;
  pathA: number;
  plat: number;
  plat2: number;
  rim: number;
  trunk: string;
  trees: string[];
  lbl: string;
  lblFg: string;
}
export interface Ride {
  x: number;
  y: number;
  z: number;
  /** which way the buddy looks */
  face: number;
}
/** The part of the 3D World (src/app/world3d/island.js) that the meadow may use. */
export interface Island {
  T: T3;
  scene: Three.Scene;
  p: Palette;
  rt: ((dt: number, t: number) => void)[];
  tcol: [x: number, z: number, r: number][];
  me: Three.Group;
  /** jump with this much force */
  hop(force: number): void;
  walk(x: number, z: number): void;
  /** while this is set, something carries the buddy */
  carry: ((dt: number) => Ride) | null;
  /** called when the child walks or jumps while being carried */
  letGo: (() => void) | null;
  /** colour of the footprints, or null for plain ones */
  foot: string | null;
  /** the picture on the screen right now */
  shot(): string;
}

/** The meadow is a wide ring around the old island. */
export const EDGE = 61.5;
export const LAND = 65;
export const ROAD = 35;
export const PLACES = 46.5;
export const RAILS = 57.5;

export const angleOf = (k: number): number => ((-67.5 + 45 * k) * Math.PI) / 180;
export const at = (k: number, r = PLACES): [x: number, z: number] => [Math.cos(angleOf(k)) * r, Math.sin(angleOf(k)) * r];

export interface Button {
  label: string;
  act: () => void;
  main?: boolean;
  icon?: string;
}
/** What the small card at the bottom of the screen says about the place the child stands at. */
export interface Card {
  title: string;
  /** one short sentence; it can be read aloud */
  say: string;
  pic?: string;
  marks?: { text?: string; on: boolean; colour?: string }[];
  buttons?: Button[];
}
export interface Place {
  id: string;
  name: string;
  x: number;
  z: number;
  /** how near the child must come before the card opens */
  reach: number;
  colour: string;
  step(dt: number, t: number, near: boolean, dist: number): void;
  leave?(): void;
}

let card: Card | null = null;
const hear = new Set<() => void>();
export const cards = {
  get: (): Card | null => card,
  set(c: Card | null): void {
    card = c;
    hear.forEach(f => f());
  },
  on(f: () => void): () => void {
    hear.add(f);
    return () => hear.delete(f);
  },
};

/** A place stands with its front towards the middle of the island. */
export class Stand {
  readonly g: Three.Group;
  readonly turn: number;
  constructor(
    readonly w: Island,
    readonly x: number,
    readonly z: number,
  ) {
    this.g = new w.T.Group();
    this.turn = Math.atan2(-x, -z);
    this.g.position.set(x, 0, z);
    this.g.rotation.y = this.turn;
    w.scene.add(this.g);
  }
  /** Where the buddy is, seen from this place. */
  local(): [x: number, z: number] {
    return this.from(this.w.me.position.x, this.w.me.position.z);
  }
  from(wx: number, wz: number): [x: number, z: number] {
    const X = wx - this.x,
      Z = wz - this.z,
      c = Math.cos(this.turn),
      s = Math.sin(this.turn);
    return [X * c - Z * s, X * s + Z * c];
  }
  world(x: number, z: number): [x: number, z: number] {
    const c = Math.cos(this.turn),
      s = Math.sin(this.turn);
    return [this.x + x * c + z * s, this.z - x * s + z * c];
  }
  /** Something the buddy cannot walk through. */
  solid(x: number, z: number, r: number): void {
    const [a, b] = this.world(x, z);
    this.w.tcol.push([a, b, r]);
  }
  mat(colour: string | number, o: Three.MeshStandardMaterialParameters = {}): Three.MeshStandardMaterial {
    return new this.w.T.MeshStandardMaterial({ color: colour, roughness: 0.62, metalness: 0.02, ...o });
  }
  /** One shape with one colour. */
  add(
    geo: Three.BufferGeometry,
    colour: string | number | Three.Material,
    x: number,
    y: number,
    z: number,
    into: Three.Object3D = this.g,
  ): Three.Mesh {
    const m = new this.w.T.Mesh(geo, typeof colour === 'object' ? colour : this.mat(colour));
    m.position.set(x, y, z);
    into.add(m);
    return m;
  }
  /** Flat things on the ground cast no shadow and take the shadow of others. */
  flat(geo: Three.BufferGeometry, colour: string | number | Three.Material, x: number, z: number, y = 0.03): Three.Mesh {
    const m = this.add(geo, colour, x, y, z);
    m.userData = { ns: 1, rs: 1 };
    return m;
  }
}

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;
export function drawn(T: T3, w: number, h: number, draw: Draw): Three.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const x = new T.CanvasTexture(c);
  x.anisotropy = 4;
  return x;
}
export const FACE = 'Fredoka, "Noto Sans SC", ui-rounded, system-ui, sans-serif';

/** Words that fit into a box, as large as they can be. */
export function fitText(c: CanvasRenderingContext2D, text: string, x: number, y: number, room: number, size: number, weight = 600): void {
  let s = size;
  c.font = `${weight} ${s}px ${FACE}`;
  while (s > 10 && c.measureText(text).width > room) c.font = `${weight} ${--s}px ${FACE}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, x, y + s * 0.05);
}

/** The name above a place, always turned to the child. */
export function nameSign(w: Island, text: string, colour: string): Three.Sprite {
  const { T, p } = w;
  const map = drawn(T, 512, 128, (c, W, H) => {
    c.fillStyle = p.lbl;
    c.beginPath();
    c.roundRect(8, 14, W - 16, H - 28, (H - 28) / 2);
    c.fill();
    c.lineWidth = 9;
    c.strokeStyle = colour;
    c.stroke();
    c.fillStyle = p.lblFg;
    fitText(c, text, W / 2, H / 2, W - 90, 56);
  });
  const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  s.renderOrder = 10;
  const at = new T.Vector3(),
    size = () => {
      s.getWorldPosition(at);
      const d = Math.hypot(at.x - w.me.position.x, at.z - w.me.position.z),
        k = Math.min(2.4, Math.max(1, d / 17));
      s.scale.set(5.2 * k, 1.3 * k, 1);
      // close by, the card at the bottom of the screen says the name
      s.material.opacity = Math.max(0, Math.min(1, (d - 12) / 5));
      s.visible = s.material.opacity > 0.02;
    };
  w.rt.push(size);
  return s;
}

/** A tile with a number or a word on top. */
export function tileTop(T: T3, text: string, colour: string, ink = '#22312a', size = 150): Three.CanvasTexture {
  return drawn(T, 256, 256, (c, W, H) => {
    c.fillStyle = colour;
    c.fillRect(0, 0, W, H);
    c.fillStyle = ink;
    fitText(c, text, W / 2, H / 2, W * 0.78, size, 700);
  });
}

/** A soft bell-like note. */
export function note(hz: number, long = 0.9, loud = 0.2, wait = 0): void {
  if (!uiSndOn()) return;
  try {
    const c = sfxCtx() as AudioContext | null;
    if (!c) return;
    const t = c.currentTime + 0.01 + wait;
    for (const [k, v, d] of [
      [1, 1, 1],
      [2, 0.32, 0.6],
      [4.02, 0.12, 0.3],
    ] as const) {
      const o = c.createOscillator(),
        g = c.createGain();
      o.frequency.value = hz * k;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(loud * v, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + long * d);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + long * d + 0.05);
    }
  } catch {
    /* no sound here */
  }
}
/** A quiet "not this one". */
export const nope = (): void => {
  note(220, 0.25, 0.1);
  note(185, 0.35, 0.1, 0.12);
};

/** A game in the meadow was finished. The first time each day at each place can bring a star. */
export function won(place: string): boolean {
  const g = progress();
  if (!g) return false;
  const all = (g.fm ??= {}) as Record<string, { n: number; d: string }>,
    was = all[place],
    first = was?.d !== todayStr();
  all[place] = { n: (was?.n ?? 0) + 1, d: todayStr() };
  const star = first && award(1) > 0;
  today().games++;
  touchDay();
  save();
  chime(5, true);
  return star;
}
export const timesWon = (place: string): number => (progress()?.fm as Record<string, { n: number }> | undefined)?.[place]?.n ?? 0;
/** 1 for the youngest, 3 for seven and eight year olds. */
export const levelOf = (age: string | undefined): 1 | 2 | 3 => (age === '7-8' ? 3 : age === '5-6' ? 2 : 1);

export const pick = <V>(list: readonly V[]): V => list[Math.floor(Math.random() * list.length)]!;
export function mixed<V>(list: readonly V[]): V[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
export const ease = (v: number, to: number, dt: number, speed = 8): number => v + (to - v) * Math.min(1, dt * speed);

/** A flat stone with round corners, lying on the ground. */
export function slab(T: T3, w: number, d: number, h: number, r = 0.3): Three.BufferGeometry {
  const s = new T.Shape(),
    a = w / 2,
    b = d / 2;
  s.moveTo(-a + r, -b);
  s.lineTo(a - r, -b);
  s.quadraticCurveTo(a, -b, a, -b + r);
  s.lineTo(a, b - r);
  s.quadraticCurveTo(a, b, a - r, b);
  s.lineTo(-a + r, b);
  s.quadraticCurveTo(-a, b, -a, b - r);
  s.lineTo(-a, -b + r);
  s.quadraticCurveTo(-a, -b, -a + r, -b);
  const e = Math.min(0.06, h / 3),
    g = new T.ExtrudeGeometry(s, {
      depth: h - e * 2,
      bevelEnabled: true,
      bevelThickness: e,
      bevelSize: e,
      bevelSegments: 2,
      curveSegments: 5,
    });
  g.rotateX(-Math.PI / 2);
  g.translate(0, e, 0);
  return g;
}

/** Which tile is the buddy on? It counts after a short moment, so walking across does not press everything. */
export class Tiles {
  on = -1;
  private since = 0;
  private told = false;
  constructor(
    private readonly spots: { x: number; z: number; turn: number; w: number; d: number }[],
    private readonly touch: (i: number) => void,
    private readonly press: (i: number) => void,
    private readonly wait = 0.32,
  ) {}
  step(x: number, z: number, high: number, dt: number): void {
    if (high > 0.35) {
      // landing on the same tile again is a new step
      this.on = -1;
      return;
    }
    const i = this.spots.findIndex(s => {
      const X = x - s.x,
        Z = z - s.z,
        c = Math.cos(s.turn),
        n = Math.sin(s.turn);
      return Math.abs(X * c - Z * n) < s.w / 2 && Math.abs(X * n + Z * c) < s.d / 2;
    });
    if (i !== this.on) {
      this.on = i;
      this.since = 0;
      this.told = false;
      if (i >= 0) this.touch(i);
    } else if (i >= 0 && !this.told) {
      this.since += dt;
      if (this.since > this.wait) {
        this.told = true;
        this.press(i);
      }
    }
  }
}
