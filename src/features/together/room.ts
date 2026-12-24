/* A play room for up to four friends. Children never type to each other: only moves, answers and six picture reactions travel.
   Who is in the room, their names and their clothes always come from our database, never from another child's device. */
import type { RealtimeChannel } from '@supabase/supabase-js';
import { useSyncExternalStore } from 'react';
import { buddy } from '../../app/core/buddy.js';
import type { Kind, Wear } from '../../shared/outfits';
import type { Card } from '../../shared/visitors';
import { child, firstName } from '../kit/app';
import { cloud, rpc } from '../kit/cloud';
import { type Level, type Topic, TOPICS } from '../questions';
import { wearing } from '../wardrobe/wear';

export type Mode = 'learn' | 'world' | 'journey';
export const REACTIONS = ['👋', '👏', '❤️', '🤩', '🙌', '🤔'] as const;

export interface RoomInfo {
  id: string;
  mode: Mode;
  topic: Topic;
  level: Level;
  seed: number;
  host: string;
  members: Card[];
}
export type Msg =
  | { t: 'pos'; x: number; y?: number; z: number; h: number; go: boolean }
  | { t: 'react'; e: number }
  | { t: 'ans'; q: number; ok: boolean }
  | { t: 'help'; q: number }
  | { t: 'at'; q: number }
  | { t: 'next'; q: number }
  | { t: 'again'; seed: number };
export type RoomEvent = { k: 'msg'; from: string; m: Msg } | { k: 'who' } | { k: 'status' } | { k: 'sent'; m: Msg };

export const myCard = (): Card => ({
  id: child()?.kid ?? 'me',
  name: firstName() || 'Me',
  buddy: buddy() as Kind,
  wear: wearing(),
});
const cleanCard = (c: Partial<Card> & { id: string }): Card => ({
  id: String(c.id),
  name: String(c.name ?? '').slice(0, 20) || '?',
  buddy: c.buddy === 'cloud' || c.buddy === 'fox' ? c.buddy : 'pip',
  wear: (c.wear && typeof c.wear === 'object' ? c.wear : {}) as Wear,
});
const cleanInfo = (r: RoomInfo): RoomInfo => ({
  ...r,
  topic: TOPICS.includes(r.topic) ? r.topic : 'mix',
  level: ([1, 2, 3] as Level[]).includes(r.level) ? r.level : 1,
  members: r.members.map(cleanCard),
});
const KINDS = new Set(['pos', 'react', 'ans', 'help', 'at', 'next', 'again']);
/** Anything that is not one of our messages is dropped. */
export function cleanMsg(m: unknown): Msg | null {
  if (!m || typeof m !== 'object') return null;
  const x = m as Record<string, unknown>;
  if (typeof x.t !== 'string' || !KINDS.has(x.t)) return null;
  const int = (v: unknown, top: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= top ? (v as number) : null);
  if (x.t === 'react') {
    const e = int(x.e, REACTIONS.length - 1);
    return e === null ? null : { t: 'react', e };
  }
  if (x.t === 'again') {
    const seed = int(x.seed, 2147483646);
    return seed === null ? null : { t: 'again', seed };
  }
  if (x.t === 'pos') {
    if (![x.x, x.z, x.h].every(v => typeof v === 'number' && Number.isFinite(v))) return null;
    return {
      t: 'pos',
      x: x.x as number,
      y: typeof x.y === 'number' && Number.isFinite(x.y) ? x.y : undefined,
      z: x.z as number,
      h: x.h as number,
      go: !!x.go,
    };
  }
  const q = int(x.q, 99);
  if (q === null) return null;
  return x.t === 'ans' ? { t: 'ans', q, ok: !!x.ok } : { t: x.t as 'help' | 'at' | 'next', q };
}

interface Wire {
  send(m: Msg): void;
  close(): void;
}

export class Room {
  status: 'joining' | 'on' | 'off' = 'joining';
  /** ids that are connected right now */
  here = new Set<string>();
  wire: Wire | null = null;
  readonly practice: boolean;
  private readonly ears = new Set<(e: RoomEvent) => void>();
  private beat = 0;
  private lastReact = 0;

