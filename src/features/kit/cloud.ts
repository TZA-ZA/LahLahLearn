/* Talking to our database. Every table is protected there; this file only makes calls short and errors friendly. */
import type { SupabaseClient } from '@supabase/supabase-js';
import { CLOUD, cloudInit } from '../../app/cloud/client.js';
import { t } from './i18n';

export class Offline extends Error {}

export interface Family {
  family_id: string;
  role: string;
  family_name: string | null;
  children: { id: string; name: string }[];
}

/** The database for anybody who is signed in: a family, a teacher or a therapist. Null when the app is running without an account. */
export const cloud = (): SupabaseClient | null => (CLOUD.on && CLOUD.user && CLOUD.sb ? (CLOUD.sb as SupabaseClient) : null);
export const userId = (): string | null => (CLOUD.user?.id as string | undefined) ?? null;
export const family = (): Family | null => (CLOUD.fam as Family | undefined) ?? null;

/** The database for anybody, also visitors who are not signed in. */
export async function openCloud(): Promise<SupabaseClient | null> {
  if (!CLOUD.on) return null;
  await cloudInit();
  return (CLOUD.sb as SupabaseClient | undefined) ?? null;
}

const NO_NET = /fetch|network|load failed|timeout|aborted/i;

/** One short sentence a family can understand. */
export function friendly(e: unknown): string {
  if (e instanceof Offline) return t('Please log in to use this.');
  const m = String((e as { message?: string } | null)?.message ?? e ?? '');
  if (!navigator.onLine || NO_NET.test(m)) return t('There is no internet connection right now.');
  // our own database messages are written for people; anything else is not
  if (/^[A-Z][^{}<>_]{3,120}[.!?]$/.test(m) && !/function|relation|column|schema|violates|syntax|JWT/i.test(m)) return t(m);
  console.warn(m);
  return t('That did not work. Please try again in a moment.');
}

export async function rpc<T>(name: string, args: Record<string, unknown> = {}, anybody = false): Promise<T> {
  const c = anybody ? await openCloud() : cloud();
  if (!c) throw new Offline();
  const { data, error } = await c.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

/** Call one of our server functions. */
export async function call<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const c = cloud();
  if (!c) throw new Offline();
  const { data, error } = await c.functions.invoke(name, { body });
  if (error) {
    const r = (error as { context?: Response }).context;
    const told = r ? await r.json().catch(() => null) : null;
    throw new Error((told as { error?: string } | null)?.error ?? error.message);
  }
  return data as T;
}
