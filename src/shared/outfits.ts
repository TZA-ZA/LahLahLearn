/* Clothes for the 3D buddies, made in code: shapes that follow each body, with patterns painted on small canvases.
   Every outfit fits Pip, Cloud and Fox. Traditional clothes carry the name of the place they come from. */
import type * as Three from 'three';

type THREE = typeof Three;
type G = Three.Group;
export type Kind = 'pip' | 'cloud' | 'fox';
export type Slot = 'outfit' | 'hat' | 'face' | 'back';
export type Wear = Partial<Record<Slot, string>>;

interface Body {
  /** middle and half-size of the body */
  cy: number;
  rx: number;
  ry: number;
  rz: number;
  cz: number;
  neck: number;
  waist: number;
  /** lowest point clothes can reach, and how wide a long skirt gets there */
  hem: number;
  wide: number;
  arms: { x: number; y: number; z: number; r: number; sx: number; sy: number; rot: number }[];
  /** eyes, for glasses: distance from the middle, height, depth and lens size, seen from the head */
  eye: [number, number, number, number];
  /** top of the head: height, depth, size */
  crown: [number, number, number];
}

const BODY: Record<Kind, Body> = {
  pip: {
    cy: 0.8, rx: 0.62, ry: 0.645, rz: 0.589, cz: 0, neck: 0.72, waist: 0.52, hem: 0.1, wide: 0.8,
    arms: [-1, 1].map(s => ({ x: s * 0.6, y: 0.72, z: 0.08, r: 0.13, sx: 0.75, sy: 1.2, rot: s * 0.55 })),
    eye: [0.2, 0.99, 0.6, 0.16], crown: [1.38, 0.02, 1],
  },
  fox: {
    cy: 0.95, rx: 0.64, ry: 0.704, rz: 0.6, cz: 0, neck: 1.26, waist: 0.82, hem: 0.26, wide: 0.86,
    arms: [-1, 1].map(s => ({ x: s * 0.5, y: 0.98, z: 0.24, r: 0.17, sx: 0.9, sy: 1.5, rot: s * 0.28 })),
    eye: [0.52, -0.04, 0.93, 0.33], crown: [0.86, 0.02, 1.75],
  },
  cloud: {
    cy: 1, rx: 0.5, ry: 0.525, rz: 0.46, cz: 0, neck: 1.3, waist: 0.94, hem: 0.54, wide: 0.98,
    arms: [{ x: -0.44, y: 0.97, z: 0.26, r: 0.16, sx: 0.9, sy: 1.2, rot: 0 }],
    eye: [0.47, -0.02, 0.96, 0.3], crown: [0.86, 0, 1.75],
  },
}; // prettier-ignore

type Paint = (g: CanvasRenderingContext2D, s: number) => void;
/** a plain colour, or a pattern: base colour, painter, and the size of one tile (width, height) in the buddy's own units */
type Cloth = string | [base: string, paint: Paint, tile?: number, high?: number];

/* ---------- patterns: one tile each, drawn at size s ---------- */
const seeded = (n: number) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
const petal = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string, mid: string, n = 5) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.52, r * 0.34, a, 0, 7);
    g.fill();
  }
  g.fillStyle = mid;
  g.beginPath();
  g.arc(x, y, r * 0.26, 0, 7);
  g.fill();
};
const P = {
  dots: (c: string, r = 0.09): Paint => (g, s) => {
    g.fillStyle = c;
    for (const [x, y] of [[0.25, 0.25], [0.75, 0.75]] as const) {
      g.beginPath();
      g.arc(x * s, y * s, r * s, 0, 7);
      g.fill();
    }
  },
  flowers: (a: string, b: string, leaf: string): Paint => (g, s) => {
    const r = seeded(11);
    g.strokeStyle = leaf;
    g.lineWidth = s * 0.018;
    for (let i = 0; i < 9; i++) {
      const x = r() * s, y = r() * s, t = r() * 6;
      g.beginPath();
      g.arc(x, y, s * 0.09, t, t + 2.4);
      g.stroke();
    }
    for (const [x, y, k, c] of [[0.26, 0.28, 0.17, a], [0.74, 0.7, 0.19, b], [0.76, 0.2, 0.1, b], [0.22, 0.78, 0.11, a]] as const) petal(g, x * s, y * s, k * s, c, '#fff2b8');
  },
  songket: (gold: string): Paint => (g, s) => {
    g.strokeStyle = gold;
    g.lineWidth = s * 0.035;
    g.strokeRect(0, 0, s, s);
    g.save();
    g.translate(s / 2, s / 2);
    g.rotate(Math.PI / 4);
    for (const k of [0.5, 0.3]) g.strokeRect((-k * s) / 2, (-k * s) / 2, k * s, k * s);
    g.restore();
    petal(g, s / 2, s / 2, s * 0.1, gold, gold, 4);
  },
  checks: (a: string, b: string, line: string): Paint => (g, s) => {
    g.globalAlpha = 0.6;
    g.fillStyle = a;
    g.fillRect(0, 0, s, s * 0.42);
    g.fillRect(0, 0, s * 0.42, s);
    g.fillStyle = b;
    g.fillRect(0, s * 0.6, s, s * 0.14);
    g.fillRect(s * 0.6, 0, s * 0.14, s);
    g.globalAlpha = 1;
    g.fillStyle = line;
    g.fillRect(0, s * 0.86, s, s * 0.03);
    g.fillRect(s * 0.86, 0, s * 0.03, s);
  },
  stripes: (c: string, share = 0.5): Paint => (g, s) => {
    g.fillStyle = c;
    g.fillRect(0, 0, s * share, s);
  },
  bands: (c: string, share = 0.5): Paint => (g, s) => {
    g.fillStyle = c;
    g.fillRect(0, 0, s, s * share);
  },
  waves: (cs: string[]): Paint => (g, s) => {
    const h = s / cs.length;
    g.lineWidth = h * 0.62;
    cs.forEach((c, i) => {
      g.strokeStyle = c;
      g.beginPath();
      for (let x = -8; x <= s + 8; x += 4) g.lineTo(x, (i + 0.5) * h + Math.sin((x / s) * Math.PI * 4) * h * 0.42);
      g.stroke();
    });
  },
  zigzag: (cs: string[]): Paint => (g, s) => {
    const h = s / cs.length;
    g.lineWidth = h * 0.66;
    cs.forEach((c, i) => {
      g.strokeStyle = c;
      g.beginPath();
      for (let k = -1; k <= 9; k++) g.lineTo((k * s) / 8, (i + (k % 2 ? 0.2 : 0.8)) * h);
      g.stroke();
    });
  },
  fans: (line: string, fill: string): Paint => (g, s) => {
    const fan = (x: number, y: number) => {
      for (const k of [0.5, 0.36, 0.22]) {
        g.beginPath();
        g.arc(x, y, k * s, Math.PI, 0);
        g.fillStyle = k === 0.36 ? line : fill;
        g.fill();
        g.lineWidth = s * 0.025;
        g.strokeStyle = line;
        g.stroke();
      }
    };
    for (const [x, y] of [[0, 0.5], [1, 0.5], [0.5, 0.75], [0, 1], [1, 1], [0.5, 1.25]] as const) fan(x * s, y * s);
  },
  rounds: (c: string): Paint => (g, s) => {
    g.strokeStyle = c;
    g.lineWidth = s * 0.03;
    g.beginPath();
    g.arc(s / 2, s / 2, s * 0.32, 0, 7);
    g.stroke();
    petal(g, s / 2, s / 2, s * 0.2, c, c, 6);
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) petal(g, x * s, y * s, s * 0.1, c, c, 4);
  },
  blocks: (cs: string[]): Paint => (g, s) => {
    const n = 4;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const q = s / n;
        g.fillStyle = cs[(x + y * 2) % cs.length]!;
        g.fillRect(x * q, y * q, q, q);
        g.fillStyle = cs[(x + y + 2) % cs.length]!;
        for (let k = 0; k < 3; k++)
          if ((x + y) % 2) g.fillRect(x * q + (k * q) / 3, y * q, q / 7, q);
          else g.fillRect(x * q, y * q + (k * q) / 3, q, q / 7);
      }
  },
  stars: (c: string): Paint => (g, s) => {
    g.fillStyle = c;
    for (const [x, y, r] of [[0.25, 0.28, 0.13], [0.75, 0.72, 0.16], [0.8, 0.2, 0.06], [0.2, 0.8, 0.07]] as const) {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2, q = (i % 2 ? 0.45 : 1) * r * s;
        g.lineTo(x * s + Math.cos(a) * q, y * s + Math.sin(a) * q);
      }
      g.fill();
    }
  },
  lace: (c: string): Paint => (g, s) => {
    g.strokeStyle = c;
    g.lineWidth = s * 0.02;
    for (const [x, y] of [[0.25, 0.25], [0.75, 0.75]] as const) {
      g.beginPath();
      g.arc(x * s, y * s, s * 0.17, 0, 7);
      g.stroke();
      petal(g, x * s, y * s, s * 0.12, c, '#ffffff', 6);
    }
  },
  puffs: (shade: string): Paint => (g, s) => {
    const gr = g.createLinearGradient(0, 0, 0, s);
    gr.addColorStop(0, shade);
    gr.addColorStop(0.18, 'rgba(255,255,255,.35)');
    gr.addColorStop(0.8, 'rgba(255,255,255,0)');
    gr.addColorStop(1, shade);
    g.fillStyle = gr;
    g.fillRect(0, 0, s, s);
  },
}; // prettier-ignore

