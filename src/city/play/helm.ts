/* What a boat is steered with, in the boat's own metres (x left, y up, z ahead): the hands hold exactly what is drawn. */
import type { BoatPlan } from '../move/shapes';
import type { P3 } from '../people/pose';

export interface Helm {
  wheel: { at: P3; r: number; tilt: number; spin: number } | null;
  /** round sticks from one point to another */
  sticks: (readonly [P3, P3])[];
  left: P3 | null;
  right: P3;
  /** which way the held thing goes through each hand */
  barL: P3 | null;
  barR: P3;
}
const TILT = 0.35;

/** @param rudder positive turns the boat to the left */
export function helm(b: BoatPlan, rudder: number): Helm {
  if (b.sail) {
    // a tiller is pushed to the other side; a thin stick at its end reaches the one who sits at the edge
    const a = rudder * 0.55,
      foot: P3 = [0, 0.95, -2.85],
      end: P3 = [-Math.sin(a) * 0.86, 1.01, -2.85 + Math.cos(a) * 0.86],
      right: P3 = [0.4 + end[0] * 0.55, 0.97, -2.04],
      bar: P3 = [right[0] - end[0], right[1] - end[1], right[2] - end[2]],
      n = 1 + 0.08 / Math.hypot(...bar);
    return {
      wheel: null,
      sticks: [
        [foot, end],
        [end, [end[0] + bar[0] * n, end[1] + bar[1] * n, end[2] + bar[2] * n]],
      ],
      left: null,
      right,
      barL: null,
      barR: bar,
    };
  }
  const at: P3 = [0.42, 0.99, 0.08 * b.long - 0.55],
    r = 0.17,
    spin = -rudder * 1.3,
    on = (k: number): P3 => {
      const c = Math.cos(spin + k) * r,
        s = Math.sin(spin + k) * r;
      return [at[0] + c, at[1] + s * Math.cos(TILT), at[2] + s * Math.sin(TILT)];
    },
    along = (k: number): P3 => {
      const c = Math.cos(spin + k);
      return [-Math.sin(spin + k), c * Math.cos(TILT), c * Math.sin(TILT)];
    };
  return {
    wheel: { at, r, tilt: TILT, spin },
    sticks: [],
    left: on(0.35),
    right: on(Math.PI - 0.35),
    barL: along(0.35),
    barR: along(Math.PI - 0.35),
  };
}
