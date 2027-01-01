/* The home that is near the child: its rooms, furniture, doors, glass and light. All homes have the same plan, but
   every one has its own colours; only the nearest one is really there. */
import { Matrix4, Mesh, type RawShaderMaterial, Vector3 } from 'three-now';
import { material, U } from '../engine/gl';
import { clamp, damp } from '../engine/maths';
import { drawAt, type Stage } from '../engine/stage';
import { Many, plainLook } from '../move/look';
import type { Indoor, Solid } from '../town/build';
import { hex, type Rgb } from '../town/geo';
import { ruleOf, type Split } from '../town/look';
import { BLOCKED, BOXES, BULBS, DEEP, DOORS, FURNITURE, HIGH, PANES, segments, toHome, toTown, WALLS, WIDE } from './plan';
import { blanket, doorLeaf, glass, inside, pillow } from './shell';
import type { Put3, Things } from './things';

const X = WIDE / 2,
  Z = DEEP / 2,
  /** from how far away one can look into the rooms */
  SEE = 42;

const GLASS_V = `in vec4 aPos,aNor; out vec3 vP,vN; void main(){vP=(modelMatrix*vec4(aPos.xyz*.01,1.)).xyz;vN=mat3(modelMatrix)*aNor.xyz;place(vP,vP);}`;
/* a clean pane: it mirrors the more, the flatter one looks at it */
const GLASS_F = `in vec3 vP,vN; void main(){vec3 v=normalize(uEye-vP),n=normalize(vN);float side=dot(v,n);if(side<0.)n=-n;float c=abs(side),f=.04+.96*pow(1.-c,5.);f=min(f*1.9,1.);
  vec2 j=texture(uNoise,vP.xy*.13+vP.z*.13).rg-.5;vec3 r=reflect(-v,normalize(n+vec3(j.x,0.,j.y)*.02)),e=uProbeOn>.5?textureLod(uProbe,r,1.).rgb:skyAt(normalize(vec3(r.x,abs(r.y)+.02,r.z)));
  if(side<0.&&uHome.z>1.5)f*=mix(.5,1.,uNight);float h=pow(sat(dot(r,uSun)),900.)*8.;o0=vec4(through(e*.85+uSunE*h,vP),clamp(f+h*.1,.03,1.));o1=vec4(0.);o2=vec4(0.);}`;

export interface Style {
  /** colours of sofa, armchair, rug, curtains, chairs, cupboard */
  sofa: Rgb;
  curtain: Rgb;
  rug: Rgb;
  door: Rgb;
}
const W: Rgb = [1, 1, 1],
  ZERO = new Vector3();
export const STYLES: Readonly<Record<string, Style>> = {
  family: { sofa: [0.62, 0.82, 0.86], curtain: [1.1, 0.95, 0.72], rug: W, door: hex(0x9c3f2b) },
  flat: { sofa: [0.95, 0.72, 0.5], curtain: [0.75, 0.95, 0.85], rug: [0.8, 1, 1.2], door: hex(0x2f5d62) },
  shophouse: { sofa: [0.55, 0.42, 0.36], curtain: [1, 0.8, 0.6], rug: [1.1, 0.85, 0.7], door: hex(0x1f4d3a) },
  terrace: { sofa: [0.6, 0.8, 0.62], curtain: W, rug: [0.8, 1.1, 0.8], door: hex(0x35506b) },
  corner: { sofa: [0.95, 0.62, 0.62], curtain: [1.1, 0.9, 0.95], rug: [1.1, 0.8, 0.9], door: hex(0x5a4632) },
  riverflat: { sofa: [0.5, 0.62, 0.9], curtain: [0.85, 0.95, 1.15], rug: [0.7, 0.8, 1.2], door: hex(0x24384e) },
  hill: { sofa: [0.8, 0.8, 0.8], curtain: [1.1, 1.1, 1.05], rug: [0.9, 0.9, 0.9], door: hex(0x1d1f22) },
};

