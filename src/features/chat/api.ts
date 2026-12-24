import type { SupabaseClient } from '@supabase/supabase-js';
import { child, progress } from '../kit/app';
import { cloud, family, Offline, rpc, userId } from '../kit/cloud';

export interface Thread {
  id: string;
  family_id: string;
  helper: string;
  last_at: string;
  with: string | null;
  role: 'therapist' | 'teacher' | null;
  last: { body: string; kind: Kind; mine: boolean; at: string } | null;
  unread: number;
}
export type Kind = 'text' | 'report' | 'visit';
export interface Report {
  name: string;
  minutes: number;
  days: number;
  lessons: number;
  best: string | null;
  practise: string | null;
}
export interface Visit {
  when: string;
  mode: 'online' | 'person';
  /** the other side said yes */
  ok?: boolean;
}
export interface Message {
  id: number;
  thread_id: string;
  sender: string;
  kind: Kind;
  body: string;
  data: Report | Visit | null;
  created_at: string;
  read_at: string | null;
}
export interface Helper {
  user_id: string;
  role: 'therapist' | 'teacher';
  display_name: string;
}
export interface Ask {
  id: string;
  helper: string;
  status: 'waiting' | 'yes' | 'no';
}
export type Service = 'assess' | 'speech' | 'ot' | 'physio' | 'early' | 'psych' | 'learn';
export type Speaks = 'en' | 'ms' | 'zh' | 'ta' | 'my' | 'sign';
export interface Therapist {
  id: string;
  name: string;
  title: string;
  services: Service[];
  languages: Speaks[];
  country: string;
  town: string;
  about: string;
  reg_body: string;
  reg_no: string;
  checked_at: string;
}
export interface Listing extends Omit<Therapist, 'id' | 'checked_at'> {
  taking: boolean;
  status: 'waiting' | 'checked' | 'refused';
}

const db = (): SupabaseClient => {
  const c = cloud();
  if (!c) throw new Offline();
  return c;
};
type Answer = { data: unknown; error: { message: string } | null };
const got = <T>(r: Answer): T => {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
};

export const inbox = () => rpc<Thread[]>('care_inbox');
export const openThread = (p_family: string, p_helper: string) => rpc<string>('care_open', { p_family, p_helper });
export const read = (p_thread: string) => rpc<null>('care_read', { p_thread });

export async function messages(thread: string, before?: number): Promise<Message[]> {
  let q = db().from('care_messages').select('*').eq('thread_id', thread).order('id', { ascending: false }).limit(40);
  if (before) q = q.lt('id', before);
  return got<Message[]>(await q).reverse();
}
export const send = async (thread_id: string, body: string, kind: Kind = 'text', data: Report | Visit | null = null): Promise<Message> =>
  got<Message>(await db().from('care_messages').insert({ thread_id, body, kind, data }).select('*').single());

/** Therapists and teachers in our own Care Circle */
export async function helpers(): Promise<Helper[]> {
  const f = family();
  if (!f) return [];
  return got<Helper[]>(
    await db()
      .from('family_members')
      .select('user_id,role,display_name')
      .eq('family_id', f.family_id)
      .in('role', ['therapist', 'teacher'])
      .order('created_at'),
  );
}

export const therapists = () => rpc<Therapist[]>('therapists_find');
export async function asks(): Promise<Ask[]> {
  const f = family();
  if (!f) return [];
  return got<Ask[]>(await db().from('care_requests').select('id,helper,status').eq('family_id', f.family_id));
}
export const ask = (p_helper: string, p_note: string) => rpc<null>('therapist_ask', { p_family: family()?.family_id, p_helper, p_note });

export const requests = () => rpc<{ id: string; family: string; note: string; at: string }[]>('care_requests_open');
export const answer = (p_id: string, p_yes: boolean) => rpc<string | null>('care_request_answer', { p_id, p_yes });
export async function listing(): Promise<Listing | null> {
  return got<Listing | null>(
    await db()
      .from('therapists')
      .select('name,title,services,languages,country,town,about,reg_body,reg_no,taking,status')
      .eq('user_id', userId()!)
      .maybeSingle(),
  );
}
export const saveListing = (p: Omit<Listing, 'status'>) => rpc<Listing['status']>('therapist_save', { p });

let ears = 0;
/** Hear new messages the moment they are written. The database decides who receives them.
    Each listener has a name of its own, because the last one may still be closing when the page is opened again. */
export function listen(onNew: (m: Message) => void, onRead: (m: Message) => void): () => void {
  const c = cloud();
  if (!c) return () => undefined;
  const ch = c
    .channel('care-' + ++ears)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'care_messages' }, p => onNew(p.new as Message))
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'care_messages' }, p => onRead(p.new as Message))
    .subscribe();
  return () => void c.removeChannel(ch);
}

/** Book a suggested time as a check-up. Only parents and therapists may. */
export async function book(when: string, who: string, helper: string, mode: Visit['mode']): Promise<void> {
  const f = family(),
    c = child();
  if (!f || !c) throw new Offline();
  const r = await db()
    .from('appointments')
    .insert({
      child_id: c.kid,
      family_id: f.family_id,
      starts_at: when,
      therapist_user_id: helper,
      therapist_name: who,
      mode,
      note: '',
      booked_by_name: '',
    });
  if (r.error)
    throw new Error(/duplicate|unique/i.test(r.error.message) ? 'That time was just booked. Please pick another.' : r.error.message);
}

/** The last seven days of the child who is learning on this device */
export function week(): Report | null {
  const c = child(),
    g = progress();
  if (!c || !g) return null;
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - i * 864e5);
    return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  });
  const secs = days.map(d => g.mins[d] ?? 0);
  const skills = Object.entries(g.mastery)
    .filter(([k]) => ['read', 'num', 'pat', 'feel', 'know', 'att', 'talk'].includes(k))
    .sort((a, b) => b[1] - a[1]);
  return {
    name: (c.firstName || c.name).split(/\s+/)[0]!,
    minutes: Math.round(secs.reduce((a, b) => a + b, 0) / 60),
    days: secs.filter(s => s > 60).length,
    lessons: g.lessons,
    best: skills[0]?.[0] ?? null,
    practise: skills.at(-1)?.[0] ?? null,
  };
}