/* ---------- a small tailor's kit for one body ---------- */
export class Tailor {
  readonly out: G;
  private readonly cloths = new Map<string, Three.Material>();
  constructor(
    readonly T: THREE,
    readonly b: Body,
    readonly srgb: boolean,
  ) {
    this.out = new T.Group();
  }

  private tint(c: string): Three.Color {
    const q = new this.T.Color(c);
    return this.srgb ? q.convertSRGBToLinear() : q;
  }

  /** `size` is how big the surface is when its texture runs from 0 to 1 */
  mat(c: Cloth, o: Three.MeshStandardMaterialParameters = {}, size: [number, number] = [1, 1]): Three.Material {
    const plain = !Object.keys(o).length;
    const key = (typeof c === 'string' ? c : c[0] + c[1].toString().length + this.id(c)) + size.join();
    const had = plain && this.cloths.get(key);
    if (had) return had;
    const { T } = this;
    let m: Three.MeshStandardMaterial;
    if (typeof c === 'string')
      m = new T.MeshStandardMaterial({ color: this.tint(c), roughness: 0.78, metalness: 0, side: T.DoubleSide, ...o });
    else {
      const [base, paint, tile = 0.3, high = tile] = c;
      const s = 128,
        cv = document.createElement('canvas');
      cv.width = cv.height = s;
      const g = cv.getContext('2d')!;
      g.fillStyle = base;
      g.fillRect(0, 0, s, s);
      paint(g, s);
      const t = new T.CanvasTexture(cv);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(size[0] / tile, size[1] / high);
      t.anisotropy = 4;
      if (this.srgb) t.encoding = T.sRGBEncoding;
      m = new T.MeshStandardMaterial({ map: t, roughness: 0.8, metalness: 0, side: T.DoubleSide, ...o });
    }
    if (plain) this.cloths.set(key, m);
    return m;
  }

  private readonly ids = new Map<Cloth, number>();
  private id(c: Cloth): number {
    if (!this.ids.has(c)) this.ids.set(c, this.ids.size);
    return this.ids.get(c)!;
  }

  put(geo: Three.BufferGeometry, c: Cloth | Three.Material, x = 0, y = 0, z = 0, par: Three.Object3D = this.out): Three.Mesh {
    const m = new this.T.Mesh(
      geo,
      typeof c === 'string' || Array.isArray(c)
        ? this.mat(c, {}, geo.userData.size as [number, number] | undefined)
        : (c as Three.Material),
    );
    m.position.set(x, y, z);
    m.castShadow = true;
    par.add(m);
    return m;
  }

  /** half-width of the body at height y */
  at(y: number): number {
    const { cy, ry, rx } = this.b;
    return rx * Math.sqrt(Math.max(0.02, 1 - ((y - cy) / ry) ** 2));
  }