/** what a child bumps into in every home */
export function homeSolids(h: Indoor, things: Pick<Things, 'room'>): Solid[] {
  const out: Solid[] = [],
    put = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number): void => {
      const [a, b] = toTown(h, x0, z0),
        [c, d] = toTown(h, x1, z1);
      out.push({ x0: Math.min(a, c), x1: Math.max(a, c), z0: Math.min(b, d), z1: Math.max(b, d), y0: h.y + y0, y1: h.y + y1 });
    };
  for (const w of WALLS) {
    const long = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
      dx = (w.b[0] - w.a[0]) / long,
      dz = (w.b[1] - w.a[1]) / long,
      t = w.thick / 2;
    for (const s of segments(w)) {
      const ax = w.a[0] + dx * s.a,
        az = w.a[1] + dz * s.a,
        bx = w.a[0] + dx * s.b,
        bz = w.a[1] + dz * s.b,
        ex = Math.abs(dz) * t,
        ez = Math.abs(dx) * t;
      put(Math.min(ax, bx) - ex, Math.min(az, bz) - ez, Math.max(ax, bx) + ex, Math.max(az, bz) + ez, -0.3, HIGH + 0.3);
    }
    // over the doors the wall goes on: the camera must not look through it
    for (const q of w.holes)
      if (q.kind !== 'window' && q.y1 < HIGH) {
        const ax = w.a[0] + dx * (q.at - q.w / 2),
          az = w.a[1] + dz * (q.at - q.w / 2),
          bx = w.a[0] + dx * (q.at + q.w / 2),
          bz = w.a[1] + dz * (q.at + q.w / 2),
          ex = Math.abs(dz) * t,
          ez = Math.abs(dx) * t;
        put(Math.min(ax, bx) - ex, Math.min(az, bz) - ez, Math.max(ax, bx) + ex, Math.max(az, bz) + ez, q.y1, HIGH + 0.3);
      }
  }
  put(-X, -Z, X, Z, HIGH, HIGH + 0.3);
  for (const f of FURNITURE)
    if (f.solid) {
      const r = things.room(f);
      put(r.x0, r.z0, r.x1, r.z1, r.y0, r.y1);
    }
  for (const [x0, z0, x1, z1, y] of BLOCKED) put(x0, z0, x1, z1, 0, y);
  return out;
}

interface Kept {
  shell: Mesh;
  things: Mesh;
  /** the same furniture in simple shapes, for shadows and for what shines */
  plain: Mesh;
  pane: Mesh;
}
export class Indoors {
  /** the home that is drawn now */
  now: Indoor | null = null;
  /** the child is inside of it */
  within = false;
  /** light switches: null = by itself in the evening */
  lamps: number | null = null;
  readonly solids: Solid[];
  /** how far open every door of the near home is */
  readonly open = DOORS.map(() => 0);
  /** a door that somebody has locked or holds shut */
  shut = false;
  /** the bed: neat or not */
  neat = true;
  private readonly kept = new Map<string, Kept>();
  private readonly dark: { h: Indoor; m: Mesh }[];
  private readonly shape = inside().build(ruleOf);
  private readonly pane = glass().build();
  private readonly paneLook: RawShaderMaterial;
  private readonly leaf: Many;
  private readonly leafIn: Many;
  private readonly cover: [Many, Many];
  private readonly pillow: Many;
  private bulb = 0;
  private readonly m = new Matrix4();
  private readonly was = new Map<string, Matrix4>();
  /** called when a door starts to move */
  creak: () => void = () => undefined;

  constructor(
    private readonly stage: Stage,
    private readonly things: Things,
    readonly homes: readonly Indoor[],
    private readonly look: Split,
  ) {
    this.solids = homes.flatMap(h => homeSolids(h, things));
    this.paneLook = material(GLASS_V, GLASS_F, {}, { transparent: true, depthWrite: false, side: 2 });
    // from far away a window is just dark glass
    this.dark = homes.map(h => {
      const m = new Mesh(this.pane, look.main[2]);
      this.lay(m, h);
      stage.add(m, null, true);
      return { h, m };
    });
    const ride = plainLook();
    this.leaf = new Many(stage, [doorLeaf(DOORS[0]!.w, true).build()], ride.main, ride.shade, homes.length, 1.5);
    this.leafIn = new Many(stage, [doorLeaf(DOORS[1]!.w, false).build()], ride.main, ride.shade, 4, 1.5);
    this.cover = [true, false].map(k => new Many(stage, [blanket(k).build()], ride.main, ride.shade, 1, 1.6)) as [Many, Many];
    this.pillow = new Many(stage, [pillow().build()], ride.main, ride.shade, 2, 0.5);
  }
  private lay(m: Mesh, h: Indoor): void {
    m.position.set(h.x, h.y, h.z);
    m.rotation.y = h.turn;
    m.matrixAutoUpdate = true;
    m.updateMatrixWorld(true);
  }
  /** furniture of one home as one single shape */
  private get(h: Indoor): Kept {
    let k = this.kept.get(h.id);
    if (k) return k;
    const s = STYLES[h.id] ?? STYLES.family!,
      tint: Partial<Record<string, Rgb>> = { sofa: s.sofa, curtain: s.curtain, rug: s.rug },
      list: Put3[] = FURNITURE.map(f => ({ ...f, tint: f.tint ?? tint[f.t] })),
      shell = new Mesh(this.shape, this.look.main),
      things = new Mesh(this.things.geometry(list), this.things.looks.still.main),
      plain = new Mesh(this.things.geometry(list, true), this.things.looks.still.main),
      pane = new Mesh(this.pane, this.paneLook);
    for (const m of [shell, things, plain, pane]) {
      this.lay(m, h);
      m.frustumCulled = false;
      drawAt(m, m === shell ? 0.5 : 0);
    }
    this.stage.add(shell, this.look.shade, true);
    this.stage.add(things, null);
    this.stage.add(plain, this.things.looks.still.shade, true);
    plain.layers.disable(0);
    pane.renderOrder = 2;
    pane.matrixAutoUpdate = false;
    this.stage.clear.add(pane);
    k = { shell, things, plain, pane };
    this.kept.set(h.id, k);
    return k;
  }
  /** is this place in a home? */
  at(x: number, z: number, y = 1e9, more = 0): Indoor | null {
    for (const h of this.homes) {
      const [a, b] = toHome(h, x, z);
      if (Math.abs(a) < X + more && Math.abs(b) < Z + more && (y === 1e9 || (y > h.y - 1 && y < h.y + HIGH))) return h;
    }
    return null;
  }

