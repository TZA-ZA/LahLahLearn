import { readFileSync } from 'node:fs';
import { PerspectiveCamera } from 'three-now';
import { describe, expect, it } from 'vitest';
import { homeSolids } from '../src/city/home/indoors';
import { isMade } from '../src/city/home/made';
import { THINGS } from '../src/city/home/names';
import { BOXES, DEEP, FURNITURE, HIGH, PANES, segments, toHome, toTown, WALLS, WIDE } from '../src/city/home/plan';
import { inside, outside } from '../src/city/home/shell';
import { Run, SKILLS } from '../src/city/home/skills';
import { Things } from '../src/city/home/things';
import { Land } from '../src/city/land/height';
import { World } from '../src/city/move/world';
import { Eye } from '../src/city/play/camera';
import type { Input } from '../src/city/play/input';
import { fresh, read } from '../src/city/play/save';
import { buildTown } from '../src/city/town/build';
import { Geo } from '../src/city/town/geo';

const file = readFileSync('public/city/things/shapes.bin'),
  data = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer,
  { info } = Things.read(data),
  things = Things.bare(data),
  land = new Land(),
  town = buildTown(land),
  world = new World(land, [...town.solids.filter(s => !s.hollow), ...town.indoors.flatMap(h => homeSolids(h, things))], [], town.indoors),
  family = town.indoors.find(h => h.id === 'family')!;

/** every place that can be reached on foot from the garden path, on a grid of ten centimetres */
function reachable(): (x: number, z: number) => boolean {
  const S = 0.1,
    seen = new Set<string>(),
    todo: [number, number][] = [[0, Math.round((DEEP / 2 + 7.4) / S)]],
    free = (i: number, j: number): boolean => {
      const [x, z] = toTown(family, i * S, j * S),
        p = { x, z };
      world.push(p, 0.34, family.y, family.y + 1.2);
      return Math.hypot(p.x - x, p.z - z) < 0.02;
    };
  while (todo.length) {
    const [i, j] = todo.pop()!,
      k = `${i},${j}`;
    if (seen.has(k) || Math.abs(i * S) > WIDE / 2 || Math.abs(j * S) > DEEP / 2 + 7.6 || !free(i, j)) continue;
    seen.add(k);
    todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  return (x, z) => {
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) if (seen.has(`${Math.round(x / S) + i},${Math.round(z / S) + j}`)) return true;
    return false;
  };
}
const can = reachable();

