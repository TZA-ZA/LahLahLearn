/* Everyday scenes and accidents for the made-up child. */
import { type Camera, type Shape, type Step, bend, between, chair, floor, lie, stand } from './child';

export interface Scene {
  name: string;
  start: Shape;
  steps: Step[];
  /** what should happen: an alarm of this kind, or none */
  want: 'fall' | 'still' | 'slump' | null;
  /** a table with only the upper body above it */
  table?: boolean;
}
type R = () => number;
const span = (r: R, a: number, b: number): number => a + r() * (b - a);
const idle =
  (at: (u: number, t: number) => Shape, r: R, much = 1) =>
  (u: number, t: number): Shape => {
    const s = at(u, t),
      p = t * 1.7;
    return {
      ...s,
      hips: [s.hips[0] + Math.sin(p) * 0.015 * much, s.hips[1], s.hips[2]],
      upper: [
        [s.upper[0][0] + Math.sin(p * 1.6) * 0.5 * much, s.upper[0][1], s.upper[0][2] + Math.cos(p * 1.3) * 0.4 * much],
        [s.upper[1][0], s.upper[1][1], s.upper[1][2] + Math.sin(p * 1.9 + r() * 0.02) * 0.5 * much],
      ],
      fore: [
        [s.fore[0][0], s.fore[0][1] + Math.sin(p * 2) * 0.7 * much, s.fore[0][2]],
        [s.fore[1][0] + Math.cos(p * 1.4) * 0.6 * much, s.fore[1][1], s.fore[1][2]],
      ],
    };
  };
const hold = (s: Shape) => (): Shape => s;
const way = (r: R): [number, number, number] => {
  const a = r() * Math.PI * 2;
  return [Math.cos(a), 0, Math.sin(a)];
};

