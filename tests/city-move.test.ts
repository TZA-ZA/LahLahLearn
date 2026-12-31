/* Cars, boats and planes of the 3D City follow the rules of the real ones, and never leave a child stuck. */
import { beforeAll, describe, expect, it } from 'vitest';
import { Land } from '../src/city/land/height';
import { Boat } from '../src/city/move/boat';
import { Car } from '../src/city/move/car';
import { Plane } from '../src/city/move/plane';
import { BOATS, CARS } from '../src/city/move/shapes';
import { World } from '../src/city/move/world';
import { START } from '../src/city/play/rides';
import { Spectrum } from '../src/city/sea/spectrum';
import { buildTown } from '../src/city/town/build';
import { RUNWAY } from '../src/city/town/plan';

let world: World;
let town: ReturnType<typeof buildTown>;
const flat = {
  floor: () => ({ y: 4, what: 'street' as const }),
  push: () => false,
  near: () => [],
  land: { at: () => 4 },
} as unknown as World;
beforeAll(() => {
  const land = new Land();
  town = buildTown(land);
  world = new World(land, town.solids);
});
const drive = (c: Car, s: number, p: Partial<Parameters<Car['update']>[1]>, w = flat) => {
  for (let t = 0; t < s; t += 1 / 60) c.update(1 / 60, { go: 0, brake: 0, steer: 0, hand: false, ...p }, w);
};

describe('cars', () => {
  it.each(Object.keys(CARS))('%s speeds up like a real one', k => {
    const c = new Car(CARS[k]!);
    drive(c, 9, { go: 1 });
    expect(c.kmh).toBeGreaterThan(k === 'bus' ? 40 : 70);
    drive(c, 80, { go: 1 });
    expect(c.kmh).toBeGreaterThan(CARS[k]!.top * 0.7);
    expect(c.kmh).toBeLessThan(CARS[k]!.top + 3);
  });
  it('needs a longer way to stop when it goes faster', () => {
    const way = (kmh: number) => {
      const c = new Car(CARS.sedan!);
      c.v = kmh / 3.6;
      const z = c.z;
      drive(c, 12, { brake: 1 });
      expect(c.v).toBe(0);
      return c.z - z;
    };
    expect(way(50)).toBeGreaterThan(8);
    expect(way(50)).toBeLessThan(18);
    expect(way(100)).toBeGreaterThan(way(50) * 3.2);
  });
  it('turns to the side it is steered to and does not spin', () => {
    for (const kmh of [12, 30, 60, 100]) {
      const c = new Car(CARS.hatch!);
      c.v = kmh / 3.6;
      for (let t = 0; t < 3; t += 1 / 60) c.update(1 / 60, { go: 0.35, brake: 0, steer: 1, hand: false }, flat);
      // to the right is a smaller turn
      expect(c.turn, `${kmh} km/h`).toBeLessThan(-0.3);
      expect(Math.abs(c.side), `${kmh} km/h`).toBeLessThan(5);
      expect(Number.isFinite(c.x + c.z)).toBe(true);
    }
  });
  it('stands still on its own and rolls backwards slowly', () => {
    const c = new Car(CARS.suv!);
    drive(c, 5, {});
    expect(c.v).toBe(0);
    drive(c, 5, { go: -1 });
    expect(c.v).toBeLessThan(-3);
    expect(c.v).toBeGreaterThan(-7.5);
  });
  it('is stopped by a house', () => {
    const c = new Car(CARS.sedan!),
      s = world.solids.find(q => q.x1 - q.x0 > 20 && q.y0 < 6)!;
    c.place((s.x0 + s.x1) / 2, s.z1 + 9, Math.PI, world);
    drive(c, 5, { go: 1 }, world);
    expect(c.z).toBeGreaterThan(s.z1 + 1);
  });
});