  /** a surface around the body: r(t, angle) gives its half-width, y(t) its height */
  around(
    rows: number,
    y: (t: number) => number,
    r: (t: number, a: number) => number,
    c: Cloth,
    from = -Math.PI / 2,
    to = from + Math.PI * 2,
  ): Three.Mesh {
    const { T, b } = this,
      cols = 56,
      pos: number[] = [],
      uv: number[] = [],
      ix: number[] = [],
      k = b.rz / b.rx,
      round = (to - from) * b.rx * 1.12;
    let down = 0,
      was: [number, number] | null = null;
    for (let i = 0; i <= rows; i++) {
      const here: [number, number] = [r(i / rows, Math.PI / 2), y(i / rows)];
      if (was) down += Math.hypot(here[0] - was[0], here[1] - was[1]);
      was = here;
      for (let j = 0; j <= cols; j++) {
        const t = i / rows,
          a = from + ((to - from) * j) / cols,
          q = r(t, a);
        pos.push(Math.cos(a) * q, y(t), b.cz + Math.sin(a) * q * k);
        uv.push((j / cols) * round, -down);
        if (i < rows && j < cols) {
          const p = i * (cols + 1) + j;
          ix.push(p, p + 1, p + cols + 1, p + 1, p + cols + 2, p + cols + 1);
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    return this.put(g, c);
  }

  /** the point on the body in front (or at any angle), a little off the surface */
  spot(y: number, a = Math.PI / 2, off = 0.03): [number, number, number] {
    const q = this.at(y) + off;
    return [Math.cos(a) * q, y, this.b.cz + (Math.sin(a) * q * this.b.rz) / this.b.rx];
  }

  /** follows the body closely */
  top(c: Cloth, y0 = this.b.neck, y1 = this.b.waist, off = 0.03): Three.Mesh {
    return this.around(
      10,
      t => y0 + (y1 - y0) * t,
      t => this.at(y0 + (y1 - y0) * t) + off * (0.6 + 0.4 * Math.min(1, t * 6)),
      c,
    );
  }

  /** opens out from the waist: pleats fold it, flare says how wide the hem is */
  skirt(c: Cloth, o: { from?: number; to?: number; flare?: number; pleats?: number; deep?: number; off?: number } = {}): Three.Mesh {
    const { b } = this,
      from = o.from ?? b.waist,
      to = o.to ?? b.hem,
      wide = this.at(from) + (b.wide - this.at(from)) * (o.flare ?? 1),
      r0 = this.at(from) + (o.off ?? 0.035),
      n = o.pleats ?? 0,
      deep = o.deep ?? 0.035;
    return this.around(
      14,
      t => from + (to - from) * t,
      (t, a) =>
        Math.max(r0 + (wide - r0) * Math.pow(t, 0.72), this.at(from + (to - from) * t) + 0.03) +
        (n ? Math.sin(a * n) * deep * Math.min(1, t * 1.6) : 0),
      c,
    );
  }

  /** a ring of cloth or trim at height y */
  ring(c: Cloth, y: number, thick = 0.03, off = 0.02, r = this.at(y) + off): Three.Mesh {
    const g = new this.T.TorusGeometry(r, thick, 8, 44);
    const m = this.put(g, c, 0, y, this.b.cz);
    m.rotation.x = Math.PI / 2;
    m.scale.y = this.b.rz / this.b.rx;
    return m;
  }

  /** the lowest band of a skirt */
  hem(c: Cloth, y: number, r: number, h = 0.05): Three.Mesh {
    return this.around(
      2,
      t => y + h * (1 - t),
      t => r + 0.012 - (1 - t) * 0.03,
      c,
    );
  }

  sleeves(c: Cloth, long = 1, puff = 1.18, cuff?: Cloth): void {
    for (const a of this.b.arms) {
      const g = new this.T.SphereGeometry(a.r * puff, 20, 14, 0, Math.PI * 2, 0, Math.PI * (0.42 + 0.4 * long));
      g.userData.size = [a.r * puff * 5.6, a.r * puff * 2.8];
      const m = this.put(g, c, a.x, a.y, a.z);
      m.scale.set(a.sx * 1.06, a.sy, a.sx * 1.06);
      m.rotation.z = a.rot;
      if (cuff) {
        const end = new this.T.TorusGeometry(a.r * puff * Math.sin(Math.PI * (0.42 + 0.4 * long)) * 0.98, 0.022, 6, 20);
        const k = this.put(end, cuff, 0, a.r * puff * Math.cos(Math.PI * (0.42 + 0.4 * long)), 0, m);
        k.rotation.x = Math.PI / 2;
      }
    }
  }

  /** wide sleeves that hang open, like a kimono */
  bells(c: Cloth, len = 0.3): void {
    for (const a of this.b.arms) {
      const g = new this.T.CylinderGeometry(a.r * 0.95, a.r * 1.75, len, 20, 1, true);
      g.userData.size = [a.r * 8, len];
      const m = this.put(g, c, a.x, a.y - 0.03, a.z);
      m.rotation.z = a.rot * 1.15;
      m.scale.z = 0.8;
    }
  }

  buttons(c: Cloth, ys: number[], r = 0.03, x = 0): void {
    for (const y of ys) {
      const [, , z] = this.spot(y, Math.PI / 2, 0.045);
      const m = this.put(new this.T.SphereGeometry(r, 12, 8), c, x, y, z - x * x * 0.8);
      m.scale.z = 0.5;
    }
  }

  /** a ribbon laid on the body from one point to another */
  ribbon(c: Cloth, from: [y: number, a: number], to: [y: number, a: number], w = 0.1, off = 0.055): Three.Mesh {
    const { T } = this,
      n = 26,
      pos: number[] = [],
      uv: number[] = [],
      ix: number[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        y = from[0] + (to[0] - from[0]) * t,
        a = from[1] + (to[1] - from[1]) * t;
      for (const s of [0.5, -0.5]) {
        const p = this.spot(y + s * w, a, off);
        pos.push(...p);
        uv.push(t * Math.hypot(to[0] - from[0], (to[1] - from[1]) * this.b.rx), (s + 0.5) * w);
      }
      if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    return this.put(g, c);
  }

  bow(c: Cloth, y: number, s = 1, a = Math.PI / 2, tails = true): G {
    const g = new this.T.Group(),
      { T } = this;
    g.position.set(...this.spot(y, a, 0.07));
    g.rotation.y = Math.PI / 2 - a;
    for (const k of [-1, 1]) {
      const l = this.put(new T.SphereGeometry(0.1 * s, 14, 10), c, k * 0.1 * s, 0, 0, g);
      l.scale.set(1.15, 0.72, 0.42);
      l.rotation.z = k * 0.25;
      if (tails) {
        const e = this.put(new T.BoxGeometry(0.055 * s, 0.24 * s, 0.018), c, k * 0.06 * s, -0.14 * s, 0, g);
        e.rotation.z = k * 0.22;
      }
    }
    this.put(new T.SphereGeometry(0.045 * s, 12, 8), c, 0, 0, 0.02, g);
    this.out.add(g);
    return g;
  }

  badge(c: Cloth, y: number, r: number, shape: 'star' | 'heart' | 'round' = 'star'): void {
    const { T } = this,
      s = new T.Shape();
    if (shape === 'star')
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 + Math.PI / 2,
          q = i % 2 ? r * 0.48 : r;
        if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
        else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
      }
    else if (shape === 'heart') {
      s.moveTo(0, -r);
      s.bezierCurveTo(-r * 1.5, 0, -r * 0.9, r * 1.1, 0, r * 0.45);
      s.bezierCurveTo(r * 0.9, r * 1.1, r * 1.5, 0, 0, -r);
    } else s.absarc(0, 0, r, 0, Math.PI * 2, false);
    const [, , z] = this.spot(y, Math.PI / 2, 0.035);
    const m = this.put(
      new T.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }),
      c,
      0,
      y,
      z - 0.01,
    );
    m.rotation.x = -Math.atan2(y - this.b.cy, this.b.ry) * 0.9;
  }

  collar(c: Cloth, h = 0.09): void {
    const y = this.b.neck;
    this.around(
      2,
      t => y + h * (1 - t),
      t => this.at(y) + 0.02 - (1 - t) * 0.03,
      c,
    );
  }

  /** crossed front edges, left over right */
  cross(c: Cloth, low: number, w = 0.07): void {
    const n = this.b.neck;
    this.ribbon(c, [n - 0.01, Math.PI / 2 + 0.75], [low, Math.PI / 2 - 0.3], w, 0.05);
    this.ribbon(c, [n - 0.01, Math.PI / 2 - 0.75], [low, Math.PI / 2 + 0.3], w, 0.06);
  }
}

const GOLD = '#e8b83a';
type Make = (k: Tailor, b: Body, kind: Kind) => void;
export interface Item {
  id: string;
  slot: Slot;
  name: string;
  /** where it comes from, for traditional clothes */
  place?: string;
  /** a short, true thing to know about it */
  about?: string;
  /** total stars needed; 0 is there from the start */
  stars: number;
  make: Make;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mid = (b: Body, t: number) => lerp(b.neck, b.hem, t);

const OUTFITS: Omit<Item, 'slot'>[] = [
  {
    id: 'star-tee', name: 'Star T-shirt', stars: 0,
    make(k, b) {
      k.top('#ffcf45', b.neck, mid(b, 0.62));
      k.sleeves('#ffcf45', 0.25);
      k.ring('#f08a3c', b.neck, 0.028);
      k.badge('#ffffff', mid(b, 0.3), 0.13);
    },
  },
  {
    id: 'overalls', name: 'Play overalls', stars: 0,
    make(k, b) {
      k.top(['#ffffff', P.bands('#f3766b', 0.5), 0.1], b.neck, mid(b, 0.4), 0.025);
      k.sleeves(['#ffffff', P.bands('#f3766b', 0.5), 0.1], 0.4);
      const y = mid(b, 0.32);
      k.around(12, t => lerp(y, b.hem + 0.06, t), t => k.at(lerp(y, b.hem + 0.06, t)) + 0.05, '#4b82c9');
      for (const s of [-1, 1]) {
        k.ribbon('#4b82c9', [b.neck, Math.PI / 2 + s * 0.52], [y - 0.02, Math.PI / 2 + s * 0.4], 0.07);
        k.ribbon('#4b82c9', [b.neck, -Math.PI / 2 + s * 0.4], [y - 0.02, -Math.PI / 2 + s * 0.4], 0.07);
        const [x, , z] = k.spot(y, Math.PI / 2 + s * 0.4, 0.08);
        k.put(new k.T.SphereGeometry(0.032, 10, 8), GOLD, x, y, z);
      }
      const p = k.spot(mid(b, 0.52), Math.PI / 2, 0.06);
      const m = k.put(new k.T.BoxGeometry(0.24, 0.15, 0.02), '#3b6cac', ...p);
      m.rotation.x = 0.12;
    },
  },
  {
    id: 'raincoat', name: 'Yellow raincoat', stars: 0,
    make(k, b) {
      k.top('#ffd21f');
      k.skirt('#ffd21f', { to: mid(b, 0.86), flare: 0.8 });
      k.sleeves('#ffd21f', 0.8, 1.25);
      k.ring('#ffe26a', b.neck + 0.01, 0.055, 0.03);
      k.buttons('#2f6fb5', [0.16, 0.34, 0.52].map(t => mid(b, t)), 0.035);
    },
  },
  {
    id: 'baju-kurung', name: 'Baju kurung', place: 'Malaysia', about: 'A long loose top over a long skirt, worn for school, work and Hari Raya.', stars: 0,
    make(k, b) {
      const cloth: Cloth = ['#2f9e8f', P.flowers('#ffd9e2', '#ffe9a8', '#1e7468'), 0.34];
      k.skirt('#1f7f73', { flare: 0.86, pleats: 9, deep: 0.018 });
      k.top(cloth);
      k.skirt(cloth, { to: mid(b, 0.7), flare: 0.74, off: 0.05 });
      k.sleeves(cloth, 1, 1.28);
      k.ring('#1f7f73', b.neck, 0.024);
      k.ribbon('#1f7f73', [b.neck, Math.PI / 2], [mid(b, 0.2), Math.PI / 2 + 0.001], 0.03, 0.045);
      k.buttons(GOLD, [mid(b, 0.05)], 0.026);
    },
  },
  {
    id: 'baju-melayu', name: 'Baju Melayu', place: 'Malaysia', about: 'Worn with a woven cloth called a samping around the waist.', stars: 4,
    make(k, b) {
      k.around(8, t => lerp(b.waist, b.hem + 0.05, t), t => k.at(lerp(b.waist, b.hem + 0.05, t)) + 0.035, '#1f4f8f');
      k.top('#2c66b3');
      k.collar('#2c66b3', 0.07);
      k.sleeves('#2c66b3', 1, 1.25);
      k.skirt(['#5c1f2f', P.songket('#f0c65a'), 0.2], { to: mid(b, 0.74), flare: 0.5, off: 0.055 });
      k.ring('#f0c65a', b.waist + 0.01, 0.022, 0.06);
      k.buttons(GOLD, [0.06, 0.18, 0.3].map(t => mid(b, t)), 0.025);
    },
  },
  {
    id: 'kebaya', name: 'Kebaya', place: 'Malaysia and Indonesia', about: 'A fitted lace blouse with a batik sarong.', stars: 6,
    make(k, b) {
      k.skirt(['#7a3f2a', P.flowers('#f6c98a', '#f2e1b8', '#d98a4e'), 0.3], { flare: 0.42, off: 0.03 });
      const lace: Cloth = ['#f7a8c0', P.lace('#ffe3ec'), 0.2];
      k.top(lace, b.neck, b.waist, 0.035);
      k.skirt(lace, { to: mid(b, 0.62), flare: 0.4, off: 0.05, pleats: 14, deep: 0.012 });
      k.sleeves(lace, 0.9, 1.22, '#ffffff');
      k.cross('#ffffff', b.waist + 0.02, 0.05);
      k.buttons(GOLD, [0.14, 0.28, 0.42].map(t => mid(b, t)), 0.028);
    },
  },
  {
    id: 'cheongsam', name: 'Cheongsam', place: 'China', about: 'A silk dress with a high collar and knotted buttons.', stars: 5,
    make(k, b) {
      const silk: Cloth = ['#d5283b', P.rounds('#f2b84a'), 0.26];
      k.top(silk);
      k.skirt(silk, { flare: 0.4 });
      k.collar('#d5283b', 0.08);
      k.ring(GOLD, b.neck + 0.075, 0.014, -0.006);
      k.sleeves(silk, 0.1, 1.2, GOLD);
      k.ribbon(GOLD, [b.neck, Math.PI / 2], [mid(b, 0.26), Math.PI / 2 - 1.1], 0.026, 0.045);
      k.hem(GOLD, b.hem, k.at(b.waist) + (b.wide - k.at(b.waist)) * 0.4 + 0.01, 0.035);
      const p = k.spot(mid(b, 0.1), Math.PI / 2 - 0.25, 0.06);
      for (const s of [-1, 1]) k.put(new k.T.TorusGeometry(0.03, 0.011, 6, 14), GOLD, p[0] + s * 0.032, p[1], p[2]);
    },
  },
  {
    id: 'sari', name: 'Sari', place: 'India', about: 'One very long cloth, folded into pleats and draped over the shoulder.', stars: 5,
    make(k, b) {
      const cloth: Cloth = ['#8b2fa0', P.dots('#f4c64e', 0.06), 0.15];
      k.top('#f0a02c', b.neck, mid(b, 0.34));
      k.sleeves('#f0a02c', 0.15, 1.16, GOLD);
      k.skirt(cloth, { flare: 0.8, pleats: 12, deep: 0.024 });
      k.hem(GOLD, b.hem, b.wide * 0.965, 0.06);
      k.ribbon(cloth, [b.waist - 0.02, Math.PI / 2 - 1.3], [b.neck - 0.1, Math.PI / 2 + 0.85], 0.22, 0.07);
      k.ribbon(GOLD, [b.waist - 0.13, Math.PI / 2 - 1.3], [b.neck - 0.2, Math.PI / 2 + 0.85], 0.032, 0.08);
      k.ribbon(cloth, [b.neck - 0.1, Math.PI / 2 + 0.85], [b.waist - 0.14, Math.PI * 1.5], 0.22, 0.07);
    },
  },
  {
    id: 'kurta', name: 'Kurta', place: 'India and Pakistan', about: 'A long cotton shirt, good for hot days.', stars: 8,
    make(k, b) {
      k.around(8, t => lerp(b.waist, b.hem + 0.05, t), t => k.at(lerp(b.waist, b.hem + 0.05, t)) + 0.035, '#fff7e6');
      k.top('#e8743b');
      k.skirt('#e8743b', { to: mid(b, 0.8), flare: 0.45 });
      k.collar('#e8743b', 0.06);
      k.sleeves('#e8743b', 1, 1.22, GOLD);
      k.ribbon(['#b54a1c', P.dots(GOLD, 0.14), 0.09], [b.neck, Math.PI / 2], [mid(b, 0.42), Math.PI / 2 + 0.001], 0.1, 0.045);
      k.buttons('#fff7e6', [0.06, 0.18, 0.3].map(t => mid(b, t)), 0.022);
    },
  },
  {
    id: 'longyi', name: 'Longyi and eingyi', place: 'Myanmar', about: 'A white blouse with a wrapped cloth. The waves are called acheik.', stars: 5,
    make(k, b) {
      k.skirt(['#c2417a', P.waves(['#f7a5c5', '#ffe08a', '#7fd0c2', '#c2417a']), 0.36, 0.26], { flare: 0.42 });
      k.ring('#7a1f48', b.waist, 0.035, 0.035);
      k.top('#fffdf7', b.neck, b.waist + 0.01, 0.045);
      k.sleeves('#fffdf7', 0.55, 1.22);
      k.ribbon('#efe6d2', [b.neck, Math.PI / 2 - 0.2], [b.waist, Math.PI / 2 - 0.55], 0.025, 0.06);
      const p = k.spot(mid(b, 0.12), Math.PI / 2 - 0.28, 0.07);
      petals3(k, '#ffffff', '#ffd34d', p, 0.05);
    },
  },
  {
    id: 'kimono', name: 'Kimono', place: 'Japan', about: 'A robe that wraps left over right, tied with a wide belt called an obi.', stars: 7,
    make(k, b) {
      const silk: Cloth = ['#ef8fb0', P.flowers('#ffffff', '#ffe3a1', '#f7b9cd'), 0.32];
      k.top(silk);
      k.skirt(silk, { flare: 0.4 });
      k.bells(silk, 0.32);
      k.cross('#fffaf3', b.waist + 0.06, 0.06);
      k.around(4, t => lerp(b.waist + 0.1, b.waist - 0.1, t), t => k.at(lerp(b.waist + 0.1, b.waist - 0.1, t)) + 0.065, ['#3e4f9b', P.fans('#f2c95c', '#3e4f9b'), 0.2]);
      k.ring('#e8574e', b.waist, 0.018, 0.078);
      k.bow('#3e4f9b', b.waist + 0.02, 1.7, -Math.PI / 2, false);
    },
  },
  {
    id: 'hanbok', name: 'Hanbok', place: 'Korea', about: 'A short jacket with a long ribbon and a skirt as round as a bell.', stars: 7,
    make(k, b) {
      k.skirt('#e85a7a', { from: mid(b, 0.3), flare: 1.02, pleats: 16, deep: 0.018 });
      k.top('#fff0b8', b.neck, mid(b, 0.34), 0.05);
      k.sleeves(['#fff0b8', P.bands('#7cc6e8', 0.34), 0.14], 1, 1.36, '#e85a7a');
      k.cross('#ffffff', mid(b, 0.24), 0.05);
      const g = k.bow('#3f69c4', mid(b, 0.2), 0.8, Math.PI / 2 - 0.2, false);
      for (const [x, h] of [[-0.03, 0.42], [0.05, 0.34]] as const) k.put(new k.T.BoxGeometry(0.05, h, 0.014), '#3f69c4', x, -h / 2, 0.02, g).rotation.x = -0.18;
    },
  },
  {
    id: 'ao-dai', name: 'Áo dài', place: 'Vietnam', about: 'A long tunic, open at the sides, over loose trousers.', stars: 9,
    make(k, b) {
      k.skirt('#ffffff', { flare: 0.6 });
      const silk: Cloth = ['#58a9d8', P.flowers('#ffffff', '#fbe7a4', '#8fcdec'), 0.4];
      k.top(silk);
      for (const a of [0.3, Math.PI + 0.3]) {
        const to = b.hem + 0.03;
        k.around(12, t => lerp(b.waist, to, t), t => Math.max(k.at(b.waist) + 0.04 + (b.wide * 0.82 - k.at(b.waist)) * Math.pow(t, 0.75), k.at(lerp(b.waist, to, t)) + 0.05), silk, a, a + Math.PI - 0.6);
      }
      k.collar('#58a9d8', 0.09);
      k.sleeves(silk, 1, 1.18);
      k.ribbon('#2f7fae', [b.neck, Math.PI / 2], [mid(b, 0.24), Math.PI / 2 - 1], 0.022, 0.045);
    },
  },
  {
    id: 'kilt', name: 'Kilt', place: 'Scotland', about: 'A pleated skirt in tartan. Each family can have its own pattern.', stars: 10,
    make(k, b) {
      k.top('#fdfdfb');
      k.sleeves('#fdfdfb', 0.7, 1.24);
      k.skirt(['#a8232f', P.checks('#23613f', '#1f3f77', '#f3d36a'), 0.26], { to: mid(b, 0.86), flare: 0.72, pleats: 20, deep: 0.018 });
      k.ring('#3a2a20', b.waist, 0.036, 0.045);
      const p = k.spot(b.waist - 0.15, Math.PI / 2, 0.13);
      k.put(new k.T.SphereGeometry(0.1, 16, 12), '#efe7da', ...p).scale.set(1, 1.05, 0.45);
      k.put(new k.T.BoxGeometry(0.15, 0.05, 0.05), '#3a2a20', p[0], p[1] + 0.08, p[2] + 0.02);
      k.bow('#1f3f77', b.neck - 0.03, 0.6, Math.PI / 2, false);
    },
  },
  {
    id: 'dirndl', name: 'Dirndl', place: 'Germany and Austria', about: 'A dress with laces in front, puffy sleeves and an apron.', stars: 12,
    make(k, b) {
      k.skirt('#2f7d5b', { flare: 0.92, pleats: 18, deep: 0.02 });
      k.top('#ffffff', b.neck, mid(b, 0.22), 0.03);
      k.sleeves('#ffffff', 0.15, 1.5, '#c9e6d8');
      k.top('#2f7d5b', mid(b, 0.14), b.waist, 0.045);
      for (const t of [0.2, 0.29, 0.38]) for (const s of [-1, 1]) k.ribbon('#f6d35c', [mid(b, t), Math.PI / 2 + s * 0.26], [mid(b, t + 0.09), Math.PI / 2 - s * 0.26], 0.02, 0.06);
      const y0 = b.waist - 0.02, y1 = b.hem + 0.09;
      k.around(10, t => lerp(y0, y1, t), t => k.at(y0) + 0.07 + (b.wide * 0.96 - k.at(y0)) * Math.pow(t, 0.72), ['#f7c6d0', P.dots('#ffffff', 0.08), 0.12], Math.PI / 2 - 0.72, Math.PI / 2 + 0.72);
      k.bow('#f7c6d0', b.waist, 0.8, Math.PI / 2 - 0.5);
    },
  },
  {
    id: 'kente', name: 'Kente', place: 'Ghana', about: 'Bright cloth woven in strips. Colours have meanings: gold is for riches.', stars: 12,
    make(k, b) {
      const cloth: Cloth = ['#f2a81d', P.blocks(['#f2a81d', '#1f7a43', '#c92f2b', '#1d1a18']), 0.34];
      k.skirt(cloth, { flare: 0.5 });
      k.top(cloth, mid(b, 0.3), b.waist, 0.05);
      k.ribbon(cloth, [mid(b, 0.36), Math.PI / 2 - 1.3], [b.neck - 0.1, Math.PI / 2 + 0.9], 0.24, 0.06);
      k.ribbon(cloth, [b.neck - 0.1, Math.PI / 2 + 0.9], [mid(b, 0.4), Math.PI * 1.5], 0.24, 0.06);
    },
  },
  {
    id: 'poncho', name: 'Poncho', place: 'Peru', about: 'A warm blanket with a hole for your head, woven from llama or alpaca wool.', stars: 9,
    make(k, b) {
      k.around(12, t => lerp(b.neck + 0.01, mid(b, 0.62), t), (t, a) => k.at(b.neck) + 0.03 + (b.rx * 1.36 - k.at(b.neck)) * Math.pow(t, 0.8) + Math.abs(Math.sin(a)) * t * -0.06, ['#e2543b', P.zigzag(['#f6c445', '#2f8f83', '#ffffff', '#7b3fa0']), 0.5, 0.42]);
      k.ring('#f6c445', b.neck + 0.01, 0.03, 0.02);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2, r = b.rx * 1.36 + 0.02 - Math.abs(Math.sin(a)) * 0.06;
        k.put(new k.T.CylinderGeometry(0.012, 0.012, 0.09, 5), i % 2 ? '#f6c445' : '#2f8f83', Math.cos(a) * r, mid(b, 0.62) - 0.04, Math.sin(a) * r * (b.rz / b.rx));
      }
    },
  },
  {
    id: 'flamenco', name: 'Flamenco dress', place: 'Spain', about: 'Ruffles that swing when you dance and stamp your feet.', stars: 14,
    make(k, b) {
      const red: Cloth = ['#d9263a', P.dots('#ffffff', 0.12), 0.24];
      k.top(red);
      k.sleeves(red, 0.1, 1.3, '#ffffff');
      const n = 3;
      for (let i = n - 1; i >= 0; i--) {
        const y0 = lerp(b.waist, b.hem, i / n), y1 = lerp(b.waist, b.hem, (i + 1) / n) - 0.02;
        k.skirt(red, { from: b.waist, to: y1, flare: 0.52 + i * 0.26, pleats: 13, deep: 0.03 + 0.01 * i });
        k.around(2, t => lerp(y1 + 0.03, y1, t), (_, a) => k.at(b.waist) + (b.wide - k.at(b.waist)) * (0.52 + i * 0.26) + 0.015 + Math.sin(a * 13) * (0.03 + 0.01 * i), '#ffffff');
        if (y0 < b.hem) break;
      }
      petals3(k, '#ffffff', '#ffd34d', k.spot(b.neck - 0.05, Math.PI / 2 + 0.45, 0.06), 0.06);
    },
  },
  {
    id: 'party-dress', name: 'Sparkle dress', stars: 3,
    make(k, b) {
      const pink: Cloth = ['#f59ac0', P.stars('#ffe6f1'), 0.32];
      k.skirt('#ffd3e4', { flare: 1.06, pleats: 11, deep: 0.03 });
      k.skirt(pink, { to: b.hem + 0.07, flare: 0.86, pleats: 11, deep: 0.03, off: 0.05 });
      k.top('#ec6fa3');
      k.sleeves('#ffd3e4', 0.05, 1.45);
      k.ring('#ffffff', b.waist, 0.03, 0.05);
      k.bow('#ffffff', b.waist, 1, -Math.PI / 2);
      k.badge('#fff2a8', mid(b, 0.18), 0.07, 'heart');
    },
  },
  {
    id: 'school', name: 'School uniform', stars: 2, about: 'A white shirt and a blue pinafore, like in many Malaysian schools.',
    make(k, b) {
      k.top('#ffffff', b.neck, mid(b, 0.3));
      k.sleeves('#ffffff', 0.2, 1.24);
      k.ribbon('#1f8fa8', [b.neck, Math.PI / 2 + 0.55], [mid(b, 0.36), Math.PI / 2 + 0.45], 0.11);
      k.ribbon('#1f8fa8', [b.neck, Math.PI / 2 - 0.55], [mid(b, 0.36), Math.PI / 2 - 0.45], 0.11);
      k.top('#1f8fa8', mid(b, 0.22), b.waist, 0.045);
      k.skirt('#1f8fa8', { to: mid(b, 0.88), flare: 0.7, pleats: 12, deep: 0.022 });
      k.ring('#166f83', b.waist, 0.026, 0.05);
      k.badge(GOLD, mid(b, 0.28), 0.045, 'round');
    },
  },
  {
    id: 'doctor', name: 'Doctor coat', stars: 6,
    make(k, b) {
      k.top('#8fd0e6', b.neck, b.waist, 0.025);
      const y1 = mid(b, 0.86);
      k.around(16, t => lerp(b.neck, y1, t), t => { const y = lerp(b.neck, y1, t); return (y > b.waist ? k.at(y) : Math.max(k.at(y), lerp(k.at(b.waist), b.wide * 0.82, (b.waist - y) / (b.waist - y1)))) + 0.05; }, '#ffffff', Math.PI / 2 + 0.24, Math.PI * 2.5 - 0.24);
      k.sleeves('#ffffff', 0.9, 1.26);
      for (const s of [-1, 1]) k.ribbon('#f1f5f6', [b.neck, Math.PI / 2 + s * 0.62], [mid(b, 0.3), Math.PI / 2 + s * 0.24], 0.09, 0.065);
      const n = k.ring('#39424a', b.neck - 0.03, 0.017, 0.07);
      n.rotation.x = Math.PI / 2 + 0.28;
      const p = k.spot(mid(b, 0.36), Math.PI / 2 - 0.12, 0.08);
      k.put(new k.T.CylinderGeometry(0.05, 0.05, 0.03, 18), '#c9d2d8', ...p).rotation.x = Math.PI / 2;
      const q = k.spot(mid(b, 0.48), Math.PI / 2 + 0.62, 0.075);
      k.put(new k.T.BoxGeometry(0.03, 0.11, 0.02), '#e5484d', ...q);
      k.put(new k.T.BoxGeometry(0.11, 0.03, 0.02), '#e5484d', ...q);
    },
  },
  {
    id: 'astronaut', name: 'Space suit', stars: 15,
    make(k, b) {
      const suit: Cloth = ['#f4f6fb', P.puffs('rgba(150,165,200,.55)'), 1, 0.2];
      k.around(16, t => lerp(b.neck, b.hem + 0.04, t), t => k.at(lerp(b.neck, b.hem + 0.04, t)) + 0.07, suit);
      k.sleeves(['#f4f6fb', P.puffs('rgba(150,165,200,.55)'), 1, 0.12], 1, 1.42, '#ef6a3a');
      k.ring('#aeb8c9', b.neck, 0.05, 0.05);
      k.ring('#ef6a3a', b.waist - 0.04, 0.03, 0.07);
      const p = k.spot(mid(b, 0.3), Math.PI / 2, 0.11);
      const box = k.put(new k.T.BoxGeometry(0.3, 0.19, 0.06), '#d5dcea', ...p);
      box.rotation.x = -0.08;
      [['#e5484d', -0.09], ['#f5c542', 0], ['#3fa66a', 0.09]].forEach(([c, x]) => k.put(new k.T.SphereGeometry(0.024, 10, 8), c as string, x as number, 0.045, 0.035, box));
      k.put(new k.T.BoxGeometry(0.22, 0.05, 0.02), '#7fb6e6', 0, -0.035, 0.035, box);
    },
  },
  {
    id: 'hero', name: 'Hero suit', stars: 11,
    make(k, b) {
      k.around(14, t => lerp(b.neck, b.hem + 0.05, t), t => k.at(lerp(b.neck, b.hem + 0.05, t)) + 0.035, '#2f6bd6');
      k.sleeves('#2f6bd6', 1, 1.2, '#f2c43d');
      k.ring('#f2c43d', b.waist - 0.02, 0.036, 0.05);
      k.badge('#f2c43d', mid(b, 0.24), 0.15, 'round');
      k.badge('#e5484d', mid(b, 0.24), 0.1, 'star');
    },
  },
  {
    id: 'dino', name: 'Dinosaur suit', stars: 13,
    make(k, b) {
      const skin: Cloth = ['#6cbf5a', P.dots('#4f9d44', 0.13), 0.26];
      k.around(14, t => lerp(b.neck, b.hem + 0.04, t), t => k.at(lerp(b.neck, b.hem + 0.04, t)) + 0.05, skin);
      k.sleeves(skin, 1, 1.28);
      for (let i = 0; i < 4; i++) {
        const y = lerp(b.neck - 0.02, b.hem + 0.22, i / 3), p = k.spot(y, -Math.PI / 2, 0.08);
        const c = k.put(new k.T.ConeGeometry(0.085, 0.17, 4), '#f29b38', ...p);
        c.rotation.x = -Math.PI / 2 - (y - b.cy) * -0.9;
      }
      const bel = k.spot(mid(b, 0.48), Math.PI / 2, 0.035);
      k.put(new k.T.SphereGeometry(b.rx * 0.5, 20, 14), ['#f7efb2', P.bands('#e9dd92', 0.3), 1, 0.14], bel[0], bel[1], bel[2] - 0.05).scale.set(1, 1.1, 0.24);
    },
  },
  {
    id: 'football', name: 'Football kit', stars: 4,
    make(k, b) {
      k.top(['#ffffff', P.stripes('#f2b705', 0.5), 0.2], b.neck, mid(b, 0.56), 0.035);
      k.sleeves('#f2b705', 0.35, 1.24, '#1d1a18');
      k.ring('#1d1a18', b.neck, 0.022);
      k.around(6, t => lerp(mid(b, 0.54), mid(b, 0.86), t), t => k.at(lerp(mid(b, 0.54), mid(b, 0.86), t)) + 0.05, '#1d1a18');
      k.badge('#1d1a18', mid(b, 0.24), 0.06, 'round');
    },
  },
  {
    id: 'snow', name: 'Snow coat', stars: 8,
    make(k, b) {
      const puff: Cloth = ['#5aa3d8', P.puffs('rgba(20,60,110,.45)'), 1, 0.17];
      k.around(16, t => lerp(b.neck, mid(b, 0.8), t), t => k.at(lerp(b.neck, mid(b, 0.8), t)) + 0.09, puff);
      k.sleeves(['#5aa3d8', P.puffs('rgba(20,60,110,.45)'), 1, 0.13], 1, 1.48, '#ffffff');
      k.ring('#fffaf0', b.neck, 0.075, 0.04);
      k.ring('#fffaf0', mid(b, 0.8), 0.05, 0.08);
      k.ribbon('#fffaf0', [b.neck, Math.PI / 2], [mid(b, 0.78), Math.PI / 2 + 0.001], 0.05, 0.1);
    },
  },
]; // prettier-ignore

function petals3(k: Tailor, c: string, core: string, p: [number, number, number], r: number, par: Three.Object3D = k.out): void {
  const g = new k.T.Group();
  g.position.set(...p);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    k.put(new k.T.SphereGeometry(r * 0.62, 10, 8), c, Math.cos(a) * r, Math.sin(a) * r, 0, g).scale.z = 0.5;
  }
  k.put(new k.T.SphereGeometry(r * 0.5, 10, 8), core, 0, 0, r * 0.3, g);
  par.add(g);
}

