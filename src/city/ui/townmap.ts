/* The map: drawn once from the same numbers as the town, then shown small in the corner and large on the phone. */
import type { Land } from '../land/height';
import type { Town } from '../town/build';
import { AIR_ROAD, curve, HILL_ROAD, LAKE, PARK, PIERS, ROADS, RUNWAY, SCHOOL, TERMINAL } from '../town/plan';

/** dots for a metre, and the part of the world on it */
export const SCALE = 0.5;
export const VIEW = { x0: -1900, x1: 900, z0: -1260, z1: 760 } as const;

export function drawMap(land: Land, town: Town): HTMLCanvasElement {
  const c = document.createElement('canvas'),
    w = (c.width = (VIEW.x1 - VIEW.x0) * SCALE),
    h = (c.height = (VIEW.z1 - VIEW.z0) * SCALE),
    g = c.getContext('2d')!,
    img = g.createImageData(w, h),
    X = (x: number) => (x - VIEW.x0) * SCALE,
    Z = (z: number) => (z - VIEW.z0) * SCALE;
  for (let j = 0; j < h; j += 2)
    for (let i = 0; i < w; i += 2) {
      const x = VIEW.x0 + i / SCALE,
        z = VIEW.z0 + j / SCALE,
        y = land.at(x, z),
        hill = Math.max(0, Math.min(1, (land.at(x - 14, z - 14) - y) / 16 + 0.5)),
        col =
          y < 0
            ? y < -5
              ? [120, 190, 222]
              : [150, 210, 232]
            : y < 3.2
              ? [240, 226, 184]
              : [178 + hill * 44, 208 + hill * 24, 160 + hill * 40];
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ] as const) {
        const k = ((j + b) * w + i + a) * 4;
        img.data[k] = col[0]!;
        img.data[k + 1] = col[1]!;
        img.data[k + 2] = col[2]!;
        img.data[k + 3] = 255;
      }
    }
  g.putImageData(img, 0, 0);
  const box = (x0: number, z0: number, x1: number, z1: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(X(x0), Z(z0), (x1 - x0) * SCALE, (z1 - z0) * SCALE);
  };
  g.fillStyle = '#e9e6dd';
  for (const r of ROADS)
    if (!r.bridge)
      g.fillRect(
        X(Math.min(r.a[0], r.b[0])) - 6,
        Z(Math.min(r.a[1], r.b[1])) - 6,
        (Math.abs(r.b[0] - r.a[0]) || 100) * SCALE + 12,
        (Math.abs(r.b[1] - r.a[1]) || 100) * SCALE,
      );
  box(PARK.x0, PARK.z0, PARK.x1, PARK.z1, '#b5dc9f');
  box(SCHOOL.x0, SCHOOL.z0, SCHOOL.x1, -300, '#b5dc9f');
  g.fillStyle = '#96d2e8';
  g.beginPath();
  g.ellipse(X(LAKE.x), Z(LAKE.z), LAKE.rx * SCALE, LAKE.rz * SCALE, 0, 0, 7);
  g.fill();
  box(RUNWAY.x0, RUNWAY.z - RUNWAY.half, RUNWAY.x1, RUNWAY.z + RUNWAY.half, '#8d949b');
  box(TERMINAL.x - TERMINAL.w / 2, TERMINAL.z - TERMINAL.d / 2, TERMINAL.x + TERMINAL.w / 2, TERMINAL.z + TERMINAL.d / 2, '#cfd4d9');
  for (const p of PIERS) box(p.x - p.half, p.z0, p.x + p.half, p.z1, '#a98a63');
  g.lineCap = g.lineJoin = 'round';
  const line = (pts: readonly (readonly [number, number])[], wide: number, col: string) => {
    g.strokeStyle = col;
    g.lineWidth = wide * SCALE;
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))));
    g.stroke();
  };
  const air = curve(AIR_ROAD),
    hill = curve(HILL_ROAD);
  for (const [extra, a, b] of [
    [5, '#aab0b5', '#aab0b5'],
    [0, '#ffffff', '#ffe08a'],
  ] as const) {
    for (const r of ROADS) line([r.a, r.b], r.half * 2 + extra, r.kind === 'street' ? a : b);
    line(air, 11 + extra, a);
    line(hill, 10 + extra, a);
  }
  g.fillStyle = '#c9c4b8';
  for (const s of town.solids) if (s.x1 - s.x0 > 5) g.fillRect(X(s.x0), Z(s.z0), (s.x1 - s.x0) * SCALE, (s.z1 - s.z0) * SCALE);
  return c;
}
/** the round one in the corner: the way in front of the child is always up */
export function drawSmall(
  to: HTMLCanvasElement,
  map: HTMLCanvasElement,
  me: { x: number; z: number },
  yaw: number,
  face: number,
  metres: number,
  goal: { x: number; z: number } | null,
): void {
  const g = to.getContext('2d')!,
    s = to.width,
    k = s / metres / SCALE;
  g.save();
  g.clearRect(0, 0, s, s);
  g.beginPath();
  g.arc(s / 2, s / 2, s / 2 - 1, 0, 7);
  g.clip();
  g.fillStyle = '#78bede';
  g.fillRect(0, 0, s, s);
  g.translate(s / 2, s / 2);
  // on the map north is up; the view looks along (sin yaw, cos yaw)
  g.rotate(yaw - Math.PI);
  g.scale(k, k);
  g.drawImage(map, -(me.x - VIEW.x0) * SCALE, -(me.z - VIEW.z0) * SCALE);
  g.restore();
  const at = (x: number, z: number): [number, number] => {
    const dx = ((x - me.x) * s) / metres,
      dz = ((z - me.z) * s) / metres,
      a = yaw - Math.PI;
    return [dx * Math.cos(a) - dz * Math.sin(a), dx * Math.sin(a) + dz * Math.cos(a)];
  };
  if (goal) {
    let [x, y] = at(goal.x, goal.z);
    const l = Math.hypot(x, y),
      most = s / 2 - s * 0.075;
    if (l > most) [x, y] = [(x / l) * most, (y / l) * most];
    g.beginPath();
    g.arc(s / 2 + x, s / 2 + y, s * 0.06, 0, 7);
    g.fillStyle = '#ffc915';
    g.fill();
    g.lineWidth = s * 0.018;
    g.strokeStyle = '#12304f';
    g.stroke();
  }
  g.save();
  g.translate(s / 2, s / 2);
  g.rotate(yaw - face);
  g.beginPath();
  g.moveTo(0, -s * 0.085);
  g.lineTo(s * 0.058, s * 0.065);
  g.lineTo(0, s * 0.03);
  g.lineTo(-s * 0.058, s * 0.065);
  g.closePath();
  g.fillStyle = '#14539a';
  g.fill();
  g.lineWidth = s * 0.02;
  g.strokeStyle = '#fff';
  g.stroke();
  g.restore();
}
