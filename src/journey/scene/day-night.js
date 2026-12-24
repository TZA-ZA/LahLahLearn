import { $, lerp, rand, smooth } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { S } from '../core/save.js';
import { PL } from '../player/player.js';
import { buildSnow, updShoot } from './air-life.js';
import { FX } from './magic.js';
import { underwaterAudio } from '../sound/audio.js';
import { T, W, ambL, camera, hemiL, scene, skyMat, sunL, waterMat } from '../three/core.js';
import { TIME } from '../three/loop.js';
import { farNight, farSky } from '../far/sky';
import { MOON, WC, WEXT, Y_W, ZONES, zoneAt } from '../world/zones.js';

let WX;

/* ================= sky, light, day & night, weather ================= */
const PAL = {
  day: {
    top: '#4aa3e8',
    wtop: '#5aa8ee',
    hor: '#d6f1fb',
    bot: '#a8dcef',
    sun: '#fff2c8',
    sunI: 0.95,
    hs: '#e4f4ff',
    hg: '#9fd28a',
    hI: 0.62,
    amb: 0.22,
    fog: '#cdebf4',
    wsh: '#5fe3df',
    wdp: '#1f7fcf',
    wsky: '#d2efff',
    light: 1,
  },
  sunrise: {
    top: '#6f8fd8',
    hor: '#ffc9a8',
    bot: '#f6b9a2',
    sun: '#ffb98a',
    sunI: 0.8,
    hs: '#ffe0cc',
    hg: '#9aa880',
    hI: 0.56,
    amb: 0.22,
    fog: '#f4d3c6',
    wsh: '#7fd6d4',
    wdp: '#2f6fb8',
    wsky: '#ffd6c4',
    wtop: '#8fa8e8',
    light: 0.95,
  },
  dusk: {
    top: '#5a6fc0',
    wtop: '#7f7fd0',
    hor: '#ffb38a',
    bot: '#f5a07a',
    sun: '#ff9a5a',
    sunI: 0.7,
    hs: '#ffd2b0',
    hg: '#8a8a6a',
    hI: 0.52,
    amb: 0.2,
    fog: '#f0b9a0',
    wsh: '#6fc9c8',
    wdp: '#2a5f9f',
    wsky: '#ffc6a8',
    light: 0.85,
  },
  night: {
    top: '#0b1640',
    wtop: '#1a2a66',
    hor: '#2c3f7a',
    bot: '#1d2d5c',
    sun: '#9fb5ff',
    sunI: 0.38,
    hs: '#7086c8',
    hg: '#2d3f4a',
    hI: 0.48,
    amb: 0.26,
    fog: '#22325e',
    wsh: '#2f7f9a',
    wdp: '#0f2f5a',
    wsky: '#3a4f8a',
    light: 0.62,
  },
  rain: {
    top: '#8a9bb0',
    wtop: '#9aa8ba',
    hor: '#c3ccd6',
    bot: '#aab6c2',
    sun: '#e8eef5',
    sunI: 0.55,
    hs: '#c8d4e0',
    hg: '#7f9a80',
    hI: 0.6,
    amb: 0.28,
    fog: '#b8c4cf',
    wsh: '#5aa8b0',
    wdp: '#2a5f8f',
    wsky: '#c3ccd6',
    light: 0.82,
  },
};

const DN = { w: { day: 1, sunrise: 0, sunset: 0, night: 0 }, snap: 1 };

/* time of day: picked in settings, or Auto follows the real clock */
export function todTarget() {
  const m = S.settings.tod,
    o = { day: 0, sunrise: 0, sunset: 0, night: 0 };
  if (m && m !== 'auto') {
    o[m] = 1;
    return o;
  }
  const d = new Date(),
    h = d.getHours() + d.getMinutes() / 60;
  if (h < 5 || h >= 20.5) o.night = 1;
  else if (h < 6.5) {
    const t = smooth(5, 6.5, h);
    o.night = 1 - t;
    o.sunrise = t;
  } else if (h < 8) {
    const t = smooth(6.5, 8, h);
    o.sunrise = 1 - t;
    o.day = t;
  } else if (h < 16.5) o.day = 1;
  else if (h < 18.5) {
    const t = smooth(16.5, 18.5, h);
    o.day = 1 - t;
    o.sunset = t;
  } else {
    const t = smooth(18.5, 20.5, h);
    o.sunset = 1 - t;
    o.night = t;
  }
  return o;
}

const _pc = new Map();

const toCol = v => {
  if (v && v.isColor) return v;
  let c = _pc.get(v);
  if (!c) {
    c = new T.Color(v);
    _pc.set(v, c);
  }
  return c;
};

