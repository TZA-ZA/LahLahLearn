/* Leaves, painted once: a palm frond, two kinds of twigs and a hedge twig. */
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three-now';
import { between, rng } from '../engine/maths';

/** where each picture lies on the canvas (0 to 1): left, bottom, right, top */
export const LEAF = {
  frond: [0, 0.75, 1, 1],
  broad: [0, 0.25, 0.5, 0.75],
  fine: [0.5, 0.25, 1, 0.75],
  bush: [0, 0, 0.25, 0.25],
  flower: [0.25, 0, 0.5, 0.25],
  cypress: [0.5, 0, 0.75, 0.25],
} as const;

export function paintLeaves(): CanvasTexture {
  const S = 1024,
    c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!,
    r = rng(12),
    green = (k: number, warm = 0) => `hsl(${between(r, 78 - warm, 102)} ${between(r, 38, 58)}% ${k}%)`;
  // colour under the holes, so that small copies of the picture have no dark edges
  g.fillStyle = 'rgba(70,100,34,0.012)';
  g.fillRect(0, 0, S, S);
  const leaf = (x: number, y: number, a: number, l: number, w: number, fill: string, vein = true) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(l * 0.3, -w, l * 0.75, -w * 0.8, l, 0);
    g.bezierCurveTo(l * 0.75, w * 0.8, l * 0.3, w, 0, 0);
    g.fill();
    // one half of a leaf always lies a little in the shade
    g.fillStyle = 'rgba(0,20,0,0.16)';
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(l * 0.3, w, l * 0.75, w * 0.8, l, 0);
    g.fill();
    if (vein) {
      g.strokeStyle = 'rgba(225,240,160,0.35)';
      g.lineWidth = Math.max(0.6, w * 0.1);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(l * 0.92, 0);
      g.stroke();
    }
    g.restore();
  };
  // palm frond: a long stalk from left to right with narrow leaves on both sides
  const y0 = 128;
  for (let i = 0; i < 120; i++) {
    const t = i / 119,
      x = 60 + t * 930,
      len = 118 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.8)) ** 0.6;
    for (const s of [-1, 1])
      leaf(x, y0, s * between(r, 0.95, 1.2) * (1 - t * 0.55), len * between(r, 0.86, 1), 4.6, green(between(r, 24, 38), 22), i % 2 === 0);
  }
  g.strokeStyle = '#8a8a3c';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(0, y0);
  g.lineTo(990, y0);
  g.stroke();
  const twig = (X: number, Y: number, W: number, n: number, l: [number, number], wide: number, light: [number, number], warm = 0) => {
    g.save();
    g.beginPath();
    g.rect(X, Y, W, W);
    g.clip();
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * 6.283 + r(),
        R = W * 0.4;
      g.strokeStyle = '#5b4a2e';
      g.lineWidth = W / 170;
      g.beginPath();
      g.moveTo(X + W / 2, Y + W / 2);
      g.lineTo(X + W / 2 + Math.cos(a) * R, Y + W / 2 + Math.sin(a) * R);
      g.stroke();
    }
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283,
        d = Math.sqrt(r()) * W * 0.385,
        L = between(r, ...l) * W;
      leaf(
        X + W / 2 + Math.cos(a) * d * 0.94,
        Y + W / 2 + Math.sin(a) * d * 0.94,
        a + between(r, -1.1, 1.1),
        L,
        L * wide,
        green(between(r, ...light), warm),
      );
    }
    g.restore();
  };
  twig(0, 256, 512, 210, [0.08, 0.13], 0.26, [18, 38]);
  twig(512, 256, 512, 520, [0.035, 0.07], 0.24, [20, 40], 8);
  twig(0, 768, 256, 170, [0.09, 0.15], 0.3, [16, 36]);
  twig(256, 768, 256, 130, [0.09, 0.15], 0.3, [18, 34]);
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28,
      d = Math.sqrt(r()) * 92,
      x = 384 + Math.cos(a) * d,
      y = 896 + Math.sin(a) * d;
    for (let k = 0; k < 5; k++) leaf(x, y, (k / 5) * 6.28 + a, 13, 5, `hsl(${between(r, 325, 350)} 78% ${between(r, 52, 68)}%)`, false);
  }
  for (let i = 0; i < 420; i++) {
    const x = 640 + between(r, -100, 100),
      y = 896 + between(r, -118, 118);
    leaf(x, y, -Math.PI / 2 + between(r, -0.5, 0.5), 22, 3, green(between(r, 14, 30)), false);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 4;
  t.premultiplyAlpha = false;
  return t;
}
