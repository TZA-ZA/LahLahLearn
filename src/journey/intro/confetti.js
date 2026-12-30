/* a burst of paper confetti for the finale */
export function fmConfetti(el) {
  const cv = el.querySelector('#fmConf');
  if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = cv.getBoundingClientRect();
  cv.width = r.width;
  cv.height = r.height;
  const x = cv.getContext('2d'),
    C = ['#ff6b6b', '#ffd23f', '#7bd389', '#6ec6ff', '#c3a6ff', '#ff9fd8'];
  const P = Array.from({ length: 140 }, () => ({
    x: r.width * (0.3 + Math.random() * 0.4),
    y: r.height * 0.55,
    vx: (Math.random() - 0.5) * 14,
    vy: -8 - Math.random() * 10,
    s: 5 + Math.random() * 7,
    a: Math.random() * 6,
    va: (Math.random() - 0.5) * 0.3,
    c: C[Math.floor(Math.random() * C.length)],
  }));
  let n = 0;
  const f = () => {
    if (!el.isConnected) return;
    x.clearRect(0, 0, cv.width, cv.height);
    P.forEach(p => {
      p.vy += 0.32;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.a += p.va;
      x.save();
      x.translate(p.x, p.y);
      x.rotate(p.a);
      x.fillStyle = p.c;
      x.fillRect(-p.s / 2, -p.s / 4, p.s, (p.s / 2) * Math.abs(Math.cos(p.a * 2)));
      x.restore();
    });
    if (++n < 240) requestAnimationFrame(f);
    else x.clearRect(0, 0, cv.width, cv.height);
  };
  f();
}
