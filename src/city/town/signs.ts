/* Signs of shops and streets, painted once on a canvas. The shops are invented. As in many towns in Malaysia, a sign may
   speak Malay, English or Chinese. */
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three-now';
import { lean } from '../engine/textures';

export const SHOPS = [
  ['KEDAI ROTI SURIA', '#7a3b12', '#fff3dc'],
  ['KOPITIAM PELANGI', '#8c1d18', '#ffe9b8'],
  ['好味小厨', '#b3261e', '#ffffff'],
  ['PASAR MINI', '#0f6b3c', '#ffffff'],
  ['BOOKS & TOYS', '#1c4e80', '#ffffff'],
  ['KLINIK KELUARGA', '#ffffff', '#0a7d6c'],
  ['DOBI BERSIH', '#1f8fc0', '#ffffff'],
  ['花店 FLOWERS', '#c2417c', '#ffffff'],
  ['FARMASI', '#ffffff', '#14804a'],
  ['KEDAI BASIKAL', '#23262b', '#ffd23f'],
  ['ICE CREAM', '#ffd7e6', '#b0386b'],
  ['GUNTING RAMBUT', '#24324a', '#ffffff'],
  ['TAUFU FA 豆花', '#f4efe3', '#8a4b20'],
  ['BANK TABUNG', '#0b3d63', '#ffffff'],
  ['PEJABAT POS', '#c0271f', '#ffffff'],
  ['RUMAH KITA HOMES', '#f2a31b', '#2b2013'],
  ['KERETA BARU CARS', '#1b1d21', '#ffffff'],
  ['SEKOLAH MEMANDU', '#ffcf1a', '#1c1c1c'],
  ['PASAR SEGAR', '#2f7d32', '#ffffff'],
  ['PERPUSTAKAAN', '#5b3a24', '#f6e7cf'],
  ['BALAI BOMBA', '#b71c1c', '#ffffff'],
  ['PUSAT KITAR SEMULA', '#1e7a46', '#ffffff'],
  ['PEJABAT PELABUHAN', '#12405f', '#ffffff'],
  ['LAPANGAN TERBANG', '#163a5f', '#ffffff'],
  ['SEKOLAH SURIA', '#1c5aa0', '#ffffff'],
  ['HOTEL OMBAK', '#133b46', '#f1dfb0'],
  ['NASI LEMAK', '#1d6b43', '#ffe08a'],
  ['KEDAI BUKU', '#3b2a6b', '#ffffff'],
  ['电器 ELECTRIC', '#0d47a1', '#ffffff'],
  ['CAFE LAUT', '#f7f3ea', '#22577a'],
  ['STUDIO MUZIK', '#3a1f52', '#ffb84d'],
  ['PET CARE', '#fff4d6', '#b85c00'],
] as const;
export type Shop = (typeof SHOPS)[number][0];
export const shopNo = (n: Shop): number => SHOPS.findIndex(s => s[0] === n);
export const PLATES = [
  'stop',
  'fifty',
  'thirty',
  'walk',
  'school',
  'park',
  'noentry',
  'bus',
  'left',
  'air',
  'boat',
  'clinic',
  'home',
  'coin',
  'recycle',
  'giveway',
] as const;
export type Plate = (typeof PLATES)[number];

const W = 2048,
  H = 1024,
  SW = 512,
  SH = 96;
/** where a sign lies on the canvas, as corners that Geo understands (hundredths) */
export function signUv(i: number): { u0: number; u1: number; v0: number; v1: number } {
  const x = (i % 4) * SW,
    y = Math.floor(i / 4) * SH;
  return { u0: ((x + 2) / W) * 100, u1: ((x + SW - 2) / W) * 100, v0: (1 - (y + SH - 2) / H) * 100, v1: (1 - (y + 2) / H) * 100 };
}
export function plateUv(p: Plate): { u0: number; u1: number; v0: number; v1: number } {
  const x = PLATES.indexOf(p) * 128,
    y = H - 128;
  return { u0: ((x + 1) / W) * 100, u1: ((x + 127) / W) * 100, v0: (1 / H) * 100, v1: (1 - (y + 1) / H) * 100 };
}

