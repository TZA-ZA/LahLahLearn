/* The home that a child can walk into: where its walls, doors, windows and furniture are. Only numbers live here, in
   metres as seen from the middle of the home: x goes right and z goes to the street when one looks out of the front door
   from inside ... so x is on the left hand of somebody who comes home. Every home in the town uses this plan. */
import type { Rgb } from '../town/geo';
import type { ThingName } from './names';
import type { Put3 } from './things';

export const WIDE = 11.6,
  DEEP = 10.4,
  /** height of the rooms */
  HIGH = 2.72,
  OUT = 0.22,
  IN = 0.12;
const X = WIDE / 2,
  Z = DEEP / 2;

export type Room = 'live' | 'cook' | 'study' | 'bed' | 'bath';
export interface Hole {
  /** the middle, measured from the start of the wall */
  at: number;
  w: number;
  y0: number;
  y1: number;
  kind: 'door' | 'window' | 'gap';
}
export interface Wall {
  /** a line along the middle of the wall */
  a: readonly [number, number];
  b: readonly [number, number];
  thick: number;
  outer?: boolean;
  holes: readonly Hole[];
}
/** the rooms as boxes, for the light. Living room and kitchen are one. */
export const BOXES: readonly { name: Room; x0: number; z0: number; x1: number; z1: number }[] = [
  { name: 'live', x0: -X, z0: -Z, x1: 0.96, z1: Z },
  { name: 'study', x0: 0.96, z0: -1.94, x1: X, z1: 0.54 },
  { name: 'bed', x0: 0.96, z0: 0.54, x1: X, z1: Z },
  { name: 'bath', x0: 0.96, z0: -Z, x1: X, z1: -1.94 },
];
const door = (at: number, w = 0.95): Hole => ({ at, w, y0: 0, y1: 2.12, kind: 'door' }),
  pane = (at: number, w: number, y0: number, y1: number): Hole => ({ at, w, y0, y1, kind: 'window' });
const o = OUT / 2;
/** outer walls go around so that their right side looks outside: front, right, back, left */
export const WALLS: readonly Wall[] = [
  {
    a: [-X, Z - o],
    b: [X, Z - o],
    thick: OUT,
    outer: true,
    holes: [pane(X - 3.5, 2.6, 0.62, 2.28), door(X), pane(X + 3.3, 2, 0.85, 2.28)],
  },
  { a: [X - o, Z], b: [X - o, -Z], thick: OUT, outer: true, holes: [pane(Z + 0.7, 1.4, 0.9, 2.2)] },
  { a: [X, -Z + o], b: [-X, -Z + o], thick: OUT, outer: true, holes: [pane(X - 4.3, 0.9, 1.5, 2.2), pane(X + 2.9, 1.5, 1.18, 2.2)] },
  { a: [-X + o, -Z], b: [-X + o, Z], thick: OUT, outer: true, holes: [pane(Z - 1.5, 1.5, 0.9, 2.2)] },
  // between the living side and the small rooms
  {
    a: [0.96, -Z + OUT],
    b: [0.96, Z - OUT],
    thick: IN,
    holes: [door(Z - OUT - 3.2, 0.9), { at: Z - OUT - 0.75, w: 1.9, y0: 0, y1: 2.4, kind: 'gap' }, door(Z - OUT + 1.6, 0.9)],
  },
  { a: [0.96 + IN / 2, 0.54], b: [X - OUT, 0.54], thick: IN, holes: [] },
  { a: [0.96 + IN / 2, -1.94], b: [X - OUT, -1.94], thick: IN, holes: [] },
];
/** windows for the light: room, place, which way they look, how much of the sky they see */
export const PANES: readonly {
  room: number;
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
  w: number;
  h: number;
  part: number;
}[] = [
  { room: 0, x: -3.5, y: 1.45, z: Z - OUT, nx: 0, nz: 1, w: 2.6, h: 1.66, part: 1 },
  { room: 0, x: -2.9, y: 1.69, z: -Z + OUT, nx: 0, nz: -1, w: 1.5, h: 1.02, part: 1 },
  { room: 0, x: -X + OUT, y: 1.55, z: -1.5, nx: -1, nz: 0, w: 1.5, h: 1.3, part: 1 },
  { room: 1, x: X - OUT, y: 1.55, z: -0.7, nx: 1, nz: 0, w: 1.4, h: 1.3, part: 1 },
  { room: 1, x: 0.96, y: 1.2, z: -0.75, nx: -1, nz: 0, w: 1.9, h: 2.4, part: 0.3 },
  { room: 2, x: 3.3, y: 1.56, z: Z - OUT, nx: 0, nz: 1, w: 2, h: 1.43, part: 1 },
  { room: 3, x: 4.3, y: 1.85, z: -Z + OUT, nx: 0, nz: -1, w: 0.9, h: 0.7, part: 3.4 },
];
export const BULBS: readonly { room: number; x: number; y: number; z: number }[] = [
  { room: 0, x: -3.6, y: HIGH - 0.3, z: 2.4 },
  { room: 0, x: -3.6, y: HIGH - 0.75, z: -1.35 },
  { room: 1, x: 3.3, y: HIGH - 0.12, z: -0.7 },
  { room: 2, x: 3.3, y: HIGH - 0.12, z: 2.7 },
  { room: 3, x: 3.2, y: HIGH - 0.12, z: -3.45 },
];

