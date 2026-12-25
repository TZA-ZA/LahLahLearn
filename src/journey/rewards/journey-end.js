import { ICON, pic } from '../art/icons.js';
import { $, TAU, esc, pick, rand } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { S, emit, nextStop, save } from '../core/save.js';
import { confetti, fireworks, particle, trailTex } from '../effects/particles.js';
import { film } from '../intro/welcome';
import { camCut, camRelease } from '../player/camera.js';
import { CAM, PL, stopWalking, teleport, walkToStop } from '../player/player.js';
import { lockLook } from '../quests/finds.js';
import { giveItem, revealCoins, revealItem } from './items.js';
import { giveSticker } from './levels.js';
import { refreshCoins } from '../scene/collectibles.js';
import { MAGIC, applyMagic } from '../scene/magic.js';
import { startTrans, transDur } from '../scene/path.js';
import { drawStopSign } from '../scene/stops.js';
import { sfx, speak } from '../sound/audio.js';
import { T } from '../three/core.js';
import { banner, enqueue, flash, hideOv, setAfterQueue, showOv, toast } from '../ui/messages.js';
import { N_STOPS } from '../world/stops-plan.js';
import { CASTLE_POS, ROCKET_POS, START, TRANS, ZONES } from '../world/zones.js';
import { liftOff } from '../far/landmarks';

export function buildTransScene(k, done) {
  const b = TRANS[k],
    swim = b.type === 'swim',
    nz = ZONES[k + 1],
    px = -b.uz,
    pz = b.ux,
    L = Math.hypot(b.B[0] - b.A[0], b.B[1] - b.A[1]),
    mx = b.A[0] + b.ux * L * 0.42,
    mz = b.A[1] + b.uz * L * 0.42;
  S.bridges = Math.max(S.bridges, k + 1);
  S.maxZone = Math.max(S.maxZone, k + 1);
  save();
  lockLook();
  stopWalking();
  PL.frozen = true;
  const dur = transDur(k);
  camCut(
    new T.Vector3(mx + px * (L * 0.42 + 10) - b.ux * 6, 8 + L * 0.12, mz + pz * (L * 0.42 + 10) - b.uz * 6),
    new T.Vector3(mx, 0, mz),
    2.2,
  );
  setTimeout(() => {
    startTrans(k);
  }, 700);
  if (MODE().pops > 0)
    banner(swim ? 'A swim lane!' : 'Bridge time!', swim ? nz.name + ' is open' : 'The beavers are building a bridge', 2600);
  speak(swim ? 'Look! A swim lane to ' + nz.name + '!' : 'Look! The beavers are building a bridge to ' + nz.name + '!');
  setTimeout(
    () => {
      sfx('fanfare');
      confetti(b.B[0], 2, b.B[1], 50);
      if (MODE().pops > 0 && !swim) banner(nz.name + ' is open!', '', 2000);
    },
    700 + dur * 1000 - 500,
  );
  setTimeout(
    () => {
      camRelease();
      PL.frozen = false;
      refreshCoins();
      drawStopSign(nextStop());
      done();
    },
    700 + dur * 1000 + 600,
  );
}