/* hats are built around a head about 0.6 wide; each buddy scales them */
const HATS: Omit<Item, 'slot'>[] = [
  { id: 'bow', name: 'Big bow', stars: 0, make(k) {
    for (const s of [-1, 1]) { const l = k.put(new k.T.SphereGeometry(0.17, 18, 12), '#f0628f', s * 0.17, 0.1, 0.08); l.scale.set(1.15, 0.8, 0.5); l.rotation.z = s * 0.3; }
    k.put(new k.T.SphereGeometry(0.075, 14, 10), '#ffd0df', 0, 0.09, 0.13);
  } },
  { id: 'cap', name: 'Cap', stars: 0, make(k) {
    k.put(new k.T.SphereGeometry(0.33, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), '#3f82d6', 0, -0.02, 0);
    const v = k.put(new k.T.CylinderGeometry(0.27, 0.27, 0.03, 24, 1, false, -Math.PI / 2, Math.PI), '#ffce3a', 0, 0.0, 0.17); v.scale.z = 1.15;
    k.put(new k.T.SphereGeometry(0.04, 10, 8), '#ffce3a', 0, 0.32, 0);
  } },
  { id: 'flowers', name: 'Flower crown', stars: 2, make(k) {
    const r = k.put(new k.T.TorusGeometry(0.33, 0.035, 8, 30), '#5fb37a', 0, 0.02, 0); r.rotation.x = Math.PI / 2;
    ['#f7a1bd', '#ffe08a', '#ffffff', '#c3a6f0', '#ff9a7a', '#f7a1bd', '#ffe08a', '#ffffff', '#c3a6f0'].forEach((c, i, l) => { const a = (i / l.length) * Math.PI * 2 + Math.PI / 2; const g = new k.T.Group(); g.position.set(Math.cos(a) * 0.35, 0.05, Math.sin(a) * 0.35); g.lookAt(Math.cos(a) * 3, 0.3, Math.sin(a) * 3); k.out.add(g); petals3(k, c, '#f6b73c', [0, 0, 0.02], 0.062, g); });
  } },
  { id: 'songkok', name: 'Songkok', place: 'Malaysia', stars: 4, make(k) {
    const m = k.put(new k.T.CylinderGeometry(0.29, 0.31, 0.24, 32), '#23201f', 0, 0.1, 0); m.scale.z = 1.1;
    const t = k.put(new k.T.CylinderGeometry(0.295, 0.295, 0.015, 32), '#35302e', 0, 0.225, 0); t.scale.z = 1.1;
  } },
  { id: 'non-la', name: 'Leaf hat', place: 'Vietnam', stars: 6, make(k) {
    k.put(new k.T.ConeGeometry(0.56, 0.4, 40, 1, true), ['#e9cf94', P.bands('#d9b973', 0.2), 1, 0.11], 0, 0.14, 0);
  } },
  { id: 'crown', name: 'Crown', stars: 10, make(k) {
    const gold = k.mat('#f1bd38', { metalness: 0.45, roughness: 0.35, side: k.T.DoubleSide });
    k.put(new k.T.CylinderGeometry(0.3, 0.27, 0.17, 30, 1, true), gold, 0, 0.09, 0);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + Math.PI / 2; k.put(new k.T.ConeGeometry(0.075, 0.17, 10), gold, Math.cos(a) * 0.285, 0.25, Math.sin(a) * 0.285); k.put(new k.T.SphereGeometry(0.034, 10, 8), ['#e5484d', '#3f82d6', '#3fa66a'][i % 3]!, Math.cos(a) * 0.29, 0.35, Math.sin(a) * 0.29); }
  } },
  { id: 'grad', name: 'Graduation cap', stars: 20, make(k) {
    k.put(new k.T.CylinderGeometry(0.27, 0.29, 0.17, 28), '#2a2f55', 0, 0.06, 0);
    const b = k.put(new k.T.BoxGeometry(0.62, 0.03, 0.62), '#343b6b', 0, 0.16, 0); b.rotation.y = Math.PI / 4;
    k.put(new k.T.CylinderGeometry(0.008, 0.008, 0.3, 6), GOLD, 0.3, 0.03, 0.08).rotation.z = 0.12; k.put(new k.T.ConeGeometry(0.035, 0.1, 8), GOLD, 0.318, -0.14, 0.08);
  } },
  { id: 'chef', name: 'Chef hat', stars: 5, make(k) {
    k.put(new k.T.CylinderGeometry(0.27, 0.26, 0.2, 28), '#ffffff', 0, 0.08, 0);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; k.put(new k.T.SphereGeometry(0.15, 14, 10), '#ffffff', Math.cos(a) * 0.18, 0.25, Math.sin(a) * 0.18); }
    k.put(new k.T.SphereGeometry(0.19, 14, 10), '#ffffff', 0, 0.3, 0);
  } },
  { id: 'headphones', name: 'Quiet headphones', stars: 3, about: 'Headphones that make loud places softer.', make(k, b, kind) {
    const w = kind === 'pip' ? 0.6 : 0.74, drop = kind === 'pip' ? -0.4 : -0.5;
    const a = k.put(new k.T.TorusGeometry(w, 0.04, 10, 40, Math.PI), '#4a5560', 0, drop, 0); a.scale.y = kind === 'pip' ? 0.82 : 0.86;
    for (const s of [-1, 1]) { const e = k.put(new k.T.CylinderGeometry(0.17, 0.17, 0.1, 24), '#ff7a59', s * w, drop, 0); e.rotation.z = Math.PI / 2; k.put(new k.T.CylinderGeometry(0.1, 0.1, 0.12, 20), '#ffe2d8', s * w, drop, 0).rotation.z = Math.PI / 2; }
    void b;
  } },
  { id: 'beret', name: 'Beret', place: 'France', stars: 7, make(k) {
    const m = k.put(new k.T.SphereGeometry(0.36, 26, 16), '#d63a4a', 0.05, 0.05, 0); m.scale.set(1.1, 0.36, 1.05); m.rotation.z = -0.18;
    k.put(new k.T.CylinderGeometry(0.012, 0.016, 0.08, 8), '#b32d3b', 0.02, 0.2, 0);
  } },
  { id: 'party-hat', name: 'Party hat', stars: 1, make(k) {
    k.put(new k.T.ConeGeometry(0.25, 0.56, 30, 1, true), ['#8a6be0', P.stripes('#ffd84d', 0.4), 0.17], 0, 0.28, 0);
    k.put(new k.T.SphereGeometry(0.08, 14, 10), '#ff7a9c', 0, 0.58, 0);
  } },
  { id: 'helmet', name: 'Space helmet', stars: 18, make(k, b, kind) {
    const r = kind === 'pip' ? 0.8 : 0.98, y = kind === 'pip' ? -0.5 : -0.62;
    const m = k.put(new k.T.SphereGeometry(r, 32, 22), k.mat('#cfeaff', { transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false, side: k.T.FrontSide }), 0, y, 0); m.castShadow = false; m.renderOrder = 3;
    const t = k.put(new k.T.TorusGeometry(r * 0.72, 0.05, 10, 36), '#dfe5f0', 0, y - r * 0.68, 0); t.rotation.x = Math.PI / 2;
    void b;
  } },
]; // prettier-ignore

