/* How people move. The gait gives feet a place on the ground and the body follows from there: hips drop when legs are
   wide, shoulders turn against the hips, the trunk leans into a bend, arms and hair come late. Hands and feet are told
   where to be, and elbows and knees follow (inverse kinematics). */
import { clamp, damp, lerp, smooth, TAU, turn as way } from '../engine/maths';
import type { Body } from './body';
import { add, aim, byAxis, dot, go, knee, type M3, mul, type P3, rx, ry, rz, sub, unit } from './turns';

export { knee } from './turns';
export type { M3, P3 } from './turns';
export const BONES = [
  'hips',
  'spine',
  'chest',
  'head',
  'Larm',
  'Lfore',
  'Lhand',
  'Rarm',
  'Rfore',
  'Rhand',
  'Lthigh',
  'Lshin',
  'Lfoot',
  'Rthigh',
  'Rshin',
  'Rfoot',
] as const;
/** numbers for one person: sixteen bones and one more row for hair and bag */
export const ROOM = 17 * 12;

export interface Rig {
  joints: readonly P3[];
  high: number;
}
export interface Move {
  x: number;
  y: number;
  z: number;
  turn: number;
  /** metres a second */
  speed: number;
  /** where in the step: 0 to 1; at 0 the left heel touches the ground, at .5 the right one */
  step: number;
  /** 0 standing, 1 sitting */
  sit: number;
  /** in the air */
  jump: number;
  /** speed up or down while in the air */
  vy: number;
  /** knees bent, 0 to 1: before a jump, after a landing, to pick something up */
  crouch: number;
  /** arms: back before a jump (1), forward after a landing (-1) */
  arms: number;
  /** places in the world that the hands hold */
  left?: P3 | null;
  right?: P3 | null;
  /** which way a bar goes that the hand holds: the palm turns to it */
  barL?: P3 | null;
  barR?: P3 | null;
  /** how far the fingers close around the thing: 0 flat, 1 a fist */
  grip: number;
  wave: number;
  /** head to the side and up */
  look: number;
  nod: number;
  /** swimming: 0 to 1 */
  swim: number;
  /** a body that leans with a boat or a plane */
  tilt?: M3 | null;
  seed: number;
  time: number;
}
export const still = (seed = 0): Move => ({
  x: 0,
  y: 0,
  z: 0,
  turn: 0,
  speed: 0,
  step: seed,
  sit: 0,
  jump: 0,
  vy: 0,
  crouch: 0,
  arms: 0,
  grip: 0.7,
  wave: 0,
  look: 0,
  nod: 0,
  swim: 0,
  seed,
  time: seed * 50,
});

export interface Gait {
  walk: number;
  run: number;
  /** metres of one double step */
  long: number;
  /** share of the time a foot is on the ground; below one half both feet fly for a moment: that is running */
  stand: number;
}
/** People change from walking to running when their legs get too short for the speed (the Froude number). */
export function gait(speed: number, high: number): Gait {
  const s = Math.abs(speed),
    fr = (s * s) / (9.81 * high * 0.48),
    run = smooth(0.42, 1.7, fr);
  return { walk: smooth(0.05, 0.75, s), run, long: high * Math.min(0.46 + 0.31 * s, 2.35), stand: lerp(0.61, 0.25, run) };
}
/** moves the step on, exactly as fast as the ground passes */
export function walkOn(m: Move, dt: number, high: number): void {
  m.time += dt;
  if (Math.abs(m.speed) > 0.05) m.step = (m.step + (m.speed * dt) / gait(m.speed, high).long + 1) % 1;
}

/** The hand in the rest pose: down along the fingers, and out of the palm. Numbers for the left one. */
const HAND = { long: 0.0955, down: [0.19, -0.98, 0.05] as P3, palm: [-0.98, -0.19, 0] as P3 } as const;
/** the middle of what a hand can close around, seen from its wrist (rest pose) */
function hollow(h: number, side: number, grip: number, roll: number): P3 {
  const out = lerp(0.1, 0.19, grip) * HAND.long * h,
    far = 0.52 * HAND.long * h,
    f: P3 = [HAND.down[0] * side, HAND.down[1], HAND.down[2]],
    p = go(turnBy(f, roll), [HAND.palm[0] * side, HAND.palm[1], HAND.palm[2]]);
  return [f[0] * far + p[0] * out, f[1] * far + p[1] * out, f[2] * far + p[2] * out];
}
const turnBy = (axis: P3, a: number): M3 => byAxis([axis[0] * a, axis[1] * a, axis[2] * a]);
/** the same for a whole person: `k` is 0 for the left hand and 1 for the right one */
export const palm = (rig: Rig, k: 0 | 1, grip: number): P3 => add(rig.joints[6 + k * 3]!, hollow(rig.high, k ? -1 : 1, grip, 0));