/** Things that are fine and must not set anything off. */
export const FINE: ((r: R) => Scene)[] = [
  r => ({ name: 'stands and plays', start: stand(), steps: [[8, idle(hold(stand()), r)]], want: null }),
  r => {
    const w = span(r, 0.4, 0.8);
    return {
      name: 'walks about',
      start: stand(-w),
      steps: [[8, idle((_u, t) => stand(Math.sin(t * 0.9) * w, Math.cos(t * 0.6) * 0.3), r)]],
      want: null,
    };
  },
  r => {
    const hz = span(r, 1.4, 2.2),
      h = span(r, 0.12, 0.28);
    return {
      name: 'jumps up and down',
      start: stand(),
      steps: [
        [
          8,
          idle(
            (_u, t) => {
              const s = stand(),
                q = Math.abs(Math.sin(t * hz * Math.PI)) * h;
              return { ...s, hips: [0, 0.5 + q, 0] };
            },
            r,
            1.6,
          ),
        ],
      ],
      want: null,
    };
  },
  r => ({
    name: 'sits down on a chair',
    start: stand(),
    steps: [
      [1.5, idle(hold(stand()), r)],
      [span(r, 0.6, 1.2), chair()],
      [8, idle(hold(chair()), r)],
    ],
    want: null,
  }),
  r => ({
    name: 'plops down on the floor',
    start: stand(),
    steps: [
      [1.5, idle(hold(stand()), r)],
      [span(r, 0.55, 1.1), floor()],
      [9, idle(hold(floor()), r)],
    ],
    want: null,
  }),
  r => {
    const n: Step[] = [];
    for (let i = 0; i < 4; i++)
      n.push([span(r, 0.5, 0.9), bend(0, 0.1)], [span(r, 0.3, 1), hold(bend(0, 0.1))], [span(r, 0.5, 0.9), stand()]);
    return { name: 'picks up toys', start: stand(), steps: n, want: null };
  },
  r => {
    const f = floor(),
      l = lie(0.2, 0, way(r));
    return {
      name: 'lies down slowly and plays',
      start: stand(),
      steps: [
        [1, floor()],
        [2, idle(hold(f), r)],
        [span(r, 1.4, 2.6), l],
        [16, idle(hold(l), r, 1.2)],
      ],
      want: null,
    };
  },
  r => {
    const l = lie(0, 0.1, way(r), true);
    return {
      name: 'draws on the floor on the tummy',
      start: floor(),
      steps: [
        [2, idle(hold(floor()), r)],
        [2, l],
        [16, idle(hold(l), r, 0.9)],
      ],
      want: null,
    };
  },
  r => ({ name: 'sits still and watches', start: chair(), steps: [[30, idle(hold(chair()), r, 0.12)]], want: null }),
  r => ({ name: 'works at a table', start: chair(), steps: [[24, idle(hold(chair()), r, 0.5)]], want: null, table: true }),
  r => {
    const down: Shape = { ...chair(), neck: [0, 0.55, 0.8] };
    return {
      name: 'looks down at a book at the table',
      start: chair(),
      steps: [
        [1, down],
        [30, idle(hold(down), r, 0.25)],
      ],
      want: null,
      table: true,
    };
  },
  r => ({
    name: 'walks out of the picture',
    start: stand(),
    steps: [
      [1.5, idle(hold(stand()), r)],
      [span(r, 1.2, 2), stand(r() < 0.5 ? -3 : 3)],
      [8, hold(stand(6))],
    ],
    want: null,
  }),
  r => {
    const s = (t: number): Shape => {
      const a = stand(Math.sin(t * 2) * 0.2),
        q = Math.sin(t * 5);
      return { ...a, back: [q * 0.25, 1, 0.1], neck: [q * 0.2, 1, 0], hips: [a.hips[0], 0.47 + Math.abs(q) * 0.05, 0] };
    };
    return { name: 'dances', start: stand(), steps: [[10, idle((_u, t) => s(t), r, 1.8)]], want: null };
  },
  r => {
    const squat: Shape = {
      ...stand(),
      hips: [0, 0.2, -0.05],
      thigh: [
        [0.3, 0.1, 1],
        [-0.3, 0.1, 1],
      ],
      shin: [
        [0, -1, -0.7],
        [0, -1, -0.7],
      ],
    };
    const n: Step[] = [];
    for (let i = 0; i < 5; i++) n.push([span(r, 0.4, 0.8), squat], [span(r, 0.4, 0.8), stand()]);
    return { name: 'does squats', start: stand(), steps: n, want: null };
  },
  r => {
    const l = lie(0.1, 0, way(r));
    return {
      name: 'tumbles for fun and gets up',
      start: stand(),
      steps: [
        [1.5, idle(hold(stand()), r)],
        [span(r, 0.5, 0.8), l, 'fall'],
        [span(r, 0.4, 0.9), hold(l)],
        [span(r, 0.7, 1.1), stand()],
        [6, idle(hold(stand()), r)],
      ],
      want: null,
    };
  },
  r => {
    const c: Shape = {
      ...floor(0.1),
      back: [0.9, 0.25, 0.2],
      neck: [0.8, 0.5, 0.3],
      hips: [0, 0.32, 0],
      thigh: [
        [0, -1, 0.1],
        [0, -1, -0.2],
      ],
      shin: [
        [-1, 0, 0],
        [-1, 0, 0],
      ],
      upper: [
        [0, -1, 0],
        [0, -1, 0],
      ],
      fore: [
        [0, -1, 0.1],
        [0, -1, 0.1],
      ],
    };
    return {
      name: 'crawls',
      start: stand(),
      steps: [
        [1.6, c],
        [
          6,
          (_u, t) => ({
            ...c,
            hips: [Math.sin(t * 0.8) * 0.4, 0.32, 0],
            upper: [
              [Math.sin(t * 5) * 0.5, -1, 0],
              [-Math.sin(t * 5) * 0.5, -1, 0],
            ],
          }),
        ],
        [1.3, stand()],
        [3, idle(hold(stand()), r)],
      ],
      want: null,
    };
  },
  r => {
    const hz = span(r, 0.5, 1.1),
      a = span(r, 0.25, 0.55),
      base = r() < 0.5 ? floor() : chair();
    return {
      name: 'rocks back and forth',
      start: base,
      steps: [
        [20, (_u, t) => ({ ...base, back: [0, 1, Math.sin(t * hz * 6.28) * a + 0.1], neck: [0, 1, Math.sin(t * hz * 6.28) * a * 0.7] })],
      ],
      want: null,
    };
  },
  r => {
    const hz = span(r, 2, 4);
    return {
      name: 'flaps the hands and jumps',
      start: stand(),
      steps: [
        [
          14,
          (_u, t) => {
            const f = Math.sin(t * hz * 6.28) * 0.7,
              s = stand();
            return {
              ...s,
              hips: [0, 0.5 + Math.abs(Math.sin(t * 6)) * 0.1, 0],
              fore: [
                [0.5, f, 0.6],
                [-0.5, f, 0.6],
              ],
            };
          },
        ],
      ],
      want: null,
    };
  },
  r => {
    const v = span(r, 2.5, 5);
    return {
      name: 'spins round and round, then sits down',
      start: stand(),
      steps: [
        [
          7,
          (_u, t) => ({
            ...stand(),
            side: [Math.cos(t * v), 0, Math.sin(t * v)],
            upper: [
              [Math.cos(t * v), 0, Math.sin(t * v)],
              [-Math.cos(t * v), 0, -Math.sin(t * v)],
            ],
          }),
        ],
        [span(r, 0.6, 1), floor()],
        [6, idle(hold(floor()), r)],
      ],
      want: null,
    };
  },
  r => {
    const d = way(r),
      l = lie(0, 0, d),
      v = span(r, 1.2, 2.4);
    return {
      name: 'rolls about on the floor',
      start: floor(),
      steps: [
        [2.2, l],
        [
          14,
          (_u, t) => {
            const a = t * v,
              s: [number, number, number] = [-d[2], 0, d[0]];
            return {
              ...l,
              hips: [s[0] * Math.sin(t * 0.8) * 0.4, 0.1, s[2] * Math.sin(t * 0.8) * 0.4],
              side: [s[0] * Math.cos(a), Math.sin(a), s[2] * Math.cos(a)],
            };
          },
        ],
      ],
      want: null,
    };
  },
  r => {
    const sofa: Shape = { ...chair(), back: [0.15, 0.85, -0.55], neck: [0.05, 1, -0.1] };
    return {
      name: 'leans back on the sofa',
      start: stand(),
      steps: [
        [1.5, idle(hold(stand()), r)],
        [span(r, 0.6, 1.1), sofa],
        [24, idle(hold(sofa), r, 0.3)],
      ],
      want: null,
    };
  },
  r => {
    const l = { ...lie(0, -0.1, [r() < 0.5 ? 1 : -1, 0, 0]) };
    l.hips = [0, 0.38, -0.1];
    return {
      name: 'lies down on the sofa with a book',
      start: chair(),
      steps: [
        [2, idle(hold(chair()), r)],
        [span(r, 1.5, 2.5), l],
        [32, idle(hold(l), r, 0.35)],
      ],
      want: null,
    };
  },
  r => {
    const n: Step[] = [[1.5, idle(hold(stand()), r)]];
    for (let i = 0; i < 3; i++)
      n.push([span(r, 0.45, 0.8), floor()], [span(r, 0.5, 1.2), idle(hold(floor()), r)], [span(r, 0.6, 1), stand()]);
    return { name: 'plays ring-a-ring o’ roses', start: stand(), steps: n, want: null };
  },
  r => {
    const near: Shape = { ...chair(0, 0.15), back: [0, 0.8, 0.6], neck: [0, 0.9, 0.4] };
    const n: Step[] = [];
    for (let i = 0; i < 4; i++)
      n.push(
        [span(r, 0.5, 0.9), near],
        [span(r, 0.6, 1.5), idle(hold(near), r, 0.5)],
        [span(r, 0.5, 0.9), chair()],
        [span(r, 0.6, 1.5), idle(hold(chair()), r, 0.5)],
      );
    return { name: 'leans in to the screen and back', start: chair(), steps: n, want: null, table: true };
  },
  r => {
    const x = r() < 0.5 ? 1 : -1;
    return {
      name: 'hops off the chair and walks away',
      start: chair(),
      steps: [
        [2, idle(hold(chair()), r, 0.5)],
        [span(r, 0.35, 0.6), { ...stand(0.15 * x), hips: [0.15 * x, 0.36, 0] }],
        [span(r, 0.6, 1), stand(1.2 * x)],
        [8, hold(stand(6))],
      ],
      want: null,
      table: true,
    };
  },
  r => {
    const x = r() < 0.5 ? 1 : -1,
      v = span(r, 1.4, 2.6);
    return {
      name: 'runs and skips out of the picture',
      start: stand(),
      steps: [
        [1.5, idle(hold(stand()), r)],
        [2.4, (_u, t) => ({ ...stand(x * v * t), hips: [x * v * t, 0.5 + Math.abs(Math.sin(t * 8)) * 0.12, 0] })],
        [8, hold(stand(9))],
      ],
      want: null,
    };
  },
  r => {
    const under: Shape = { ...bend(0.1), hips: [0.1, 0.3, 0] };
    return {
      name: 'ducks under the table for a toy',
      start: chair(),
      steps: [
        [2, idle(hold(chair()), r, 0.5)],
        [span(r, 0.6, 1.1), under],
        [span(r, 1, 3), hold(under)],
        [span(r, 0.6, 1.1), chair()],
        [5, idle(hold(chair()), r, 0.5)],
      ],
      want: null,
      table: true,
    };
  },
  r => {
    // throws itself on the sofa, bounces, and watches a film there
    const l = { ...lie(span(r, -0.3, 0.3), span(r, -0.35, -0.1), [r() < 0.5 ? 1 : -1, 0, span(r, -0.15, 0.15)], r() < 0.4) },
      high = span(r, 0.36, 0.46);
    l.hips = [l.hips[0], high, l.hips[2]];
    const up: Shape = { ...l, hips: [l.hips[0], high + 0.08, l.hips[2]] };
    return {
      name: 'throws itself on the sofa and stays there',
      start: stand(l.hips[0] * 0.5, 0.15),
      steps: [
        [span(r, 1.5, 3), idle(hold(stand(l.hips[0] * 0.5, 0.15)), r)],
        [span(r, 0.35, 0.7), l, 'fall'],
        [0.15, up],
        [0.18, l],
        [12, idle(hold(l), r, 0.35)],
      ],
      want: null,
    };
  },
  r => {
    const at = (z: number, t: number): Shape => ({
      ...floor(0, z),
      hips: [Math.sin(t) * 0.05, 0.32, z],
      back: [0, 0.22, 0.95],
      neck: [0, 0.6, 0.8],
      thigh: [
        [0, -1, 0.15 + Math.sin(t * 5) * 0.4],
        [0, -1, 0.15 - Math.sin(t * 5) * 0.4],
      ],
      shin: [
        [0, -0.05, -1],
        [0, -0.05, -1],
      ],
      upper: [
        [0, -1, Math.sin(t * 5) * 0.35],
        [0, -1, -Math.sin(t * 5) * 0.35],
      ],
      fore: [
        [0, -1, 0.1],
        [0, -1, 0.1],
      ],
    });
    const v = span(r, 0.12, 0.28);
    return {
      name: 'crawls towards the camera like a bear',
      start: stand(0, -0.5),
      steps: [
        [1.5, idle(hold(stand(0, -0.5)), r)],
        [span(r, 0.8, 1.4), at(-0.5, 0)],
        [6, (_u, t) => at(-0.5 + v * t, t)],
        [span(r, 0.8, 1.4), stand(0, -0.5 + v * 6)],
        [3, idle(hold(stand(0, -0.5 + v * 6)), r)],
      ],
      want: null,
    };
  },
  r => {
    const d: Shape = {
      ...floor(),
      back: [0.05, span(r, 0.35, 0.6), 0.85],
      neck: [0, 0.1, 1],
      upper: [
        [0.2, -0.7, 0.7],
        [-0.2, -0.7, 0.7],
      ],
      fore: [
        [-0.1, -0.3, 1],
        [0.1, -0.3, 1],
      ],
    };
    return {
      name: 'sits on the floor and bends over a drawing',
      start: stand(),
      steps: [
        [1.2, idle(hold(stand()), r)],
        [span(r, 0.6, 1.1), floor()],
        [span(r, 0.5, 1), d],
        [26, idle(hold(d), r, 0.3)],
      ],
      want: null,
    };
  },
  r => {
    const plank = (q: number): Shape => {
        const h = 0.1 + 0.2 * q;
        return {
          ...stand(),
          hips: [0, h, 0],
          back: [1, 0.25 * q + 0.08, 0.1],
          neck: [1, 0.35, 0.1],
          side: [0, 0, 1],
          thigh: [
            [-1, -0.3 * q, 0],
            [-1, -0.3 * q, 0],
          ],
          shin: [
            [-1, -0.3 * q, 0],
            [-1, -0.3 * q, 0],
          ],
          upper: [
            [0.25 * (1 - q), -1, 0.7 * (1 - q)],
            [0.25 * (1 - q), -1, -0.7 * (1 - q)],
          ],
          fore: [
            [0, -1, -0.5 * (1 - q)],
            [0, -1, 0.5 * (1 - q)],
          ],
        };
      },
      hz = span(r, 0.4, 0.7);
    return {
      name: 'does push-ups',
      start: stand(),
      steps: [
        [1.2, idle(hold(stand()), r)],
        [span(r, 1, 1.6), plank(1)],
        [9, (_u, t) => plank(0.5 + 0.5 * Math.cos(t * hz * 6.28))],
        [1.2, stand()],
        [3, idle(hold(stand()), r)],
      ],
      want: null,
    };
  },
];

