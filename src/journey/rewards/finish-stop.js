import { ART, ICON, pic } from '../art/icons.js';
import { playStop } from '../challenges/how-to.js';
import { $, $$, esc } from '../core/helpers.js';
import { MODE, stopName } from '../core/play-styles.js';
import { S, emit, nextStop, save, stopOpen } from '../core/save.js';
import { confetti } from '../effects/particles.js';
import { dayKey } from '../player/gears.js';
import { PL, hop, walkToStop } from '../player/player.js';
import { questAdd } from '../quests/daily.js';
import { islandSummary } from '../quiz/quiz.js';
import { giveItem, revealCoins, revealItem } from './items.js';
import { buildTransScene, castleReached, journeyComplete, magicUp } from './journey-end.js';
import { checkBuddies, giveSticker } from './levels.js';
import { drawStopSign } from '../scene/stops.js';
import { ZONE_PRIZE } from '../shop/items.js';
import { sfx, speak } from '../sound/audio.js';
import { addCoins, addGems, addXP } from '../ui/hud.js';
import { enqueue, hideOv, setAfterQueue, showOv, toast } from '../ui/messages.js';
import { jcard } from '../ui/stop-card.js';
import { wiggleBreak } from '../ui/wiggle-break.js';
import { N_STOPS, STOPS } from '../world/stops-plan.js';
import { CASTLE, NZ, ZONES } from '../world/zones.js';

/* ================= finishing a stop ================= */
export function finishStop(i, stars) {
  const st = STOPS[i],
    first = !(i in S.done),
    prev = S.done[i] || 0;
  let coins,
    xp,
    gain = 0,
    gems = 0;
  if (first) {
    coins = 10 + stars * 6;
    xp = stars * 12;
    S.done[i] = stars;
    gain = stars;
    if (stars === 3) gems = 1;
  } else {
    gain = Math.max(0, stars - prev);
    coins = 3 + stars * 2 + gain * 4;
    xp = stars * 4;
    if (stars > prev) S.done[i] = stars;
  }
  S.starTotal += gain;
  S.stats.stops++;
  questAdd('stops', 1);
  if (stars === 3) {
    S.stats.three++;
    questAdd('three', 1);
    giveSticker('x-three');
    if (S.stats.three >= 10) giveSticker('x-ten');
  }
  if (S.roamDay !== dayKey()) {
    S.roamDay = dayKey();
    setTimeout(() => {
      toast('🗺️ You can explore anywhere today!', 3800);
    }, 1600);
  }
  save();
  drawStopSign(i);
  if (first && i + 1 < N_STOPS) drawStopSign(i + 1);
  emit('stop-complete', { index: i, number: i + 1, game: st.t, name: st.n, stars, first, round: S.round });
  const zoneDone = first && st.last && STOPS.filter(s => s.zone === st.zone).every(s => s.idx in S.done),
    finale = zoneDone && st.zone === NZ - 1;
  enqueue(done => {
    const msg = stars === 3 ? 'Amazing!' : stars === 2 ? 'Great job!' : 'Well done!';
    showOv(`<div class="card reward" role="dialog" aria-modal="true"><i class="tape"></i>${ART(S.equip.buddy, 84, 102, 'cheer sm')}<h2>${msg}</h2><p class="mut w1up" style="margin:0;font-weight:600">${pic(st.i, 22)} ${esc(stopName(st))}</p>
   <div class="stars3">${[0, 1, 2].map(() => `<span>${ICON('star', 64)}</span>`).join('')}</div>
   <div class="gain"><span>${ICON('coin', 24)}+${coins}</span><span>+${xp} XP</span>${gain ? `<span>${ICON('star', 24)}+${gain}</span>` : ''}${gems ? `<span>${ICON('gem', 24)}+1</span>` : ''}</div>
   ${stars < 3 ? `<p class="mut w2only" style="font-size:.98rem">Play again to get all 3 stars!</p>` : ''}
   <div class="rowc"><button class="btn go pulse" data-focus id="rsNext">${finale ? 'Hooray!' : zoneDone ? 'Open the treasure!' : 'Next stop ' + ICON('arrow', 24)}</button><button class="btn" id="rsAgain" aria-label="Play again">${ICON('redo', 22)}<span class="lb">Play again</span></button></div></div>`);
    $$('#ov .stars3 span').forEach((s, k) => {
      if (k < stars)
        setTimeout(
          () => {
            s.classList.add('on');
            sfx('star', k + 1);
          },
          250 + k * 320,
        );
    });
    speak(msg + ' You got ' + stars + (stars === 1 ? ' star' : ' stars') + '!');
    addCoins(coins);
    addXP(xp);
    if (gems) addGems(gems);
    hop();
    confetti(PL.x, PL.y + 1.5, PL.z, 30);
    $('#rsNext').onclick = () => {
      hideOv();
      if (!zoneDone)
        setAfterQueue(() => {
          const n = nextStop();
          if (n !== i && stopOpen(n)) walkToStop(n);
        });
      done();
    };
    $('#rsAgain').onclick = () => {
      hideOv();
      setAfterQueue(() => playStop(i));
      done();
    };
  });
  if (zoneDone) enqueue(d => islandSummary(st.zone, d));
  if (zoneDone && st.zone === CASTLE) enqueue(d => castleReached(d));
  if (zoneDone) {
    const prize = ZONE_PRIZE[st.zone],
      pop = MODE().pops > 0;
    if (prize && !S.owned[prize]) {
      giveItem(prize);
      if (pop) revealItem(prize, ZONES[st.zone].name + ' treasure!');
    } else if (pop) revealCoins(50, ZONES[st.zone].name + ' treasure!');
    else addCoins(50);
    if (st.zone < NZ - 1 && S.bridges <= st.zone) enqueue(done => buildTransScene(st.zone, done));
    if (S.magic < st.zone + 1) enqueue(done => magicUp(st.zone + 1, done));
    if (!finale)
      setAfterQueue(() => {
        const n = nextStop();
        if (stopOpen(n)) walkToStop(n);
      });
  }
  if (finale) enqueue(done => journeyComplete(done));
  S.focusN = (S.focusN || 0) + 1;
  if (MODE().breaks && S.focusN % 3 === 0 && !finale) enqueue(done => wiggleBreak(done));
  checkBuddies();
  jcard(true);
}
