import { TAU, clamp, pick, rand } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { S, earnedMax, save } from '../core/save.js';
import { confetti, particle, trailTex } from '../effects/particles.js';
import { toScreen } from '../player/camera.js';
import { floatScreen } from '../player/input.js';
import { PL, floorAt } from '../player/player.js';
import { questAdd } from './daily.js';
import { peepT, setPeepT } from './hello-animals.js';
import { updTreasure } from './treasure.js';
import { giveItem, randomItem, revealCoins, revealItem } from '../rewards/items.js';
import { giveSticker } from '../rewards/levels.js';
import { refreshCoins } from '../scene/collectibles.js';
import { sfx, speak } from '../sound/audio.js';
import { W } from '../three/core.js';
import { TIME } from '../three/loop.js';
import { addCoins, addGems, addXP, hud } from '../ui/hud.js';
import { banner, modalOpen, say, toast } from '../ui/messages.js';
import { Y_W, ZONES, terrainH } from '../world/zones.js';

/* islands ahead on the journey: just for looking. Their chests stay shut, babies stay hidden, coins appear when the journey arrives */
export function lockLook() {
  const em = earnedMax();
  W.parents.forEach(p => {
    p.bub.visible = p.zi <= em && W.babies.some(b => b.zi === p.zi && b.st !== 'home');
  });
}

