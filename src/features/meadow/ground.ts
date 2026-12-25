/* The ground of the big meadow, painted once: soft grass, a patch of its own colour for every place, roads and the railway. */
import type * as Three from 'three';
import { angleOf, at, EXITS, LAND, type Palette, PLACES, RAILS, ROAD, type T3 } from './world';

/** What lies under each place, in the order they stand around the island. */
const PATCH: [day: string, night: string, size: number][] = [
  ['#f3c9d6', '#7a5a92', 9.2],
  ['#f6e2a6', '#7f7466', 9.4],
  ['#dfcf8c', '#6f6a52', 9.8],
  ['#f1dcae', '#83745f', 9],
  ['#b7d7f2', '#4e6096', 9.2],
  ['#e6e0f2', '#645a94', 9],
  ['#f3c4a6', '#80586a', 8.8],
  ['#a9dccb', '#3f7a80', 9],
];

/** Short roads from the round road: to the stations (left and right) and to the photo corner. */
const SPURS: [angle: number, far: number][] = [
  [0, 52.6],
  [Math.PI, 52.6],
  [Math.PI / 2, 53],
];

export function groundOf(T: T3, p: Palette): Three.CanvasTexture {
  const S = 2048,
    k = S / (2 * LAND),
    c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d')!,
    X = (v: number) => (v + LAND) * k;
  x.fillStyle = p.ground;
  x.fillRect(0, 0, S, S);
  // light and shade in the grass: wide, soft and only just visible
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996,
      r = Math.sqrt((i + 0.5) / 26) * LAND * k,
      w = (9 + ((i * 0.618) % 1) * 9) * k,
      cx = S / 2 + Math.cos(a) * r,
      cz = S / 2 + Math.sin(a) * r,
      g = x.createRadialGradient(cx, cz, 0, cx, cz, w);
    g.addColorStop(0, p.ground2);
    g.addColorStop(1, p.ground2 + '00');
    x.globalAlpha = 0.55;
    x.fillStyle = g;
    x.fillRect(cx - w, cz - w, w * 2, w * 2);
  }
  x.globalAlpha = 1;

  x.lineCap = 'round';
  x.globalAlpha = p.dark ? p.pathA : 1;
  const road = (w: number, draw: () => void) => {
    x.strokeStyle = p.path;
    x.lineWidth = w * k;
    x.beginPath();
    draw();
    x.stroke();
  };
  road(2.6, () => x.arc(S / 2, S / 2, ROAD * k, 0, 7));
  for (let i = 0; i < 8; i++) {
    const [ax, az] = at(i, ROAD),
      [bx, bz] = at(i, PLACES);
    road(2.8, () => {
      x.moveTo(X(ax), X(az));
      x.lineTo(X(bx), X(bz));
    });
  }
  // from the big tree to the six learning places
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.2832 - Math.PI / 2;
    road(1.8, () => {
      x.moveTo(X(Math.cos(a) * 3), X(Math.sin(a) * 3));
      x.lineTo(X(Math.cos(a) * 18), X(Math.sin(a) * 18));
    });
  }
  // three ways from the middle out to the round road
  for (const a of EXITS)
    road(1.6, () => {
      x.moveTo(X(Math.cos(a) * 3), X(Math.sin(a) * 3));
      x.lineTo(X(Math.cos(a) * ROAD), X(Math.sin(a) * ROAD));
    });
  // and on to the two stations and the photo corner
  for (const [a, far] of SPURS)
    road(2.4, () => {
      x.moveTo(X(Math.cos(a) * ROAD), X(Math.sin(a) * ROAD));
      x.lineTo(X(Math.cos(a) * far), X(Math.sin(a) * far));
    });
  x.globalAlpha = 1;

  // a soft, slightly uneven patch under each place
  PATCH.forEach(([day, night, size], i) => {
    const [cx, cz] = at(i);
    x.fillStyle = p.dark ? night : day;
    x.beginPath();
    for (let q = 0; q <= 60; q++) {
      const a = (q / 60) * 6.2832,
        r = size * (1 + 0.035 * Math.sin(3 * a + i) + 0.025 * Math.sin(5 * a + i * 2));
      x.lineTo(X(cx + Math.cos(a) * r), X(cz + Math.sin(a) * r));
    }
    x.fill();
  });

  // the bed of the railway
  x.strokeStyle = p.dark ? '#5d587e' : '#d9c9a2';
  x.lineWidth = 3 * k;
  x.beginPath();
  x.arc(S / 2, S / 2, RAILS * k, 0, 7);
  x.stroke();

  const t = new T.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

/** Is this spot free of roads, places and rails? For trees and flowers. */
export function free(x: number, z: number, room = 1): boolean {
  const r = Math.hypot(x, z);
  if (Math.abs(r - ROAD) < 1.7 + room || Math.abs(r - RAILS) < 2.2 + room) return false;
  for (let i = 0; i < 8; i++) {
    const [px, pz] = at(i),
      d = Math.hypot(px - x, pz - z);
    if (d < 9.8 + room) return false;
    const a = angleOf(i),
      along = x * Math.cos(a) + z * Math.sin(a),
      side = Math.abs(-x * Math.sin(a) + z * Math.cos(a));
    if (along > ROAD - 1 && along < PLACES && side < 1.8 + room) return false;
  }
  if (r < ROAD + 1)
    for (const a of EXITS)
      if (x * Math.cos(a) + z * Math.sin(a) > 0 && Math.abs(z * Math.cos(a) - x * Math.sin(a)) < 1.5 + room) return false;
  for (const [a, far] of SPURS) {
    const along = x * Math.cos(a) + z * Math.sin(a),
      side = Math.abs(-x * Math.sin(a) + z * Math.cos(a));
    if (along > ROAD - 1 && along < far + 5 && side < (along > 44 ? 6.5 : 1.6) + room) return false;
  }
  return r < LAND - 3;
}
