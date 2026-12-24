import { describe, expect, it } from 'vitest';
import { init as language } from '../src/journey/core/language.js';
import { init as helpers } from '../src/journey/core/helpers.js';
import { CASTLE, CASTLE_POS, MOON, NZ, ROCKET_POS, TRANS, ZONES } from '../src/journey/world/zones.js';
import { N_STOPS, PLAN, STOPS, init as stops } from '../src/journey/world/stops-plan.js';

describe('the plan of the 3D Journey', () => {
  language();
  helpers();
  stops();

  it('counts every stop, also before the list is filled', () => {
    expect(STOPS).toHaveLength(N_STOPS);
    expect(N_STOPS).toBe(PLAN.length * 5);
  });

  it('gives every island five stops and one last stop', () => {
    expect(PLAN).toHaveLength(NZ);
    expect(ZONES).toHaveLength(NZ);
    for (let z = 0; z < NZ; z++) {
      const here = STOPS.filter((s: { zone: number }) => s.zone === z);
      expect(here).toHaveLength(5);
      expect(here.filter((s: { last?: boolean }) => s.last)).toHaveLength(1);
    }
  });

  it('starts and ends every crossing on the shore of its two islands', () => {
    TRANS.forEach((t: { A: number[]; B: number[] }, k: number) => {
      const from = ZONES[k]!,
        to = ZONES[k + 1]!;
      expect(Math.hypot(t.A[0]! - from.c[0]!, t.A[1]! - from.c[1]!)).toBeCloseTo(from.r - 1.5, 3);
      expect(Math.hypot(t.B[0]! - to.c[0]!, t.B[1]! - to.c[1]!)).toBeCloseTo(to.r - 1.5, 3);
    });
  });

  it('ends each chapter in front of its landmark', () => {
    expect(MOON).toBe(NZ - 1);
    for (const [zone, at] of [
      [CASTLE, CASTLE_POS],
      [MOON, ROCKET_POS],
    ] as const) {
      const isle = ZONES[zone]!,
        stop = STOPS[zone * 5 + 4] as { pos: number[] };
      expect(Math.hypot(at[0]! - isle.c[0]!, at[1]! - isle.c[1]!)).toBeLessThan(isle.r);
      expect(Math.hypot(at[0]! - stop.pos[0]!, at[1]! - stop.pos[1]!)).toBeCloseTo(8.5, 3);
    }
  });

  it('keeps stops apart, so two signs never stand in the same place', () => {
    STOPS.forEach((a: { pos: number[] }, i: number) =>
      STOPS.slice(i + 1).forEach((b: { pos: number[] }) => {
        expect(Math.hypot(a.pos[0]! - b.pos[0]!, a.pos[1]! - b.pos[1]!)).toBeGreaterThan(5);
      }),
    );
  });
});