export function magicUp(lv, done) {
  S.magic = Math.max(S.magic, lv);
  save();
  applyMagic();
  const M = MAGIC[lv];
  emit('magic', { level: lv });
  if (MODE().pops < 2) {
    sfx('chime');
    if (MODE().pops > 0) toast('World Magic ' + lv + ': ' + M[0]);
    done();
    return;
  }
  PL.frozen = true;
  const a = CAM.yaw;
  camCut(new T.Vector3(PL.x + Math.sin(a) * 16, 9, PL.z + Math.cos(a) * 16), new T.Vector3(PL.x, 2, PL.z), 1.6);
  sfx('magic');
  const t = trailTex('t-sparkle');
  for (let i = 0; i < 60; i++) {
    const an = rand(0, TAU),
      s = rand(2, 9);
    particle(t, PL.x, PL.y + 1, PL.z, {
      vx: Math.cos(an) * s,
      vz: Math.sin(an) * s,
      vy: rand(2, 8),
      g: 3,
      life: 1.6,
      s: 0.7,
      s1: 0.2,
      col: pick(['#ffe27a', '#ff9fd8', '#9fe8ff', '#c9a7ff']),
      add: true,
    });
  }
  enqueue(d2 => {
    showOv(
      `<div class="card reward magic"><small class="kick">${ICON('sparkle', 18)} World Magic ${lv} / ${MAGIC.length - 1}</small><div class="burst">${pic(M[1], 72)}</div><h2>${esc(M[0])}</h2><div class="mbar">${MAGIC.slice(
        1,
      )
        .map((_, k) => `<i class="${k < lv ? 'on' : ''}"></i>`)
        .join(
          '',
        )}</div><p class="mut w2only">${esc(M[2])} have come to the islands. Keep going to make the world even more amazing!</p><div class="rowc"><button class="btn go" data-focus id="mgOk">Wow!</button></div></div>`,
    );
    speak(M[0]);
    $('#mgOk').onclick = () => {
      hideOv();
      d2();
    };
  });
  setTimeout(() => {
    camRelease();
    PL.frozen = false;
    done();
  }, 1800);
}

/* the castle is the end of chapter 1: fireworks, the trophy, and then the way over the rainbow */
export function castleReached(done) {
  PL.frozen = true;
  const [cx, cz] = CASTLE_POS;
  camCut(new T.Vector3(cx + 6, 10, cz + 26), new T.Vector3(cx, 5, cz), 2);
  fireworks(cx, cz);
  sfx('fanfare');
  if (MODE().pops > 0) banner('Chapter 1 complete!', 'You reached the Rainbow Castle', 3200);
  speak('You did it! You reached the Rainbow Castle!');
  giveSticker('x-journey');
  setTimeout(() => fireworks(cx, cz), 2600);
  setTimeout(() => {
    camRelease();
    PL.frozen = false;
    if (giveItem('d-trophy')) revealItem('d-trophy', 'You won the Star Trophy!');
    revealCoins(S.round > 1 ? 60 : 120, 'Chapter 1 complete!', 'Four more islands wait beyond the rainbow.');
    emit('chapter-complete', { chapter: 1, round: S.round });
    save();
    done();
  }, 5200);
}

export function journeyComplete(done) {
  PL.frozen = true;
  const [cx, cz] = ROCKET_POS;
  camCut(new T.Vector3(cx + 9, 9, cz + 24), new T.Vector3(cx, 8, cz), 2);
  fireworks(cx, cz);
  setTimeout(liftOff, 700);
  sfx('fanfare');
  banner('Journey ' + S.round + ' complete!', 'You reached Moon Harbour', 3200);
  speak('You did it! You finished the whole journey!');
  giveSticker('x-moon');
  setTimeout(() => fireworks(cx, cz), 2600);
  setTimeout(() => {
    camRelease();
    PL.frozen = false;
    S.journeys++;
    const won = giveItem('t-comet');
    emit('journey-complete', { round: S.round });
    S.round++;
    S.done = {};
    S.chap = 0;
    save();
    for (let i = 0; i < N_STOPS; i++) drawStopSign(i);
    enqueue(d => {
      showOv(
        `<div class="card reward wel" role="dialog" aria-modal="true">${film('win')}<h2>You did it!</h2><p>Sixty games and twelve islands. What a journey!</p><div class="rowc"><button class="btn go" data-focus id="jeOk">Hooray!</button></div></div>`,
      );
      speak('You did it! Sixty games and twelve islands. What a journey!');
      $('#jeOk').onclick = () => {
        hideOv();
        d();
      };
    });
    if (won) revealItem('t-comet', 'You won the comet trail!');
    revealCoins(S.round > 2 ? 80 : 150, 'Journey bonus!', 'Journey ' + S.round + ' starts now. The games get a little trickier!');
    revealCoins(5, 'Journey bonus!', 'Gems for something special!', true);
    setAfterQueue(() => {
      flash();
      teleport(START[0] + 1, START[1] - 2, Math.PI);
      banner('Journey ' + S.round, 'Back to stop 1!');
      setTimeout(() => walkToStop(0), 800);
    });
    done();
  }, 5200);
}