const FACES: Omit<Item, 'slot'>[] = [
  { id: 'round-glasses', name: 'Round glasses', stars: 0, make: (k, b) => frames(k, b, '#3b3f4a', 'round') },
  { id: 'heart-glasses', name: 'Heart glasses', stars: 3, make: (k, b) => frames(k, b, '#ef5c86', 'heart', '#ff9fbb') },
  { id: 'star-glasses', name: 'Star glasses', stars: 6, make: (k, b) => frames(k, b, '#f2b51d', 'star', '#ffe58a') },
  { id: 'sunglasses', name: 'Sunglasses', stars: 4, make: (k, b) => frames(k, b, '#23262e', 'square', '#30364a') },
];

function frames(k: Tailor, b: Body, c: string, shape: 'round' | 'heart' | 'star' | 'square', lens?: string): void {
  const [x, y, z, r] = b.eye,
    { T } = k;
  for (const s of [-1, 1]) {
    const sh = new T.Shape();
    if (shape === 'round') sh.absarc(0, 0, r, 0, Math.PI * 2, false);
    else if (shape === 'square') {
      const w = r * 1.12, h = r * 0.82, q = r * 0.34;
      sh.moveTo(-w + q, h);
      sh.lineTo(w - q, h);
      sh.quadraticCurveTo(w, h, w, h - q);
      sh.quadraticCurveTo(w, -h, w * 0.3, -h);
      sh.lineTo(-w * 0.3, -h);
      sh.quadraticCurveTo(-w, -h, -w, h - q);
      sh.quadraticCurveTo(-w, h, -w + q, h);
    } else if (shape === 'heart') {
      sh.moveTo(0, -r);
      sh.bezierCurveTo(-r * 1.7, r * 0.1, -r * 0.9, r * 1.25, 0, r * 0.5);
      sh.bezierCurveTo(r * 0.9, r * 1.25, r * 1.7, r * 0.1, 0, -r);
    } else
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 + Math.PI / 2, q = i % 2 ? r * 0.66 : r * 1.25;
        if (i) sh.lineTo(Math.cos(a) * q, Math.sin(a) * q);
        else sh.moveTo(Math.cos(a) * q, Math.sin(a) * q);
      }
    const g = new T.Group();
    g.position.set(s * x, y, z + 0.03);
    g.rotation.y = s * Math.atan2(x, z) * 0.72;
    const line = sh.getPoints(18).map(p => new T.Vector3(p.x, p.y, 0));
    k.put(new T.TubeGeometry(new T.CatmullRomCurve3(line, true, 'catmullrom', shape === 'star' ? 0.02 : 0.4), 90, r * 0.1, 8, true), c, 0, 0, 0, g);
    const m = k.put(new T.ShapeGeometry(sh, 18), k.mat(lens ?? '#dff1ff', { transparent: true, opacity: lens ? 0.62 : 0.22, roughness: 0.1, depthWrite: false }), 0, 0, 0, g);
    m.castShadow = false;
    k.out.add(g);
  }
  const br = k.put(new T.TorusGeometry(r * 0.24, r * 0.09, 6, 14, Math.PI), c, 0, y, z + 0.05 + r * 0.12);
  br.scale.x = Math.max(0.6, (x - r) / (r * 0.24));
} // prettier-ignore

