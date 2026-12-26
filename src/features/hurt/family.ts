/* The real family behind tell.ts: the server when there is an account, the alerts of this device when there is none. */
import { nfyAdd } from '../../app/care/alerts.js';
import { CLOUD, cloudAway, cloudLive } from '../../app/cloud/client.js';
import * as state from '../../app/core/state.js';
import { hurtLetter } from '../../../supabase/functions/safety-alert/text';
import { child, firstName, language, store } from '../kit/app';
import { type Post, Teller } from './tell';

const BOX = 'll.hurtBox';
const kept = (): Post[] => store.get<Post[]>(BOX, []);

export const family = new Teller({
  now: () => Date.now(),
  account: () => {
    const kid = child()?.kid,
      id = state.UID as string | null;
    return cloudLive() && kid && id ? { family: id, child: kid, lang: language() } : null;
  },
  send: async p => {
    if (!navigator.onLine || cloudAway() || !CLOUD.sb) return false;
    const { error } = await CLOUD.sb.functions.invoke('safety-alert', {
      body: {
        family_id: p.family,
        child_id: p.child,
        kind: p.kind,
        detail: p.detail,
        urgent: p.urgent,
        lang: p.lang,
        at: new Date(p.at).toISOString(),
      },
    });
    // a child or a family that is gone: asking again would not help
    const status = (error?.context as Response | undefined)?.status;
    return !error || status === 403 || status === 404;
  },
  keep: list => store.set(BOX, list),
  kept,
  here: (kind, detail) => nfyAdd('hurt', hurtLetter(kind, detail, false, language(), firstName() || '…').line),
});

/** What had to wait for the internet goes out as soon as there is some. */
export function init(): void {
  const go = (): void => {
    if (kept().length && cloudLive()) void family.flush();
  };
  addEventListener('online', () => setTimeout(go, 1500));
  addEventListener('net:change', go);
  setInterval(go, 45_000);
  setTimeout(go, 8000);
}
