/* The camera follows like a person with a steady hand: behind the child, further back at speed, never inside a wall. */
import { type PerspectiveCamera, Vector3 } from 'three-now';
import { clamp, damp, lerp, turn as way } from '../engine/maths';
import type { World } from '../move/world';
import type { Input } from './input';

/** Everything closer than this is not drawn. Far things need fine numbers high up, in a plane or on a mountain, but
    the line always stays well in front of the child, and in a room it never comes near anybody. */
export const cutAt = (high: number, far: number, home: boolean): number =>
  home ? 0.18 : clamp(Math.min((high - 30) / 90, (far - 0.5) * 0.5), 0.18, 1.6);

export type View = 'foot' | 'car' | 'boat' | 'plane' | 'face';
export class Eye {
  /** direction it looks, and how far down */
  yaw = Math.PI;
  tip = 0.16;
  private far = 4;
  private zoom = 1;
  private readonly at = new Vector3();
  private first = true;
  private free = 1;
  private shake = 0;
  private rear = 0;
  /** the way the child looks while its hands work at home: the camera goes to the side, so one sees what they do */
  work: number | null = null;
  private side = 0;
  constructor(
    readonly cam: PerspectiveCamera,
    private readonly world: World,
  ) {}
  /** the next picture starts at a new place */
  jump(): void {
    this.first = true;
  }
  /** lets the view swing behind a car or a boat at once */
  still(): void {
    this.free = 1;
  }
  /** looks at one thing. `shift` keeps it in the part of the picture that no sheet covers (half pictures) */
  look(from: readonly [number, number, number], at: readonly [number, number, number], fov: number, shift: { x: number; y: number }): void {
    const c = this.cam;
    c.position.set(...from);
    c.up.set(0, 1, 0);
    c.lookAt(...at);
    c.fov = fov;
    c.near = 0.18;
    this.aside(shift);
    this.first = true;
  }
  private aside(s: { x: number; y: number }): void {
    const k = Math.tan((this.cam.fov * Math.PI) / 360);
    if (s.x) this.cam.rotateY(-Math.atan(s.x * k));
    if (s.y) this.cam.rotateX(-Math.atan(s.y * k * 2));
  }
  update(
    dt: number,
    i: Input,
    v: View,
    t: { x: number; y: number; z: number; turn: number; v: number; long: number; high: number },
    calm: boolean,
    shift: { x: number; y: number },
  ): void {
    const mouse = i.touch ? 0.0062 : 0.0046;
    this.yaw -= i.dragX * mouse;
    this.tip = clamp(this.tip + i.dragY * mouse * 0.75, v === 'plane' ? -0.9 : -0.42, 1.25);
    this.zoom = clamp(this.zoom + i.zoom * 0.22, 0.55, 2.4);
    i.dragX = i.dragY = i.zoom = 0;
    const speed = Math.abs(t.v);
    // it swings back behind a car by itself
    if (v !== 'foot' && v !== 'face' && i.still > 1.1) {
      // looks back only when it really drives backwards for a while
      this.rear = t.v < -1.5 ? this.rear + dt : 0;
      const back = this.rear > 1.2 ? t.turn + Math.PI : t.turn;
      this.yaw += way(this.yaw, back) * (1 - Math.exp(-dt * (v === 'plane' ? 2.2 : 1.1 + clamp(speed / 12) * 1.7)));
      this.tip = damp(this.tip, v === 'plane' ? 0.13 : v === 'boat' ? 0.2 : 0.17, 0.9, dt);
    } else if (v === 'foot' && i.still > 2.2 && speed > 0.6) {
      const d = way(this.yaw, t.turn);
      if (Math.abs(d) < 2.3) this.yaw += d * (1 - Math.exp(-dt * 0.55));
    }
    const home = v === 'foot' ? this.world.room(t.x, t.z, t.y + 0.5) : null;
    if (home && this.work !== null && i.still > 0.6) {
      const room = (s: number): number => {
        const a = this.work! + s * 0.95;
        return Math.min(
          this.world.free(t.x, t.y + t.high, t.z, t.x - Math.sin(a) * 1.7, t.y + t.high + 0.6, t.z - Math.cos(a) * 1.7),
          this.world.within(home, t.x, t.z, t.x - Math.sin(a) * 1.7, t.z - Math.cos(a) * 1.7),
        );
      };
      if (!this.side) this.side = room(1) > room(-1) + 0.05 ? 1 : room(-1) > room(1) + 0.05 ? -1 : way(this.work, this.yaw) < 0 ? -1 : 1;
      this.yaw += way(this.yaw, this.work + this.side * 0.95) * (1 - Math.exp(-dt * 3.2));
      this.tip = damp(this.tip, 0.42, 3, dt);
    } else this.side = 0;
    const base = home
        ? this.side
          ? 1.55
          : 2.5
        : v === 'foot'
          ? 3.7
          : v === 'car'
            ? t.long * 0.95 + 1.9
            : v === 'boat'
              ? t.long * 1.25 + 2.4
              : v === 'plane'
                ? 12.5
                : 2.6,
      want = base * this.zoom * (1 + (v === 'foot' || v === 'face' ? 0 : clamp(speed / 60) * 0.3)),
      eyeY = home
        ? t.high * 0.98
        : v === 'foot'
          ? t.high * 0.86
          : v === 'face'
            ? t.high * 0.72
            : v === 'plane'
              ? 1.4
              : t.high * 0.72 + 0.35;
    this.far = this.first ? want : damp(this.far, want, 5, dt);
    const goal = new Vector3(t.x, t.y + eyeY, t.z);
    if (this.first) this.at.copy(goal);
    else {
      this.at.x = damp(this.at.x, goal.x, v === 'foot' ? 16 : 40, dt);
      this.at.z = damp(this.at.z, goal.z, v === 'foot' ? 16 : 40, dt);
      this.at.y = damp(this.at.y, goal.y, v === 'boat' ? 2.5 : 9, dt);
    }
    const cy = Math.cos(this.tip),
      dx = -Math.sin(this.yaw) * cy,
      dz = -Math.cos(this.yaw) * cy,
      dy = Math.sin(this.tip),
      a = this.at,
      free = Math.min(
        this.world.free(a.x, a.y, a.z, a.x + dx * this.far, a.y + dy * this.far, a.z + dz * this.far),
        // the camera stays in the room and does not slip out through an open door
        home ? this.world.within(home, a.x, a.z, a.x + dx * this.far, a.z + dz * this.far) + 0.25 / this.far : 1,
      );
    this.free = free < this.free || this.first ? free : damp(this.free, free, 3, dt);
    const d = Math.max(0.5, this.far * this.free - (this.free < 1 ? 0.25 : 0)),
      c = this.cam.position.set(a.x + dx * d, a.y + dy * d, a.z + dz * d),
      ground = Math.max(this.world.land.at(c.x, c.z), this.world.floor(c.x, c.z, c.y).y, v === 'foot' ? 0.4 : 0.6) + 0.35;
    if (c.y < ground) c.y = ground;
    this.cam.up.set(0, 1, 0);
    this.cam.lookAt(a.x, a.y + (v === 'foot' ? 0.1 : 0.25), a.z);
    if (!calm && v !== 'foot' && speed > 12) {
      // the road is felt a little
      this.shake += dt * 21;
      const k = clamp((speed - 12) / 45) * (v === 'car' ? 0.0022 : 0.0014);
      this.cam.rotateZ(Math.sin(this.shake) * k);
      this.cam.rotateX(Math.sin(this.shake * 1.37) * k);
    }
    const fov = home ? 68 : v === 'foot' ? 58 : v === 'face' ? 34 : lerp(56, calm ? 58 : 70, clamp(speed / 55));
    this.cam.fov = this.first ? fov : damp(this.cam.fov, fov, 3, dt);
    this.cam.near = cutAt(c.y, d, !!home);
    this.aside(shift);
    this.first = false;
  }
}