const BACKS: Omit<Item, 'slot'>[] = [
  { id: 'cape', name: 'Cape', stars: 0, make(k, b) {
    const y1 = b.hem + 0.08;
    k.around(14, t => lerp(b.neck, y1, t), (t, a) => k.at(b.neck) + 0.06 + (b.wide * 1.02 - k.at(b.neck)) * Math.pow(t, 0.8) + Math.sin(a * 9) * 0.03 * t, '#e2374a', Math.PI + 0.35, Math.PI * 2 - 0.35);
    k.ring(GOLD, b.neck, 0.026, 0.045);
  } },
  { id: 'butterfly', name: 'Butterfly wings', stars: 5, make(k, b) { wings(k, b, ['#f78fb3', '#ffd166'], '#7a3b8f'); } },
  { id: 'bee-wings', name: 'Bee wings', stars: 7, make(k, b) { wings(k, b, ['#dff3ff', '#ffffff'], '#8fb8cf', 0.6); } },
  { id: 'backpack', name: 'School bag', stars: 2, make(k, b) {
    const p = k.spot(mid(b, 0.36), -Math.PI / 2, 0.14);
    const m = k.put(new k.T.SphereGeometry(0.28, 22, 16), '#f0803c', ...p); m.scale.set(1, 1.1, 0.62);
    const q = k.put(new k.T.SphereGeometry(0.17, 18, 12), '#ffd166', p[0], p[1] - 0.1, p[2] - 0.13); q.scale.set(1, 0.72, 0.5);
    for (const s of [-1, 1]) k.ribbon('#c9622a', [b.neck, Math.PI / 2 + s * 0.62], [mid(b, 0.52), Math.PI / 2 + s * 1.15], 0.07, 0.075);
  } },
]; // prettier-ignore