export function updFinds(dt) {
  const P = PL,
    em = earnedMax();
  if (em !== W.em) {
    W.em = em;
    refreshCoins();
    lockLook();
  }
  const gl = [];
  W.coins.forEach(c => {
    if (c.got || !c.m.visible) return;
    c.m.rotation.y += dt * 2.6;
    c.m.position.y = c.y + Math.sin(TIME * 2 + c.i) * 0.12;
    if (Math.abs(c.x - P.x) < 22 && Math.abs(c.z - P.z) < 22) gl.push(c);
    if (
      Math.abs(c.x - P.x) < 1.1 &&
      Math.abs(c.z - P.z) < 1.1 &&
      Math.hypot(c.x - P.x, c.z - P.z) < 1.1 &&
      Math.abs(c.y - (P.y + 0.8)) < 1.3
    ) {
      c.got = true;
      c.m.visible = false;
      S.daily.coins[c.i] = 1;
      sfx('coin');
      addXP(1);
      questAdd('coins', 1);
      const [sx, sy] = toScreen(c.x, c.y + 0.5, c.z);
      addCoins(1, sx, sy);
    }
  });
  W.glT = (W.glT || 0) - dt;
  if (W.glT <= 0 && gl.length && MODE().k.motion > 0) {
    W.glT = 0.28 / MODE().fx;
    const c = pick(gl);
    particle(trailTex('t-sparkle'), c.x + rand(-0.2, 0.2), c.m.position.y + 0.25, c.z + rand(-0.2, 0.2), {
      vy: 0.2,
      life: 0.45,
      s: 0.05,
      s1: 0.55,
      col: '#fff6c8',
      add: true,
    });
  }
  /* lost babies follow you home to their parent */
  let fol = W.babies.filter(c => c.st === 'follow');
  setPeepT(peepT - dt);
  W.babies.forEach(ch => {
    const m = ch.m;
    m.visible = ch.st === 'follow' || (Math.abs(ch.x - P.x) < 150 && Math.abs(ch.z - P.z) < 150 && (ch.st !== 'hide' || ch.zi <= em));
    if (ch.st === 'hide' && ch.zi <= em) {
      m.position.y = ch.y + (ch.water ? Math.sin(TIME * 1.6 + ch.ph) * 0.05 : Math.abs(Math.sin(TIME * 3 + ch.ph)) * 0.12);
      m.rotation.y = Math.sin(TIME * 0.7 + ch.ph) * 1.2;
      const d = Math.hypot(ch.x - P.x, ch.z - P.z);
      if (d < 10 && peepT <= 0) {
        setPeepT(2.2);
        sfx('peep', clamp(1.2 - d / 10, 0.15, 1));
      }
      if (d < 1.5 && Math.abs(ch.y - P.y) < 1.5) {
        ch.st = 'follow';
        sfx('peep', 1.2);
        fol = W.babies.filter(c => c.st === 'follow');
        questAdd('baby', 1);
        const par = ZONES[ch.zi];
        say('A lost baby! Take it to its mummy in ' + par.name + ' 💞', 3600, 'A lost baby! Take it home to its mummy!');
        floatScreen('Found!', ch.x, ch.y + 1.4, ch.z, '#fff');
      }
    } else if (ch.st === 'follow') {
      const k = fol.indexOf(ch),
        h = P.trailHist,
        tgt = h[Math.max(0, h.length - 1 - (k + 1) * 5)] || [P.x, P.z],
        dx = tgt[0] - ch.x,
        dz = tgt[1] - ch.z,
        d = Math.hypot(dx, dz);
      if (d > 0.2) {
        const sp = Math.min(d * 4, 9) * dt;
        ch.x += (dx / d) * sp;
        ch.z += (dz / d) * sp;
        m.rotation.y = Math.atan2(dx, dz);
      }
      if (d > 25) {
        ch.x = P.x;
        ch.z = P.z;
      }
      const th = terrainH(ch.x, ch.z),
        fy = th < Y_W - 0.3 ? Y_W - 0.3 : Math.max(th, floorAt(ch.x, ch.z, ch.y + 0.2, 0.6)[0]);
      ch.y += (fy - ch.y) * Math.min(1, dt * 6);
      m.position.set(ch.x, ch.y + (th < Y_W - 0.3 ? 0 : Math.abs(Math.sin(TIME * 10 + k)) * 0.18 * (d > 0.3 ? 1 : 0.3)), ch.z);
      const par = W.parents[ch.zi];
      if (Math.hypot(P.x - par.x, P.z - par.z) < 4.5) {
        ch.st = 'going';
        const a = ch.i * 1.7;
        ch.tx = par.x + Math.cos(a) * 1.7;
        ch.tz = par.z + Math.sin(a) * 1.7;
      }
    } else if (ch.st === 'going') {
      const dx = ch.tx - ch.x,
        dz = ch.tz - ch.z,
        d = Math.hypot(dx, dz);
      if (d > 0.15) {
        const sp = Math.min(5, d * 3) * dt;
        ch.x += (dx / d) * sp;
        ch.z += (dz / d) * sp;
        m.rotation.y = Math.atan2(dx, dz);
      }
      ch.y += (0 - ch.y) * Math.min(1, dt * 4);
      m.position.set(ch.x, ch.y + Math.abs(Math.sin(TIME * 10)) * 0.18, ch.z);
      if (d <= 0.15) {
        ch.st = 'home';
        if (!S.babies.includes(ch.i)) {
          S.babies.push(ch.i);
          save();
          sfx('star', 3);
          addCoins(10);
          addXP(15);
          confetti(ch.x, 1, ch.z, 24);
          hud();
          const zd = W.babies.filter(b => b.zi === ch.zi),
            left = zd.filter(b => b.st !== 'home').length;
          W.parents[ch.zi].bub.visible = left > 0;
          if (!left) {
            giveSticker('b-' + ZONES[ch.zi].id);
            addGems(2);
            banner('Family together!', ZONES[ch.zi].name + ' · +2 💎');
          } else say('Home safe! ' + left + ' more baby' + (left > 1 ? 's' : '') + ' to find here 💞', 3000, 'Home safe!');
          if (S.babies.length === W.babies.length) {
            banner('Every baby is home!', '+100 coins · +5 💎');
            addCoins(100);
            addGems(5);
            speak('You found every baby! Thank you!');
          }
        }
      }
    } else if (ch.st === 'home') {
      const par = W.parents[ch.zi];
      ch.wait -= dt;
      if (ch.wait <= 0) {
        ch.wait = rand(1.5, 4);
        const a = rand(0, TAU),
          r = rand(1.2, 2.2);
        ch.tx = par.x + Math.cos(a) * r;
        ch.tz = par.z + Math.sin(a) * r;
      }
      const dx = ch.tx - ch.x,
        dz = ch.tz - ch.z,
        d = Math.hypot(dx, dz);
      if (d > 0.1) {
        ch.x += (dx / d) * Math.min(d, 1.2 * dt);
        ch.z += (dz / d) * Math.min(d, 1.2 * dt);
        m.rotation.y = Math.atan2(dx, dz);
      }
      m.position.set(ch.x, Math.abs(Math.sin(TIME * 7 + ch.ph)) * 0.08 * (d > 0.1 ? 1 : 0), ch.z);
    }
  });
  W.parents.forEach(p => {
    if (p.bub.visible) {
      p.bub.position.y = 3.2 + Math.sin(TIME * 2) * 0.15;
    }
    p.m.rotation.y = Math.atan2(P.x - p.x, P.z - p.z) * 0.3;
  });
  /* chests (on the ground, on high ledges and under the sea) */
  W.chests.forEach(c => {
    if (c.anim >= 0) {
      c.anim = Math.min(1, c.anim + dt * 2);
      c.m.userData.lid.rotation.x = -1.9 * (1 - Math.pow(1 - c.anim, 3));
      if (c.anim >= 1) c.anim = -1;
    }
    if (c.open) {
      c.sp.material.opacity = Math.max(0, c.sp.material.opacity - dt);
      return;
    }
    const can = c.zi <= em;
    c.sp.material.opacity = can ? 0.5 + Math.sin(TIME * 3 + c.i) * 0.25 : 0;
    if (Math.hypot(c.x - P.x, c.z - P.z) < 1.9 && Math.abs(P.y - c.y) < (c.uw ? 2.2 : 1.2) && !modalOpen()) {
      if (!can) {
        if (!c.told) {
          c.told = 1;
          toast('This chest opens later on your journey.');
          sfx('tick');
        }
        return;
      }
      c.open = true;
      c.anim = 0;
      S.chests.push(c.i);
      save();
      confetti(c.x, c.y + 1.2, c.z, 40);
      sfx('chest');
      addXP(20);
      if (S.chests.length >= 6) giveSticker('x-chest');
      if (c.uw) giveSticker('f-ship');
      const it = randomItem(c.uw ? 400 : c.y > 0 ? 300 : 200);
      if (it) {
        giveItem(it.id);
        revealItem(it.id, c.uw ? 'Sunken treasure!' : 'Treasure chest!');
      } else revealCoins(c.uw ? 80 : 40, 'Treasure chest!');
      if (c.uw || c.y > 0) addGems(c.uw ? 2 : 1);
    }
  });
  updTreasure(P, em);
  W.pearls.forEach(p => {
    if (p.got) return;
    p.top.rotation.x = -0.5 - Math.abs(Math.sin(TIME * 0.8 + p.i)) * 0.4;
    if (p.zi > em) {
      p.gs.material.opacity = 0;
      p.pr.visible = false;
      return;
    }
    p.pr.visible = true;
    p.gs.material.opacity = 0.45 + Math.sin(TIME * 2 + p.i) * 0.2;
    if (P.mode === 'dive' && Math.hypot(p.x - P.x, p.z - P.z) < 1.4 && Math.abs(P.y - p.y) < 1.8) {
      p.got = true;
      p.pr.visible = false;
      p.gs.material.opacity = 0;
      S.pearls.push(p.i);
      save();
      giveSticker('f-pearl');
      addGems(1);
      addCoins(5);
      floatScreen('+1 💎 Pearl!', p.x, p.y + 1.2, p.z, '#bff0ff');
    }
  });
  const gf = W.gift;
  if (gf && gf.visible) {
    gf.position.y = Math.abs(Math.sin(TIME * 2)) * 0.2;
    gf.rotation.y += dt * 0.8;
    if (Math.hypot(gf.position.x - P.x, gf.position.z - P.z) < 1.5 && !modalOpen()) {
      gf.visible = false;
      S.daily.gift = 1;
      save();
      confetti(gf.position.x, 1, gf.position.z, 40);
      addXP(10);
      const it = Math.random() < 0.35 ? randomItem(150) : null;
      revealCoins(25, 'Garden gift!', 'Come back tomorrow for another gift.');
      if (it) {
        giveItem(it.id);
        revealItem(it.id, 'And a surprise!');
      }
    }
  }
  W.plats.forEach(p => {
    if (p.cap && p.bounce > 0) {
      p.bounce = Math.max(0, p.bounce - dt * 3);
      const sy = p.capY || 0.6;
      p.cap.scale.set(1 + p.bounce * 0.25, sy * (1 - p.bounce * 0.35), 1 + p.bounce * 0.25);
    }
  });
}