describe('boats', () => {
  const sea = new Spectrum(64, { speed: 7, to: -1.3, fetch: 26000 });
  it.each(Object.keys(BOATS))('%s floats on the waves and gets going', k => {
    const b = new Boat(BOATS[k]!);
    b.place(200, 1100, 0);
    let low = 9,
      high = -9;
    for (let t = 0; t < 40; t += 1 / 60) {
      b.update(1 / 60, { go: t > 12 ? 1 : 0, steer: t > 30 ? 0.6 : 0 }, world, (x, z) => sea.height(x, z, t), { to: 1.4, strong: 0.8 });
      if (t > 4) {
        low = Math.min(low, b.y);
        high = Math.max(high, b.y);
      }
    }
    expect(low).toBeGreaterThan(-1.6);
    expect(high).toBeLessThan(2);
    expect(high - low).toBeGreaterThan(0.1);
    expect(b.kmh).toBeGreaterThan(BOATS[k]!.top * 0.5);
    expect(b.kmh).toBeLessThan(BOATS[k]!.top * 1.15);
    expect(Math.abs(b.roll)).toBeLessThan(0.6);
    expect(b.turn).toBeLessThan(-0.2);
  });
  it('stops softly at the beach', () => {
    const b = new Boat(BOATS.dinghy!);
    b.place(-200, 520, Math.PI);
    for (let t = 0; t < 40; t += 1 / 60) b.update(1 / 60, { go: 1, steer: 0 }, world, () => 0, { to: 0, strong: 0 });
    expect(world.land.at(b.x, b.z)).toBeLessThan(0);
  });
  it('sails with the wind and not against it', () => {
    const far = (turn: number) => {
      const b = new Boat(BOATS.sail!);
      b.place(0, 1000, turn);
      for (let t = 0; t < 25; t += 1 / 60) b.update(1 / 60, { go: 0.0, steer: 0 }, world, () => 0, { to: 0, strong: 1 });
      return b.v;
    };
    expect(far(Math.PI / 2)).toBeGreaterThan(2);
    expect(far(Math.PI)).toBeLessThan(0.6);
  });
});

describe('the plane', () => {
  const start = () => {
    const p = new Plane();
    p.place(RUNWAY.x0 + 60, RUNWAY.z, Math.PI / 2, world);
    return p;
  };
  const fly = (p: Plane, s: number, i: Partial<Parameters<Plane['update']>[1]>) => {
    for (let t = 0; t < s; t += 1 / 60) p.update(1 / 60, { pull: 0, bank: 0, power: 1, brake: false, ...i }, world);
  };
  it('takes off on its runway', () => {
    const p = start();
    fly(p, 14, {});
    expect(p.kmh).toBeGreaterThan(80);
    fly(p, 6, { pull: 0.6 });
    expect(p.onGround).toBe(false);
    expect(p.x).toBeLessThan(RUNWAY.x1 + 260);
    fly(p, 10, { pull: 0.3 });
    expect(p.y).toBeGreaterThan(25);
  });
  it('never meets a hill, a house or the end of the map', () => {
    for (const bank of [0, 0.15, -0.2, 0.5]) {
      const p = start();
      fly(p, 18, { pull: 0.5 });
      for (let t = 0; t < 240; t += 1 / 30) {
        p.update(1 / 30, { pull: Math.sin(t) * 0.5 - 0.15, bank, power: 0.8, brake: false }, world);
        expect(p.y).toBeGreaterThan(world.land.at(p.x, p.z) - 0.6);
        expect(Math.abs(p.x)).toBeLessThan(4090);
        expect(Math.abs(p.z)).toBeLessThan(4090);
      }
    }
  });
  it('comes down when the engine is off, and lands', () => {
    const p = start();
    fly(p, 22, { pull: 0.4 });
    // out over the sea, high up
    Object.assign(p, { x: 0, z: 700, y: 160, turn: 0 });
    const high = p.y;
    fly(p, 25, { power: 0 });
    expect(p.y).toBeLessThan(high);
    expect(p.v).toBeGreaterThan(12);
  });
});

describe('where a person stands', () => {
  it('is never on the road: not in front of a door, not at the start', () => {
    const at: [string, { x: number; z: number; turn: number }][] = [
      ...town.places.map(p => [p.id, p] as [string, typeof p]),
      ...town.homes.map(p => [p.id, p] as [string, typeof p]),
    ];
    expect(at.length).toBeGreaterThan(15);
    for (const [id, p] of at) {
      // the airfield is one big apron without a kerb
      if (id === 'airport') continue;
      const q = world.foot(p.x + Math.sin(p.turn) * 2.6, p.z + Math.cos(p.turn) * 2.6);
      expect(world.floor(q.x, q.z).what, id).not.toBe('street');
      expect(Math.hypot(q.x - p.x, q.z - p.z), id).toBeLessThan(5);
      const w = { x: q.x, z: q.z };
      world.push(w, 0.35, 4.2, 5.6);
      expect(Math.hypot(w.x - q.x, w.z - q.z), id).toBeLessThan(0.01);
    }
    expect(world.floor(START.foot.x, START.foot.z).what).toBe('walk');
  });
});
