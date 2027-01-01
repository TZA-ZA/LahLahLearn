/* The city has to run smoothly on a normal laptop: only what can be seen may be handed to the graphics chip. */
import { BufferAttribute, BufferGeometry, Matrix4, PerspectiveCamera, RawShaderMaterial, Vector3 } from 'three-now';
import { describe, expect, it } from 'vitest';
import { type Copy, Herd, View } from '../src/city/engine/herd';
import { Occlusion } from '../src/city/engine/cull';
import { get } from '../src/city/engine/load';
import { Governor, LEVELS, levelNote, levelRead } from '../src/city/engine/quality';
import { drawAt, LAST, order, Stage, stepOf } from '../src/city/engine/stage';
import { Land } from '../src/city/land/height';
import { Many } from '../src/city/move/look';
import { CARS, carBody, wheel } from '../src/city/move/shapes';
import { buildTown, join } from '../src/city/town/build';
import { HOLES } from '../src/city/town/look';

const shape = (tris: number): BufferGeometry => {
    const g = new BufferGeometry();
    for (const a of ['aPos', 'aNor', 'aUv', 'aCol']) g.setAttribute(a, new BufferAttribute(new Float32Array(12), 4));
    return g.setIndex(Array.from({ length: tris * 3 }, () => 0));
  },
  camera = (): PerspectiveCamera => {
    const c = new PerspectiveCamera(60, 16 / 9, 0.1, 5000);
    c.position.set(0, 2, 0);
    c.lookAt(0, 2, -10);
    c.updateMatrixWorld();
    c.updateProjectionMatrix();
    return c;
  },
  viewOf = (c: PerspectiveCamera): View => new View().from(new Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)),
  mat = (): RawShaderMaterial => new RawShaderMaterial();

describe('only what can be seen is drawn', () => {
  it('knows what is in the picture', () => {
    const v = viewOf(camera());
    expect(v.ball(0, 2, -20, 1)).toBe(true);
    expect(v.ball(0, 2, 20, 1)).toBe(false);
    expect(v.ball(60, 2, -20, 1)).toBe(false);
    // half in the picture counts
    expect(v.ball(0, 2, 3, 6)).toBe(true);
  });
  it('gives near copies all parts, far ones a simple shape, and leaves out the ones behind the camera', () => {
    const stage = new Stage(),
      at = (x: number, z: number): Copy => ({ x, y: 2, z, r: 1, data: [x, 2, z, 0] }),
      herd = new Herd(
        stage,
        {
          rows: ['iAt'],
          shapes: [
            { geo: shape(9), until: 20 },
            { geo: shape(3), until: 100 },
          ],
          main: mat(),
          shade: mat(),
          max: 50,
        },
        [at(0, -10), at(0, -50), at(0, -150), at(0, 10), at(0, 40)],
      );
    herd.update(new Vector3(0, 2, 0), viewOf(camera()));
    const count = (i: number) => {
      const m = stage.scene.children[i] as unknown as { visible: boolean; geometry: { instanceCount: number } };
      return m.visible ? m.geometry.instanceCount : 0;
    };
    expect([count(0), count(1)]).toEqual([1, 1]);
    expect(herd.seen).toBe(2);
    // the shadow of a tree behind the camera is still there; the nearest shadow picture asks for few
    stage.aim(2);
    expect(count(2)).toBe(4);
    stage.aim(0);
    expect(count(2)).toBeLessThan(4);
  });
  it('draws cars behind the camera only as shadow and mirror image', () => {
    const stage = new Stage(),
      cars = new Many(stage, [shape(9), shape(5), shape(2)], mat(), mat(), 10, 2),
      put = (x: number, z: number) => {
        const m = new Matrix4().setPosition(x, 1, z);
        cars.put(m, m, [1, 1, 1], [0, 0, 0, 0]);
      };
    cars.begin();
    put(0, -8);
    put(0, -30);
    put(0, -90);
    put(0, 12);
    for (const p of stage.picks) p(new Vector3(0, 2, 0), viewOf(camera()));
    const n = stage.scene.children.map(c => (c as unknown as { geometry: { instanceCount: number } }).geometry.instanceCount);
    expect(n.slice(0, 3)).toEqual([1, 1, 1]);
    expect(n[4]).toBe(4);
  });
  it('makes far cars and wheels much simpler than near ones', () => {
    const tris = (g: BufferGeometry) => g.index!.count / 3;
    for (const c of Object.values(CARS)) {
      const [a, b, d] = [carBody(c, 0), carBody(c, 1), carBody(c, 2)].map(tris) as [number, number, number];
      expect(b).toBeLessThan(a * 0.6);
      expect(d).toBeLessThan(a * 0.3);
    }
    expect(tris(wheel(2))).toBeLessThan(tris(wheel(0)) * 0.25);
  });
  it('joins the many small pieces of the town without losing a surface, railings apart from walls', () => {
    const town = buildTown(new Land()),
      faces = (l: { faces: number }[]) => l.reduce((n, g) => n + g.faces, 0),
      many = town.pieces.filter(p => !p.base.empty).length,
      walls = join(town.pieces, 'near', 130, m => !HOLES.has(m)),
      rails = join(town.pieces, 'near', 130, m => HOLES.has(m)),
      before = faces(town.pieces.map(p => p.near));
    expect(join(town.pieces, 'base', 240).length).toBeLessThan(many / 3);
    expect(faces(rails)).toBeGreaterThan(0);
    expect(faces(walls) + faces(rails)).toBe(before);
    expect(walls.some(g => g.has(HOLES))).toBe(false);
  });
});

