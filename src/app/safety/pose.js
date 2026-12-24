export const FM_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4.1633559619/';

/* detailed face model: MediaPipe Face Landmarker with 52 expression scores (blendshapes); the older Face Mesh is the fallback */
const TV_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/';

export let FL_P = null;

/* the face reader loads while the camera permission is being asked, tries the GPU for a few seconds, checks it really works, and falls back to the CPU */
export const withTO = (p, ms) => Promise.race([p, new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), ms))]);

export let FL_STEP = '';

export function loadFL() {
  if (FL_P) return FL_P;
  FL_P = (async () => {
    FL_STEP = 'code';
    const v = await withTO(import(TV_BASE + 'vision_bundle.mjs'), 30000);
    FL_STEP = 'files';
    const fs = await withTO(v.FilesetResolver.forVisionTasks(TV_BASE + 'wasm'), 30000);
    FL_STEP = 'model';
    const mk = d =>
      v.FaceLandmarker.createFromOptions(fs, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: d,
        },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    const test = fl => {
      const cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 64;
      cv.getContext('2d').fillRect(0, 0, 64, 64);
      fl.detectForVideo(cv, performance.now());
      return fl;
    };
    let fl = null;
    try {
      fl = test(await withTO(mk('GPU'), 8000));
      fl._d = 'GPU';
    } catch (e) {
      try {
        fl && fl.close();
      } catch (_) {}
      fl = test(await withTO(mk('CPU'), 30000));
      fl._d = 'CPU';
    }
    FL_STEP = 'ready';
    return fl;
  })();
  FL_P.catch(() => {
    FL_P = null;
    FL_STEP = '';
  });
  return FL_P;
}

export function loadFLcpu() {
  return (async () => {
    const v = await import(TV_BASE + 'vision_bundle.mjs');
    const fs = await v.FilesetResolver.forVisionTasks(TV_BASE + 'wasm');
    const fl = await v.FaceLandmarker.createFromOptions(fs, {
      baseOptions: {
        modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
        delegate: 'CPU',
      },
      runningMode: 'VIDEO',
      numFaces: 1,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: true,
    });
    fl._d = 'CPU';
    return fl;
  })();
}

/* start downloading the face reader in quiet time when a grown-up opens Care Circle, so turning it on is quick */
export function flWarm() {
  if (FL_P || !window.isSecureContext || (navigator.connection && navigator.connection.saveData)) return;
  const go = () => {
    try {
      loadFL();
    } catch (e) {}
  };
  setTimeout(() => {
    window.requestIdleCallback ? requestIdleCallback(go, { timeout: 4000 }) : go();
  }, 1500);
}

/* ===== Safety watch: full-body fall detection on the device. Frames are read in memory and dropped; nothing is recorded or uploaded. =====
   swStep is pure (no camera, no DOM) so it can be tested: feed it {t, lm} each frame (lm = 33 pose points or null).
   It returns {e:'fall'|'still'|null, why, score, pose} where pose is 'up', 'bend', 'down' or 'none'.
   Everything is measured in body lengths (shoulders to hips), so it works near or far from the camera. */
export function swNew(sens) {
  return { h: [], sm: null, drop: 0, dropV: 0, downSince: 0, lostSince: 0, fired: 0, stillBase: null, last: null, sens: sens || 'normal' };
}

/* how quickly it asks. Fewer alerts waits for a clearer fall; Catch more asks sooner */
export const SW_K = {
  gentle: { sc: 0.85, still: 60, dv: 0.8 },
  normal: { sc: 0.75, still: 45, dv: 0.7 },
  careful: { sc: 0.65, still: 30, dv: 0.6 },
};

/* every body point that is not on the face: shoulders, elbows, wrists, hands, hips, knees, ankles, heels and toes, plus the nose and ears */
const SW_PTS = [0, 7, 8, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];

