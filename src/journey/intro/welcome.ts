/* The first screen of the Journey. The islands load behind it. A new child sees five short films, one sentence each, and turns
   the pages alone; everybody else sees the friends waving and one button. */
import { ic } from '../../app/core/icons.js';
import { ICON } from '../art/icons.js';
import { esc } from '../core/helpers.js';
import { S, emit, nextStop, playChapter, save } from '../core/save.js';
import { MODE } from '../core/play-styles.js';
import { walkToStop } from '../player/player.js';
import { calendar } from '../rewards/calendar.js';
import { drawStopSign } from '../scene/stops.js';
import { auInit, speak } from '../sound/audio.js';
import { enqueue, hideOv, qBusy, runQueue, say, setAfterQueue, showOv } from '../ui/messages.js';
import { pickMode } from '../ui/settings.js';
import { goToStop } from '../ui/stop-card.js';
import { STOPS } from '../world/stops-plan.js';
import { CASTLE, ZONES } from '../world/zones.js';

const PAGES: readonly (readonly [film: string, line: string])[] = [
  ['hello', 'Hello, explorer!'],
  ['walk', 'Walk along the path.'],
  ['play', 'Stop at a stone and play a little game.'],
  ['sail', 'Five games open the next island.'],
  ['crown', 'Find four map pieces, then the lost crown!'],
];

const file = (name: string, type: string): string => `../films/journey/${name}.${type}`;
/** A picture that turns into its film as soon as the film really runs. It stays a picture when the child wants a still screen. */
export function film(name: string): string {
  const still = MODE().fx < 0.2 || matchMedia('(prefers-reduced-motion: reduce)').matches,
    run = still ? '' : `<video src="${file(name, 'mp4')}" autoplay muted loop playsinline aria-hidden="true"></video>`;
  return `<div class="jfilm"><img src="${file(name, 'webp')}" alt="">${run}</div>`;
}
document.addEventListener('playing', e => (e.target as HTMLElement).classList.add('on'), true);

let closed: Promise<void> | null = null;

export function openWelcome(): void {
  emit('intro', { on: true });
  const box = document.createElement('div');
  box.id = 'intro';
  box.className = 'ov';
  document.body.appendChild(box);
  let page = 0,
    guide = !S.welcomed;
  // while the world is being built the device is busy, so the pictures come first
  const ready = PAGES.map(([name]) => Object.assign(new Image(), { src: file(name, 'webp') }));
  closed = new Promise<void>(ok => {
    const done = (): void => {
      ready.length = 0;
      try {
        speechSynthesis.cancel();
        auInit();
      } catch {
        /* no voice on this device */
      }
      box.classList.add('out');
      setTimeout(() => box.remove(), 350);
      emit('intro', { on: false });
      ok();
    };
    const draw = (): void => {
      const [name, line] = PAGES[page]!,
        last = page === PAGES.length - 1;
      box.innerHTML = `<div class="card wel" role="dialog" aria-modal="true" aria-label="The Island Journey">${film(name)}
        <h2>${esc(guide ? line : 'The Island Journey')}</h2>
        ${guide ? `<div class="wel-d" role="img" aria-label="${page + 1} / ${PAGES.length}">${PAGES.map((_, k) => `<i class="${k === page ? 'on' : ''}"></i>`).join('')}</div>` : ''}
        <div class="rowc">${
          !guide
            ? `<button class="btn" data-guide>How to play</button><button class="btn go" data-done data-focus>${ICON('play', 26)}<span>Let's go!</span></button>`
            : last
              ? `<button class="btn go" data-done data-focus>${ICON('play', 26)}<span>Let's go!</span></button>`
              : `<button class="btn" data-done>Skip</button><button class="btn go" data-next data-focus><span>Next</span>${ic('arrow', 22)}</button>`
        }</div></div>`;
      box.querySelectorAll<HTMLElement>('[data-done]').forEach(b => (b.onclick = done));
      const next = box.querySelector<HTMLElement>('[data-next]'),
        how = box.querySelector<HTMLElement>('[data-guide]');
      if (next)
        next.onclick = () => {
          page++;
          draw();
        };
      if (how)
        how.onclick = () => {
          guide = true;
          page = 1;
          draw();
        };
      box.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true });
      speak(guide ? line : 'The Island Journey');
    };
    box.addEventListener('keydown', e => {
      if (e.key === 'Escape') done();
    });
    draw();
  });
}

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

/** Once the world is there and the first screen is closed. */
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
  if (closed) void closed.then(go);
  else go();
}