  constructor(
    public info: RoomInfo,
    public readonly me: Card,
    practice = false,
  ) {
    this.practice = practice;
    this.here.add(me.id);
  }
  on(f: (e: RoomEvent) => void): () => void {
    this.ears.add(f);
    return () => this.ears.delete(f);
  }
  tell(e: RoomEvent): void {
    for (const f of [...this.ears]) f(e);
  }
  send(m: Msg): void {
    this.wire?.send(m);
    this.tell({ k: 'sent', m });
  }
  react(e: number): void {
    const now = Date.now();
    if (now - this.lastReact < 900) return;
    this.lastReact = now;
    this.send({ t: 'react', e });
    this.tell({ k: 'msg', from: this.me.id, m: { t: 'react', e } });
  }
  receive(from: string, raw: unknown): void {
    const m = cleanMsg(raw);
    if (!m || from === this.me.id || !this.info.members.some(x => x.id === from)) return;
    this.tell({ k: 'msg', from, m });
  }
  /** the other children who are connected */
  others(): Card[] {
    return this.info.members.filter(c => c.id !== this.me.id && this.here.has(c.id));
  }
  setHere(ids: string[]): void {
    this.here = new Set([this.me.id, ...ids]);
    this.tell({ k: 'who' });
    if (!this.practice && ids.some(id => id !== this.me.id && !this.info.members.some(m => m.id === id))) void this.refresh();
  }
  async refresh(): Promise<void> {
    try {
      const r = await rpc<RoomInfo | null>('room_now', { p_room: this.info.id });
      if (!r) return;
      this.info = cleanInfo(r);
      this.tell({ k: 'who' });
    } catch {
      /* the next change tries again */
    }
  }
  setStatus(s: Room['status']): void {
    this.status = s;
    this.tell({ k: 'status' });
  }
  keepAlive(): void {
    clearInterval(this.beat);
    if (!this.practice)
      this.beat = window.setInterval(
        () => void rpc('room_beat', { p_room: this.info.id, p_child: this.me.id }).catch(() => undefined),
        40000,
      );
  }
  close(): void {
    clearInterval(this.beat);
    this.wire?.close();
    this.wire = null;
    this.ears.clear();
  }
}

// ---------------------------------------------------------------- the room this child is in

let now: Room | null = null;
let version = 0;
const watchers = new Set<() => void>();
const changed = () => {
  version++;
  watchers.forEach(f => f());
};
export const room = (): Room | null => now;
/** The same for code that is not React: called when somebody comes, goes, or the room opens or closes. */
export function watchRoom(f: () => void): () => void {
  watchers.add(f);
  return () => watchers.delete(f);
}

/** React screens use this to draw again when somebody comes, goes or the connection changes. */
export function useRoom(): Room | null {
  useSyncExternalStore(
    f => {
      watchers.add(f);
      return () => watchers.delete(f);
    },
    () => version,
  );
  return now;
}

function enter(r: Room): Room {
  leaveRoom();
  now = r;
  r.on(e => (e.k === 'who' || e.k === 'status') && changed());
  changed();
  void import('./RoomBar').then(m => now === r && m.showBar());
  return r;
}

async function connect(r: Room): Promise<void> {
  const sb = cloud();
  if (!sb) return r.setStatus('off');
  await sb.realtime.setAuth();
  const ch: RealtimeChannel = sb.channel('room:' + r.info.id, {
    config: { private: true, broadcast: { self: false }, presence: { key: r.me.id } },
  });
  r.wire = {
    send: m => void ch.send({ type: 'broadcast', event: 'm', payload: { from: r.me.id, m } }),
    close: () => void sb.removeChannel(ch),
  };
  ch.on('broadcast', { event: 'm' }, p =>
    r.receive(String((p.payload as { from?: unknown })?.from ?? ''), (p.payload as { m?: unknown })?.m),
  )
    .on('presence', { event: 'sync' }, () => r.setHere(Object.keys(ch.presenceState())))
    .subscribe(s => {
      if (s === 'SUBSCRIBED') {
        void ch.track({ on: 1 });
        r.setStatus('on');
        r.keepAlive();
      } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') r.setStatus('off');
    });
}

export async function openRoom(mode: Mode, topic: Topic, level: Level): Promise<Room> {
  const info = cleanInfo(await rpc<RoomInfo>('room_open', { p_child: child()!.kid, p_mode: mode, p_topic: topic, p_level: level }));
  const r = enter(new Room(info, myCard()));
  await connect(r);
  return r;
}
export async function joinRoom(id: string): Promise<Room | null> {
  const got = await rpc<RoomInfo | null>('room_join', { p_room: id, p_child: child()!.kid });
  if (!got) return null;
  const r = enter(new Room(cleanInfo(got), myCard()));
  await connect(r);
  return r;
}
/** A room with a computer friend, for practice and for when nobody is online. Nothing leaves the device. */
export async function practiceRoom(mode: Mode, topic: Topic, level: Level): Promise<Room> {
  const { startBot, botCard } = await import('./bot');
  const me = myCard();
  const bot = botCard(me);
  const r = new Room(
    { id: 'practice', mode, topic, level, seed: 1 + Math.floor(Math.random() * 2147483645), host: me.id, members: [me, bot] },
    me,
    true,
  );
  enter(r);
  r.here.add(bot.id);
  r.setStatus('on');
  startBot(r, bot.id);
  return r;
}

export function leaveRoom(): void {
  const r = now;
  if (!r) return;
  now = null;
  if (!r.practice && cloud()) void rpc('room_leave', { p_room: r.info.id, p_child: r.me.id }).catch(() => undefined);
  r.close();
  changed();
}