  /** @param me feet of the child; @param night 0 to 1 */
  update(dt: number, eye: Vector3, me: { x: number; y: number; z: number }, night: number): void {
    let best: Indoor | null = null,
      far = 1e9;
    for (const h of this.homes) {
      const [a, b] = toHome(h, eye.x, eye.z),
        d = Math.hypot(Math.max(0, Math.abs(a) - X), Math.max(0, Math.abs(b) - Z), Math.max(0, eye.y - h.y - 6));
      if (d < far) {
        far = d;
        best = h;
      }
    }
    const near = far < SEE ? best : null;
    if (near !== this.now) {
      this.now = near;
      this.open.fill(0);
      this.lamps = null;
      this.was.clear();
      if (near) this.light(near);
    }
    this.within = !!near && this.at(me.x, me.z, me.y) === near;
    for (const [id, k] of this.kept) for (const m of [k.shell, k.things, k.plain, k.pane]) m.visible = id === near?.id;
    if (near) for (const m of Object.values(this.get(near))) m.visible = true;
    for (const { h, m } of this.dark) m.visible = h !== near && Math.hypot(h.x - eye.x, h.z - eye.z) < 420;
    const want = this.lamps ?? clamp(night * 1.4 - 0.1);
    this.bulb = damp(this.bulb, want, 9, dt);
    U.uHome.value.set(near?.y ?? 0, (near?.y ?? 0) + HIGH, near ? (this.within ? 2 : 1) : 0, 0);
    if (near) this.shine(this.bulb < 0.01 ? 0 : this.bulb * 1.7);

    for (const k of [this.leaf, this.leafIn, ...this.cover, this.pillow]) k.begin();
    for (const h of this.homes) {
      if (Math.hypot(h.x - eye.x, h.z - eye.z) > 160) continue;
      const c = STYLES[h.id]?.door ?? W;
      DOORS.forEach((d, i) => {
        if (h !== near && !d.front) return;
        let k = 0;
        if (h === near) {
          const [a, b] = toHome(h, me.x, me.z),
            mx = d.front ? d.x + d.w / 2 : 0.96,
            mz = d.front ? d.z : d.z + d.w / 2,
            close = Math.hypot(a - mx, b - mz) < 1.75 && Math.abs(me.y - h.y) < 1.5 && !(d.front && this.shut);
          // rooms stay open once somebody has gone in, the front door falls shut again
          const goal = close || (!d.front && this.open[i]! > 0.6) ? 1 : 0;
          if (goal && this.open[i]! < 0.02) this.creak();
          this.open[i] = damp(this.open[i]!, goal, goal ? 5 : 3, dt);
          k = this.open[i]!;
        }
        // the hand lets the front door swing in; the others roll to the side
        const angle = d.front ? 1.75 * k : -Math.PI / 2,
          [x, z] = toTown(h, d.x, d.front ? d.z : d.z + 0.9 * k);
        this.put(d.front ? this.leaf : this.leafIn, h.id + d.id, x, h.y, z, h.turn + angle, d.front ? c : [0.84, 0.83, 0.8]);
      });
    }
    if (near) {
      const lie = (many: Many, key: string, x: number, y: number, z: number, turn = 0, c: Rgb = W): void => {
        const [a, b] = toTown(near, x, z);
        this.put(many, key, a, near.y + y, b, near.turn + turn, c);
      };
      lie(this.cover[this.neat ? 0 : 1], 'cover', 4.95, 0, 0.72);
      if (this.neat) lie(this.pillow, 'pillow', 4.95, 0.5, 1.02);
      else lie(this.pillow, 'pillow', 4.7, 0.5, 1.12, 0.5);
    }
  }
  private put(many: Many, key: string, x: number, y: number, z: number, turn: number, c: Rgb): void {
    this.m.makeRotationY(turn).setPosition(x, y, z);
    const was = this.was.get(key) ?? this.m.clone();
    many.put(this.m, was, c, [0, 0, 0, 0]);
    this.was.set(key, was.copy(this.m));
  }
  private order: number[] = [];
  /** light of the sky on a surface that looks this way; the same rule as around() in the shader */
  private static sky(x: number, y: number, z: number, out: Vector3): Vector3 {
    const f = U.uSunFlat.value,
      s = U.uSH.value,
      a = x * f.x + z * f.y,
      b = x * -f.y + z * f.x;
    out.copy(s[0]!).addScaledVector(s[1]!, y).addScaledVector(s[2]!, b).addScaledVector(s[3]!, a);
    out
      .addScaledVector(s[4]!, a * y)
      .addScaledVector(s[5]!, y * b)
      .addScaledVector(s[6]!, 3 * b * b - 1);
    out.addScaledVector(s[7]!, a * b).addScaledVector(s[8]!, a * a - y * y);
    return out.max(ZERO);
  }
  /** what every window and every lamp gives in this picture */
  private shine(lamps: number): void {
    const sum = [0, 1, 2, 3].map(() => new Vector3()),
      sun = U.uSun.value;
    PANES.forEach((p, j) => {
      const i = this.order[j]!,
        b = U.uPaneB.value[i]!,
        l = Math.hypot(1, 0.35),
        L = Indoors.sky(b.x / l, 0.35 / l, b.y / l, U.uPaneL.value[i]!).multiplyScalar((p.part * p.w * p.h) / Math.PI),
        grey = L.x * 0.2126 + L.y * 0.7152 + L.z * 0.0722;
      // the eye takes the blue of the sky for white
      L.set((L.x * 0.4 + grey * 0.6) * 1.07, L.y * 0.4 + grey * 0.6, (L.z * 0.4 + grey * 0.6) * 0.92);
      sum[p.room]!.add(L).addScaledVector(U.uSunE.value, Math.max(0, sun.x * b.x + sun.z * b.y) * p.w * p.h * p.part * 0.09);
      L.multiplyScalar(6.4);
    });
    sum.forEach((s, r) => {
      const k = r ? 1.05 : 0.55;
      // a bathroom has its light on whenever somebody is there
      U.uRoomL.value[r]!.set(s.x * k * 1.05, s.y * k, s.z * k * 0.93, r === 3 ? Math.max(lamps, 1.45) : lamps);
    });
  }
  /** corners of all openings in the outer walls of the home that is near */
  openings(): number[][] {
    const h = this.now;
    if (!h) return [];
    const out: number[][] = [];
    for (const w of WALLS) {
      if (!w.outer) continue;
      const long = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
        dx = (w.b[0] - w.a[0]) / long,
        dz = (w.b[1] - w.a[1]) / long;
      for (const q of w.holes) {
        if (q.kind === 'door' && this.open[0]! < 0.02) continue;
        const P = (t: number, y: number): [number, number, number] => {
          const [x, z] = toTown(h, w.a[0] + dx * t, w.a[1] + dz * t);
          return [x, h.y + y, z];
        };
        out.push([...P(q.at - q.w / 2, q.y0), ...P(q.at + q.w / 2, q.y0), ...P(q.at + q.w / 2, q.y1), ...P(q.at - q.w / 2, q.y1)]);
      }
    }
    return out;
  }
  private light(h: Indoor): void {
    BOXES.forEach((b, i) => {
      const [x0, z0] = toTown(h, b.x0, b.z0),
        [x1, z1] = toTown(h, b.x1, b.z1);
      U.uRoom.value[i]!.set(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1));
    });
    for (const v of U.uPaneB.value) v.set(0, 0, 0, 0);
    for (const v of U.uBulb.value) v.set(0, 0, 0, 0);
    const next = [0, 1, 2, 3].map(r => r * 3),
      lamp = [0, 1, 2, 3].map(r => r * 2);
    this.order = PANES.map(p => next[p.room]!++);
    PANES.forEach((p, j) => {
      const i = this.order[j]!;
      const [x, z] = toTown(h, p.x, p.z),
        [ox, oz] = toTown({ x: 0, z: 0, turn: h.turn }, p.nx, p.nz);
      U.uPaneA.value[i]!.set(x, h.y + p.y, z, p.room);
      U.uPaneB.value[i]!.set(ox, oz, p.w * p.h, 0);
    });
    BULBS.forEach(b => {
      const [x, z] = toTown(h, b.x, b.z);
      U.uBulb.value[lamp[b.room]!++]!.set(x, h.y + b.y, z, 1);
    });
  }
}
