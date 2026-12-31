/* The 3D City without its pictures: what children learn there, their money, the jobs, the rules of the road, and a few
   sums behind the sea and the houses. */
import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Matrix4 } from 'three-now';
import { Occlusion } from '../src/city/engine/cull';
import { rng } from '../src/city/engine/maths';
import { LIGHTS, lightAt, Traffic } from '../src/city/move/traffic';
import { AXIS, course, passed, starsFor } from '../src/city/play/courses';
import { shatter, volume } from '../src/city/play/blocks';
import { basket, COINS, customers, PAY, RUBBISH, shopping } from '../src/city/play/jobs';
import { LESSONS } from '../src/city/play/lessons';
import { kerbNear } from '../src/city/play/rides';
import { crossing, limitAt, redFor, sideOf } from '../src/city/play/rules';
import { fresh, interest, KEY, may, payFor, read } from '../src/city/play/save';
import { PATCH, Spectrum } from '../src/city/sea/spectrum';
import { SWELL, swellAt } from '../src/city/sea/swell';
import { ROADS } from '../src/city/town/plan';
import { icon } from '../src/city/ui/icons';
import { setLang, t, WORDS } from '../src/city/ui/words';

const chinese = /[\u4e00-\u9fff]/;

describe('lessons', () => {
  it('are complete in English, Malay and Chinese', () => {
    expect(LESSONS.length).toBe(15);
    for (const l of LESSONS) {
      const all = [l.name, ...l.cards, ...l.ask.flatMap(q => [q.ask, q.right, ...q.wrong, q.why])];
      expect(all.length, l.id).toBe(1 + 3 + 4 * 5);
      for (const [en, ms, zh] of all) {
        expect(en.trim() && ms.trim() && zh.trim(), `${l.id}: ${en}`).toBeTruthy();
        expect(chinese.test(en + ms), `${l.id}: ${en}`).toBe(false);
      }
      expect(all.filter(x => chinese.test(x[2])).length, l.id).toBeGreaterThan(all.length - 6);
    }
  });
  it('have three different answers for every question', () => {
    for (const l of LESSONS)
      for (const q of l.ask)
        for (const k of [0, 1, 2] as const)
          expect(new Set([q.right[k], q.wrong[0][k], q.wrong[1][k]]).size, `${l.id}: ${q.ask[k]}`).toBe(3);
  });
  it('have a picture', () => {
    for (const l of LESSONS) expect(icon(l.icon), l.icon).not.toBe(icon('sign'));
  });
  it('teach nothing about guns or stealing', () => {
    expect(JSON.stringify(LESSONS) + JSON.stringify(WORDS)).not.toMatch(/\b(gun|shoot|steal|robber|kill|senjata|curi)\b|枪|偷/i);
  });
});

describe('words', () => {
  it('exist in three languages with the same places for numbers', () => {
    const slots = (s: string) =>
      [...s.matchAll(/\{(\w+)\}/g)]
        .map(m => m[1])
        .sort()
        .join();
    for (const [k, [en, ms, zh]] of Object.entries(WORDS)) {
      expect(en && ms && zh, k).toBeTruthy();
      expect(slots(ms), k).toBe(slots(en));
      expect(slots(zh), k).toBe(slots(en));
    }
  });
  it('follow the language of the app', () => {
    setLang('ms');
    expect(t('coins', { n: 5 })).toBe('5 syiling');
    setLang('zh');
    expect(t('coins', { n: 5 })).toBe('5个硬币');
    setLang('en');
    expect(t('coins', { n: 5 })).toBe('5 coins');
  });
});

