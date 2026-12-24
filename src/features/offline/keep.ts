/* A child's profile and learning live in two places: on this device and in the family's account.
   Without internet the device goes on alone. This file notes what is still to be sent, sends it when it can,
   and puts both copies together when another device was used in the meantime. */
import type { SupabaseClient } from '@supabase/supabase-js';
import { lsDel, lsGet, lsSet } from '../../app/core/dom.js';
import { type J, mergeProfile, mergeProgress, same, text } from './merge';

export type Obj = { [k: string]: J };
/** p: the profile, g: the learning */
export type Part = 'p' | 'g';
interface Row {
  data: Obj;
  updated_at: string;
}
type Known = Partial<Record<Part, { v: Obj; at: string; tried?: string }>>;
type Waiting = Record<string, Partial<Record<Part, number>>>;

const TABLE = { p: { table: 'children', id: 'id', col: 'profile' }, g: { table: 'progress', id: 'child_id', col: 'data' } } as const;
const WAIT = 'lll.wait';
const knownKey = (kid: string): string => 'lll.known.' + kid;

const read = <T>(key: string, none: T): T => {
  try {
    return (JSON.parse(lsGet(key) || 'null') as T | null) ?? none;
  } catch {
    return none;
  }
};
const known = (kid: string): Known => read<Known>(knownKey(kid), {});
function remember(kid: string, part: Part, v: Obj, at: string): void {
  lsSet(knownKey(kid), JSON.stringify({ ...known(kid), [part]: { v, at } }));
}

/** A short mark for a copy, to know it again. */
function mark(v: Obj): string {
  let a = 0xdeadbeef,
    b = 0x41c6ce57;
  for (const c of text(v)) {
    const n = c.codePointAt(0)!;
    a = Math.imul(a ^ n, 2654435761);
    b = Math.imul(b ^ n, 1597334677);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

/** What both copies started from. A save can arrive although its answer got lost on the way: then the account's copy is our own. */
function start(k: Known[Part], theirs: Obj): Obj | null {
  return k ? (k.tried && k.tried === mark(theirs) ? theirs : k.v) : null;
}

/* ---- what still has to be sent */
const waiting = (): Waiting => read<Waiting>(WAIT, {});
function setWaiting(w: Waiting): void {
  for (const k of Object.keys(w)) if (!w[k]?.p && !w[k]?.g) delete w[k];
  lsSet(WAIT, JSON.stringify(w));
  dispatchEvent(new Event('sync:change'));
}
export function wait(kid: string, part: Part): void {
  const w = waiting();
  if (w[kid]?.[part]) return;
  w[kid] = { ...w[kid], [part]: 1 };
  setWaiting(w);
}
function sent(kid: string, part: Part): void {
  const w = waiting();
  if (!w[kid]?.[part]) return;
  delete w[kid][part];
  setWaiting(w);
}
export const waitingKids = (): string[] => Object.keys(waiting());
export const isWaiting = (kid: string, part: Part): boolean => !!waiting()[kid]?.[part];

/** The child was removed, or somebody else uses this device now. */
export function forget(kid?: string): void {
  if (kid) {
    lsDel(knownKey(kid));
    const w = waiting();
    delete w[kid];
    setWaiting(w);
    return;
  }
  for (const k of Object.keys(localStorage)) if (k.startsWith('lll.known.')) lsDel(k);
  lsDel(WAIT);
  dispatchEvent(new Event('sync:change'));
}

const join = (part: Part, base: Obj | null, mine: Obj, theirs: Obj): Obj =>
  (part === 'p' ? mergeProfile : mergeProgress)(base, mine, theirs);

/** Something came from the account. Learning from this device that was not sent yet is added to it. */
export function received(kid: string, part: Part, theirs: Obj, at: string, here: Obj | null): Obj {
  const out = here && isWaiting(kid, part) ? join(part, start(known(kid)[part], theirs), here, theirs) : theirs;
  remember(kid, part, theirs, at);
  return out;
}

/** Send one part. If the account holds something newer, both are put together first and the result is returned. */
export async function send(sb: SupabaseClient, familyId: string, kid: string, part: Part, mine: Obj): Promise<Obj | null> {
  const T = TABLE[part],
    was = known(kid)[part];

  const update = async (v: Obj, at: string): Promise<boolean> => {
    const k = known(kid);
    if (k[part]) lsSet(knownKey(kid), JSON.stringify({ ...k, [part]: { ...k[part], tried: mark(v) } }));
    const r = await sb
      .from(T.table)
      .update({ [T.col]: v })
      .eq(T.id, kid)
      .eq('updated_at', at)
      .select('updated_at');
    if (r.error) throw r.error;
    const row = r.data[0] as { updated_at: string } | undefined;
    if (row) {
      remember(kid, part, v, row.updated_at);
      sent(kid, part);
    }
    return !!row;
  };

  if (was && (await update(mine, was.at))) return null;
  for (let i = 0; i < 5; i++) {
    const now = await sb.from(T.table).select(`data:${T.col}, updated_at`).eq(T.id, kid).maybeSingle<Row>();
    if (now.error) throw now.error;
    if (!now.data) {
      const r = await sb
        .from(T.table)
        .insert({ [T.id]: kid, family_id: familyId, [T.col]: mine })
        .select('updated_at')
        .single<{ updated_at: string }>();
      // 23505: another device made the same row a moment ago
      if (r.error?.code === '23505') continue;
      if (r.error) throw r.error;
      remember(kid, part, mine, r.data.updated_at);
      sent(kid, part);
      return null;
    }
    const both = join(part, start(was, now.data.data), mine, now.data.data);
    if (await update(both, now.data.updated_at)) return same(both, mine) ? null : both;
  }
  throw new Error('network: the account is busy');
}

/** The child went on learning while something was being sent. */
export const addTo = (part: Part, before: Obj, now: Obj, both: Obj): Obj => (same(before, now) ? both : join(part, before, now, both));
