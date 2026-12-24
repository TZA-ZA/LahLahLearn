import { x3hx } from './palette.js';

export function x3SkyTex(T, p) {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const x = c.getContext('2d'),
    g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, x3hx(p.sky1));
  g.addColorStop(1, x3hx(p.sky2));
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 256);
  return new T.CanvasTexture(c);
}

export function x3GroundTex(T, p, { ring = 0, spokes = false, wedge = null } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const x = c.getContext('2d');
  x.fillStyle = p.ground;
  x.fillRect(0, 0, 1024, 1024);
  if (wedge) {
    const n = wedge.n;
    x.fillStyle = p.ground2;
    for (let k = 0; k < n; k += 2) {
      x.beginPath();
      x.moveTo(512, 512);
      x.arc(512, 512, 760, wedge.off + (k * 6.2832) / n, wedge.off + ((k + 1) * 6.2832) / n);
      x.closePath();
      x.fill();
    }
  }
  const g = x.createRadialGradient(512, 512, 0, 512, 512, 520);
  g.addColorStop(0, p.dark ? 'rgba(150,130,255,.10)' : 'rgba(255,255,230,.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 1024);
  const path = w => {
    x.strokeStyle = p.path;
    x.globalAlpha = p.pathA;
    x.lineWidth = w;
    x.lineCap = 'round';
  };
  if (ring) {
    path(ring[1]);
    x.beginPath();
    x.arc(512, 512, ring[0], 0, 7);
    x.stroke();
  }
  if (spokes) {
    path(30);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.2832 + 0.39;
      x.beginPath();
      x.moveTo(512 + Math.cos(a) * 40, 512 + Math.sin(a) * 40);
      x.lineTo(512 + Math.cos(a) * 500, 512 + Math.sin(a) * 500);
      x.stroke();
    }
  }
  x.globalAlpha = 1;
  const t = new T.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

export function x3CloudTex(T, p, seed = 1, w = 1024, h = 512) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  let z = seed * 9301 + 49297;
  const rnd = () => {
    z = (z * 9301 + 49297) % 233280;
    return z / 233280;
  };
  const bl = [];
  const n = 15 + Math.floor(rnd() * 4);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n,
      mid = 1 - Math.abs(u - 0.5) * 1.5,
      r = h * (0.13 + 0.17 * mid * (0.6 + rnd() * 0.5));
    bl.push([w * (0.08 + 0.84 * u), h * (0.66 - mid * 0.16 * rnd()), r]);
  }
  for (let i = 0; i < 7; i++) {
    const u = 0.25 + rnd() * 0.5,
      r = h * (0.12 + 0.1 * rnd());
    bl.push([w * u, h * (0.4 + rnd() * 0.12), r]);
  }
  const dot = (bx, by, r, col) => {
    const g = x.createRadialGradient(bx, by, r * 0.15, bx, by, r * 1.25);
    g.addColorStop(0, col);
    g.addColorStop(0.6, col);
    g.addColorStop(1, col + '00');
    x.fillStyle = g;
    x.beginPath();
    x.arc(bx, by, r * 1.25, 0, 7);
    x.fill();
  };
  bl.forEach(([bx, by, r]) => dot(bx, by + r * 0.12, r, p.cB));
  bl.forEach(([bx, by, r]) => dot(bx - r * 0.1, by - r * 0.22, r * 0.82, p.cT));
  return new T.CanvasTexture(c);
}

export function x3GlowTex(T, col) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, col);
  g.addColorStop(1, col + '00');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}

export function x3MoonTex(T) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#ffe08a';
  x.beginPath();
  x.arc(128, 128, 62, 0, 7);
  x.fill();
  x.globalCompositeOperation = 'destination-out';
  x.beginPath();
  x.arc(158, 112, 56, 0, 7);
  x.fill();
  x.globalCompositeOperation = 'destination-over';
  const g = x.createRadialGradient(128, 128, 40, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,230,140,.45)');
  g.addColorStop(1, 'rgba(255,230,140,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return new T.CanvasTexture(c);
}

export function x3SunTex(T) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 10, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,250,200,1)');
  g.addColorStop(0.3, 'rgba(255,236,150,.85)');
  g.addColorStop(1, 'rgba(255,230,140,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return new T.CanvasTexture(c);
}