function mixPal(out, a, b, t) {
  for (const k in a) {
    if (typeof a[k] === 'number') out[k] = lerp(a[k], b[k], t);
    else {
      const c = out[k] && out[k].isColor && out[k] !== _pc.get(a[k]) ? out[k] : new T.Color();
      c.copy(toCol(a[k])).lerp(toCol(b[k]), t);
      out[k] = c;
    }
  }
  return out;
}

function blendPal(out, list) {
  const tot = list.reduce((q, x) => q + x[1], 0) || 1;
  for (const k in PAL.day) {
    if (typeof PAL.day[k] === 'number') {
      out[k] = list.reduce((q, x) => q + x[0][k] * x[1], 0) / tot;
    } else {
      const c = out[k] && out[k].isColor ? out[k] : (out[k] = new T.Color());
      c.setRGB(0, 0, 0);
      list.forEach(x => {
        const cc = toCol(x[0][k]);
        c.r += (cc.r * x[1]) / tot;
        c.g += (cc.g * x[1]) / tot;
        c.b += (cc.b * x[1]) / tot;
      });
    }
  }
  return out;
}

const SKYP = {};

const CLOUD = {};

export function updSky(dt) {
  const TW = todTarget(),
    /* near the moon the sky is always full of stars */
    mk = farNight(PL && PL.x, PL && PL.z, MOON);
  if (mk > 0) {
    for (const k in TW) TW[k] *= 1 - mk;
    TW.night += mk;
  }
  for (const k in DN.w) DN.w[k] += (TW[k] - DN.w[k]) * Math.min(1, dt * (DN.snap ? 60 : MODE().gentle ? 0.6 : 1.4));
  DN.snap = 0;
  if (S.magic >= 6 && MODE().weather) {
    WX.t -= dt;
    if (WX.t <= 0) {
      if (WX.st === 'clear') {
        WX.st = 'rain';
        WX.t = 32;
      } else if (WX.st === 'rain') {
        WX.st = 'bow';
        WX.t = 40;
      } else {
        WX.st = 'clear';
        WX.t = rand(110, 200);
      }
    }
  } else if (S.magic >= 6) {
    WX.t -= dt;
    if (WX.t <= 0) {
      WX.st = WX.st === 'bow' ? 'clear' : 'bow';
      WX.t = WX.st === 'bow' ? 45 : rand(140, 240);
    }
  }
  WX.w += ((WX.st === 'rain' ? 1 : 0) - WX.w) * Math.min(1, dt * 0.4);
  WX.rb += ((WX.st === 'bow' ? 1 : 0) - WX.rb) * Math.min(1, dt * 0.3);
  const w = DN.w,
    night = w.night;
  blendPal(SKYP, [
    [PAL.day, w.day],
    [PAL.sunrise, w.sunrise],
    [PAL.dusk, w.sunset],
    [PAL.night, w.night],
  ]);
  if (WX.w > 0.01) mixPal(SKYP, SKYP, PAL.rain, WX.w * 0.8);
  const P = SKYP,
    uw = camera.position.y < Y_W - 0.05;
  W.night = night;
  if (!W._fb && skyMat) {
    skyMat.uniforms.uTop.value.set(P.top);
    skyMat.uniforms.uHor.value.set(P.hor);
    skyMat.uniforms.uBot.value.set(P.bot);
    skyMat.uniforms.uSunCol.value.set(P.sun).multiplyScalar(1 - WX.w * 0.7);
    skyMat.uniforms.uNight.value = night;
  } else if (W.sky) W.sky.material.color.set(P.hor);
  const sdir = W._sd || (W._sd = new T.Vector3());
  sdir
    .set(
      0.35 * w.day + 0.85 * w.sunrise - 0.85 * w.sunset - 0.3 * w.night,
      0.62 * w.day + 0.16 * w.sunrise + 0.14 * w.sunset + 0.62 * w.night,
      -0.75 * w.day - 0.45 * w.sunrise - 0.45 * w.sunset + 0.55 * w.night,
    )
    .normalize();
  W.sunDir = sdir;
  if (skyMat && skyMat.uniforms) skyMat.uniforms.uSunDir.value.copy(sdir);
  sunL.color.set(P.sun);
  sunL.intensity = P.sunI;
  hemiL.color.set(P.hs);
  hemiL.groundColor.set(P.hg);
  hemiL.intensity = P.hI;
  ambL.intensity = P.amb;
  if (uw) {
    scene.fog.color.set('#1b7ea8');
    scene.fog.near = 1;
    scene.fog.far = 34;
  } else {
    scene.fog.color.set(P.fog);
    scene.fog.near = lerp(80, 40, WX.w);
    scene.fog.far = lerp(300, 170, WX.w);
  }
  if (!W._fb && waterMat && waterMat.uniforms) {
    const u = waterMat.uniforms;
    u.uSunDir.value.copy(sdir);
    u.uSunCol.value.set(P.sun).multiplyScalar(1 - WX.w * 0.8);
    u.uSky.value.set(P.wsky);
    u.uSkyTop.value.set(P.wtop);
    u.uShallow.value.set(P.wsh);
    u.uDeep.value.set(P.wdp);
    u.uLight.value = P.light;
    u.uFogC.value.copy(scene.fog.color);
    u.uFogN.value = scene.fog.near;
    u.uFogF.value = scene.fog.far;
  }
  if (W.clouds) {
    /* clouds take the colour of the light: rosy in the evening, blue grey at night */
    const c = CLOUD.c || (CLOUD.c = new T.Color());
    c.setRGB(1, 1, 1).lerp(toCol('#ffc9b0'), w.sunset * 0.75 + w.sunrise * 0.6);
    c.lerp(toCol('#46548c'), night * 0.9);
    W.clouds.forEach(q => {
      q.sp.material.color.copy(c);
      q.sp.material.opacity = 0.95 - night * 0.35;
    });
  }
  if (W.moon) {
    W.moon.visible = night > 0.2;
    W.moon.material.opacity = night;
    W.moon.position.set(camera.position.x + sdir.x * 280, camera.position.y + sdir.y * 280, camera.position.z + sdir.z * 280);
  }
  if (W.lhBeam) W.lhBeam.material.opacity = 0.15 + night * 0.5;
  if (FX.wildMats)
    FX.wildMats.forEach(m => {
      m.emissiveIntensity = S.magic >= 5 ? night * 0.7 : 0;
    });
  if (FX.shoot) updShoot(dt, MODE().life ? night : 0);
  if (W.castleWin) W.castleWin.forEach(m => (m.material.emissiveIntensity = 0.2 + night * 1.2));
  $('#uw').classList.toggle('on', uw);
  underwaterAudio(uw);
  W.uwCam = uw;
  const cx = camera.position.x,
    cz = camera.position.z;
  if (FX.birds)
    FX.birds.forEach((f, i) => {
      f.cx += (PL.x - f.cx) * Math.min(1, dt * 0.05);
      f.cz += (PL.z - f.cz) * Math.min(1, dt * 0.05);
      const a = TIME * f.sp + f.ph,
        bx = f.cx + Math.cos(a) * f.r,
        bz = f.cz + Math.sin(a) * f.r,
        ang = Math.atan2(-Math.sin(a) * f.sp, Math.cos(a) * f.sp);
      f.birds.forEach((b, k) => {
        const c = Math.cos(ang),
          s = Math.sin(ang);
        b.g.position.set(bx + b.ox * c + b.oz * s, f.h + Math.sin(TIME + k) * 0.4, bz - b.ox * s + b.oz * c);
        b.g.rotation.y = ang;
        const fl = Math.sin(TIME * 9 + k) * 0.6;
        b.g.userData.w[0].rotation.z = fl;
        b.g.userData.w[1].rotation.z = -fl;
        b.g.visible = night < 0.5 && WX.w < 0.5 && !!MODE().life;
      });
    });
  if (FX.flies) {
    const zb = zoneAt(PL.x, PL.z, -3),
      a = MODE().life ? Math.max(night, zb === 1 || zb === 9 ? 0.55 : zb === 6 ? 0.35 : 0) : 0,
      ps = FX.flies.geometry.attributes.position;
    FX.flies.material.opacity = a;
    if (a > 0.01) {
      FX.fly.forEach((f, i) => {
        ps.setXYZ(
          i,
          PL.x + f.x + Math.sin(TIME * 0.6 + f.ph) * 1.5,
          f.y + Math.sin(TIME * 0.9 + f.ph) * 0.4,
          PL.z + f.z + Math.cos(TIME * 0.5 + f.ph) * 1.5,
        );
      });
      ps.needsUpdate = true;
      FX.flies.material.size = 0.3 + Math.sin(TIME * 3) * 0.06;
    }
  }
  if (FX.leafs) {
    const inW = [1, 9].includes(zoneAt(PL.x, PL.z, -2)) && !!MODE().life;
    FX.leafs.forEach(l => {
      if (!inW) {
        l.s.visible = false;
        return;
      }
      if (l.y < 0) {
        l.x = PL.x + rand(-14, 14);
        l.z = PL.z + rand(-14, 14);
        l.y = rand(5, 9);
      }
      l.y -= dt * 0.8;
      l.s.visible = true;
      l.s.position.set(l.x + Math.sin(TIME * 1.3 + l.ph) * 0.8, l.y, l.z + Math.cos(TIME + l.ph) * 0.5);
      l.s.material.rotation = TIME + l.ph;
    });
  }
  if (FX.rays)
    FX.rays.forEach((m, i) => {
      m.material.opacity = (0.22 + Math.sin(TIME * 0.7 + i) * 0.1) * (1 - night * 0.7);
    });
  if (FX.rain) {
    FX.rain.material.opacity = WX.w * 0.55;
    FX.rain.visible = WX.w > 0.02;
    if (WX.w > 0.02) {
      const ps = FX.rain.geometry.attributes.position;
      FX.drops.forEach((d, i) => {
        d[1] -= dt * 22;
        if (d[1] < -0.5) {
          d[1] = rand(14, 22);
          d[0] = rand(-25, 25);
          d[2] = rand(-25, 25);
        }
        const x = PL.x + d[0],
          z = PL.z + d[2];
        ps.setXYZ(i * 2, x, d[1], z);
        ps.setXYZ(i * 2 + 1, x + 0.05, d[1] + 0.7, z);
      });
      ps.needsUpdate = true;
    }
    FX.rainbow.visible = WX.rb > 0.02;
    if (FX.rainbow.visible) {
      FX.rainbow.position.set(cx - sdir.x * 300, -30, cz - sdir.z * 300);
      FX.rainbow.lookAt(cx, -30, cz);
      FX.rainbow.children.forEach(m => (m.material.opacity = WX.rb * 0.42));
    }
  }
  if (FX.balloons)
    FX.balloons.forEach((b, i) => {
      b.a += dt * b.sp;
      b.g.position.set(
        WC[0] + Math.cos(b.a) * b.r * 0.7,
        b.h + Math.sin(TIME * 0.3 + i) * 2,
        WC[1] + (Math.sin(b.a) * (WEXT.z1 - WEXT.z0)) / 2,
      );
      b.g.visible = !!MODE().life;
    });
  if (FX.aurora)
    FX.aurora.forEach((A, k) => {
      const o = (MODE().life ? night : 0) * (0.6 + 0.3 * Math.sin(TIME * 0.4 + A.ph));
      A.m.material.opacity = o;
      A.m.visible = o > 0.02;
      if (A.m.visible) {
        A.m.position.set(cx + Math.sin(k * 2.1) * 60, 95 + k * 8, cz - 260 + k * 20);
        A.m.lookAt(cx, 95, cz);
        const ps = A.m.geometry.attributes.position;
        for (let v = 0; v < ps.count; v++) {
          ps.setZ(v, A.base[v * 3 + 2] + Math.sin(A.base[v * 3] * 0.03 + TIME * 0.5 + A.ph) * 14);
        }
        ps.needsUpdate = true;
      }
    });
  if (FX.sparkle) {
    FX.sparkle.visible = !!MODE().life && MODE().k.motion > 0;
    FX.sparkle.position.set(PL.x, 0, PL.z);
    FX.sparkle.material.opacity = 0.4 + Math.sin(TIME * 2.2) * 0.3;
    FX.sparkle.rotation.y = TIME * 0.05;
  }
  farSky(dt, TIME, night, cx, cz, mk);
  const inSnow = Math.hypot(PL.x - ZONES[5].c[0], PL.z - ZONES[5].c[1]) < ZONES[5].r + 14;
  if (inSnow && !FX.snow) buildSnow();
  if (FX.snow) {
    FX.snow.material.opacity += ((inSnow ? 0.9 : 0) - FX.snow.material.opacity) * Math.min(1, dt * 2);
    FX.snow.visible = FX.snow.material.opacity > 0.02;
    if (FX.snow.visible) {
      FX.snow.position.set(PL.x, 0, PL.z);
      const ps = FX.snow.geometry.attributes.position;
      for (let i = 0; i < ps.count; i++) {
        let y = ps.getY(i) - dt * 1.6;
        if (y < 0) y = 18;
        ps.setY(i, y);
        ps.setX(i, ps.getX(i) + Math.sin(TIME + i) * dt * 0.3);
      }
      ps.needsUpdate = true;
    }
  }
}

export function init() {
  WX = { st: 'clear', t: rand(60, 120), w: 0, rb: 0 };
}