describe('money', () => {
  it('starts a new child with coins and without a licence', () => {
    const s = read(null);
    expect(s).toEqual(fresh());
    expect(may(s, 'car')).toBe(false);
  });
  it('keeps a save and repairs a broken one', () => {
    const s = fresh();
    s.coins = 777;
    s.lessons.drive = 2;
    s.homes = ['flat'];
    s.home = 'flat';
    expect(read(JSON.stringify(s))).toEqual(s);
    expect(may(read(JSON.stringify(s)), 'car')).toBe(true);
    expect(read('{oh')).toEqual(fresh());
    const bad = read('{"v":1,"coins":-50,"homes":["flat"],"home":"palace","cars":"many","lessons":{"drive":99}}');
    expect(bad.coins).toBe(0);
    expect(bad.home).toBe('flat');
    expect(bad.cars).toEqual([]);
    expect(bad.lessons.drive).toBe(3);
    expect(KEY).toBe('lahlah.city.v1');
  });
  it('grows in the bank from one day to the next, not twice a day', () => {
    const s = fresh();
    s.bank = 100;
    s.bankDay = '2026-12-31';
    expect(interest(s, '2026-12-31')).toBe(0);
    expect(interest(s, '2027-01-01')).toBe(5);
    expect(interest(s, '2027-01-01')).toBe(0);
    expect(s.bank).toBe(105);
  });
  it('pays more for a new lesson than for one done again', () => {
    expect(payFor(3, 0)).toBeGreaterThan(payFor(3, 2));
    expect(payFor(3, 0)).toBeGreaterThan(payFor(1, 0));
  });
});

describe('jobs', () => {
  it('give change that the coins on the counter can make', () => {
    for (let seed = 1; seed < 80; seed++)
      for (const c of customers(rng(seed))) {
        const due = c.pays - c.price;
        expect(due).toBeGreaterThan(0);
        let left = due,
          n = 0;
        for (const k of [...COINS].filter(x => x < 20).reverse()) while (left >= k) [left, n] = [left - k, n + 1];
        expect(left).toBe(0);
        expect(n).toBeLessThan(8);
      }
  });
  it('ask for a shopping list that fits the money when the prices are read', () => {
    for (let seed = 1; seed < 80; seed++) {
      const s = shopping(rng(seed)),
        of = (size: string) => s.need.map(n => s.shelf.find(g => g.what === n && g.size === size)!),
        small = basket(s, of('small')),
        big = basket(s, of('big'));
      expect(small.missing).toEqual([]);
      expect(small.left).toBeGreaterThanOrEqual(0);
      expect(big.left).toBeLessThan(0);
      expect(basket(s, of('small').slice(1)).missing).toEqual([s.need[0]]);
    }
  });
  it('put paper, glass and plastic into the colours of Malaysia', () => {
    expect(new Set(RUBBISH.map(r => r[1]))).toEqual(new Set(['binPaper', 'binGlass', 'binPlastic']));
    for (const p of Object.values(PAY)) expect(p).toBeGreaterThan(0);
  });
});

describe('rules of the road', () => {
  it('never give green to both streets of a crossing', () => {
    for (const k of LIGHTS) {
      const [x, z] = k.split(',').map(Number) as [number, number];
      for (let s = 0; s < 40; s += 0.5)
        expect([lightAt(x, z, true, s), lightAt(x, z, false, s)].filter(c => c !== 'red').length, `${k} at ${s}`).toBeLessThan(2);
    }
  });
  it('know the speed limits', () => {
    expect(limitAt(60, -200)).toBe(50);
    expect(limitAt(-420, -200)).toBe(30);
    expect(limitAt(-1000, -138)).toBe(70);
    expect(limitAt(-1300, 70)).toBe(0);
    expect(limitAt(200, 700)).toBe(0);
  });
  it('know the left side of the street', () => {
    // to the east the left side is in the north
    expect(sideOf(-180, -204, Math.PI / 2)).toBe(1);
    expect(sideOf(-180, -196, Math.PI / 2)).toBe(-1);
    expect(sideOf(-180, -196, -Math.PI / 2)).toBe(1);
    expect(sideOf(-117, -250, 0)).toBe(1);
    expect(sideOf(-123, -250, 0)).toBe(-1);
  });
  it('see a red light at the crossing', () => {
    const k = [...LIGHTS][0]!.split(',').map(Number) as [number, number],
      c = crossing(k[0] + 3, k[1] - 3)!;
    expect(c).toEqual({ x: k[0], z: k[1] });
    const red = Array.from({ length: 34 }, (_, s) => redFor(c, Math.PI / 2, s)).filter(Boolean).length;
    expect(red).toBeGreaterThan(12);
    expect(red).toBeLessThan(24);
    expect(crossing(60, -250)).toBeNull();
  });
  it('find a place at the kerb that looks the right way', () => {
    for (const r of ROADS.filter(q => !q.bridge).slice(0, 40)) {
      const x = (r.a[0] + r.b[0]) / 2 + 4,
        z = (r.a[1] + r.b[1]) / 2 + 4,
        k = kerbNear(x, z)!;
      expect(k).not.toBeNull();
      expect(sideOf(k.x, k.z, k.turn)).toBe(1);
    }
  });
  it('let the traffic drive without cars inside each other', () => {
    const T = new Traffic(22);
    let near = 99,
      moved = 0;
    for (let i = 0; i < 1500; i++) {
      T.update(1 / 20, i / 20, 60, -150, 0, []);
      if (i > 200)
        for (const a of T.cars) {
          moved += a.v / 20;
          for (const b of T.cars)
            if (
              a !== b &&
              Math.cos(a.turn - b.turn) > 0.95 &&
              Math.abs((b.x - a.x) * Math.cos(a.turn) - (b.z - a.z) * Math.sin(a.turn)) < 0.6
            )
              near = Math.min(near, Math.hypot(a.x - b.x, a.z - b.z));
        }
    }
    expect(moved).toBeGreaterThan(2000);
    expect(near).toBeGreaterThan(2.6);
  });
});