/** Accidents. */
export const BAD: ((r: R) => Scene)[] = [
  ...(['forwards', 'backwards', 'to the left', 'to the right'] as const).map((n, i) => (r: R): Scene => {
    const d: [number, number, number] = [
      [0, 0, 1],
      [0, 0, -1],
      [1, 0, 0.1],
      [-1, 0, 0.1],
    ][i] as [number, number, number];
    const l = lie(d[0] * 0.15, d[2] * 0.15, [d[0] + span(r, -0.35, 0.35), 0, d[2] + span(r, -0.35, 0.35)], n === 'forwards');
    return {
      name: `falls ${n}`,
      start: stand(),
      steps: [
        [span(r, 1.5, 3), idle(hold(stand()), r)],
        [span(r, 0.4, 0.75), l, 'fall'],
        [9, idle(hold(l), r, 0.08)],
      ],
      want: 'fall',
    };
  }),
  r => {
    const knees: Shape = {
        ...stand(),
        hips: [0, 0.2, -0.05],
        thigh: [
          [0.2, -0.2, 1],
          [-0.2, -0.2, 1],
        ],
        shin: [
          [0, -0.3, -1],
          [0, -0.3, -1],
        ],
        back: [0.15, 1, 0.2],
      },
      l = lie(0.1, 0, way(r));
    return {
      name: 'faints: the knees give way first',
      start: stand(),
      steps: [
        [2, idle(hold(stand()), r, 0.4)],
        [span(r, 0.35, 0.55), knees, 'fall'],
        [span(r, 0.3, 0.55), l, 'fall'],
        [9, idle(hold(l), r, 0.05)],
      ],
      want: 'fall',
    };
  },
  r => {
    const l = lie(span(r, -0.4, 0.4), 0.15, way(r));
    return {
      name: 'falls off a chair',
      start: chair(),
      steps: [
        [2.5, idle(hold(chair()), r)],
        [span(r, 0.35, 0.6), l, 'fall'],
        [9, idle(hold(l), r, 0.08)],
      ],
      want: 'fall',
    };
  },
  r => {
    // people brace themselves: down on the knees and hands first. Recorded falls look like this and take about a second
    const d = way(r),
      l = lie(d[0] * 0.25, d[2] * 0.25, d, true),
      hands: Shape = {
        ...stand(d[0] * 0.05, d[2] * 0.05),
        hips: [d[0] * 0.05, 0.3, d[2] * 0.05],
        back: [d[0], 0.35, d[2]],
        neck: [d[0], 0.3, d[2]],
        upper: [
          [d[0] * 0.5, -1, d[2] * 0.5],
          [d[0] * 0.5, -1, d[2] * 0.5],
        ],
        thigh: [
          [d[0] * 0.3, -1, d[2] * 0.3],
          [d[0] * 0.3, -1, d[2] * 0.3],
        ],
        shin: [
          [-d[0], -0.3, -d[2]],
          [-d[0], -0.3, -d[2]],
        ],
      };
    return {
      name: 'trips and catches itself with the hands',
      start: stand(),
      steps: [
        [span(r, 1.5, 3), idle(hold(stand()), r)],
        [span(r, 0.5, 0.8), hands, 'fall'],
        [span(r, 0.35, 0.65), l],
        [9, idle(hold(l), r, 0.08)],
      ],
      want: 'fall',
    };
  },
  r => {
    const high: Shape = { ...lie(0, -0.25, [1, 0, 0]) },
      l = lie(span(r, -0.1, 0.1), 0.25, [1, 0, span(r, -0.3, 0.3)], r() < 0.5);
    high.hips = [0, 0.42, -0.25];
    return {
      name: 'rolls off the sofa',
      start: { ...chair(0, -0.2), hips: [0, 0.38, -0.2] },
      steps: [
        [2.5, idle(hold({ ...chair(0, -0.2), hips: [0, 0.38, -0.2] }), r, 0.5)],
        [1.6, high],
        [3, idle(hold(high), r, 0.4)],
        [span(r, 0.35, 0.6), l, 'fall'],
        [9, idle(hold(l), r, 0.1)],
      ],
      want: 'fall',
    };
  },
  r => {
    const l = lie(0.1, 0, way(r)),
      hz = span(r, 3, 5);
    return {
      name: 'falls and shakes',
      start: stand(),
      steps: [
        [2, idle(hold(stand()), r, 0.5)],
        [span(r, 0.45, 0.8), l, 'fall'],
        [
          14,
          (_u, t) => {
            const q = Math.sin(t * hz * 6.28) * 0.35;
            return {
              ...l,
              upper: [
                [l.upper[0][0], l.upper[0][1] + q, l.upper[0][2]],
                [l.upper[1][0], l.upper[1][1] - q, l.upper[1][2]],
              ],
              thigh: [
                [l.thigh[0][0], l.thigh[0][1] + q * 0.6, l.thigh[0][2]],
                [l.thigh[1][0], l.thigh[1][1] - q * 0.6, l.thigh[1][2]],
              ],
            };
          },
        ],
      ],
      want: 'fall',
    };
  },
  r => {
    const l = lie(0, 0, way(r));
    return {
      name: 'falls and moves a little',
      start: stand(),
      steps: [
        [2, idle(hold(stand()), r)],
        [span(r, 0.45, 0.7), l, 'fall'],
        [10, idle(hold(l), r, 0.35)],
      ],
      want: 'fall',
    };
  },
  r => {
    const x = r() < 0.5 ? 1 : -1,
      l = lie(0.45 * x, 0, [x, 0, span(r, -0.4, 0.4)], true);
    return {
      name: 'trips while running',
      start: stand(-0.7 * x),
      steps: [
        [1.6, idle((u: number) => stand((-0.7 + u) * x), r, 1.5)],
        [span(r, 0.4, 0.65), l, 'fall'],
        [9, idle(hold(l), r, 0.1)],
      ],
      want: 'fall',
    };
  },
  r => {
    const x = r() < 0.5 ? 1 : -1,
      l = lie(1.9 * x, 0.2, [x, 0, 0]);
    return {
      name: 'falls out of the picture',
      start: stand(0.5 * x),
      steps: [
        [2.2, idle(hold(stand(0.5 * x)), r)],
        [span(r, 0.4, 0.65), l, 'fall'],
        [9, idle(hold(l), r, 0.1)],
      ],
      want: 'fall',
    };
  },
  r => {
    const l = lie(0.2, 0.1, way(r));
    return {
      name: 'falls off the chair behind the table',
      start: chair(),
      steps: [
        [3, idle(hold(chair()), r, 0.5)],
        [span(r, 0.35, 0.6), l, 'fall'],
        [9, idle(hold(l), r, 0.05)],
      ],
      want: 'fall',
      table: true,
    };
  },
  r => {
    const l = lie(0, 0.1, way(r));
    return {
      name: 'slides down slowly and lies still',
      start: stand(),
      steps: [
        [2.5, floor()],
        [2.5, l],
        [62, idle(hold(l), r, 0.02)],
      ],
      want: 'still',
    };
  },
  r => {
    const d: Shape = {
      ...chair(),
      back: [0.1, 0.5, 0.85],
      neck: [0.1, -0.4, 0.9],
      upper: [
        [0, -1, 0.3],
        [0, -1, 0.3],
      ],
    };
    return {
      name: 'slumps over on a chair',
      start: chair(),
      steps: [
        [3, idle(hold(chair()), r)],
        [2, d],
        [58, idle(hold(d), r, 0.02)],
      ],
      want: 'slump',
    };
  },
  r => {
    const d: Shape = {
      ...chair(),
      back: [0.05, 0.85, 0.5],
      neck: [0.25, -0.2, 0.95],
      upper: [
        [0.4, -0.6, 1],
        [-0.4, -0.6, 1],
      ],
    }; // the head rests on the table
    return {
      name: 'slumps over at the table',
      start: chair(),
      steps: [
        [3, idle(hold(chair()), r)],
        [1.6, d],
        [58, idle(hold(d), r, 0.02)],
      ],
      want: 'slump',
      table: true,
    };
  },
];

/** Where people put a tablet or a laptop. The camera check asks for a place that shows the child and the floor, so it points at them. */
export const camera = (r: R, table = false): Camera => {
  const high = table ? span(r, 0.62, 0.85) : span(r, 0.35, 1.35),
    far = table ? span(r, 0.6, 0.95) : span(r, 1.9, 3.3),
    aim = table ? span(r, 0.6, 0.78) : span(r, 0.3, 0.6);
  return {
    high,
    far,
    tilt: (Math.atan2(high - aim, far) * 180) / Math.PI,
    aspect: r() < 0.7 ? 4 / 3 : 16 / 9,
    tall: span(r, 0.95, 1.32),
    shake: span(r, 0.002, 0.007),
    table: table ? span(r, 0.42, 0.5) : 0,
    fov: span(r, 44, 58),
  };
};
export { between };
