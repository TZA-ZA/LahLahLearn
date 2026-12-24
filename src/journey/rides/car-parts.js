import { T, renderer } from '../three/core.js';

/* a soft sky reflection so paint and chrome shine like real metal */
export function ENVMAP() {
  if (ENVMAP.t !== undefined) return ENVMAP.t;
  try {
    const sc = new T.Scene(),
      geo = new T.SphereGeometry(50, 32, 16),
      cols = [],
      p = geo.attributes.position,
      c = new T.Color(),
      top = new T.Color('#7cc4ff'),
      hor = new T.Color('#fff4e0'),
      gr = new T.Color('#6aa35a');
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 50;
      y > 0 ? c.copy(hor).lerp(top, Math.pow(y, 0.6)) : c.copy(hor).lerp(gr, Math.min(1, -y * 3));
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    sc.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const sun = new T.Mesh(new T.SphereGeometry(4, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff }));
    sun.position.set(20, 30, 10);
    sc.add(sun);
    const pm = new T.PMREMGenerator(renderer);
    ENVMAP.t = pm.fromScene(sc, 0.04).texture;
    pm.dispose();
  } catch (e) {
    ENVMAP.t = null;
  }
  return ENVMAP.t;
}