describe('files of the city', () => {
  it('asks again when the connection breaks, and not when a file does not exist', async () => {
    const real = globalThis.fetch,
      answers: (() => Response)[] = [
        () => {
          throw new TypeError('no connection');
        },
        () => new Response('', { status: 503 }),
        () => new Response('there'),
      ];
    let asked = 0;
    try {
      globalThis.fetch = (() => Promise.resolve().then(() => answers[asked++]!())) as typeof fetch;
      expect(await (await get('x', 3, 1)).text()).toBe('there');
      asked = 0;
      answers.unshift(() => new Response('', { status: 404 }));
      await expect(get('y', 3, 1)).rejects.toThrow('404');
      expect(asked).toBe(1);
    } finally {
      globalThis.fetch = real;
    }
  });
});

describe('the speed control', () => {
  const run = (g: Governor, ms: number, n: number): (number | null)[] =>
    Array.from({ length: n }, () => g.tick(ms)).filter(x => x !== null);
  it('leaves a quick device alone', () => {
    expect(run(new Governor(), 1000 / 60, 2000)).toEqual([]);
  });
  it('draws fewer dots on a slow one, and gives up an effect only when that is not enough', () => {
    const said = run(new Governor(), 30, 600);
    expect(said[0]).toBeLessThan(1);
    expect(said).toContain(-1);
  });
  it('tries more dots again when all is quick, also on a screen that shows sixty pictures a second', () => {
    const g = new Governor();
    run(g, 24, 100);
    const small = g.size;
    expect(small).toBeLessThan(1);
    run(g, 1000 / 60, 700);
    expect(g.size).toBeGreaterThan(small);
  });
  it('waits longer after every try that did not work', () => {
    const g = new Governor(),
      tries = () => {
        for (let n = 0; n < 9000; n++) if ((g.tick(1000 / 60) ?? 0) > 0) return n;
        return 9000;
      };
    run(g, 24, 60);
    const first = tries();
    run(g, 24, 60);
    expect(tries()).toBeGreaterThan(first * 1.5);
  });
  it('knows a browser that saves power from a slow chip: fewer dots would not help there', () => {
    const g = new Governor(),
      said = Array.from({ length: 4000 }, () => g.tick(1000 / 30, 15)).filter(x => x !== null);
    expect(said).toEqual([]);
    expect(g.size).toBe(1);
    expect(g.held).toBe(true);
    // the charger is back: all is quick, nothing is held any more
    for (let n = 0; n < 300; n++) g.tick(1000 / 60, 15);
    expect(g.held).toBe(false);
  });
  it('still helps a chip that needs the whole time', () => {
    const g = new Governor(),
      said = Array.from({ length: 600 }, () => g.tick(1000 / 30, 31)).filter(x => x !== null);
    expect(said[0]).toBeLessThan(1);
    expect(g.held).toBe(false);
  });
  it('remembers a lower level only for some days', () => {
    const now = Date.UTC(2027, 0, 1),
      day = 86_400_000;
    expect(levelRead(levelNote(1, now), now + day)).toBe(1);
    expect(levelRead(levelNote(1, now), now + 5 * day)).toBeNull();
    for (const bad of [null, '', '1', '9@3', 'x@y']) expect(levelRead(bad, now)).toBeNull();
  });
  it('draws less than half of the dots at every level', () => {
    for (const l of LEVELS) expect(l.inner ** 2).toBeLessThan(0.5);
  });
});

describe('near things are drawn first', () => {
  const thing = (id: number, look: number, step?: number, late = 0) => {
    const object = { userData: {} as { near?: number } };
    if (step !== undefined) drawAt(object, step);
    return { id, renderOrder: late, material: { id: look }, object };
  };
  it('the land comes last, and things with holes after all others', () => {
    const list = [thing(1, 3, LAST), thing(2, 9, stepOf(150)), thing(3, 7, 0), thing(4, 1), thing(5, 2, 0, 1), thing(6, 9, stepOf(3))];
    expect(list.sort(order).map(t => t.id)).toEqual([3, 6, 4, 2, 1, 5]);
  });
  it('the same drawing rule stays together inside one step', () => {
    const list = [thing(1, 5, 1), thing(2, 4, 1), thing(3, 5, 1), thing(4, 4, 1)];
    expect(list.sort(order).map(t => t.id)).toEqual([2, 4, 1, 3]);
  });
});

describe('from inside a home', () => {
  it('only what lies behind an opening is drawn', () => {
    const occ = new Occlusion(),
      cam = new PerspectiveCamera(60, 16 / 9, 0.2, 2000);
    cam.position.set(0, 1.5, 0);
    cam.lookAt(0, 1.5, 10);
    cam.updateMatrixWorld();
    const vp = new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    // a window three metres away, one metre wide
    occ.room(vp, [[-0.5, 1, 3, 0.5, 1, 3, 0.5, 2, 3, -0.5, 2, 3]]);
    const box = (x: number, z: number) => occ.sees([x - 0.5, 1, z - 0.5], [x + 0.5, 2, z + 0.5]);
    expect(box(0, 30)).toBe(true);
    expect(box(4, 30)).toBe(true);
    expect(box(12, 30)).toBe(false);
    expect(box(-12, 30)).toBe(false);
    occ.room(vp, []);
    expect(box(0, 30)).toBe(false);
  });
});
