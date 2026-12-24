import { CH } from '../challenges/pieces.js';
import { REDUCED, TAU, angDiff, clamp, pick, rand } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { S, gearOn } from '../core/save.js';
import { particle, splash, trailTex } from '../effects/particles.js';
import { breathHud, dust, hsl, speedo, zoneVisit } from './camera.js';
import { updHudExtra } from './gears.js';
import { floatScreen } from './input.js';
import { CAM, DIVE_T, INPUT, PL, floorAt, puff, pushOut, rideBtn, setVehicle, stopWalking, teleport } from './player.js';
import { questAdd } from '../quests/daily.js';
import { giveSticker } from '../rewards/levels.js';
import { CAR_PERF0, carPerf } from '../rides/car.js';
import { hoof } from '../rides/pony.js';
import { oarSnd, updBoatSnd, updEngine, updSkid } from '../rides/ride-sounds.js';
import { GARDEN } from '../scene/garden.js';
import { sfx } from '../sound/audio.js';
import { W } from '../three/core.js';
import { TIME } from '../three/loop.js';
import { nearestIdx } from '../three/paths.js';
import { modalOpen, say } from '../ui/messages.js';
import { arrived } from '../ui/stop-card.js';
import { MOON, SWIM_Y, Y_W, zoneAt } from '../world/zones.js';

