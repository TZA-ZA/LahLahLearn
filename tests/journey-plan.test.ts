import { describe, expect, it } from 'vitest';
import { init as language } from '../src/journey/core/language.js';
import { init as helpers } from '../src/journey/core/helpers.js';
import { NZ, ZONES, init as zones } from '../src/journey/world/zones.js';
import { N_STOPS, PLAN, STOPS, init as stops } from '../src/journey/world/stops-plan.js';

describe('the plan of the 3D Journey', () => {
  language();
  helpers();
  zones();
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

  it('keeps stops apart, so two signs never stand in the same place', () => {
    STOPS.forEach((a: { pos: number[] }, i: number) =>
      STOPS.slice(i + 1).forEach((b: { pos: number[] }) => {
        expect(Math.hypot(a.pos[0]! - b.pos[0]!, a.pos[1]! - b.pos[1]!)).toBeGreaterThan(5);
      }),
    );
  });
});