export function paintSigns(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#888';
  g.fillRect(0, 0, W, H);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  SHOPS.forEach(([t, back, ink], i) => {
    const x = (i % 4) * SW,
      y = Math.floor(i / 4) * SH;
    g.fillStyle = back;
    g.fillRect(x, y, SW, SH);
    g.strokeStyle = ink;
    g.globalAlpha = 0.45;
    g.lineWidth = 3;
    g.strokeRect(x + 7, y + 7, SW - 14, SH - 14);
    g.globalAlpha = 1;
    g.fillStyle = ink;
    let s = 56;
    do g.font = `800 ${s}px Baloo2, "Baloo 2", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", Arial, sans-serif`;
    while (g.measureText(t).width > SW - 50 && (s -= 2) > 20);
    g.fillText(t, x + SW / 2, y + SH / 2 + 3);
  });
  // street signs
  const disc = (x: number, y: number, r: number, f: string) => {
      g.fillStyle = f;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    },
    poly = (n: number, x: number, y: number, r: number, a: number, f: string) => {
      g.fillStyle = f;
      g.beginPath();
      for (let i = 0; i < n; i++) g.lineTo(x + Math.cos(a + (i / n) * Math.PI * 2) * r, y + Math.sin(a + (i / n) * Math.PI * 2) * r);
      g.fill();
    },
    word = (t: string, x: number, y: number, s: number, f: string) => {
      g.fillStyle = f;
      g.font = `800 ${s}px Arial, sans-serif`;
      g.fillText(t, x, y);
    },
    man = (x: number, y: number, k: number, f: string) => {
      disc(x, y - 22 * k, 6 * k, f);
      g.strokeStyle = f;
      g.lineCap = 'round';
      g.lineWidth = 7 * k;
      for (const l of [
        [0, -14, 0, 4],
        [0, 4, -9, 22],
        [0, 4, 9, 22],
        [0, -11, -11, 1],
        [0, -11, 11, -1],
      ] as const) {
        g.beginPath();
        g.moveTo(x + l[0] * k, y + l[1] * k);
        g.lineTo(x + l[2] * k, y + l[3] * k);
        g.stroke();
      }
    };
  PLATES.forEach((p, i) => {
    const x = i * 128 + 64,
      y = H - 64;
    g.fillStyle = '#9aa0a6';
    g.fillRect(x - 64, y - 64, 128, 128);
    if (p === 'stop') {
      poly(8, x, y, 63, Math.PI / 8, '#fff');
      poly(8, x, y, 58, Math.PI / 8, '#b3141b');
      word('BERHENTI', x, y + 1, 21, '#fff');
    } else if (p === 'fifty' || p === 'thirty') {
      disc(x, y, 62, '#c8141c');
      disc(x, y, 47, '#fff');
      word(p === 'fifty' ? '50' : '30', x, y + 4, 56, '#111');
    } else if (p === 'noentry') {
      disc(x, y, 62, '#c8141c');
      g.fillStyle = '#fff';
      g.fillRect(x - 40, y - 11, 80, 22);
    } else if (p === 'giveway') {
      poly(3, x, y - 6, 66, Math.PI / 2, '#c8141c');
      poly(3, x, y - 6, 42, Math.PI / 2, '#fff');
    } else if (p === 'walk' || p === 'school') {
      poly(4, x, y, 63, 0, '#111');
      poly(4, x, y, 58, 0, '#ffc915');
      if (p === 'walk') man(x, y + 2, 1.15, '#111');
      else {
        man(x - 14, y + 4, 0.95, '#111');
        man(x + 16, y + 8, 0.75, '#111');
      }
    } else {
      g.fillStyle = p === 'clinic' ? '#0a7d6c' : p === 'recycle' ? '#1e7a46' : p === 'coin' || p === 'home' ? '#b36b00' : '#14539a';
      g.beginPath();
      g.roundRect(x - 60, y - 60, 120, 120, 12);
      g.fill();
      word(
        { park: 'P', bus: 'BUS', left: '⬅', air: '✈', boat: '⚓', clinic: '+', home: '⌂', coin: 'RM', recycle: '♻' }[p]!,
        x,
        y + 5,
        p === 'bus' || p === 'coin' ? 48 : 88,
        '#fff',
      );
    }
  });
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = lean.most * 2;
  return t;
}
