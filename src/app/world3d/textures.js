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
