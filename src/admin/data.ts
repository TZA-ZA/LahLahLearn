/* The team's own page talks to the same database as the app, with a login of its own. Everything it shows is checked
   on the server: the page alone gives nobody any rights. */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const CFG = (window as { LLL_CONFIG?: { supabaseUrl?: string; supabaseAnonKey?: string } }).LLL_CONFIG ?? {};

/** null when the address of the database is missing in assets/config.js */
export const sb: SupabaseClient | null =
  CFG.supabaseUrl && CFG.supabaseAnonKey
    ? createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
        // closing the tab logs the team member out: this page shows the addresses of families
        auth: { flowType: 'pkce', storageKey: 'lll.admin', storage: sessionStorage },
      })
    : null;

export interface Stats {
  generated_at: string;
  totals: Record<string, number>;
  plans: Record<string, number>;
  emails_7d: Record<string, number>;
  daily: { day: string; signups: number; active_children: number; minutes: number }[];
  families: {
    id: string;
    name: string | null;
    email: string;
    created_at: string;
    children: number;
    plan: string;
    last_active: string | null;
    minutes_7d: number;
  }[];
}
export interface Therapist {
  user_id: string;
  name: string;
  title: string;
  reg_body: string;
  reg_no: string;
  email: string;
  created_at: string;
}
export interface Desk {
  feedback: {
    id: number;
    kind: string;
    name: string | null;
    email: string | null;
    message: string;
    page: string | null;
    created_at: string;
  }[];
  posts: {
    id: string;
    board: string;
    author_name: string;
    body: string;
    rating: number | null;
    reports: number;
    hidden: boolean;
    created_at: string;
  }[];
  stopped: { kind: string; what: string; n: number; last: string }[];
}
export interface Setting {
  name: string;
  label: string;
  secret: boolean;
  hint: string;
  set: boolean;
  source: string | null;
  preview: string;
}

export async function ask<T>(name: string, body?: Record<string, unknown>): Promise<T> {
  if (!sb) throw new Error('Not connected.');
  const { data, error } = await sb.functions.invoke(name, body ? { method: 'POST', body } : { method: 'GET' });
  if (error) {
    const r = (error as { context?: Response }).context;
    const told = r ? ((await r.json().catch(() => null)) as { error?: string } | null) : null;
    throw new Error(told?.error ?? (error as Error).message);
  }
  return data as T;
}
export async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  if (!sb) throw new Error('Not connected.');
  const { data, error } = await sb.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export const num = (n: number | undefined): string => (n ?? 0).toLocaleString('en-GB');
export const day = (d: string): string => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
