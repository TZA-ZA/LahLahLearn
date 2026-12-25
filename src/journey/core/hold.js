/* The app around the Journey can ask it to wait. During a calm break nothing moves and nothing sounds here. */
import { AU } from '../sound/audio.js';

export let held = false;

export function init() {
  addEventListener('message', e => {
    const d = e.data;
    if (!d || d.source !== 'lahlah-app' || d.type !== 'hold' || e.source !== window.parent || e.origin !== location.origin) return;
    held = !!d.on;
    if (AU.ctx) (held ? AU.ctx.suspend() : AU.ctx.resume()).catch(() => {});
  });
}