function wings(k: Tailor, b: Body, cs: [string, string], edge: string, opacity = 1): void {
  const { T } = k,
    y = mid(b, 0.12),
    z = -(k.at(y) * b.rz) / b.rx - 0.04,
    big = b.rx * (b.crown[2] > 1 ? 2.1 : 1.5);
  for (const s of [-1, 1]) {
    const g = new T.Group();
    g.position.set(s * 0.05, y, b.cz + z);
    g.rotation.y = s * 0.42;
    (
      [
        [0.2, 0.62, 0.95, 0.55, cs[0]],
        [-0.12, 0.44, 0.66, 0.46, cs[1]],
      ] as const
    ).forEach(([dy, dx, w, h, c], i) => {
      for (const [m, col, d] of [[1.1, edge, 0], [1, c, 0.012]] as const) {
        const e = k.put(new T.SphereGeometry(0.5, 24, 16), k.mat(col, { transparent: opacity < 1, opacity, roughness: 0.6 }), s * dx * big * 0.78, dy * big, -d, g);
        e.scale.set(w * big * m, h * big * m * 1.4, 0.05 + d);
        e.rotation.z = s * (i ? -0.5 : 0.45);
      }
    });
    k.out.add(g);
    g.name = 'wing' + s;
  }
} // prettier-ignore

