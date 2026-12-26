/* What the parents read about a child who is hurt. The server only gives these to parents, and only their own. */
import { hurtLetter, type Letter } from '../../../supabase/functions/safety-alert/text';
import { careUser } from '../../app/care/portal.js';
import { child, firstName, language } from '../kit/app';
import { cloud } from '../kit/cloud';
import type { Alarm } from './tell';

export interface Row {
  id: string;
  child_id: string;
  kind: Alarm;
  detail: string;
  urgent: boolean;
  created_at: string;
  seen_at: string | null;
}
let rows: Row[] = [];
/** A teacher or a therapist who uses the same tablet does not see them either. */
const forMe = (): boolean => {
  const role = (careUser() as { role?: string } | null)?.role;
  return !role || role === 'parent';
};
export const letter = (r: Row, name = firstName()): Letter => hurtLetter(r.kind, r.detail, r.urgent, language(), name);
export const hurtRows = (): Row[] => (forMe() ? rows.filter(r => r.child_id === child()?.kid) : []);
export const unseen = (): Row[] => hurtRows().filter(r => !r.seen_at);

/** Reads the newest ones of the whole family. True when something is there that was not there before. */
export async function load(): Promise<boolean> {
  const sb = cloud();
  if (!sb) return false;
  const { data, error } = await sb
    .from('hurt_alerts')
    .select('id,child_id,kind,detail,urgent,created_at,seen_at')
    .order('created_at', { ascending: false })
    .limit(40);
  if (error || !data) return false;
  const had = new Set(rows.map(r => r.id));
  rows = data as Row[];
  return rows.some(r => !had.has(r.id));
}
export const everyRow = (): Row[] => rows;
export async function seen(list: Row[]): Promise<void> {
  const now = new Date().toISOString();
  list.forEach(r => (r.seen_at = now));
  await cloud()
    ?.from('hurt_alerts')
    .update({ seen_at: now })
    .in(
      'id',
      list.map(r => r.id),
    );
}
export async function remove(ids: string[]): Promise<void> {
  rows = rows.filter(r => !ids.includes(r.id));
  await cloud()?.from('hurt_alerts').delete().in('id', ids);
}
/** As lines for the bell. Their ids begin with "h:", so that they are never mixed with the alerts everybody in the family sees. */
export const forBell = (): { id: string; t: number; k: 'hurt'; m: string }[] =>
  hurtRows().map(r => ({ id: 'h:' + r.id, t: Date.parse(r.created_at), k: 'hurt', m: letter(r).line }));
