import { MODE } from '../core/play-styles.js';
import { updFish } from '../animals/fish.js';
import { updAnimals } from '../animals/land.js';
import { updSea } from '../animals/open-sea.js';
import { CH } from '../challenges/pieces.js';
import { updChallenge } from '../challenges/play.js';
import { $ } from '../core/helpers.js';
import { held } from '../core/hold.js';
import { updPrints } from '../effects/footprints.js';
import { updConfetti, updParticles } from '../effects/particles.js';
import { toScreen, updateCamera } from '../player/camera.js';
import { roamClamp } from '../player/gears.js';
import { updatePlayer } from '../player/movement.js';
import { PL } from '../player/player.js';
import { updFinds } from '../quests/finds.js';
import { updSky } from '../scene/day-night.js';
import { updGrass } from '../scene/grass.js';
import { FX, GFX } from '../scene/magic.js';
import { fadeOccluders } from '../scene/stops.js';
import { useFallbackMaterials } from '../scene/water.js';
import { SHADER_FAIL, UT, W, scene } from './core.js';
import { postRender } from './post.js';
import { BUB } from '../ui/messages.js';
import { drawMini, mmT, set_mmT, updCrumbs } from '../ui/minimap.js';
import { updStops } from '../ui/stop-card.js';
import { ZONES } from '../world/zones.js';

function updZoneGroups(dt) {
  if (!W.zg || (W.zgT -= dt) > 0) return;
  W.zgT = 0.4;
  const lim = GFX() === 'low' ? 110 : GFX() === 'med' ? 135 : 165;
  W.zg.forEach((g, k) => {
    const Z = ZONES[k];
    g.visible = Math.hypot(PL.x - Z.c[0], PL.z - Z.c[1]) - Z.r < lim;
  });
}

/* ================= main loop ================= */
export let TIME = 0;

export let clock = null;

/* behind the opening film the world is drawn a few times, so that everything is ready, and then it waits:
   the film needs the graphics chip for itself */
let drawn = 0;
const filming = () => drawn > 5 && !!document.querySelector('#intro:not(.out)');

/* The first picture of a world is slow: the graphics chip gets to know every shape, colour and shadow. So the parts are
   drawn one after the other, with a moment for the film between them. */
export async function firstLook() {
  updateCamera(0);
  const lit = o => {
      let yes = false;
      o.traverse(x => (yes = yes || !!x.isLight));
      return yes;
    },
    parts = scene.children.filter(o => o.visible && !lit(o));
  for (const o of parts) o.visible = false;
  try {
    for (let i = 0, many = 2; i < parts.length;) {
      const some = parts.slice(i, (i += many)),
        from = performance.now();
      for (const o of some) o.visible = true;
      postRender();
      for (const o of some) o.visible = false;
      many = performance.now() - from > 60 ? 1 : Math.min(40, many * 2);
      await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
    }
  } finally {
    for (const o of parts) o.visible = true;
  }
}

export function loop() {
  requestAnimationFrame(loop);
  if (document.hidden || held) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  if (filming()) return;
  drawn++;
  TIME += dt;
  UT.value = TIME;
  if (CH && CH.runner) updChallenge(dt);
  else {
    updatePlayer(dt);
    roamClamp();
    fadeOccluders(dt);
    updChallenge(dt);
  }
  updZoneGroups(dt);
  updFinds(dt);
  updPrints(dt);
  updAnimals(dt);
  updFish(dt);
  if (W.sea) updSea(dt);
  if (FX.grass) updGrass(dt);
  updStops(dt);
  updCrumbs();
  updateCamera(dt);
  updSky(dt);
  W.anims.forEach(f => f(dt, TIME));
  Object.values(W.decor).forEach(m => m.userData.anim && m.userData.anim(dt, TIME));
  updParticles(dt);
  updConfetti(dt);
  if (set_mmT(mmT + dt) > 0.08) {
    set_mmT(0);
    if (MODE().k.hud === 2 && !$('#mini').hidden) drawMini();
  }
  const b = $('#bub');
  if (!b.hidden) {
    if (performance.now() > BUB.until) b.hidden = true;
    else {
      const [sx, sy, ok] = toScreen(PL.x, PL.y + 2.3, PL.z);
      b.style.left = sx + 'px';
      b.style.top = sy + 'px';
      b.style.visibility = ok ? 'visible' : 'hidden';
    }
  }
  postRender();
  if (SHADER_FAIL && !W._fb) useFallbackMaterials();
}

export function setClock(value) {
  return (clock = value);
}