/** The front door turns on its hinge (x, z); the two inside slide along the wall, so they never stand in the way. */
export const DOORS = [
  { id: 'front', x: -0.475, z: Z - OUT / 2, w: 0.95, front: true },
  { id: 'bath', x: 1.047, z: -3.66, w: 0.92, front: false },
  { id: 'bed', x: 1.047, z: 1.14, w: 0.92, front: false },
] as const;

const Q = Math.PI / 2;
interface Piece extends Put3 {
  /** nobody walks through it */
  solid?: boolean;
}
const p = (t: ThingName, x: number, y: number, z: number, turn = 0, more: Partial<Piece> = {}): Piece => ({ t, x, y, z, turn, ...more });
/** top of the kitchen counter, and of the table */
export const TOP = 0.9,
  TABLE = { x: -3.6, z: -1.35, y: 0.75, w: 1.75, d: 0.9 } as const;
export const FURNITURE: readonly Piece[] = [
  // living room
  p('cabinet', -5.36, 0, 2.4, Q, { solid: true }),
  p('sofa', -1.75, 0, 2.4, -Q, { solid: true }),
  p('rug', -3.55, 0.004, 2.4, Q),
  p('coffee', -3.55, 0.01, 2.4, Q, { solid: true }),
  p('armchair', -4.75, 0, 4.25, Math.PI - 0.5, { solid: true }),
  p('lamp', -1.55, 0, 3.75),
  p('plant', -2.2, 0, 4.5, 1, { size: 1.15 }),
  p('curtain', -3.5, 0.42, 4.84, Math.PI, { size: [1.95, 1.1, 0.8] }),
  p('fan', -3.6, HIGH - 0.44, 2.4),
  p('picture', 0.88, 1.35, 3.3, -Q),
  p('clock', 0.88, 1.85, 0.55, -Q),
  p('shoes', 0.68, 0, 4.72, -Q),
  p('shoes', 0.68, 0, 4.42, -Q, { size: 0.78, tint: [0.45, 0.6, 1.1] }),
  p('books', -3.7, 0.38, 2.1, 0.3, { size: 0.8 }),
  p('pillows', -1.72, 0.42, 1.75, -Q, { size: 0.62 }),
  // table
  p('dining', TABLE.x, 0, TABLE.z, 0, { size: [1, 1.415, 1.4], solid: true }),
  p('chair', TABLE.x - 0.42, 0, TABLE.z + 0.62, Math.PI, { size: 0.93, solid: true }),
  p('chair', TABLE.x + 0.42, 0, TABLE.z + 0.62, Math.PI, { size: 0.93, solid: true }),
  p('chair', TABLE.x - 0.42, 0, TABLE.z - 0.62, 0, { size: 0.93, solid: true }),
  p('chair', TABLE.x + 0.42, 0, TABLE.z - 0.62, 0, { size: 0.93, solid: true }),
  p('pendant', TABLE.x, HIGH - 0.75, TABLE.z),
  // kitchen
  p('fridge', -5.14, 0, -4.52, 0, { solid: true }),
  p('stove', -0.92, 0, -4.62, 0, { solid: true }),
  p('sink', -2.9, 0.7, -4.66),
  p('toaster', 0.42, TOP, -4.72),
  p('kettle', 0.02, TOP, -4.74, 0.6),
  p('board', -1.72, TOP, -4.6),
  p('jar', -4.35, TOP, -4.82),
  p('jar', -4.2, TOP, -4.84, 1, { size: 0.8, tint: [1.2, 0.9, 0.6] }),
  p('can', -4.42, 1.62, -4.84),
  p('milk', -3.95, TOP, -4.78, 0.4),
  p('bin', 0.66, 0, -2.42, -Q, { size: 0.55, tint: [0.06, 0.25, 0.75], solid: true }),
  p('bin', 0.66, 0, -2.06, -Q, { size: 0.55, tint: [0.3, 0.15, 0.06], solid: true }),
  p('bin', 0.66, 0, -1.7 - 0.16, -Q, { size: 0.55, tint: [0.95, 0.36, 0.05], solid: true }),
  p('broom', -5.36, 0, 0.35, Q),
  p('dustpan', -5.38, 0, 0.72, Q),
  p('extinguisher', 0.72, 0, 0.5, -Q),
  // the place to learn
  p('dining', 4.55, 0, -1.55, 0, { size: [0.8, 1.38, 0.95], solid: true }),
  p('schair', 4.45, 0, -0.95, Math.PI, { solid: true }),
  p('globe', 5.02, 0.735, -1.62, 0.5),
  p('desklamp', 4.05, 0.735, -1.68, 0.4),
  p('books', 4.7, 0.735, -1.7, 0.1),
  p('bookcase', 2.6, 0, -1.65, 0, { size: [1, 0.95, 0.75], solid: true }),
  p('books', 2.35, 0.2, -1.62),
  p('books', 2.85, 0.45, -1.62, 3.1),
  p('teddy', 2.4, 0.72, -1.62, 0, { size: 0.72 }),
  p('globe', 2.95, 0.72, -1.62, 1, { size: 0.7 }),
  p('books', 2.7, 0.99, -1.62, 0.1),
  p('aid', 2.45, 1.26, -1.62, 0, { size: 0.8 }),
  p('box', 1.55, 0, -1.55, 0.1, { solid: true }),
  p('ball', 5.25, 0, 0.2),
  // bedroom
  p('wardrobe', 2.65, 0, 0.88, 0, { solid: true }),
  p('night', 3.92, 0, 0.88, 0, { solid: true }),
  p('alarm', 4.02, 0.5, 0.84, 0.3),
  p('curtain', 3.3, 0.55, 4.84, Math.PI, { size: [1.5, 1.03, 0.8] }),
  p('cactus', 3.3, 0.86, 4.87),
  p('rug', 3.05, 0.004, 2.75, Q, { size: [0.75, 1, 0.75] }),
  p('basket', 1.42, 0, 4.6, 0.1),
  p('picture', 5.56, 1.4, 3.6, -Q, { size: 0.75 }),
  // bathroom
  p('basin', 2.15, 0, -4.76, 0, { size: 0.9, solid: true }),
  p('toilet', 3.25, 0, -4.63, 0, { solid: true }),
  p('paper', 3.62, 0.62, -4.9, 0),
  p('bath', 5.12, 0, -3.35, Q, { solid: true }),
  p('washer', 2.5, 0, -2.32, Math.PI, { solid: true }),
  p('cleaner', 2.7, 0.85, -2.2, Math.PI),
  p('basket', 3.35, 0, -2.3, 0.05),
  p('cooler', 3.3, 2.2, 0.75, 0),
  p('cooler', -5.45, 2.2, 3.9, Q),
];