export function updatePlayer(dt) {
  const P = PL,
    calm = REDUCED || MODE().gentle;
  let mx = 0,
    mz = 0,
    auto = false;
  const k = INPUT.keys,
    f = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0) - INPUT.joy.y,
    r = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0) + INPUT.joy.x;
  const locked = P.frozen || CAM.ovr || modalOpen() || (CH && CH.runner);
  updHudExtra();
  if (!locked && (Math.abs(f) > 0.08 || Math.abs(r) > 0.08)) {
    stopWalking();
    const sy = Math.sin(CAM.yaw),
      cy = Math.cos(CAM.yaw);
    mx = -sy * f + cy * r;
    mz = -cy * f - sy * r;
    const l = Math.hypot(mx, mz);
    if (l > 1) {
      mx /= l;
      mz /= l;
    }
  } else if (!locked && P.walk) {
    auto = true;
    const Pp = W.path,
      w = P.walk;
    if (w.phase === 'join' && Math.hypot(P.x - GARDEN.c[0], P.z - GARDEN.c[1]) < GARDEN.r + 0.3 && !w.gate) {
      w.gate = [GARDEN.c[0] + Math.cos(GARDEN.open) * (GARDEN.r + 1.6), GARDEN.c[1] + Math.sin(GARDEN.open) * (GARDEN.r + 1.6)];
      P.lastIdx = nearestIdx(w.gate[0], w.gate[1]);
    }
    if (w.phase === 'join') {
      const j = w.gate || Pp[P.lastIdx],
        dx = j[0] - P.x,
        dz = j[1] - P.z,
        d = Math.hypot(dx, dz);
      if (d < (P.vk ? 1.2 : 0.6)) {
        if (w.gate) w.gate = null;
        else w.phase = 'path';
      } else {
        mx = dx / d;
        mz = dz / d;
      }
      w.st = (w.st || 0) + dt;
      if (w.st > 0.7) {
        if (Math.hypot(P.x - (w.px || 1e9), P.z - (w.pz || 1e9)) < 1.2) {
          w.stuck = (w.stuck || 0) + 1;
          if (w.stuck === 1 && P.mode === 'ground') {
            INPUT.jump = true;
          } else if (w.stuck >= 2) {
            teleport(j[0], j[1]);
            P.walk = w;
            w.stuck = 0;
          }
        } else w.stuck = 0;
        w.st = 0;
        w.px = P.x;
        w.pz = P.z;
      }
    }
    if (w.phase === 'path') {
      P.lastIdx = nearestIdx(P.x, P.z, P.lastIdx - 8, P.lastIdx + 8);
      const dir = Math.sign(w.target - P.lastIdx);
      const t = Pp[w.target],
        tdx = t[0] - P.x,
        tdz = t[1] - P.z,
        td = Math.hypot(tdx, tdz);
      if (td < (P.vk ? 0.9 : 0.5)) {
        P.walk = null;
        P.vs *= 0.3;
        arrived(w.stop);
      } else if (dir === 0 || Math.abs(w.target - P.lastIdx) <= 5 || td < 2) {
        mx = tdx / td;
        mz = tdz / td;
      } else {
        const a = Pp[clamp(P.lastIdx + dir * (P.vk ? 7 : 4), 0, Pp.length - 1)],
          dx = a[0] - P.x,
          dz = a[1] - P.z,
          d = Math.hypot(dx, dz) || 1;
        mx = dx / d;
        mz = dz / d;
      }
    }
  } else if (!locked && P.tap) {
    const dx = P.tap[0] - P.x,
      dz = P.tap[1] - P.z,
      d = Math.hypot(dx, dz);
    if (d < (P.vk ? 1 : 0.4)) P.tap = null;
    else {
      mx = dx / d;
      mz = dz / d;
    }
  }
  const wet = P.mode === 'swim' || P.mode === 'dive',
    fl = gearOn('g-flippers'),
    inV = !!P.vk;
  const [fh0] = floorAt(P.x, P.z, P.y, 0.45),
    wade = !inV && P.mode === 'ground' && fh0 < Y_W - 0.1;
  if (inV) {
    const car = P.vk === 'car',
      CP = car ? carPerf() : CAR_PERF0,
      dr = !auto && !locked && INPUT.drift && P.vs > 2.6,
      boost = P.boostT > 0 ? 1.28 : 1,
      vmax = (car ? (auto ? 11 : 12.5) * CP.v : auto ? 7.2 : 7.8) * boost,
      l = Math.hypot(mx, mz);
    let e = 0,
      a = 0,
      yaw;
    /* real-life feel: engine force fades near top speed, air drag grows with speed squared, rolling resistance, hills pull you back,
     and a bicycle steering model (turn rate = speed / wheelbase x tan(steer)) so the car cannot spin on the spot */
    const WB = car ? 1.95 : 2.4,
      accMax = (car ? (dr ? 6 : 9) * CP.a : 3.6) * boost,
      cap0 = vmax * Math.min(1, l);
    /* driver controls: W / up = go (or brake when rolling back), S / down = brake then reverse, A D / left right = turn the wheel */
    const man = !auto && !P.tap,
      thr = locked ? 0 : clamp(f, -1, 1),
      stIn = locked ? 0 : clamp(r, -1, 1),
      vRev = car ? 4.2 : 2.6,
      brk = car ? 10 : 4.5;
    if (man) {
      if (thr > 0.05) {
        /* low gears pull hardest, air drag grows with speed, and the push dips for a moment during each gear change */ const gT = car
            ? [1.3, 1.08, 0.9, 0.74, 0.6][Math.max(0, (P.gear || 1) - 1)]
            : 1,
          sh = car && P.shiftT > 0 ? 0.3 : 1;
        if (car && P.shiftT > 0) P.shiftT -= dt;
        a = P.vs < -0.2 ? brk : accMax * thr * gT * sh * Math.max(0, 1 - Math.pow(Math.max(0, P.vs) / vmax, 1.6));
      } else if (thr < -0.05) {
        /* the brake bites progressively; after a full stop the car waits a moment before reversing */ if (P.vs > 0.2) {
          P.brR = Math.min(1, (P.brR || 0) + dt * 4);
          a = -brk * (0.35 + 0.65 * P.brR);
          P.revW = 0.35;
        } else if (car && (P.revW || 0) > 0) {
          P.revW -= dt;
          a = 0;
        } else a = -accMax * 0.6 * -thr * Math.max(0, 1 + P.vs / vRev);
      } else a -= Math.sign(P.vs) * (car ? (dr ? 0.6 : 2.6) : 0.45);
    } else if (l > 0.05) {
      const th = Math.atan2(mx, mz);
      e = angDiff(th, P.head);
      const al = Math.cos(e);
      let cap = cap0 * (0.35 + 0.65 * Math.max(0, al));
      if (auto && P.walk && P.walk.phase === 'path') {
        const t = W.path[P.walk.target];
        cap *= clamp(Math.hypot(t[0] - P.x, t[1] - P.z) / 4, 0.35, 1);
      }
      a = accMax * Math.max(0, 1 - P.vs / Math.max(cap, 0.1)) * (al > -0.2 ? 1 : 0.4);
      if (P.vs > cap) a -= (P.vs - cap) * (car ? 2.2 : 0.9);
    } else a -= Math.sign(P.vs) * (car ? (dr ? 0.6 : 2.6) : 0.45);
    a -= Math.sign(P.vs) * (car ? 0.3 + 0.012 * P.vs * P.vs : 0.18 + 0.02 * P.vs * P.vs);
    /* Space is the handbrake: it locks the back wheels, so the car slows hard and slides if you steer */
    if (!auto && !locked && INPUT.drift) {
      const bf = car ? 8.5 : 3.2;
      a = -Math.sign(P.vs) * Math.min(bf, Math.abs(P.vs) / Math.max(dt, 1e-3));
    }
    if (car) a -= 9.8 * Math.sin(P.pitchS || 0) * 0.65 * CP.h;
    if (thr > -0.05) P.brR = 0;
    const v0 = P.vs;
    let nv = P.vs + a * dt;
    if (!man || Math.abs(thr) <= 0.05) {
      if ((v0 >= 0 && nv < 0) || (v0 <= 0 && nv > 0)) nv = 0;
      if (!man) nv = Math.max(0, nv);
    }
    if (Math.abs(nv) < 0.03 && Math.abs(thr) <= 0.05) nv = 0;
    P.vs = nv;
    P.along = (P.vs - v0) / Math.max(dt, 1e-3);
    if (auto) {
      const turn = 8;
      P.head += clamp(e, -turn * dt, turn * dt);
      P.stA = clamp(e, -0.55, 0.55);
      yaw = (P.head - (P._ph ?? P.head)) / Math.max(dt, 1e-3);
    } else {
      const maxSt = (car ? 0.62 : 0.55) / (1 + Math.abs(P.vs) * (car ? 0.045 : 0.03)),
        tgt = man ? -stIn * maxSt : l > 0.05 ? clamp(e * 1.6, -maxSt, maxSt) : 0;
      P.stA = (P.stA || 0) + (tgt - (P.stA || 0)) * Math.min(1, dt * (car ? 9 : 4));
      const vT = man ? (car ? P.vs : Math.abs(P.vs) < 0.4 ? 0.4 * (P.stA ? 1 : 0) : P.vs) : Math.max(P.vs, car ? 2.4 : 1.8);
      yaw = (vT / WB) * Math.tan(P.stA) * (dr ? 1.55 : 1);
      P.head += yaw * dt;
    }
    P.yawR = yaw;
    /* the ride slides when grip is low: the travel direction slowly catches up with where the nose points */
    if (P.vang == null) P.vang = P.head;
    const grip = dr ? (car ? 2.1 : 1.3) : car ? 12 : 3.5;
    P.vang += angDiff(P.head, P.vang) * Math.min(1, dt * grip);
    P.slip = angDiff(P.head, P.vang);
    if (dr && Math.abs(P.slip) > 0.22) {
      P.drC = (P.drC || 0) + dt;
      P.drifting = 1;
    } else if (!dr) {
      if (P.drifting && P.drC > 0.7) {
        P.boostT = 1.2;
        sfx('boost');
        puff(P.x, P.y + 0.5, P.z);
      }
      P.drifting = 0;
      P.drC = 0;
    }
    if (P.boostT > 0) P.boostT -= dt;
    P.vx = Math.sin(P.vang) * P.vs;
    P.vz = Math.cos(P.vang) * P.vs;
    P.face = P.head;
    const stT = P.drifting ? clamp(-P.slip * 1.15, -0.6, 0.6) : P.stA;
    P.steer = (P.steer || 0) + (stT - (P.steer || 0)) * Math.min(1, dt * 10);
  } else {
    P.vang = null;
    P.slip = 0;
    P.drifting = 0;
    P.steer = 0;
    let speed = P.mode === 'dive' ? (fl ? 5.4 : 3.6) : P.mode === 'swim' ? (fl ? 6.4 : 4.1) : gearOn('g-speedy') ? 7.8 : 6.2;
    if (auto && !wet) speed += 0.6;
    if (wade) speed *= 0.78;
    const tvx = mx * speed,
      tvz = mz * speed,
      acc = 1 - Math.exp(-dt * (P.mode === 'air' ? 5 : wet ? 6 : 14));
    P.vx += (tvx - P.vx) * acc;
    P.vz += (tvz - P.vz) * acc;
  }
  const sp = Math.hypot(P.vx, P.vz),
    step = wet || P.mode === 'boat' ? 1.35 : 0.45;
  if (sp > 0.01) {
    let nx = P.x + P.vx * dt,
      nz = P.z + P.vz * dt;
    if (!(auto && P.walk && P.walk.phase === 'path')) [nx, nz] = pushOut(nx, nz, P.y, P.vk === 'car' ? 0.45 : step, inV ? 1.05 : 0.42);
    const moved = Math.hypot(nx - P.x, nz - P.z);
    /* hitting something solid in a ride: the car loses its speed and bounces back a little, like a real bump */
    if (inV && !auto && Math.abs(P.vs) > 2.2 && moved < sp * dt * 0.45) {
      const hit = Math.abs(P.vs);
      P.vs *= -0.25;
      P.vx *= -0.25;
      P.vz *= -0.25;
      P.bumpT = 0.35;
      if (hit > 4) {
        try {
          sfx('bump');
        } catch (e) {}
      }
    }
    if (P.tap && moved < sp * dt * 0.2) {
      P.stuck += dt;
      if (P.stuck > 0.5) {
        P.tap = null;
        P.stuck = 0;
      }
    } else P.stuck = 0;
    if (wet || inV) {
      P.swimAcc += moved;
      if (P.swimAcc > 1) {
        const d = P.swimAcc;
        P.swimAcc = 0;
        if (P.vk === 'car') {
          S.stats.drive += d;
          questAdd('drive', d);
          if (S.stats.drive >= 250) giveSticker('x-drive');
        } else if (P.vk === 'boat') {
          S.stats.row += d;
          questAdd('row', d);
          if (S.stats.row >= 180) giveSticker('x-row');
        } else {
          S.stats.swim += d;
          questAdd('swim', d);
          if (S.stats.swim >= 200) giveSticker('x-swim');
        }
      }
    }
    P.x = nx;
    P.z = nz;
    if (!inV && sp > 0.5) P.face = Math.atan2(P.vx, P.vz);
  }
  /* vertical */
  const wantJump = INPUT.jump && !locked;
  INPUT.jump = false;
  const wantDive = INPUT.dive && !locked;
  INPUT.dive = false;
  const jv = gearOn('g-spring') ? 12.4 : 9.6;
  if (P.mode === 'ground') {
    const [fh] = floorAt(P.x, P.z, P.y, 0.45);
    if (Y_W - fh > 0.7 && P.y <= fh + 0.6) {
      if (P.vk === 'car') {
        setVehicle('boat', true);
        P.mode = 'boat';
        P.y = Y_W;
        splash(P.x, P.z, true);
        say('Splash! Your car is a boat now!', 2200, 'Splash! Now you have a boat!');
        rideBtn();
      } else {
        P.mode = 'swim';
        splash(P.x, P.z, false);
        rideBtn();
      }
    } else if (fh < P.y - 0.6) {
      P.mode = 'air';
      P.vy = 0;
    } else P.y = fh;
    if (wantJump && P.mode === 'ground' && !inV) {
      P.vy = jv;
      P.mode = 'air';
      P.squash = 1.25;
      sfx('jump');
      S.stats.jumps++;
      questAdd('jump', 1);
      if (S.stats.jumps >= 150) giveSticker('x-jump');
    }
    if (wade && sp > 1) {
      P.bubT -= dt;
      if (P.bubT < 0) {
        P.bubT = 0.18;
        particle(trailTex('t-sparkle'), P.x + rand(-0.3, 0.3), Y_W + 0.05, P.z + rand(-0.3, 0.3), {
          vy: 1.5,
          g: 6,
          life: 0.4,
          s: 0.3,
          s1: 0.15,
          col: '#e8fbff',
        });
      }
    }
  } else if (P.mode === 'air') {
    const y0 = P.y;
    /* things fall slowly on the moon, so a jump floats */
    P.vy -= 26 * (zoneAt(P.x, P.z, -4) === MOON ? 0.42 : 1) * dt;
    P.y += P.vy * dt;
    /* test against where we were last frame, so a fast fall still lands on a log or mushroom top */ const [fh, pk] = floorAt(
      P.x,
      P.z,
      Math.max(P.y, y0),
      0.05,
    );
    if (Y_W - fh > 0.7 && P.y <= (P.vk ? Y_W - 0.05 : SWIM_Y + 0.05) && P.vy <= 0) {
      splash(P.x, P.z, P.vy < -8);
      if (P.vk) {
        if (P.vk === 'car') setVehicle('boat', true);
        P.mode = 'boat';
        P.y = Y_W;
      } else {
        P.mode = 'swim';
        P.y = SWIM_Y;
      }
      P.vy = 0;
      rideBtn();
    } else if (P.y <= fh && P.vy <= 0) {
      P.y = fh;
      if (pk && (pk.kind === 'bouncy' || pk.kind === 'jelly')) {
        P.vy = 15.5;
        P.squash = 1.35;
        sfx('boing');
        if (pk.cap) pk.bounce = 1;
        floatScreen('Boing!', P.x, P.y + 2, P.z, '#ff8fb8');
        questAdd('bounce', 1);
      } else {
        /* a harder landing squashes more */ P.squash = 1 - Math.min(0.32, 0.1 + Math.max(0, -P.vy) * 0.018);
        P.sqv = 0;
        P.vy = 0;
        P.mode = 'ground';
        sfx('land');
        dust();
      }
    }
  } else if (P.mode === 'boat') {
    const [fh] = floorAt(P.x, P.z, P.y, 1.35);
    if (Y_W - fh < 0.55) {
      setVehicle('car', true);
      P.mode = 'ground';
      P.y = fh;
      sfx('step');
      say('Back on land: car time!', 1800);
      rideBtn();
    } else {
      /* buoyancy: the hull rides the swell and lifts a little as it planes */ const sw = calm
        ? 0
        : Math.sin(TIME * 1.8 + P.x * 0.15) * 0.05 + Math.sin(TIME * 1.1 + P.z * 0.2) * 0.035;
      P.y += (Y_W + sw + Math.min(0.06, P.vs * 0.008) - P.y) * Math.min(1, dt * 4);
    }
  } else if (P.mode === 'swim') {
    const [fh] = floorAt(P.x, P.z, P.y, 1.35);
    if (Y_W - fh < 0.65) {
      P.mode = 'ground';
      P.y = fh;
      sfx('step');
      rideBtn();
    } else {
      const tgt = SWIM_Y + (calm ? 0 : Math.sin(TIME * 2.4) * 0.05);
      P.y = P.y < tgt - 0.05 ? Math.min(tgt, P.y + dt * 3) : tgt;
      if (wantJump && P.y > SWIM_Y - 0.2) {
        P.vy = 6.8;
        P.mode = 'air';
        sfx('jump');
        S.stats.jumps++;
        questAdd('jump', 1);
      } else if (wantDive && Y_W - fh > 1.5 && (P.air == null || P.air >= 1.5)) {
        P.mode = 'dive';
        if (P.air == null) P.air = DIVE_T();
        P.diveT = P.air;
        sfx('bubble');
        S.stats.dives++;
        questAdd('dive', 1);
        splash(P.x, P.z, false);
        if (S.stats.dives >= 10) giveSticker('x-dive');
      } else if (wantDive && Y_W - fh > 1.5) {
        say('Catch your breath first! 🫧', 1600, true);
      }
      if (sp > 0.6) {
        P.bubT -= dt;
        if (P.bubT < 0) {
          P.bubT = 0.5;
          sfx('swim');
        }
      }
    }
  } else if (P.mode === 'dive') {
    const [fh] = floorAt(P.x, P.z, P.y, 0.2);
    P.air = Math.max(0, (P.air == null ? DIVE_T() : P.air) - dt);
    P.diveT = P.air;
    const tgt = Math.max(fh + 0.35, SWIM_Y - 3.1);
    P.y += (tgt - P.y) * Math.min(1, dt * 2.2);
    P.bubT -= dt;
    if (P.bubT < 0) {
      P.bubT = 0.35;
      particle(trailTex('t-bubble'), P.x + rand(-0.2, 0.2), P.y + 1.1, P.z + rand(-0.2, 0.2), {
        vy: 1.6,
        life: 1.4,
        s: 0.22,
        s1: 0.35,
        col: '#ffffff',
        uw: 1,
      });
    }
    if (P.diveT <= 0 || wantDive || Y_W - fh < 1.2 || wantJump) {
      if (P.diveT <= 0) {
        say('Out of air! Swim up and breathe 🫧', 2200, true);
      }
      P.mode = 'swim';
      sfx('bubble');
    }
  }
  /* air comes back by itself whenever you are not under water: full again in about 4 seconds */
  if (P.mode !== 'dive') {
    const mx = DIVE_T();
    if (P.air == null) P.air = mx;
    if (P.air < mx) {
      P.air = Math.min(mx, P.air + (dt * mx) / 4);
      if (P.air >= mx) sfx('pop');
    }
  }
  breathHud();
  /* the ride */
  const u = P.g.userData,
    g = P.g;
  if (P.veh) {
    const V = P.veh,
      vu = V.userData;
    V.rotation.order = 'YXZ';
    V.position.set(P.x, P.y, P.z);
    V.rotation.y = P.head;
    if (vu.kind === 'car') {
      vu.wheels.forEach(w => {
        w.rotation.x += (P.vs * dt) / 0.36;
      });
      /* brake lights brighten when slowing hard or on the handbrake, white lamps show in reverse, indicators blink when steering */
      if (vu.lights) {
        const L = vu.lights,
          sp0 = Math.abs(P.vs),
          dec = (P._lsp != null ? P._lsp - sp0 : 0) / Math.max(dt, 1e-3);
        P._lsp = sp0;
        const brk = INPUT.drift || (dec > 3.5 && sp0 > 0.5);
        L.TLM.emissiveIntensity += ((brk ? 2.4 : 0.5) - L.TLM.emissiveIntensity) * Math.min(1, dt * 14);
        L.RVM.emissiveIntensity = P.vs < -0.15 ? 1.6 : 0;
        /* a puff of exhaust when pulling away */ if (dec < -2.5 && sp0 < 7 && MODE().fx > 0.3) {
          P.exT = (P.exT || 0) - dt;
          if (P.exT <= 0) {
            P.exT = 0.07;
            const fx = Math.sin(P.face),
              fz = Math.cos(P.face);
            particle(trailTex('t-bubble'), P.x - fx * 2.15 + fz * 0.45, P.y + 0.4, P.z - fz * 2.15 - fx * 0.45, {
              vy: 0.6,
              g: -0.4,
              life: 0.7,
              s: 0.25,
              s1: 0.7,
              col: '#e4e6ea',
            });
          }
        }
        const st = P.steer || 0,
          bl = Math.sin(TIME * 9) > 0;
        L.INDM[0].emissiveIntensity = st < -0.35 && sp0 > 0.3 && bl ? 2 : 0.1;
        L.INDM[1].emissiveIntensity = st > 0.35 && sp0 > 0.3 && bl ? 2 : 0.1;
      }
      if (vu.pony) {
        const sp = Math.abs(P.vs),
          amp = Math.min(0.75, sp * 0.11),
          prev = P.gaitP || 0;
        P.gaitP = prev + sp * dt * 1.15;
        vu.legs.forEach(L => {
          const a = Math.sin(P.gaitP * TAU * 0.5 + L.ph);
          L.up.rotation.x = a * amp;
          L.lo.rotation.x = Math.max(0, -Math.cos(P.gaitP * TAU * 0.5 + L.ph)) * amp * 1.3;
        });
        vu.hd.rotation.x = Math.sin(P.gaitP * TAU) * 0.08 * Math.min(1, sp / 3);
        if (sp > 0.6 && Math.floor(P.gaitP * 2) !== Math.floor(prev * 2)) hoof();
      }
      vu.steer.forEach(w => {
        w.rotation.y = P.steer;
      });
      if (vu.swr) vu.swr.rotation.z = -P.steer * 2.4;
      if (P._py != null && Math.abs(P.vs) > 0.2) {
        const run = Math.abs(P.vs) * dt,
          ps = clamp(Math.atan2((P.y - P._py) * Math.sign(P.vs), Math.max(run, 0.01)), -0.4, 0.4);
        P.pitchS = (P.pitchS || 0) + (ps - (P.pitchS || 0)) * Math.min(1, dt * 6);
      } else if (Math.abs(P.vs) <= 0.2) P.pitchS = (P.pitchS || 0) * 0.9;
      const SU = P.susp || (P.susp = { r: 0, rv: 0, p: 0, pv: 0, h: 0, hv: 0 }),
        rT = clamp(-(P.vs * (P.yawR || 0)) * 0.011 - P.slip * 0.16, -0.13, 0.13),
        pT = clamp(-(P.along || 0) * 0.012, -0.07, 0.07),
        k = calm ? 30 : 70,
        c = calm ? 11 : 7.5;
      /* each upshift gives the body a small nod, like the clutch catching */ if (P.shiftKick) {
        SU.pv += 0.55;
        P.shiftKick = 0;
      }
      SU.rv += ((rT - SU.r) * k - SU.rv * c) * dt;
      SU.r += SU.rv * dt;
      SU.pv += ((pT - SU.p) * k - SU.pv * c) * dt;
      SU.p += SU.pv * dt;
      vu.b.rotation.z = SU.r;
      vu.b.rotation.x = SU.p - (P.pitchS || 0) * 0.15;
      V.rotation.x = -(P.pitchS || 0);
      if (P.drifting) {
        P.smT = (P.smT || 0) - dt;
        if (P.smT <= 0) {
          P.smT = 0.05 / Math.max(0.25, MODE().fx);
          const c = Math.cos(P.head),
            s = Math.sin(P.head);
          [-0.88, 0.88].forEach(lx => {
            const lz = -0.95;
            particle(trailTex('t-bubble'), P.x + lx * c + lz * s, P.y + 0.2, P.z - lx * s + lz * c, {
              vy: 0.6,
              vx: rand(-0.4, 0.4),
              vz: rand(-0.4, 0.4),
              life: 0.9,
              s: 0.45,
              s1: 1.4,
              col: '#eeeae4',
            });
          });
        }
      }
      if (P.boostT > 0 && Math.random() < 0.5 * MODE().fx)
        particle(trailTex('t-sparkle'), P.x - Math.sin(P.head) * 1.8, P.y + 0.5, P.z - Math.cos(P.head) * 1.8, {
          vy: 0.3,
          life: 0.4,
          s: 0.5,
          s1: 0.1,
          col: '#ffd15c',
          add: true,
        });
      vu.b.position.y = calm
        ? 0
        : Math.abs(Math.sin(TIME * 18)) * 0.008 * Math.min(1, P.vs / 4) +
          Math.abs(SU.r) * 0.12 +
          (vu.pony ? Math.abs(Math.sin((P.gaitP || 0) * TAU * 0.5)) * 0.07 * Math.min(1, Math.abs(P.vs) / 3) : 0);
      updBoatSnd(false, 0);
      updEngine(!vu.pony, Math.abs(P.vs), Math.abs(P.slip || 0), !!INPUT.drift && Math.abs(P.vs) > 1.5);
      if (P.vs > 3 && Math.random() < 0.25 * MODE().fx)
        particle(trailTex('t-sparkle'), P.x - Math.sin(P.head) * 1.7, P.y + 0.4, P.z - Math.cos(P.head) * 1.7, {
          vy: 0.4,
          life: 0.6,
          s: 0.35,
          s1: 0.7,
          col: '#e8e8e8',
        });
    } else {
      updEngine(false, 0);
      updBoatSnd(true, Math.abs(P.vs));
      if (P.drifting && Math.random() < 0.6 * MODE().fx) {
        const sd = Math.sign(P.slip) || 1,
          c = Math.cos(P.head),
          s = Math.sin(P.head);
        particle(trailTex('t-sparkle'), P.x + sd * 1.1 * c, Y_W + 0.15, P.z - sd * 1.1 * s, {
          vx: sd * c * 2.2,
          vz: -sd * s * 2.2,
          vy: 1.6,
          g: 7,
          life: 0.6,
          s: 0.35,
          s1: 0.15,
          col: '#ffffff',
        });
      }
      vu.b.rotation.y = -P.slip * 0.15;
      P.rowP += dt * (1.5 + P.vs * 0.5);
      const st = Math.sin(P.rowP * 2.4);
      vu.oars.forEach((o, i) => {
        o.rotation.y = (i ? -1 : 1) * st * 0.55;
        o.rotation.z = (i ? -1 : 1) * (Math.cos(P.rowP * 2.4) > 0 ? 0.18 : -0.05);
      });
      {
        const wr = calm ? 0 : Math.sin(TIME * 1.3 + P.x * 0.1) * 0.045,
          wp = calm ? 0 : Math.sin(TIME * 1.7 + P.z * 0.1) * 0.03,
          bowUp = -Math.min(0.09, P.vs * 0.012) - clamp((P.along || 0) * 0.02, -0.04, 0.05),
          lean = clamp(-P.vs * (P.yawR || 0) * 0.02, -0.1, 0.1);
        vu.b.rotation.z += (wr + lean - vu.b.rotation.z) * Math.min(1, dt * 3);
        vu.b.rotation.x += (wp + bowUp - vu.b.rotation.x) * Math.min(1, dt * 2.5);
      }
      if (vu.b.userData.sail) vu.b.userData.sail.rotation.y = -Math.PI / 2 + clamp(P.slip * 2 + (P.yawR || 0) * 0.15, -0.5, 0.5);
      if (P.vs > 0.3 && Math.cos(P.rowP * 2.4) > 0.97 && !P._rs) {
        P._rs = 1;
        oarSnd(P.vs / 6);
      } else if (Math.cos(P.rowP * 2.4) < 0.9) P._rs = 0;
      if (P.vs > 1 && Math.random() < 0.3 * MODE().fx)
        particle(
          trailTex('t-sparkle'),
          P.x - Math.sin(P.head) * 1.9 + rand(-0.4, 0.4),
          Y_W + 0.08,
          P.z - Math.cos(P.head) * 1.9 + rand(-0.4, 0.4),
          { vy: 0.2, life: 0.9, s: 0.4, s1: 0.8, col: '#ffffff' },
        );
    }
    P._ph = P.head;
    P._py = P.y;
    g.position.set(0, 0, 0);
    g.rotation.set(0, 0, 0);
  } else {
    updEngine(false, 0);
    updBoatSnd(false, 0);
    g.position.set(P.x, P.y, P.z);
    g.rotation.y += angDiff(P.face, g.rotation.y) * Math.min(1, dt * 12);
  }
  updSkid(P.drifting ? (P.vk === 'car' ? 0.07 : 0.03) : 0);
  speedo();
  /* body animation (the mascots' own walk cycle from LahLahLearn) */
  const walking = !inV && sp > 0.6 && P.mode === 'ground';
  P.phase += dt * sp * (wet ? 1.5 : 2.1);
  /* squash and stretch on a spring, so a landing wobbles back up instead of sliding; in the air the body stretches with speed and rounds out at the top */
  P.sqv = (P.sqv || 0) + ((1 - P.squash) * 190 - (P.sqv || 0) * 13) * dt;
  P.squash += P.sqv * dt;
  const sq = P.mode === 'air' && !inV ? 1 + Math.min(0.2, Math.abs(P.vy) * 0.014) * (P.vy > 0 ? 1 : 0.7) : P.squash;
  u.bod.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  const pitch = P.mode === 'dive' ? 1.15 : P.mode === 'swim' && sp > 0.6 ? 0.38 : 0;
  u.bod.rotation.x += (pitch - u.bod.rotation.x) * Math.min(1, dt * 6);
  u.bod.position.y = P.mode === 'dive' ? 0.4 : 0;
  u.bod.rotation.z = wet && !calm ? Math.sin(P.phase) * 0.1 : 0;
  u.wa += ((walking ? (calm ? 0.85 : 1) : wet && sp > 0.4 ? 0.7 : 0) - u.wa) * Math.min(1, dt * 12);
  const a = u.wa,
    Wt = TIME * (calm ? 10 : 12) * (wet ? 0.7 : 1);
  if (u.mBody && u.kind !== 'cloud') u.mBody.position.y = 0.8 + (walking && !calm ? Math.abs(Math.sin(Wt)) * 0.1 : 0);
  u.walk.forEach(w => {
    const ph = w.s > 0 ? 0 : Math.PI,
      s = Math.sin(Wt + ph),
      lift = Math.max(0, Math.cos(Wt + ph));
    if (w.k === 'arm') {
      w.m.position.z = w.z - s * 0.22 * a;
      w.m.position.y = w.y + lift * 0.08 * a + (inV ? 0.05 : 0);
    } else {
      w.m.position.z = w.z + s * 0.34 * a;
      w.m.position.y = w.y + lift * 0.24 * a;
      w.m.rotation.x = -s * 0.6 * a;
    }
  });
  u.ears.forEach((e, i) => {
    const tgt =
      P.mode === 'air' && !inV
        ? clamp(-0.12 - P.vy * 0.045, -0.8, 0.4)
        : walking
          ? Math.sin(Wt * 1.5 + i) * 0.12 - 0.08
          : P.mode === 'ground' && P.squash < 0.95
            ? 0.25
            : Math.sin(TIME * 2 + i) * 0.04;
    e.rotation.x += (tgt - e.rotation.x) * Math.min(1, dt * 14);
  });
  if (P.mode === 'air' && !inV)
    u.walk.forEach(w => {
      if (w.k !== 'arm') {
        w.m.position.y = w.y + (P.vy > 0 ? 0.16 : 0.05);
        w.m.rotation.x = P.vy > 0 ? -0.45 : 0.15;
      } else w.m.position.y = w.y + (P.vy > 0 ? 0.12 : 0.02);
    });
  if (u.fx) u.fx(TIME, sp > 0.6 || inV, calm);
  u.flo.visible = P.mode === 'swim' && gearOn('g-float');
  u.fins.forEach(m => (m.visible = wet && gearOn('g-flippers')));
  u.mask.visible = P.mode === 'dive' && gearOn('g-snorkel');
  if (P.celebrate > 0) {
    P.celebrate -= dt * 1.25;
    if (!inV) g.rotation.y = P.face + (1 - Math.max(0, P.celebrate)) * TAU;
    if (P.mode === 'ground' && P.celebrate > 0.5 && !inV) {
      P.vy = 7;
      P.mode = 'air';
    }
  }
  if (P.dance > 0) {
    P.dance -= dt;
    if (!inV) g.rotation.y = P.face + Math.sin(P.dance * 9) * 0.9;
    u.bod.rotation.z = Math.sin(P.dance * 14) * 0.25;
  }
  const idle =
    !inV && P.mode === 'ground' && sp < 0.2 && !P.walk && !CH && !P.frozen && P.dance <= 0 && P.celebrate <= 0 && MODE().k.motion > 0;
  P.idleT = idle ? (P.idleT || 0) + dt : 0;
  if (P.idleT > 4) {
    const q = (P.idleT - 4) % 10,
      look = q < 2.6 ? Math.sin((q / 2.6) * Math.PI) * 0.75 : q < 5.2 ? -Math.sin(((q - 2.6) / 2.6) * Math.PI) * 0.75 : 0;
    g.rotation.y = P.face + look;
    if (q > 6.6 && q < 7.8) {
      const s = Math.sin(((q - 6.6) / 1.2) * Math.PI);
      u.bod.scale.y *= 1 + s * 0.09;
      u.bod.rotation.x = -s * 0.12;
    }
    if (q > 8.4 && q < 9.4 && P.mode === 'ground' && MODE().k.motion > 1) {
      P.vy = 4.2;
      P.mode = 'air';
      P.squash = 1.15;
      P.idleT += 1;
    }
  }
  if (PL.hat && PL.hat.userData.anim) PL.hat.userData.anim(dt, sp > 0.6);
  if (walking) {
    P.stepAcc += sp * dt;
    if (P.stepAcc > 1.4) {
      P.stepAcc = 0;
      sfx('step');
    }
  }
  const tr = S.equip.trail;
  if (tr && tr !== 't-none' && sp > 0.8 && P.mode !== 'dive') {
    P.trailT -= dt;
    if (P.trailT <= 0) {
      P.trailT = (tr === 't-rainbow' ? 0.03 : 0.06) / Math.max(0.2, MODE().fx);
      const col =
        tr === 't-rainbow' ? hsl((TIME * 0.6) % 1, 0.8, 0.62) : tr === 't-sparkle' ? pick(['#fff3a0', '#ffffff', '#ffd6f0']) : '#ffffff';
      particle(
        trailTex(tr === 't-rainbow' ? 't-sparkle' : tr),
        P.x - P.vx * 0.05 + rand(-0.25, 0.25),
        Math.max(P.y, Y_W) + rand(0.15, 0.5),
        P.z - P.vz * 0.05 + rand(-0.25, 0.25),
        {
          vy: tr === 't-bubble' || tr === 't-note' ? 1.1 : 0.5,
          life: tr === 't-bubble' ? 1.4 : 0.9,
          s: tr === 't-rainbow' ? 0.55 : 0.42,
          s1: tr === 't-bubble' ? 0.6 : 0.1,
          col,
          add: tr === 't-sparkle' || tr === 't-rainbow',
        },
      );
    }
  }
  if (PL.pet) {
    const pe = PL.pet,
      an = TIME * 0.9,
      tx = P.x + Math.cos(an) * 1.35,
      tz = P.z + Math.sin(an) * 1.35,
      ty = Math.max(P.y, Y_W) + (inV ? 2.4 : 1.9) + Math.sin(TIME * 2.3) * 0.18;
    pe.position.x += (tx - pe.position.x) * Math.min(1, dt * 4);
    pe.position.y += (ty - pe.position.y) * Math.min(1, dt * 4);
    pe.position.z += (tz - pe.position.z) * Math.min(1, dt * 4);
    pe.rotation.y = -an;
    pe.userData.wings.forEach((w, i) => {
      w.rotation.z = (i ? 1 : -1) * (0.2 + Math.abs(Math.sin(TIME * (S.equip.pet === 'p-bee' ? 30 : 10))) * 0.9);
    });
    if (pe.userData.glow) pe.userData.glow.material.opacity = 0.45 + Math.sin(TIME * 3) * 0.2;
    if (S.equip.pet === 'p-star') pe.rotation.y = TIME * 2;
  }
  const hst = P.trailHist,
    last = hst[hst.length - 1];
  if (!last || Math.hypot(last[0] - P.x, last[1] - P.z) > 0.25) {
    hst.push([P.x, P.z]);
    if (hst.length > 200) hst.shift();
  }
  zoneVisit();
}
