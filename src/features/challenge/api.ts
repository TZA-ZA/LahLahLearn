import { child, store } from '../kit/app';
import { call, cloud, rpc } from '../kit/cloud';
import type { Level } from '../questions';
import { type Competition, worldWeek } from './week';

export interface Board {
  children: number;
  stars: number;
  countries: { country: string; children: number; stars: number }[];
  latest: { nickname: string; country: string; stars: number }[];
}
export interface Entry {
  level: Level;
  nickname: string;
  country: string;
  stars: number;
  /** false while it waits on this device for the internet */
  sent: boolean;
  at: string;
}
interface Waiting {
  key: string;
  kid: string;
  competition: string;
  level: Level;
  nickname: string;
  country: string;
  answers: number[];
}

const QUEUE = 'll.ch.wait';
const mineKey = () => 'll.ch.mine.' + (child()?.kid ?? 'guest');
export const keyOf = (c: Competition) => c.week ?? c.id;
export const myEntries = (): Record<string, Entry> => store.get(mineKey(), {});
export const myEntry = (c: Competition): Entry | null => myEntries()[keyOf(c)] ?? null;
function remember(c: Competition, e: Entry) {
  store.set(mineKey(), { ...myEntries(), [keyOf(c)]: e });
}

/** This week's challenge from the server, or the same one worked out here when there is no connection. */
export async function thisWeek(): Promise<Competition> {
  try {
    return await rpc<Competition>('challenge_now', {}, true);
  } catch {
    return worldWeek();
  }
}
export async function board(c: Competition): Promise<Board | null> {
  if (!c.id) return null;
  try {
    return await rpc<Board>('challenge_board', { p_id: c.id }, true);
  } catch {
    return null;
  }
}
export const byCode = (code: string) => rpc<Competition | null>('challenge_by_code', { p_code: code });
export const mine = () => rpc<Competition[]>('challenge_mine');
export const stop = (id: string) => rpc<null>('challenge_cancel', { p_id: id });
export const host = (x: { title: string; topic: string; starts: string; ends: string; name: string }) =>
  rpc<Competition>('challenge_host', { p_title: x.title, p_topic: x.topic, p_starts: x.starts, p_ends: x.ends, p_host: x.name });

/** Send the answers to be marked. Without an account or a connection the ribbon stays on this device; answers wait and are sent later. */
export async function enter(
  c: Competition,
  x: { level: Level; nickname: string; country: string; answers: number[]; stars: number },
): Promise<Entry> {
  const e: Entry = { level: x.level, nickname: x.nickname, country: x.country, stars: x.stars, sent: false, at: new Date().toISOString() };
  remember(c, e);
  const kid = child()?.kid;
  if (!kid || !cloud()) return e;
  const w: Waiting = {
    key: keyOf(c),
    kid,
    competition: c.id,
    level: x.level,
    nickname: x.nickname,
    country: x.country,
    answers: x.answers,
  };
  try {
    const r = await send(w);
    const done = { ...e, ...r, sent: true };
    remember(c, done);
    return done;
  } catch {
    store.set(QUEUE, [...store.get<Waiting[]>(QUEUE, []).filter(q => q.key !== w.key || q.kid !== kid), w]);
    return e;
  }
}
async function send(w: Waiting): Promise<{ stars: number; nickname: string; country: string; level: Level }> {
  let id = w.competition;
  if (!id) {
    const now = await rpc<Competition>('challenge_now');
    if (now.week !== w.key) throw new Error('over');
    id = now.id;
  }
  const r = await call<{ stars: number; nickname: string; country: string; level: Level }>('challenge', {
    competition_id: id,
    child_id: w.kid,
    level: w.level,
    nickname: w.nickname,
    country: w.country,
    answers: w.answers,
  });
  return { stars: r.stars, nickname: r.nickname, country: r.country, level: r.level };
}

/** Send what is still waiting. Called when the page opens and when the internet comes back. */
export async function sendWaiting(): Promise<void> {
  const list = store.get<Waiting[]>(QUEUE, []);
  if (!list.length || !cloud() || !navigator.onLine) return;
  const left: Waiting[] = [];
  for (const w of list) {
    try {
      const r = await send(w);
      const k = 'll.ch.mine.' + w.kid,
        all = store.get<Record<string, Entry>>(k, {});
      if (all[w.key]) store.set(k, { ...all, [w.key]: { ...all[w.key], ...r, sent: true } });
    } catch (e) {
      // a finished week is dropped; anything else can be tried again later
      if (!/over|not open|not on your account/.test(String(e))) left.push(w);
    }
  }
  store.set(QUEUE, left);
}