/** cupboards, the bed and other things made to fit: x, y, z of the middle of the foot, then the size */
export interface Box3 {
  at: readonly [number, number, number];
  is: readonly [number, number, number];
  what: 'cupboard' | 'stone' | 'white' | 'wood' | 'dark' | 'cloth' | 'mirror' | 'metal' | 'screen' | 'glow';
  tint?: Rgb;
  turn?: number;
}
const LIN: Rgb = [0.72, 0.8, 0.86],
  SHEET: Rgb = [0.86, 0.85, 0.82];
export const FITTED: readonly Box3[] = [
  // kitchen counter with room for the sink, the stove stands in between
  { at: [-3.93, 0.1, -4.7], is: [1.1, 0.76, 0.54], what: 'cupboard' },
  { at: [-2.9, 0.1, -4.7], is: [0.96, 0.58, 0.54], what: 'cupboard' },
  { at: [-1.81, 0.1, -4.7], is: [1.22, 0.76, 0.54], what: 'cupboard' },
  { at: [0.13, 0.1, -4.7], is: [1.52, 0.76, 0.54], what: 'cupboard' },
  { at: [-2.96, 0, -4.76], is: [3.6, 0.1, 0.44], what: 'dark' },
  { at: [0.13, 0, -4.76], is: [1.52, 0.1, 0.44], what: 'dark' },
  { at: [-3.93, 0.86, -4.67], is: [1.12, 0.04, 0.62], what: 'stone' },
  { at: [-1.81, 0.86, -4.67], is: [1.22, 0.04, 0.62], what: 'stone' },
  { at: [0.13, 0.86, -4.67], is: [1.52, 0.04, 0.62], what: 'stone' },
  { at: [-2.9, 0.86, -4.385], is: [0.96, 0.04, 0.05], what: 'stone' },
  // cupboards on the wall, and the hood over the stove
  { at: [-1.55, 1.5, -4.82], is: [0.7, 0.68, 0.32], what: 'cupboard' },
  { at: [0.2, 1.5, -4.82], is: [1.4, 0.68, 0.32], what: 'cupboard' },
  { at: [-4.25, 1.5, -4.82], is: [0.9, 0.68, 0.32], what: 'cupboard' },
  { at: [-0.92, 1.62, -4.76], is: [0.55, 0.12, 0.44], what: 'metal' },
  { at: [-0.92, 1.74, -4.85], is: [0.24, 0.98, 0.24], what: 'metal' },
  // television
  { at: [-5.5, 0.98, 2.4], is: [0.05, 0.78, 1.34], what: 'dark' },
  { at: [-5.473, 1.0, 2.4], is: [0.006, 0.74, 1.3], what: 'screen' },
  // bed
  { at: [4.95, 0.12, 1.72], is: [1.2, 0.2, 2.1], what: 'wood' },
  { at: [4.95, 0, 0.67], is: [1.24, 0.95, 0.07], what: 'wood' },
  { at: [4.95, 0.32, 1.74], is: [1.12, 0.18, 2], what: 'cloth', tint: SHEET },
  // bathroom: mirror, shelf, towel rail with a towel, shower
  { at: [2.15, 1.12, -4.965], is: [0.62, 0.78, 0.02], what: 'mirror' },
  { at: [2.15, 1.04, -4.92], is: [0.66, 0.025, 0.12], what: 'white' },
  { at: [1.09, 1.18, -4.3], is: [0.03, 0.03, 0.6], what: 'metal' },
  { at: [1.1, 0.66, -4.3], is: [0.03, 0.55, 0.42], what: 'cloth', tint: LIN },
  { at: [5.53, 0.6, -4.2], is: [0.03, 1.5, 0.03], what: 'metal' },
  { at: [5.42, 2.08, -4.2], is: [0.24, 0.025, 0.2], what: 'metal' },
  // ceiling lights
  { at: [3.3, HIGH - 0.06, -0.7], is: [0.42, 0.06, 0.42], what: 'glow' },
  { at: [3.3, HIGH - 0.06, 2.7], is: [0.46, 0.06, 0.46], what: 'glow' },
  { at: [3.2, HIGH - 0.06, -3.45], is: [0.36, 0.06, 0.36], what: 'glow' },
  // light switch, and a board with hooks beside the door
  { at: [0.893, 1.0, 2.62], is: [0.014, 0.12, 0.08], what: 'white' },
  { at: [0.885, 1.35, 4.5], is: [0.03, 0.12, 0.75], what: 'wood' },
];
/** what nobody walks through, besides walls and furniture */
export const BLOCKED: readonly (readonly [x0: number, z0: number, x1: number, z1: number, high: number])[] = [
  [-4.5, -4.98, 0.9, -4.36, 0.9],
  [4.33, 0.6, 5.58, 2.78, 0.5],
];
/** a place outside in front of the door */
export const PORCH = { x: 0, z: Z + 1.3 } as const;
/** turns a place in the home into a place in the town */
export function toTown(h: { x: number; z: number; turn: number }, x: number, z: number): [number, number] {
  const c = Math.round(Math.cos(h.turn)),
    s = Math.round(Math.sin(h.turn));
  return [h.x + x * c + z * s, h.z - x * s + z * c];
}
export function toHome(h: { x: number; z: number; turn: number }, X1: number, Z1: number): [number, number] {
  const c = Math.round(Math.cos(h.turn)),
    s = Math.round(Math.sin(h.turn)),
    x = X1 - h.x,
    z = Z1 - h.z;
  return [x * c - z * s, x * s + z * c];
}
/** the solid parts of a wall seen from above; doors leave a gap, windows do not */
export function segments(w: Wall): { a: number; b: number }[] {
  const long = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
    out: { a: number; b: number }[] = [];
  let from = 0;
  for (const g of [...w.holes].filter(q => q.kind !== 'window').sort((a, b) => a.at - b.at)) {
    if (g.at - g.w / 2 > from + 0.01) out.push({ a: from, b: g.at - g.w / 2 });
    from = g.at + g.w / 2;
  }
  if (long > from + 0.01) out.push({ a: from, b: long });
  return out;
}