/** Writes sixteen bones as three rows of four numbers each. `floor` gives the height of the ground under a foot.
    @param near feet follow the slope of the ground, and all small swings are worked out */
export function pose(
  rig: Rig,
  m: Move,
  out: Float32Array,
  at: number,
  floor: (x: number, z: number, y: number) => number,
  b: Body,
  dt: number,
  near = true,
): void {
  const J = rig.joints,
    h = rig.high,
    { walk, run, long, stand } = gait(m.speed, h),
    ph = m.step * TAU,
    cos = Math.cos(ph),
    sin = Math.sin(ph),
    free = !m.sit && m.swim <= 0,
    joint: P3[] = [],
    set = (i: number, R: M3, p: P3) => {
      // the bone turns around its joint
      const q = J[i]!,
        o = at + i * 12;
      joint[i] = p;
      for (let r = 0; r < 3; r++) {
        out[o + r * 4] = R[r * 3]!;
        out[o + r * 4 + 1] = R[r * 3 + 1]!;
        out[o + r * 4 + 2] = R[r * 3 + 2]!;
        out[o + r * 4 + 3] = p[r]! - (R[r * 3]! * q[0] + R[r * 3 + 1]! * q[1] + R[r * 3 + 2]! * q[2]);
      }
    };
  const { spin, push } = b.motion(m.turn, m.speed, dt);
  b.begin(`${m.sit ? 1 : 0}${m.left ? 1 : 0}${m.right ? 1 : 0}${m.swim > 0 ? 1 : 0}${m.jump > 0.05 ? 1 : 0}${b.rag ? 1 : 0}`, dt);
  // ---- feet first
  const T0 = m.tilt ? m.tilt : ry(m.turn),
    on = m.jump < 0.05,
    ankle = J[12]![1],
    ball = 0.095 * h,
    D = long * stand * walk * Math.sign(m.speed || 1),
    feet: { p: P3; R: M3; down: boolean }[] = [];
  if (free)
    for (const k of [0, 1] as const) {
      const side = k ? -1 : 1,
        f = b.feet[k],
        t = (m.step + k * 0.5) % 1,
        x = side * Math.abs(J[12]![0]) * (1 - 0.34 * walk),
        place = (dx: number, dz: number): [number, number] => {
          const v = go(T0, [dx, 0, dz]);
          return [m.x + v[0], m.z + v[2]];
        },
        ground = (px: number, pz: number) => m.y + clamp(floor(px, pz, m.y) - m.y, -0.42, 0.42),
        // rolling over the ball of the foot: the heel comes up while the toes stay
        roll = (a: number): [z: number, y: number] => [
          ball - ball * Math.cos(a) + ankle * Math.sin(a),
          ball * Math.sin(a) + ankle * Math.cos(a),
        ],
        off = lerp(0.95, 1.15, run) * walk;
      let p: P3,
        pitch = 0,
        turn = m.turn,
        how: 'stand' | 'swing' | 'air' = 'stand',
        down = true;
      if (!on) {
        // in the air: legs push away, come up, and reach for the ground again
        const up = clamp(m.vy / 3.4, -1, 1),
          tuck = 0.17 * h * (1 - Math.abs(up)) + 0.02 * h,
          z = (up > 0 ? -0.1 * up : 0.05 * -up) * h + side * 0.07 * h * (0.3 + walk),
          v = go(T0, [side * Math.abs(J[12]![0]) * 1.15, 0, z]);
        p = [m.x + v[0], m.y + ankle + tuck, m.z + v[2]];
        pitch = up > 0 ? 0.75 * up + 0.15 : 0.15 + 0.1 * up;
        how = 'air';
        down = false;
      } else if (walk > 0.04) {
        const front = 0.41 * D,
          back = -0.59 * D;
        if (t < stand) {
          // Foot locking: the place where the heel came down stays, the body walks over it
          const q = t / stand,
            [ax, az] = place(x, lerp(front, back, q));
          if (f.how !== 'stand' || b.fresh) {
            f.x = ax;
            f.z = az;
            f.turn = m.turn;
          }
          const dx = ax - f.x,
            dz = az - f.z,
            d = Math.hypot(dx, dz),
            slack = 0.1 * h;
          // in a sharp bend it may slip a little
          if (d > slack) {
            f.x += (dx / d) * (d - slack);
            f.z += (dz / d) * (d - slack);
          }
          const heel = clamp(1 - q / 0.16),
            toe = clamp((q - lerp(0.52, 0.4, run)) / lerp(0.48, 0.6, run)),
            a = toe * toe * (3 - 2 * toe) * off,
            [rz0, ry0] = roll(a),
            sn = Math.sin(f.turn),
            cs = Math.cos(f.turn);
          p = [f.x + sn * rz0, ground(f.x, f.z) + ry0, f.z + cs * rz0];
          pitch = a - heel * 0.3 * walk * (1 - run * 0.6);
          turn = f.turn;
        } else {
          // Stride warping: the foot swings exactly to where the next step will need it
          const q = (t - stand) / (1 - stand),
            e = q * q * (3 - 2 * q),
            [z1, y1] = roll(off),
            [ax, az] = place(x, lerp(back + z1, front, lerp(q, e, 0.75))),
            lift = Math.sin(Math.PI * q ** 0.75) * lerp(0.045, 0.2, run) * h * walk;
          p = [ax, ground(ax, az) + lerp(y1, ankle, smooth(0, 0.6, q)) + lift, az];
          pitch = lerp(off + 0.35 * run * Math.sin(q * Math.PI), -0.3 * walk * (1 - run * 0.6), smooth(0.05, 0.85, q));
          how = 'swing';
          down = false;
        }
        f.step = 0;
      } else {
        // standing: feet stay; when the body has turned too far, one foot after the other steps after it
        const [hx, hz] = place(side * Math.abs(J[12]![0]) * (1 + 0.5 * m.crouch), m.crouch * 0.03 * h * side);
        if (b.fresh || f.how === 'other' || f.how === 'air') {
          f.x = hx;
          f.z = hz;
          f.turn = m.turn;
          f.step = 0;
        }
        const other = b.feet[k ? 0 : 1];
        if (!f.step && !other.step && (Math.hypot(hx - f.x, hz - f.z) > 0.055 * h || Math.abs(way(f.turn, m.turn)) > 0.5)) {
          f.step = 1e-3;
          f.from = [f.x, f.turn, f.z];
        }
        let y = 0;
        if (f.step) {
          f.step = Math.min(1, f.step + dt / 0.3);
          const e = smooth(0, 1, f.step);
          f.x = lerp(f.from[0], hx, e);
          f.z = lerp(f.from[2], hz, e);
          f.turn = f.from[1] + way(f.from[1], m.turn) * e;
          y = Math.sin(f.step * Math.PI) * 0.045 * h;
          pitch = Math.sin(f.step * Math.PI) * 0.25;
          if (f.step >= 1) f.step = 0;
        }
        p = [f.x, ground(f.x, f.z) + ankle + y, f.z];
        turn = f.turn;
      }
      p = b.place(f, how, [...p], dt);
      // Surface normal: the sole lies on the slope
      let R = ry(turn);
      if (near && on) {
        const e = 0.075 * h,
          sn = Math.sin(turn) * e,
          cs = Math.cos(turn) * e,
          up = clamp(Math.atan2(floor(p[0] + sn, p[2] + cs, m.y) - floor(p[0] - sn, p[2] - cs, m.y), 2 * e), -0.5, 0.5),
          tip = clamp(
            Math.atan2(floor(p[0] + cs * 0.6, p[2] - sn * 0.6, m.y) - floor(p[0] - cs * 0.6, p[2] + sn * 0.6, m.y), 1.2 * e),
            -0.35,
            0.35,
          ),
          // a kerb is no slope
          k2 = Math.abs(up) > 0.45 ? 0 : down ? 1 : 0.5;
        R = mul(R, mul(rx(-up * k2), rz(tip * k2)));
      }
      feet.push({ p, R: mul(R, rx(pitch)), down });
    }

  // ---- the trunk
  const crouch = b.low.to(m.crouch, dt),
    bend = b.back.to(m.crouch, dt),
    armsLate = b.arms.to(m.arms, dt),
    // Additive lean: forward when it gets faster, inward in a bend, on top of whatever the body does
    ahead = b.ahead.to(free ? clamp(push * 0.018, -0.16, 0.2) + 0.03 * walk + 0.13 * run : 0, dt),
    aside = b.aside.to(free ? clamp((m.speed * spin) / 9.81, -0.42, 0.42) * 0.85 : 0, dt),
    // the back follows a turn from the bottom to the top, the head looks where it will go
    twist = near ? b.twist.to(clamp(-spin * 0.05, -0.3, 0.3), dt) : 0,
    breath = Math.sin(m.time * 1.7) * 0.012,
    calm = 1 - walk,
    sway = Math.sin(m.time * 0.6 + m.seed * 9) * calm,
    flight = Math.cos((m.step - (stand + 0.5) / 2) * 2 * TAU) * 0.024 * h * run * walk;
  let T: M3 = m.tilt ? m.tilt : mul(T0, mul(rx(ahead), rz(-aside)));
  if (m.swim > 0) T = mul(T, rx(1.25 * m.swim));
  let root: P3;
  if (m.sit) root = add([m.x, m.y, m.z], go(T, [0, 0.05 * h, 0]));
  else if (!free) root = add([m.x, m.y, m.z], go(T, [0, J[0]![1], 0]));
  else {
    const hipH = J[0]![1] - 0.012 * h - crouch * 0.2 * h - 0.012 * h * run * walk + flight;
    root = add([m.x, m.y, m.z], go(T, [(sway * 0.012 + sin * 0.018 * walk * (1 - 0.7 * run)) * h, hipH, -crouch * 0.05 * h]));
    // hips come down as far as the legs need to reach the ground
    let drop = 0;
    const L = (J[10]![1] - J[12]![1]) * 1.0;
    feet.forEach((f, k) => {
      if (!f.down) return;
      const hip = add(root, go(T, sub(J[10 + k * 3]!, J[0]!))),
        r = Math.hypot(hip[0] - f.p[0], hip[2] - f.p[2]),
        may = Math.sqrt(Math.max(0.02, (L * 0.997) ** 2 - r * r));
      drop = Math.max(drop, hip[1] - f.p[1] - may);
    });
    b.drop = b.fresh ? drop : damp(b.drop, clamp(drop, 0, 0.3 * h), drop > b.drop ? 45 : 16, dt);
    root[1] -= b.drop;
  }
  root = b.softRoot(root);
  const wv = b.wave,
    // Kinetic chain: a wave starts in the back, runs through shoulder and elbow, and ends in the hand
    w1 = clamp(wv[0].to(m.wave, dt)),
    w2 = clamp(wv[1].to(m.wave, dt)),
    w3 = clamp(wv[2].to(m.wave, dt)),
    beat = m.time * 8.4,
    // Counter rotation: when the left leg is in front the left hip comes along, and the shoulders turn against it
    cr0 = cos * (0.11 + 0.05 * run) * walk,
    H = b.soft(
      0,
      mul(T, mul(mul(ry(-cr0), rz(sin * 0.045 * walk + sway * 0.02)), rx(m.sit ? -0.12 : 0.02 * walk + 0.08 * run + crouch * 0.42))),
    ),
    S = b.soft(
      1,
      mul(
        H,
        mul(rx((m.sit ? 0.06 : 0) + breath + bend * 0.3 + b.lean * 0.55), mul(ry(cr0 * 1.1 + twist), rz(-sin * 0.03 * walk - w1 * 0.05))),
      ),
    ),
    C = b.soft(
      2,
      mul(
        S,
        mul(
          rx(0.02 + breath + bend * 0.12 + 0.03 * run + b.lean * 0.45),
          mul(ry(cr0 * 1.15 + twist * 1.2), rz(-sin * 0.03 * walk - w1 * 0.06 + Math.sin(beat + 0.9) * 0.02 * w1)),
        ),
      ),
    ),
    N = b.soft(
      3,
      mul(
        C,
        mul(
          ry(m.look - cr0 * 1.15 - twist * 1.2 + clamp(spin * 0.13, -0.5, 0.5)),
          mul(
            rx(m.nod - 0.04 * walk - ahead * 0.75 - 0.1 * run - bend * 0.62 - b.lean * 0.7 - 1.05 * m.swim),
            rz(aside * 0.55 + w2 * 0.06),
          ),
        ),
      ),
    ),
    pS = add(root, go(H, sub(J[1]!, J[0]!))),
    pC = add(pS, go(S, sub(J[2]!, J[1]!))),
    pN = add(pC, go(C, sub(J[3]!, J[2]!)));
  set(0, H, root);
  set(1, S, pS);
  set(2, C, pC);
  set(3, N, pN);

  // ---- arms
  let short = -1;
  for (const k of [0, 1] as const) {
    const side = k ? -1 : 1,
      a = 4 + k * 3,
      p = add(pC, go(C, sub(J[a]!, J[2]!))),
      up = sub(J[a + 1]!, J[a]!),
      low = sub(J[a + 2]!, J[a + 1]!),
      hold = k ? m.right : m.left;
    if (hold) {
      // Hand IK: the palm is where it holds something, the elbow hangs, and the hand turns to a bar
      const bar = k ? m.barR : m.barL,
        f: P3 = [HAND.down[0] * side, HAND.down[1], HAND.down[2]],
        reach = (roll: number): { mid: P3; R1: M3; R2: M3 } => {
          const l2 = add(low, hollow(h, side, m.grip, roll)),
            e = knee(p, hold, Math.hypot(...up), Math.hypot(...l2), go(T, [side * 0.6, -1, -0.35])),
            bendTo = sub(e.mid, add(p, sub(e.end, p), 0.5));
          return {
            mid: e.mid,
            R1: aim(up, [0, 0, -1], sub(e.mid, p), bendTo),
            // the elbow is a hinge: the forearm keeps to the same plane
            R2: aim(l2, [0, 0, -1], sub(e.end, e.mid), bendTo),
          };
        };
      let w = reach(0),
        roll = 0;
      short = Math.max(
        short,
        Math.hypot(...sub(hold, p)) - (Math.hypot(...up) + Math.hypot(...add(low, hollow(h, side, m.grip, 0)))) * 0.985,
      );
      if (bar) {
        // the line around which the fingers bend, and the bar as the forearm sees it
        const F = go(w.R2, f),
          z = go(w.R2, [0, 0, 1]),
          Z = unit(sub(z, [F[0] * dot(z, F), F[1] * dot(z, F), F[2] * dot(z, F)])),
          b1 = unit(sub(bar, [F[0] * dot(bar, F), F[1] * dot(bar, F), F[2] * dot(bar, F)])),
          x = dot(b1, Z),
          y = dot([Z[1] * b1[2] - Z[2] * b1[1], Z[2] * b1[0] - Z[0] * b1[2], Z[0] * b1[1] - Z[1] * b1[0]], F);
        // a bar has no front: the shorter way; when both are as long, the palm goes down
        roll = Math.atan2(y, x);
        const inward = -side * 0.25;
        if (Math.abs(way(inward, roll)) > Math.PI / 2) roll = way(0, roll + Math.PI);
        w = reach(roll);
      }
      const R1 = b.soft(a, w.R1),
        R2 = b.soft(a + 1, w.R2),
        R3 = b.soft(a + 2, roll ? mul(w.R2, turnBy(f, roll)) : w.R2),
        q = add(p, go(R1, up));
      set(a, R1, p);
      set(a + 1, R2, q);
      set(a + 2, R3, add(q, go(R2, low)));
      continue;
    }
    const close = 0.3 - 0.08 * run,
      // the arm goes against the leg of its side, and comes a little late (overlapping action)
      goal =
        side * cos * lerp(0.36, 0.78, run) * walk - 0.16 * run * walk + armsLate * (armsLate > 0 ? 1 : 0.75) + crouch * 0.1 - ahead * 0.6,
      elbow = 0.17 + 0.2 * walk * (1 - run) + 1.42 * run + Math.max(0, -side * cos) * 0.26 * walk + (m.sit ? 0.85 : 0) + 0.2 * crouch,
      sw = near ? b.swing[k].to(goal, dt) : goal,
      el = near ? b.fore[k].to(elbow, dt) : elbow,
      hd = near ? b.hand[k].to(goal * 0.55 + el * 0.12, dt) : goal * 0.55,
      wa = k ? w1 : 0,
      crawl = m.time * 4 + k * Math.PI,
      air = m.jump > 0.05 ? (0.55 + 0.35 * clamp(-m.vy / 3)) * m.jump : 0,
      R1 = b.soft(
        a,
        mul(
          C,
          mul(
            // the sign brings the arm away from the body
            rz(side * -close * (1 - wa) + side * wa * (2.1 + Math.sin(beat + 0.5) * 0.09) + side * air),
            rx(m.swim > 0 ? -1.6 + Math.sin(crawl) * 1.5 : (sw + (m.sit ? -0.45 : 0.02)) * (1 - wa)),
          ),
        ),
      ),
      R2 = b.soft(
        a + 1,
        mul(R1, mul(rx(-Math.max(0.03, el) * (1 - (k ? w2 : 0) * 0.5)), rz((k ? w2 : 0) * (0.12 + Math.sin(beat) * 0.36) * -side))),
      ),
      R3 = b.soft(a + 2, mul(R2, mul(rx(-0.1 - (hd - sw * 0.55) * 0.9), rz((k ? w3 : 0) * Math.sin(beat - 0.95) * 0.42 * -side)))),
      q = add(p, go(R1, up)),
      e = add(q, go(R2, low));
    set(a, R1, p);
    set(a + 1, R2, q);
    set(a + 2, R3, e);
  }
  // what is too far for the arms is reached with the back: a little more or less for every picture
  b.lean = short > -1 ? damp(b.lean, clamp(b.lean + (short / h) * 4.5, 0, 0.7), 12, dt) : damp(b.lean, 0, 7, dt);
  // ---- legs
  for (const k of [0, 1] as const) {
    const side = k ? -1 : 1,
      a = 10 + k * 3,
      p = add(root, go(H, sub(J[a]!, J[0]!))),
      up = sub(J[a + 1]!, J[a]!),
      low = sub(J[a + 2]!, J[a + 1]!);
    let foot: P3, R3: M3;
    if (m.sit) {
      foot = b.place(b.feet[k], 'other', add([m.x, m.y, m.z], go(T, [side * 0.075 * h, -0.2 * h, 0.27 * h])), dt);
      R3 = mul(T, rx(0.2));
    } else if (m.swim > 0) {
      foot = b.place(b.feet[k], 'other', add(p, go(T, [side * 0.03 * h, -0.44 * h, Math.sin(m.time * 7 + k * Math.PI) * 0.11 * h])), dt);
      R3 = mul(T, rx(1.1));
    } else {
      foot = feet[k]!.p;
      R3 = feet[k]!.R;
    }
    const e = knee(p, foot, Math.hypot(...up), Math.hypot(...low), go(T0, [side * (0.12 + 0.25 * crouch), 0.1, 1])),
      bendTo = sub(e.mid, add(p, sub(e.end, p), 0.5)),
      R1 = aim(up, [0, 0, 1], sub(e.mid, p), bendTo),
      R2 = aim(low, [0, 0, 1], sub(e.end, e.mid), bendTo);
    set(a, R1, p);
    set(a + 1, R2, e.mid);
    set(a + 2, R3, e.end);
  }
  // ---- a tumble: the points of the ragdoll take over, muscles pull them to the pose that was just worked out
  if (b.rag) {
    const r = b.rag,
      goal = [...joint, add(joint[3]!, go(N, [0, h * 0.985 - J[3]![1], 0]))];
    r.update(dt, goal, floor);
    const R = r.turns();
    for (let i = 0; i < 16; i++) set(i, R[i]!, r.p[i]!);
    for (let i = 0; i < 10; i++) b.seen(i, R[i]!);
    b.seenRoot(r.p[0]!);
    for (const k of [0, 1] as const) b.feet[k].last = [...r.p[12 + k * 3]!];
    if (r.done) b.rag = null;
  }
  // ---- hair, scarf ends and the school bag swing after the body
  const o = at + 16 * 12;
  if (near) {
    out[o] = clamp(b.hairX.to(-spin * 0.09 + sin * 0.05 * walk, dt), -0.6, 0.6);
    out[o + 1] = clamp(
      b.hairZ.to(-m.speed * 0.055 - push * 0.02 + (m.jump > 0.05 ? m.vy * 0.05 : 0) + Math.cos(ph * 2) * (0.03 + 0.06 * run) * walk, dt),
      -0.8,
      0.5,
    );
    out[o + 2] = Math.cos(ph * 2 + 0.6) * (0.004 + 0.012 * run) * walk;
  } else out[o] = out[o + 1] = out[o + 2] = 0;
  // fingers: closed around a thing, a loose fist when running, open when waving, a little bent at rest
  const loose = 0.2 + 0.3 * run;
  out[o + 3] = near ? clamp(b.grip[0].to(m.left ? m.grip : loose, dt)) : loose;
  out[o + 4] = near ? clamp(b.grip[1].to(m.right ? m.grip : loose * (1 - w2), dt)) : loose;
  b.fresh = false;
}