describe('homes one can walk into', () => {
  it('has one for the family and one for every home that is sold', () => {
    expect(town.indoors.map(h => h.id).sort()).toEqual(town.homes.map(h => h.id).sort());
    expect(town.homes.find(h => h.id === 'family')!.price).toBe(0);
    for (const h of town.homes) {
      const i = town.indoors.find(q => q.id === h.id)!,
        [x, z] = toHome(i, h.x, h.z);
      // the place in front of the door that the map shows is really in front of the door
      expect(Math.abs(x), h.id).toBeLessThan(1.2);
      expect(z, h.id).toBeGreaterThan(DEEP / 2 - 0.1);
      expect(z, h.id).toBeLessThan(DEEP / 2 + 14);
      // and nothing stands between it and the door
      for (let k = z; k > DEEP / 2 - 1; k -= 0.2) {
        const [a, b] = toTown(i, 0, k),
          p = { x: a, z: b };
        world.push(p, 0.34, i.y, i.y + 1.2);
        expect(Math.hypot(p.x - a, p.z - b), `${h.id} ${k.toFixed(1)}`).toBeLessThan(0.02);
      }
    }
  });
  it('lets a child walk through the front door of every home, but not through its walls', () => {
    for (const h of town.indoors) {
      for (let z = DEEP / 2 + 1.2; z > 3; z -= 0.1) {
        const [x, zz] = toTown(h, 0, z),
          p = { x, z: zz };
        world.push(p, 0.34, h.y, h.y + 1.2);
        expect(Math.hypot(p.x - x, p.z - zz), `${h.id} ${z.toFixed(1)}`).toBeLessThan(0.02);
        expect(Math.abs(world.floor(x, zz, h.y + 0.4).y - h.y), h.id).toBeLessThan(0.2);
      }
      const [wx, wz] = toTown(h, 1.6, DEEP / 2 - 0.1);
      expect(world.push({ x: wx, z: wz }, 0.34, h.y, h.y + 1.2), h.id).toBe(true);
      expect(world.room(...toTown(h, -2, 1), h.y + 0.5)).toBe(h);
      expect(world.room(...toTown(h, 0, 9), h.y + 0.5)).toBeNull();
    }
  });
  it('keeps the camera in the room', () => {
    const [x, z] = toTown(family, 0, 4),
      [x2, z2] = toTown(family, 0, 9);
    expect(world.within(family, x, z, x2, z2)).toBeCloseTo((DEEP / 2 - 0.4 - 4) / 5, 2);
    expect(world.within(family, x, z, ...toTown(family, -2, 1))).toBe(1);
  });
  it('cuts the walls only where there are doors', () => {
    const long = (w: (typeof WALLS)[number]) => Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
    for (const w of WALLS) {
      const gaps = w.holes.filter(h => h.kind !== 'window').reduce((s, h) => s + h.w, 0);
      expect(segments(w).reduce((s, q) => s + q.b - q.a, 0)).toBeCloseTo(long(w) - gaps, 5);
    }
  });
  it('gives every room a window and light', () => {
    BOXES.forEach((b, i) => {
      expect(
        PANES.some(p => p.room === i && p.x >= b.x0 && p.x <= b.x1 && p.z >= b.z0 && p.z <= b.z1),
        b.name,
      ).toBe(true);
    });
  });
  it('draws walls that look outside and inside', () => {
    const base = new Geo(),
      near = new Geo();
    outside(base, near, { x: 0, y: 0, z: 0, turn: 0 }, [1, 1, 1], HIGH + 0.3);
    expect(base.faces).toBeGreaterThan(60);
    expect(inside().faces).toBeGreaterThan(400);
  });
  it('puts every piece of furniture inside the house', () => {
    for (const f of FURNITURE) {
      const r = things.room(f);
      expect(r.x0, f.t).toBeGreaterThan(-WIDE / 2);
      expect(r.x1, f.t).toBeLessThan(WIDE / 2);
      expect(r.z0, f.t).toBeGreaterThan(-DEEP / 2);
      expect(r.z1, f.t).toBeLessThan(DEEP / 2);
      expect(r.y1, f.t).toBeLessThan(HIGH + 0.02);
    }
  });
});

describe('real things', () => {
  it('knows every thing by name, in a sensible size', () => {
    expect(Object.keys(info).sort()).toEqual([...THINGS].sort());
    const size = (n: (typeof THINGS)[number]) => info[n].hi.map((h, i) => h - info[n].lo[i]!);
    expect(size('fridge')[1]).toBeCloseTo(1.72, 1);
    expect(size('sofa')[0]).toBeCloseTo(1.95, 1);
    expect(size('egg')[1]).toBeLessThan(0.07);
    for (const n of THINGS) expect(info[n].lo[1], n).toBeCloseTo(0, 1);
  });
  it('puts many things into one drawing', () => {
    const one = things.geometry([{ t: 'chair', x: 0, y: 0, z: 0 }]),
      two = things.geometry([
        { t: 'chair', x: 0, y: 0, z: 0 },
        { t: 'chair', x: 2, y: 0, z: 0, turn: 1 },
      ]);
    expect(two.index!.count).toBe(one.index!.count * 2);
    expect(things.geometry([{ t: 'chair', x: 0, y: 0, z: 0 }], true).index!.count).toBeLessThan(one.index!.count / 3);
    // a chair two metres away lies two metres away
    const p = two.getAttribute('aPos').array as Int16Array;
    let most = 0;
    for (let i = 0; i < p.length; i += 4) most = Math.max(most, p[i]! * 0.0005);
    expect(most).toBeGreaterThan(2.1);
    expect(most).toBeLessThan(2.6);
  });
});

