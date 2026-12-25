const x3Mat = (T, c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.38, metalness: 0.06 }, o));

/* Short soft fur: a small picture of fine, uneven strokes that the light catches, as on the plush Pip in the films. */
let fur = null;
function felt(T) {
  if (fur) return fur;
  const n = 256,
    c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  if (!g) return null;
  g.fillStyle = '#808080';
  g.fillRect(0, 0, n, n);
  g.lineWidth = 1.6;
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * n,
      y = Math.random() * n,
      l = Math.floor(70 + Math.random() * 120);
    g.strokeStyle = `rgba(${l},${l},${l},.55)`;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (Math.random() - 0.5) * 5, y + 3 + Math.random() * 5);
    g.stroke();
  }
  fur = new T.CanvasTexture(c);
  fur.wrapS = fur.wrapT = T.RepeatWrapping;
  fur.repeat.set(4, 2.5);
  fur.anisotropy = 4;
  return fur;
}

/* Pip, Cloud and Fox in 3D. The app, the 3D World and the 3D Journey all use these, so a buddy looks the same everywhere.
   Each one also says where clothes go: `torso` for outfits, `head` for hats and glasses, `extras` for the scarf an outfit covers. */
export function pipMesh(T) {
  /* Pip in 3D, matching the logo: mint bunny with long ears, big shiny eyes, pink cheeks, a small smile and a sunny belly */
  const walk = [];
  const g = new T.Group(),
    m = (c, r = 0.5) => x3Mat(T, c, { roughness: r, metalness: 0 }),
    soft = c => x3Mat(T, c, { roughness: 0.95, metalness: 0, bumpMap: felt(T), bumpScale: 0.011 }),
    basic = c => new T.MeshBasicMaterial({ color: c });
  const GREEN = '#6fcf97',
    DEEP = '#4fb07a',
    LIGHT = '#c9f3d8';
  const body = new T.Mesh(new T.SphereGeometry(0.62, 36, 26), soft(GREEN));
  body.scale.set(1, 1.04, 0.95);
  body.position.y = 0.8;
  g.add(body);
  const belly = new T.Mesh(new T.SphereGeometry(0.27, 24, 16), soft('#ffe08a'));
  belly.scale.set(1.1, 0.9, 0.5);
  belly.position.set(0, 0.42, 0.45);
  g.add(belly);
  const ears = [-1, 1].map(s => {
    const e = new T.Group();
    e.position.set(s * 0.25, 1.3, -0.02);
    e.rotation.z = -s * 0.16;
    const outer = new T.Mesh(new T.SphereGeometry(0.2, 20, 14), soft(GREEN));
    outer.scale.set(0.62, 1.75, 0.5);
    outer.position.y = 0.32;
    e.add(outer);
    const inner = new T.Mesh(new T.SphereGeometry(0.2, 16, 12), soft(LIGHT));
    inner.scale.set(0.32, 1.35, 0.2);
    inner.position.set(0, 0.3, 0.07);
    e.add(inner);
    g.add(e);
    return e;
  });
  [-1, 1].forEach(s => {
    const eye = new T.Mesh(new T.SphereGeometry(0.122, 20, 16), m('#1a2420', 0.2));
    eye.scale.set(0.95, 1.15, 0.55);
    eye.position.set(s * 0.2, 0.99, 0.535);
    g.add(eye);
    const hi = new T.Mesh(new T.SphereGeometry(0.036, 12, 10), basic(0xffffff));
    hi.position.set(s * 0.2 + 0.04, 1.05, 0.6);
    g.add(hi);
    const hi2 = new T.Mesh(new T.SphereGeometry(0.017, 10, 8), basic(0xffffff));
    hi2.position.set(s * 0.2 - 0.035, 0.945, 0.595);
    g.add(hi2);
    const cheek = new T.Mesh(
      new T.SphereGeometry(0.085, 16, 12),
      new T.MeshBasicMaterial({ color: 0xff9fb2, transparent: true, opacity: 0.75 }),
    );
    cheek.scale.set(1, 0.62, 0.3);
    cheek.position.set(s * 0.34, 0.85, 0.5);
    g.add(cheek);
    const arm = new T.Mesh(new T.SphereGeometry(0.13, 16, 12), soft(GREEN));
    arm.scale.set(0.75, 1.2, 0.75);
    arm.position.set(s * 0.6, 0.72, 0.08);
    arm.rotation.z = s * 0.55;
    g.add(arm);
    const f = new T.Mesh(new T.SphereGeometry(0.17, 14, 10), soft(DEEP));
    f.scale.set(1, 0.6, 1.3);
    f.position.set(s * 0.26, 0.1, 0.12);
    g.add(f);
    walk.push({ m: f, s, x: s * 0.26, y: 0.1, z: 0.12, k: 'foot' });
  });
  const smile = new T.Mesh(new T.TorusGeometry(0.06, 0.018, 10, 24, Math.PI), m('#1a2420', 0.4));
  smile.rotation.z = Math.PI;
  smile.rotation.x = -0.25;
  smile.position.set(0, 0.86, 0.615);
  g.add(smile);
  const tuft = new T.Mesh(new T.SphereGeometry(0.07, 12, 10), soft(DEEP));
  tuft.scale.set(1, 0.7, 0.8);
  tuft.position.set(0, 1.41, 0.08);
  g.add(tuft);
  g.userData = { body, ears, walk, torso: g, head: g, extras: [belly] };
  return g;
}