export const WARDROBE: Item[] = [
  ...OUTFITS.map(x => ({ ...x, slot: 'outfit' as const })),
  ...HATS.map(x => ({ ...x, slot: 'hat' as const })),
  ...FACES.map(x => ({ ...x, slot: 'face' as const })),
  ...BACKS.map(x => ({ ...x, slot: 'back' as const })),
];
export const itemById = (id: string | undefined): Item | undefined => WARDROBE.find(x => x.id === id);

interface Parts {
  torso: Three.Object3D;
  head: Three.Object3D;
  extras?: Three.Object3D[];
}

function drop(o: Three.Object3D): void {
  o.traverse(x => {
    const m = x as Three.Mesh;
    m.geometry?.dispose?.();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const q of mats) {
      (q as Three.MeshStandardMaterial).map?.dispose();
      q.dispose();
    }
  });
  o.parent?.remove(o);
}

/** Put clothes on a buddy. Calling it again changes them; an empty wear takes everything off. */
export function dress(T: THREE, kind: Kind, parts: Parts, wear: Wear | null | undefined, srgb = true): void {
  const b = BODY[kind];
  for (const host of [parts.torso, parts.head]) for (const c of [...host.children]) if (c.name === 'wear') drop(c);
  const on = wear ?? {};
  for (const e of parts.extras ?? []) e.visible = !on.outfit;
  for (const slot of ['outfit', 'back', 'hat', 'face'] as const) {
    const item = itemById(on[slot]);
    if (!item || item.slot !== slot) continue;
    const k = new Tailor(T, b, srgb);
    item.make(k, b, kind);
    k.out.name = 'wear';
    if (slot === 'hat') {
      k.out.position.set(0, b.crown[0], b.crown[1]);
      k.out.scale.setScalar(b.crown[2]);
    }
    (slot === 'hat' || slot === 'face' ? parts.head : parts.torso).add(k.out);
  }
}