describe('skills for real life', () => {
  it('has twelve, each in three languages', () => {
    expect(SKILLS).toHaveLength(12);
    expect(new Set(SKILLS.map(s => s.id)).size).toBe(12);
    const all: (readonly string[])[] = [];
    for (const s of SKILLS) {
      all.push(s.name);
      for (const q of s.steps) {
        all.push(q.do);
        if (q.why) all.push(q.why);
        if (q.ask) all.push(q.ask.q, q.ask.why, ...q.ask.a.filter(a => !!a));
      }
    }
    for (const t of all) {
      expect(t).toHaveLength(3);
      for (const x of t) expect(x.trim(), t[0]).not.toBe('');
    }
  });
  it('only asks for places that a child can walk to', () => {
    for (const s of SKILLS)
      s.steps.forEach((q, i) => {
        expect(can(q.at[0], q.at[1]), `${s.id} ${i + 1}`).toBe(true);
      });
  });
  it('only reaches for things that an arm can reach', () => {
    for (const s of SKILLS)
      s.steps.forEach((q, i) => {
        if (!Array.isArray(q.reach)) return;
        const [x, y, z] = q.reach as unknown as [number, number, number],
          name = `${s.id} ${i + 1}`;
        expect(Math.hypot(x - q.at[0], z - q.at[1]), name).toBeLessThan(0.72);
        expect(y, name).toBeLessThan(1.4);
        // the child looks at what it takes
        expect(Math.sin(q.at[2]) * (x - q.at[0]) + Math.cos(q.at[2]) * (z - q.at[1]), name).toBeGreaterThan(0.1);
      });
  });
  it('only uses things that are there, and puts down what was taken', () => {
    for (const s of SKILLS) {
      let held: string | undefined;
      const known = new Set(Object.keys(s.things));
      for (const l of Object.values(s.things)) expect(isMade(l.t) || THINGS.includes(l.t as never), l.t).toBe(true);
      for (const q of s.steps) {
        if (q.take) {
          expect(known.has(q.take), `${s.id} ${q.take}`).toBe(true);
          expect(held, s.id).toBeUndefined();
          held = q.take;
        }
        if (q.put) {
          expect(q.put.id, s.id).toBe(held);
          held = undefined;
        }
      }
      expect(held, s.id).toBeUndefined();
    }
  });
  it('counts a question only once, however often the answer was wrong', () => {
    const r = new Run(SKILLS.find(s => s.id === 'fire')!);
    expect(r.asked).toBe(4);
    expect(r.stars).toBe(3);
    r.miss();
    r.miss();
    expect(r.right).toBe(3);
    expect(r.stars).toBe(2);
    r.next();
    r.miss();
    expect(r.stars).toBe(1);
  });
  it('is kept with the saved game', () => {
    const s = fresh();
    s.skills.hands = 3;
    expect(read(JSON.stringify(s)).skills).toEqual({ hands: 3 });
    // a game from before there were skills
    const old = JSON.parse(JSON.stringify(fresh())) as Record<string, unknown>;
    delete old.skills;
    expect(read(JSON.stringify(old)).skills).toEqual({});
  });
});

describe('the camera on the hill', () => {
  it('never cuts through the child, in the house high above the sea or on the mountain', () => {
    const hill = town.indoors.find(h => h.id === 'hill')!,
      turn = hill.turn + Math.PI;
    for (const b of [1.2, 3.2, DEEP / 2 + 6]) {
      const [x, z] = toTown(hill, 0, b),
        y = b < DEEP / 2 ? hill.y : world.floor(x, z, hill.y + 1).y,
        eye = new Eye(new PerspectiveCamera(), world),
        i = { dragX: 0, dragY: 0, zoom: 0, touch: false, still: 0 } as unknown as Input;
      eye.yaw = turn;
      for (let n = 0; n < 40; n++) eye.update(0.033, i, 'foot', { x, y, z, turn, v: 0, long: 0, high: 1.3 }, false, { x: 0, y: 0 });
      const far = Math.hypot(eye.cam.position.x - x, eye.cam.position.z - z);
      expect(y, 'it is high up').toBeGreaterThan(150);
      expect(eye.cam.near, `${b} m: the camera is ${far.toFixed(2)} m away`).toBeLessThan(far - 0.35);
    }
  });
});