export function buddy3D(T, kind, srgb = true) {
  const sstep = (a, b, x) => {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  const C = c => new T.Color(c),
    mix = (a, b, t) => C(a).lerp(C(b), t);
  const sph = (r, w = 24, h = 16) => new T.SphereGeometry(r, w, h);
  const lam = o => new T.MeshLambertMaterial(Object.assign({ emissive: 0x1a1411 }, o));
  function paint(geo, fn) {
    const p = geo.attributes.position,
      n = geo.attributes.normal,
      col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const c = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i));
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    return geo;
  }
  function deform(geo, fn) {
    const p = geo.attributes.position,
      v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      fn(v);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }
  function vm(geo, fn, par, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
    const m = new T.Mesh(paint(geo, fn), lam({ vertexColors: true }));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    par && par.add(m);
    return m;
  }
  function pm(geo, col, par, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, o) {
    const m = new T.Mesh(geo, lam(Object.assign({ color: col }, o || {})));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    par && par.add(m);
    return m;
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.anisotropy = 4;
    if (srgb) t.encoding = T.sRGBEncoding;
    return t;
  }
  /* painted face wrapped on a patch of sphere (child of the head so it shares its squash) */
  function decal(head, tex, phiL, th0, thL) {
    const g = new T.SphereGeometry(1, 32, 22, Math.PI / 2 - phiL / 2, phiL, th0, thL);
    const m = new T.Mesh(
      g,
      lam({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    );
    m.scale.setScalar(1.014);
    m.userData.ns = true;
    head.add(m);
    return m;
  }
  /* rounded-tip cone along +y (r at base, h tall) */
  function lathe(r, h, pw = 2.2, segs = 22) {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      pts.push(new T.Vector2(r * Math.pow(Math.max(0, 1 - Math.pow(t, pw)), 0.72) + 0.004, t * h));
    }
    return new T.LatheGeometry(pts, segs);
  }
  function leafGeo(L, W) {
    const s = new T.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(W * 1.3, L * 0.25, W * 0.9, L * 0.8, 0, L);
    s.bezierCurveTo(-W * 0.9, L * 0.8, -W * 1.3, L * 0.25, 0, 0);
    const g = new T.ExtrudeGeometry(s, {
      depth: 0.04,
      bevelEnabled: true,
      bevelSize: 0.025,
      bevelThickness: 0.025,
      bevelSegments: 2,
      curveSegments: 10,
    });
    g.computeVertexNormals();
    return g;
  }
  function leaf(par, c1, c2, L, W, x, y, z, rz, rx = 0) {
    const g = leafGeo(L, W);
    g.computeBoundingBox();
    const m = vm(g, (px, py) => mix(c1, c2, sstep(0, L, py)), par, x, y, z);
    m.rotation.set(rx, 0, rz);
    return m;
  }
  function star(par, col, R, x, y, z) {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5,
        r = i % 2 ? R * 0.52 : R;
      i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const g = new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
    g.translate(0, 0, -0.03);
    const m = new T.Mesh(g, lam({ color: col, emissive: col, emissiveIntensity: 0.45 }));
    m.position.set(x, y, z);
    par.add(m);
    return m;
  }

  const root = new T.Group(),
    body = new T.Group(),
    I = new T.Group();
  root.add(body);
  body.add(I);
  I.position.y = -0.8;
  let fx = () => {},
    ears = [],
    torso = I,
    top = I,
    waving = null;
  const extras = [];
  const walk = [];

  /* ===================== FOX ===================== */
  if (kind === 'fox') {
    const OR = '#ec8c3c',
      OR2 = '#f2a152',
      ORD = '#d9792f',
      CR = '#fff3e3',
      BR = '#5e3019',
      GR = '#58b06d';
    /* feet / legs */
    [-1, 1].forEach(s => {
      const l1 = pm(sph(0.2, 18, 12), OR, I, s * 0.3, 0.4, 0, 0.95, 1.3, 1),
        l2 = pm(sph(0.22, 18, 12), BR, I, s * 0.3, 0.11, 0.14, 1.1, 0.62, 1.35);
      walk.push({ m: l1, s, x: s * 0.3, y: 0.4, z: 0, k: 'leg' }, { m: l2, s, x: s * 0.3, y: 0.11, z: 0.14, k: 'foot' });
    });
    /* body: orange, cream belly */
    vm(
      sph(0.64, 26, 18),
      (x, y, z) => mix(OR, CR, sstep(0.06, 0.34, z / 0.64 + 0.0) * sstep(0.5, -0.1, y / 0.64) * sstep(0.1, 0.45, z / 0.64)),
      I,
      0,
      0.95,
      -0.03,
      1,
      1.1,
      0.9,
    );
    vm(sph(0.5, 22, 14), (x, y, z) => mix(OR, CR, sstep(0.15, 0.5, z / 0.5)), I, 0, 0.82, 0.18, 0.9, 1.0, 0.62);
    /* arms + brown paws */
    [-1, 1].forEach(s => {
      const a = pm(sph(0.17, 16, 12), OR, I, s * 0.5, 0.98, 0.24, 0.9, 1.5, 0.9);
      a.rotation.z = s * 0.28;
      const pw = pm(sph(0.14, 16, 12), BR, I, s * 0.35, 0.76, 0.42, 1, 0.9, 0.9);
      walk.push({ m: a, s, x: s * 0.5, y: 0.98, z: 0.24, k: 'arm' }, { m: pw, s, x: s * 0.35, y: 0.76, z: 0.42, k: 'arm' });
    });
    /* tail: orange -> cream wavy tip */
    const tailP = new T.Group();
    tailP.position.set(0.05, 0.62, -0.5);
    I.add(tailP);
    const tg = deform(sph(0.7, 24, 18), v => {
      v.y *= 1.35;
      v.x *= 0.85;
      v.z *= 0.85;
      v.x += v.y * v.y * 0.1;
    });
    const tail = vm(
      tg,
      (x, y, z) => mix(OR, CR, sstep(0.58, 0.74, y + 0.07 * Math.sin(Math.atan2(z, x) * 4))).lerp(C(ORD), sstep(-0.2, -0.9, y) * 0.25),
      tailP,
      0.5,
      0.55,
      -0.08,
    );
    tail.rotation.z = -0.55;
    /* head */
    const head = new T.Group();
    head.position.set(0, 1.88, 0.02);
    I.add(head);
    const hg = deform(sph(1, 36, 26), v => {
      const w = sstep(0.4, 0.92, Math.abs(v.x)) * sstep(0.3, -0.55, v.y);
      v.x *= 1 + 0.16 * w;
      if (v.y < -0.4) v.y = -0.4 - (-0.4 - v.y) * 0.8;
    });
    const hm = vm(
      hg,
      (x, y, z) => {
        const ax = Math.abs(x),
          b = -0.12 - 0.2 * sstep(0, 0.5, ax);
        let cm = sstep(0.07, -0.07, y - b) * sstep(-0.1, 0.3, z) * sstep(1.0, 0.78, ax * 1.0);
        const base = mix(OR2, OR, sstep(0.5, -0.5, y) * 0.7).lerp(C(ORD), sstep(0.1, -0.9, z) * 0.35);
        return base.lerp(C(CR), cm);
      },
      head,
      0,
      0,
      0,
      1.12,
      0.9,
      1,
    );
    /* ears */
    [-1, 1].forEach(s => {
      const piv = new T.Group();
      piv.position.set(s * 0.68, 0.62, -0.06);
      head.add(piv);
      ears.push(piv);
      const e = new T.Group();
      e.rotation.z = -s * 0.32;
      e.rotation.x = -0.1;
      piv.add(e);
      vm(lathe(0.5, 1.12, 3.0), (x, y) => mix(OR, BR, sstep(0.42, 0.72, y / 1.12)), e, 0, 0, 0, 1, 1, 0.5);
      vm(lathe(0.34, 0.82, 3.0), (x, y) => mix('#fff4ec', '#ffe6d6', sstep(0.0, 0.8, y)), e, 0, 0.02, 0.2, 1, 1, 0.4);
    });
    /* cheek fur tufts */
    [-1, 1].forEach(s => {
      [
        [-0.08, 0.14, 0.34, 0.5],
        [-0.3, 0.06, 0.3, 0.8],
      ].forEach(([y, z, L, rz]) => {
        const t = vm(lathe(0.17, L, 1.8, 14), (x, py) => mix(OR2, CR, 0.4 * sstep(0.45, 0.95, py / L)), head, s * 1.0, y, z, 1, 1, 0.8);
        t.rotation.z = -s * (Math.PI / 2 + rz * 0.5);
        t.rotation.y = s * 0.25;
      });
    });
    [
      [0, 1.0, 0.2],
      [0.15, 0.95, 0.17],
      [-0.15, 0.95, 0.17],
    ].forEach(([x, y, r]) => pm(sph(r, 14, 10), OR2, head, x, y, 0.2, 1, 0.9, 0.9));
    /* painted face */
    const face = canvasTex(760, 580, (g, W, H) => {
      const eye = (cx, cy) => {
        g.save();
        g.translate(cx, cy);
        let gr = g.createRadialGradient(0, 34, 6, 0, 0, 116);
        gr.addColorStop(0, '#b46a34');
        gr.addColorStop(0.45, '#6e3a1e');
        gr.addColorStop(1, '#2a140c');
        g.fillStyle = gr;
        g.beginPath();
        g.ellipse(0, 0, 86, 108, 0, 0, 7);
        g.fill();
        g.fillStyle = '#120804';
        g.beginPath();
        g.ellipse(0, -8, 58, 72, 0, 0, 7);
        g.fill();
        g.fillStyle = 'rgba(255,210,170,.35)';
        g.beginPath();
        g.ellipse(0, 66, 44, 14, 0, 0, 7);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(26, -44, 26, 0, 7);
        g.fill();
        g.beginPath();
        g.arc(-25, 32, 12, 0, 7);
        g.fill();
        g.restore();
      };
      eye(W * 0.25, H * 0.45);
      eye(W * 0.75, H * 0.45);
      g.strokeStyle = '#8a4a22';
      g.lineWidth = 9;
      g.lineCap = 'round';
      [0.25, 0.75].forEach((u, i) => {
        g.beginPath();
        g.arc(W * u + (i ? -4 : 4), H * 0.17, 40, Math.PI * 1.18, Math.PI * 1.82);
        g.stroke();
      });
      [0.12, 0.88].forEach(u => {
        const gr = g.createRadialGradient(W * u, H * 0.7, 4, W * u, H * 0.7, 70);
        gr.addColorStop(0, 'rgba(255,128,142,.8)');
        gr.addColorStop(1, 'rgba(255,128,142,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.ellipse(W * u, H * 0.7, 70, 46, 0, 0, 7);
        g.fill();
      });
      g.fillStyle = '#2a1510';
      g.beginPath();
      g.ellipse(W / 2, H * 0.585, 27, 18, 0, 0, 7);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.beginPath();
      g.ellipse(W / 2 - 8, H * 0.57, 8, 4, 0, 0, 7);
      g.fill();
      g.strokeStyle = '#2a1510';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(W / 2, H * 0.6);
      g.lineTo(W / 2, H * 0.64);
      g.stroke();
      g.fillStyle = '#7c1d2c';
      g.beginPath();
      g.moveTo(W / 2 - 62, H * 0.64);
      g.quadraticCurveTo(W / 2, H * 0.7, W / 2 + 62, H * 0.64);
      g.quadraticCurveTo(W / 2 + 46, H * 0.84, W / 2, H * 0.85);
      g.quadraticCurveTo(W / 2 - 46, H * 0.84, W / 2 - 62, H * 0.64);
      g.fill();
      g.fillStyle = '#ff8296';
      g.beginPath();
      g.ellipse(W / 2, H * 0.8, 30, 16, 0, 0, 7);
      g.fill();
    });
    decal(hm, face, 1.9, Math.PI / 2 - 0.62, 1.5);
    /* leaf bandana */
    const bt = canvasTex(256, 256, (g, W, H) => {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#68c080');
      gr.addColorStop(1, '#4aa561');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff';
      g.save();
      g.translate(W / 2, H * 0.36);
      g.rotate(0.5);
      g.beginPath();
      g.moveTo(0, -62);
      g.bezierCurveTo(56, -26, 40, 40, 0, 66);
      g.bezierCurveTo(-40, 40, -56, -26, 0, -62);
      g.fill();
      g.strokeStyle = '#58b06d';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(0, -40);
      g.lineTo(0, 56);
      g.stroke();
      g.restore();
    });
    const bs = new T.Shape();
    bs.moveTo(-0.56, 0);
    bs.lineTo(0.56, 0);
    bs.quadraticCurveTo(0.3, -0.42, 0, -0.7);
    bs.quadraticCurveTo(-0.3, -0.42, -0.56, 0);
    const bg = new T.ShapeGeometry(bs, 10);
    {
      const p = bg.attributes.position,
        uv = bg.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i);
        p.setZ(i, 0.12 - x * x * 0.5 + y * 0.05);
        uv.setXY(i, (x + 0.56) / 1.12, (y + 0.7) / 0.7);
      }
      bg.computeVertexNormals();
    }
    const band = new T.Mesh(bg, lam({ map: bt, side: T.DoubleSide }));
    band.position.set(0, 1.2, 0.6);
    band.rotation.x = -0.2;
    band.castShadow = true;
    I.add(band);
    top = head;
    const ring = pm(new T.TorusGeometry(0.5, 0.085, 8, 28), GR, I, 0, 1.17, 0.03, 1, 0.95, 0.85);
    ring.rotation.x = Math.PI / 2;
    [-1, 1].forEach(s => {
      const k = pm(sph(0.13, 12, 10), GR, I, s * 0.22, 1.15, -0.45, 1.3, 1, 1);
      k.rotation.z = s * 0.5;
      extras.push(k);
    });
    extras.push(band, ring, pm(sph(0.1, 12, 10), GR, I, 0, 1.15, -0.5));
    body.userData.tail = tailP;
    fx = (t, mv, calm) => {
      if (calm) {
        return;
      }
      tailP.rotation.y = Math.sin(t * (mv ? 9 : 2.2)) * (mv ? 0.28 : 0.14);
      head.rotation.z = Math.sin(t * 1.4) * 0.025;
      head.rotation.x = mv ? Math.sin(t * 9) * 0.03 : Math.sin(t * 1.1) * 0.012;
    };
    root.scale.setScalar(0.68);
  }

  /* ===================== CLOUD BUNNY ===================== */
  if (kind === 'cloud') {
    const WH = '#fffefb',
      MINT = '#a8dba6',
      MINT2 = '#8ccf99',
      GR = '#58b06d',
      YE = '#ffd95a',
      BLU = '#c5e3e6';
    /* cloud seat: white on top, mint-blue underneath */
    [
      [0, 0.34, 0, 0.82, 0.55],
      [-0.7, 0.3, 0.06, 0.52, 0.46],
      [0.7, 0.3, 0.06, 0.52, 0.46],
      [-0.36, 0.22, 0.56, 0.48, 0.4],
      [0.4, 0.22, 0.56, 0.46, 0.4],
      [0, 0.2, -0.56, 0.5, 0.42],
      [-1.0, 0.24, -0.22, 0.36, 0.32],
      [1.0, 0.22, -0.22, 0.34, 0.3],
    ].forEach(([x, y, z, r, sy]) =>
      vm(sph(r, 20, 14), (px, py) => mix(BLU, WH, sstep(-r * 0.6, r * 0.5, py)), I, x, y, z, 1, sy / r + 0.1, 1),
    );
    const bun = new T.Group();
    bun.position.y = 0.3;
    I.add(bun);
    vm(sph(0.5, 22, 16), (x, y) => mix('#f3f8f7', WH, sstep(-0.3, 0.4, y)), bun, 0, 1.0, 0, 1, 1.05, 0.92);
    pm(sph(0.16, 14, 10), WH, bun, -0.44, 0.97, 0.26, 0.9, 1.2, 0.9);
    const arm = new T.Group();
    arm.position.set(0.5, 1.05, 0.2);
    bun.add(arm);
    pm(sph(0.17, 14, 10), WH, arm, 0.1, 0.2, 0, 0.9, 1.4, 0.9).rotation.z = -0.5;
    pm(sph(0.15, 14, 10), WH, arm, 0.2, 0.42, 0.02, 1, 0.9, 1);
    /* head */
    const head = new T.Group();
    head.position.set(0, 2.0, 0.02);
    bun.add(head);
    const hm = vm(
      deform(sph(1, 36, 26), v => {
        const w = sstep(0.5, 0.95, Math.abs(v.x)) * sstep(0.3, -0.5, v.y);
        v.x *= 1 + 0.1 * w;
      }),
      (x, y) => mix('#f1f7f6', WH, sstep(-0.7, 0.3, y)),
      head,
      0,
      0,
      0,
      1.1,
      0.92,
      1,
    );
    [-1, 1].forEach(s => {
      [
        [0.98, -0.06, 0, 0.36],
        [1.1, -0.4, 0.04, 0.3],
        [0.88, 0.22, -0.1, 0.28],
      ].forEach(([x, y, z, r]) =>
        vm(sph(r, 18, 12), (px, py) => mix(BLU, WH, sstep(-r * 0.7, r * 0.7, py)), head, s * x, y, z, 1, 0.9, 0.9),
      );
      /* big soft ears: mint outside, white inside, bent */
      const piv = new T.Group();
      piv.position.set(s * 0.46, 0.82, -0.12);
      head.add(piv);
      ears.push(piv);
      const bend = s > 0 ? 0.22 : 0.62,
        tilt = s > 0 ? -0.28 : 0.55;
      const mk = (r, hgt, col1, col2, zo, zs) => {
        const g = deform(sph(r, 22, 18), v => {
          v.y = (v.y / r + 1) * hgt;
          v.x *= 0.75;
          v.x += s * v.y * v.y * bend * 0.3;
        });
        const m = vm(g, (x, y) => mix(col1, col2, sstep(0.4, 1.8, y)), piv, 0, 0, zo, 1, 1, zs);
        m.rotation.z = tilt;
        return m;
      };
      mk(0.5, 1.0, WH, MINT, -0.01, 0.3);
      mk(0.4, 0.84, '#ffffff', '#e7f6e3', 0.075, 0.26);
    });
    /* painted face: happy closed eyes, open smile, blush */
    const face = canvasTex(760, 580, (g, W, H) => {
      g.strokeStyle = '#33243a';
      g.lineWidth = 19;
      g.lineCap = 'round';
      [0.27, 0.73].forEach(u => {
        g.beginPath();
        g.arc(W * u, H * 0.46, 50, Math.PI * 1.1, Math.PI * 1.9);
        g.stroke();
      });
      [0.12, 0.88].forEach(u => {
        const gr = g.createRadialGradient(W * u, H * 0.62, 4, W * u, H * 0.62, 76);
        gr.addColorStop(0, 'rgba(255,150,160,.8)');
        gr.addColorStop(1, 'rgba(255,150,160,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.ellipse(W * u, H * 0.62, 76, 48, 0, 0, 7);
        g.fill();
      });
      g.fillStyle = '#f0959c';
      g.beginPath();
      g.ellipse(W / 2, H * 0.5, 13, 9, 0, 0, 7);
      g.fill();
      g.fillStyle = '#b9344b';
      g.beginPath();
      g.moveTo(W / 2 - 58, H * 0.58);
      g.quadraticCurveTo(W / 2, H * 0.64, W / 2 + 58, H * 0.58);
      g.quadraticCurveTo(W / 2 + 44, H * 0.82, W / 2, H * 0.83);
      g.quadraticCurveTo(W / 2 - 44, H * 0.82, W / 2 - 58, H * 0.58);
      g.fill();
      g.fillStyle = '#ff8296';
      g.beginPath();
      g.ellipse(W / 2, H * 0.77, 30, 16, 0, 0, 7);
      g.fill();
    });
    decal(hm, face, 1.9, Math.PI / 2 - 0.62, 1.5);
    /* crescent moon + sprout */
    const cs = new T.Shape();
    cs.absarc(0, 0, 0.19, Math.PI * 0.15, Math.PI * 1.85, false);
    cs.absarc(0.08, 0, 0.16, Math.PI * 1.85, Math.PI * 0.15, true);
    const cm = new T.Mesh(
      new T.ExtrudeGeometry(cs, { depth: 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }),
      lam({ color: YE, emissive: YE, emissiveIntensity: 0.35 }),
    );
    cm.position.set(0, 0.4, 0.95);
    cm.rotation.z = 0.25;
    head.add(cm);
    leaf(head, MINT2, '#b6e3b3', 0.24, 0.1, 0, 0.88, 0.1, 0, 0.0);
    /* leaf scarf */
    const ring = pm(new T.TorusGeometry(0.5, 0.09, 8, 28), GR, bun, 0, 1.2, 0.06, 1, 1, 0.85);
    ring.rotation.x = Math.PI / 2;
    const l1 = leaf(bun, GR, '#79c98a', 0.66, 0.24, 0.12, 1.16, 0.5, Math.PI + 0.7, 0.25);
    const l2 = leaf(bun, '#4fa264', '#6cbe7c', 0.58, 0.22, -0.14, 1.14, 0.52, Math.PI - 0.55, 0.25);
    extras.push(ring, l1, l2);
    torso = bun;
    top = head;
    waving = arm;
    const stars = [star(bun, YE, 0.19, -1.5, 2.35, 0.1), star(bun, YE, 0.15, 1.65, 1.1, 0.2), star(bun, YE, 0.13, -1.5, 0.9, 0.2)];
    fx = (t, mv, calm) => {
      body.position.y = 0.8 + 0.34 + (calm ? 0 : Math.sin(t * (mv ? 2.4 : 1.6)) * (mv ? 0.085 : 0.06)); /* floating up and down only */
      if (calm) {
        return;
      }
      I.rotation.z = 0;
      bun.rotation.x = 0;
      bun.rotation.z = Math.sin(t * 1.3) * 0.012;
      bun.position.y = 0.3 + Math.sin(t * 1.9 + 1) * 0.03;
      ears.forEach((e, i) => {
        e.rotation.x = Math.sin(t * 1.6 + i * 1.7) * 0.03;
      });
      head.rotation.z = Math.sin(t * 1.3) * 0.02;
      arm.rotation.z = Math.sin(t * 2.6) * 0.16;
      stars.forEach((s, i) => {
        s.rotation.y = t * 1.4 + i;
        s.position.y = s.userData.y0 + Math.sin(t * 1.6 + i * 2) * 0.06;
      });
    };
    stars.forEach(s => {
      s.userData.y0 = s.position.y;
    });
    root.scale.setScalar(0.58);
  }
  return { root, body, ears, fx, walk, torso, head: top, waving, extras };
}

