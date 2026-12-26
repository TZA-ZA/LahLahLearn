/* What happens once the film is over and the world is there. */
import { ICON } from '../art/icons.js';
import { esc } from '../core/helpers.js';
import { S, nextStop, playChapter, save } from '../core/save.js';
import { MODE } from '../core/play-styles.js';
import { walkToStop } from '../player/player.js';
import { calendar } from '../rewards/calendar.js';
import { drawStopSign } from '../scene/stops.js';
import { speak } from '../sound/audio.js';
import { enqueue, hideOv, qBusy, runQueue, say, setAfterQueue, showOv } from '../ui/messages.js';
import { pickMode } from '../ui/settings.js';
import { goToStop } from '../ui/stop-card.js';
import { STOPS } from '../world/stops-plan.js';
import { CASTLE, ZONES } from '../world/zones.js';
import { INTRO_DONE } from './film.js';

/* children who had already reached the castle hear about the second chapter once */
function newIslands(done: () => void): void {
  delete S.newIsles;
  save();
  const box: HTMLElement = showOv(
    `<div class="card reward" role="dialog" aria-modal="true" aria-label="Four new islands!"><h2>Four new islands!</h2><div class="nisl">${ZONES.slice(
      CASTLE + 1,
    )
      .map(z => `<span style="--g:${z.ground};--e:${z.edge}"><i>${z.icon}</i><b>${esc(z.name)}</b></span>`)
      .join(
        '',
      )}</div><p>A bridge now leads from the castle to the islands beyond the rainbow.</p><div class="rowc"><button class="btn go" data-focus id="niGo">${ICON('play', 26)}<span>Go there</span></button><button class="btn" id="niNo">Later</button></div></div>`,
  );
  speak('Four new islands! A bridge now leads from the castle to the islands beyond the rainbow.');
  box.querySelector<HTMLElement>('#niGo')!.onclick = () => {
    hideOv();
    playChapter(1);
    STOPS.forEach((_: unknown, i: number) => drawStopSign(i));
    setAfterQueue(() => goToStop(nextStop()));
    done();
  };
  box.querySelector<HTMLElement>('#niNo')!.onclick = () => {
    hideOv();
    done();
  };
}

/** Once the world is there and the film is closed. */
export function welcome(): void {
  const go = (): void => {
    const first = !S.welcomed;
    if (!S.settings.picked) enqueue((d: () => void) => pickMode(d));
    if (first) {
      S.welcomed = 1;
      save();
      setAfterQueue(() => walkToStop(nextStop()));
    } else if (S.newIsles) enqueue(newIslands);
    calendar(first);
    if (first && !qBusy) runQueue();
    if (!first && MODE().pops > 0)
      setTimeout(() => say(S.daily.gift ? 'Welcome back!' : 'Welcome back! A gift is in your garden.', 3600), 900);
  };
  const film = INTRO_DONE as Promise<void> | null;
  if (film) void film.then(go);
  else go();
}
