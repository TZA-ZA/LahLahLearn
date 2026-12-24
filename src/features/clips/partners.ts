/* Clips from a partner's YouTube channel. The list lives in public/assets/partners.json and is empty until a channel has said yes.
   Nothing is asked from YouTube until a grown-up has switched this on and the child has tapped play. */
import { child, save } from '../kit/app';

export interface PartnerClip {
  youtube: string;
  title: string;
  channel: string;
  ages?: [number, number];
}
const ok = (c: Partial<PartnerClip>): c is PartnerClip =>
  /^[\w-]{11}$/.test(c.youtube ?? '') && !!c.title && c.title.length <= 80 && !!c.channel && c.channel.length <= 60;

let list: Promise<PartnerClip[]> | null = null;
export const partnerClips = (): Promise<PartnerClip[]> =>
  (list ??= fetch('assets/partners.json')
    .then(r => (r.ok ? (r.json() as Promise<{ clips?: Partial<PartnerClip>[] }>) : { clips: [] }))
    .then(d => (d.clips ?? []).filter(ok))
    .catch(() => []));

export const partnersOn = (): boolean => child()?.prefs.partnerClips === true;
export function setPartners(on: boolean): void {
  const c = child();
  if (!c) return;
  c.prefs.partnerClips = on;
  save(true);
}
/** youtube-nocookie, no related channels, captions on. The frame may not open other pages. */
export const playerFor = (id: string): string =>
  `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0&playsinline=1&cc_load_policy=1&autoplay=1&modestbranding=1`;