export function swStep(S, f) {
  const t = f.t,
    K = SW_K[S.sens] || SW_K.normal;
  S.h = S.h.filter(x => t - x.t < 3500);
  const vis = p => p && (p.visibility == null || p.visibility > 0.5);
  let lm = f.lm;
  const wl = f.wl || null;
  const ok = lm && [11, 12, 23, 24].every(i => vis(lm[i]));
  const out = (e, why, score, pose, x) => Object.assign({ e, why: why || '', score: score || 0, pose: pose || 'none' }, x || {});
  if (S.fired && t - S.fired < 60000) {
    return out(null, 'cooldown', 0, ok ? 'up' : 'none');
  } /* one alarm a minute at most */
  if (!ok) {
    if (!S.lostSince) S.lostSince = t;
    /* a fast drop and then the body leaves the picture: a possible fall after 3 s */
    if (S.drop && S.lostSince - S.drop < 1200 && t - S.lostSince > 3000) {
      S.fired = t;
      S.drop = 0;
      S.lostSince = 0;
      return out('fall', 'dropped out of view', 0.8);
    }
    return out(null, 'no body', 0, 'none');
  }
  S.lostSince = 0;
  /* smooth the points a little so camera noise does not look like movement */
  if (S.sm && t - S.last < 500) {
    lm = lm.map((p, i) => {
      const q = S.sm[i];
      return p && q ? { x: q.x * 0.25 + p.x * 0.75, y: q.y * 0.25 + p.y * 0.75, visibility: p.visibility } : p;
    });
  }
  S.sm = lm;
  S.last = t;
  const mid = (a, b) => ({ x: (lm[a].x + lm[b].x) / 2, y: (lm[a].y + lm[b].y) / 2 });
  const sh = mid(11, 12),
    hp = mid(23, 24),
    L = Math.max(0.04, Math.hypot(sh.x - hp.x, sh.y - hp.y)); /* body length unit */
  const ang = (Math.atan2(Math.abs(sh.x - hp.x), hp.y - sh.y) * 180) / Math.PI; /* 0 upright, 90 lying, >90 upside down */
  const kn = vis(lm[25]) && vis(lm[26]) ? mid(25, 26) : vis(lm[25]) ? lm[25] : vis(lm[26]) ? lm[26] : null;
  const legAng = kn ? (Math.atan2(Math.abs(kn.x - hp.x), kn.y - hp.y) * 180) / Math.PI : null;
  /* the whole body line, head to ankles, when both ends are seen */
  const hd = vis(lm[0]) ? lm[0] : vis(lm[7]) && vis(lm[8]) ? mid(7, 8) : null;
  const an = vis(lm[27]) && vis(lm[28]) ? mid(27, 28) : vis(lm[27]) ? lm[27] : vis(lm[28]) ? lm[28] : null;
  const bodyAng = hd && an ? (Math.atan2(Math.abs(hd.x - an.x), Math.max(-1, an.y - hd.y)) * 180) / Math.PI : null;
  /* the 3D model gives real depth, so a child lying towards or away from the camera still reads as lying */
  let ang3 = null;
  if (wl && wl[11] && wl[12] && wl[23] && wl[24]) {
    const a = { x: (wl[11].x + wl[12].x) / 2, y: (wl[11].y + wl[12].y) / 2, z: (wl[11].z + wl[12].z) / 2 },
      b = { x: (wl[23].x + wl[24].x) / 2, y: (wl[23].y + wl[24].y) / 2, z: (wl[23].z + wl[24].z) / 2 };
    const dy = b.y - a.y,
      dh = Math.hypot(b.x - a.x, b.z - a.z);
    if (Math.hypot(dy, dh) > 0.12) ang3 = (Math.atan2(dh, dy) * 180) / Math.PI;
  }
  const headLow = hd && hd.y > hp.y - 0.15 * L; /* head at or below the hips */
  const pts = SW_PTS.filter(i => vis(lm[i])).map(i => lm[i]),
    xs = pts.map(p => p.x),
    ys = pts.map(p => p.y);
  const w = Math.max(...xs) - Math.min(...xs),
    hh = Math.max(...ys) - Math.min(...ys),
    wide = pts.length >= 9 && w > hh * 1.3;
  const lying =
    (ang > 62 && (legAng == null || legAng > 45)) ||
    (wide && ang > 45) ||
    (bodyAng != null && bodyAng > 65 && ang > 45) ||
    (ang3 != null && ang3 > 65 && (ang > 35 || headLow || (bodyAng != null && bodyAng > 50) || (S.Lup && L < 0.6 * S.Lup)));
  const pose = lying ? 'down' : ang > 40 || headLow ? 'bend' : 'up';
  /* the torso length while upright, so a body that suddenly looks much shorter (tipped towards the camera) can be noticed */
  if (pose === 'up' && (ang3 == null || ang3 < 25)) S.Lup = S.Lup ? S.Lup * 0.95 + L * 0.05 : L;
  const cy = (sh.y + hp.y) / 2;
  S.h.push({ t, cy, L, pose, sx: sh.x, sy: sh.y });
  /* a quick drop: the middle of the body falls by most of a body length within 1.2 s, from a standing or bending pose */
  let dropNow = 0;
  for (const x of S.h) {
    if (t - x.t > 1200 || x.pose === 'down') continue;
    const dv = (cy - x.cy) / Math.max(L, x.L);
    if (dv > dropNow) dropNow = dv;
  }
  /* speed of the fall over the last 0.6 s (body lengths a second), from a straight line through the points */
  const rec = S.h.filter(x => t - x.t <= 600);
  let vel = 0;
  if (rec.length >= 3) {
    const mt = rec.reduce((a, x) => a + x.t, 0) / rec.length,
      my = rec.reduce((a, x) => a + x.cy, 0) / rec.length;
    let nu = 0,
      de = 0;
    rec.forEach(x => {
      nu += (x.t - mt) * (x.cy - my);
      de += (x.t - mt) * (x.t - mt);
    });
    vel = de ? ((nu / de) * 1000) / L : 0;
  }
  if (dropNow > K.dv || (vel > 1.8 && dropNow > K.dv - 0.2)) {
    if (!S.drop || dropNow > S.dropV) {
      S.drop = t;
      S.dropV = dropNow;
    }
  }
  if (S.drop && t - S.drop > 6000 && !S.downSince) {
    S.drop = 0;
    S.dropV = 0;
  }
  /* "down" must hold in most frames for 2.5 s */
  const win = S.h.filter(x => t - x.t <= 2500),
    dn = win.filter(x => x.pose === 'down').length / Math.max(1, win.length);
  if (lying && !S.downSince) S.downSince = t;
  if (!lying && dn < 0.5) {
    S.downSince = 0;
    S.stillBase = null;
  }
  /* how still: shoulders moved less than a fifth of a body length */
  if (S.downSince && dn >= 0.8) {
    if (!S.stillBase || Math.hypot(sh.x - S.stillBase.sx, sh.y - S.stillBase.sy) > 0.2 * L) S.stillBase = { t, sx: sh.x, sy: sh.y };
  }
  const still = S.stillBase ? (t - S.stillBase.t) / 1000 : 0;
  /* confidence: a fast drop, staying down, head low, then not moving */
  const score =
    (S.drop ? Math.min(0.45, 0.3 + (0.15 * (S.dropV - K.dv)) / 0.6) : 0) +
    (S.downSince ? Math.min(0.35, (0.35 * (t - S.downSince)) / 2500) * dn : 0) +
    (headLow && lying ? 0.1 : 0) +
    Math.min(0.1, still / 20);
  const info = { pts: pts.length, ang: Math.round(ang), ang3: ang3 == null ? null : Math.round(ang3) };
  if (S.downSince && S.drop && S.downSince - S.drop < 2500 && t - S.downSince >= 2500 && score >= K.sc) {
    S.fired = t;
    S.drop = 0;
    S.downSince = 0;
    return out('fall', 'fast drop, then lying down', score, pose, info);
  }
  /* lying very still for a while (no fall seen): ask too, more gently */
  if (still > K.still) {
    S.fired = t;
    S.downSince = 0;
    S.stillBase = null;
    return out('still', 'lying still for a long time', 0.7, pose, info);
  }
  return out(null, '', score, pose, info);
}