/** One moment of standing or walking. `u` is what pipMesh and buddy3D give back; `wa` eases between the two. */
export function stride(u, t, dt, moving, calm) {
  const W = t * (calm ? 10 : 12);
  u.wa = (u.wa || 0) + ((moving ? (calm ? 0.85 : 1) : 0) - (u.wa || 0)) * Math.min(1, dt * 12);
  const a = u.wa;
  u.body.position.y = 0.8 + (moving && !calm ? Math.abs(Math.sin(W)) * 0.1 : 0);
  u.ears.forEach((e, i) => {
    e.rotation.x = moving ? Math.sin(W + i) * 0.18 - 0.12 : 0;
  });
  u.body.rotation.z = Math.sin(W) * 0.07 * a;
  u.body.rotation.x = 0.09 * a;
  (u.walk || []).forEach(w => {
    const ph = w.s > 0 ? 0 : Math.PI,
      sw = Math.sin(W + ph),
      lift = Math.max(0, Math.cos(W + ph));
    if (w.k === 'arm') {
      w.m.position.z = w.z - sw * 0.22 * a;
      w.m.position.y = w.y + lift * 0.08 * a;
    } else {
      w.m.position.z = w.z + sw * 0.34 * a;
      w.m.position.y = w.y + lift * 0.24 * a;
      w.m.rotation.x = -sw * 0.6 * a;
    }
  });
  if (u.fx) u.fx(t, moving, calm);
}