describe('courses', () => {
  it('have eight gates each, on the left side for cars', () => {
    for (const n of ['drive', 'boat', 'fly'] as const) expect(course(n)).toHaveLength(8);
    course('drive').forEach((g, i) => expect(sideOf(g.x, g.z, AXIS[i]!), `gate ${i + 1}`).toBe(1));
  });
  it('notice a ride that passes a gate, and one that passes beside it', () => {
    const g = { x: 0, y: 0, z: 0, r: 3, turn: 0 };
    expect(passed(g, { x: 1, y: 0, z: -2 }, { x: 1, y: 0, z: 2 })).toBe(true);
    expect(passed(g, { x: 1, y: 0, z: 2 }, { x: 1, y: 0, z: -2 })).toBe(true);
    expect(passed(g, { x: 6, y: 0, z: -2 }, { x: 6, y: 0, z: 2 })).toBe(false);
    expect(passed(g, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 2 })).toBe(false);
    expect([starsFor(0), starsFor(1), starsFor(9)]).toEqual([3, 2, 1]);
  });
});

describe('sums behind the pictures', () => {
  it('breaks a block into pieces that fill it exactly (Voronoi)', () => {
    const s = shatter([1.5, 1.1, 1.5], 15, rng(5)),
      v = s.reduce((a, b) => a + volume(b), 0);
    expect(s.length).toBeGreaterThan(11);
    expect(v).toBeCloseTo(3 * 2.2 * 3, 2);
  });
  it('makes waves of a sensible height that move', () => {
    const s = new Spectrum(64, { speed: 7, to: -1.3, fetch: 26000 }),
      h = Array.from({ length: 400 }, (_, i) => s.height(i * 7.3, i * 3.1, 2) + swellAt(i * 7.3, i * 3.1, 2)),
      most = Math.max(...h.map(Math.abs));
    expect(PATCH).toHaveLength(3);
    expect(most).toBeGreaterThan(0.2);
    expect(most).toBeLessThan(2.2);
    expect(swellAt(10, 20, 0)).not.toBeCloseTo(swellAt(10, 20, 2), 3);
    expect(Math.max(...h.map(Math.abs))).toBeLessThan(SWELL.reduce((a, w) => a + w.high, 0) + 1.7);
  });
  it('hides what stands behind a big house', () => {
    const cam = new PerspectiveCamera(60, 1.6, 0.2, 2000);
    cam.position.set(0, 6, 0);
    cam.lookAt(0, 6, -100);
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
    const vp = new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      o = new Occlusion();
    o.paint(vp, cam.position, [{ x0: -20, x1: 20, y0: 0, y1: 60, z0: -60, z1: -40 }]);
    expect(o.sees([-8, 0, -140], [8, 20, -120])).toBe(false);
    expect(o.sees([-8, 0, -34], [8, 20, -30])).toBe(true);
    expect(o.sees([90, 0, -140], [110, 20, -120])).toBe(true);
    expect(o.sees([-8, 0, 30], [8, 20, 40])).toBe(false);
  });
});