let PL_P = null;

export function loadPL() {
  if (PL_P) return PL_P;
  PL_P = (async () => {
    const v = await import(TV_BASE + 'vision_bundle.mjs');
    const fs = await v.FilesetResolver.forVisionTasks(TV_BASE + 'wasm');
    const mk = (d, m) =>
      v.PoseLandmarker.createFromOptions(fs, {
        baseOptions: {
          modelAssetPath: `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_${m}/float16/1/pose_landmarker_${m}.task`,
          delegate: d,
        },
        runningMode: 'VIDEO',
        numPoses: 2,
        minPoseDetectionConfidence: 0.55,
        minPosePresenceConfidence: 0.55,
        minTrackingConfidence: 0.55,
      });
    /* the full model reads the body more accurately; slower devices without a GPU use the light one */ try {
      const p = await withTO(mk('GPU', 'full'), 15000);
      p._m = 'full';
      return p;
    } catch (e) {
      try {
        const p = await withTO(mk('GPU', 'lite'), 10000);
        p._m = 'lite';
        return p;
      } catch (_) {
        const p = await mk('CPU', 'lite');
        p._m = 'lite';
        return p;
      }
    }
  })();
  PL_P.catch(() => {
    PL_P = null;
  });
  return PL_P;
}

export function set_FL_P(value) {
  return (FL_P = value);
}
