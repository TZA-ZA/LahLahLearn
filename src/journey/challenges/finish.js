import { CH, set_CH } from './pieces.js';
import { $ } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { confetti, fireworks } from '../effects/particles.js';
import { CAM, PL, hop } from '../player/player.js';
import { finishStop } from '../rewards/finish-stop.js';
import { sfx } from '../sound/audio.js';
import { W, scene } from '../three/core.js';
import { toast } from '../ui/messages.js';
import { jcard } from '../ui/stop-card.js';
import { CASTLE_POS } from '../world/zones.js';

function cleanChallenge() {
  const c = CH;
  if (!c) return;
  c.objs.forEach(o => scene.remove(o));
  if (c.clean) c.clean();
  W.arena.visible = false;
  CAM.runner = null;
  set_CH(null);
  $('#chud').hidden = true;
  document.body.classList.remove('playing');
  $('#mini').style.visibility = '';
  if (PL.mode === 'ground') PL.mode = 'air';
}

export function endChallenge(stars) {
  const c = CH;
  if (!c || c.ended) return;
  c.ended = true;
  sfx('fanfare');
  confetti(PL.x, PL.y + 1.5, PL.z, 50);
  if (c.st.t === 'party' && !MODE().gentle) fireworks(CASTLE_POS[0], CASTLE_POS[1]);
  hop();
  const i = c.st.idx;
  setTimeout(() => {
    cleanChallenge();
    finishStop(i, stars);
  }, 900);
}

export function quitChallenge() {
  if (!CH) return;
  cleanChallenge();
  toast('You can play it again any time.');
  jcard(true);
}
