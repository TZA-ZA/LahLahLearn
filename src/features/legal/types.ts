/* The legal pages are plain data, so the app and the pages for search engines (tools/pages.ts) show the same words. */
import type { T3 } from '../lesson/types';

export type { T3 };
/** A paragraph, a list, or rows of a name and what belongs to it. Links are written as [words](address). */
export type Block = T3 | { list: T3[] } | { rows: [T3, T3][] };
export interface Section {
  id: string;
  h: T3;
  b: Block[];
}
export type DocId = 'privacy' | 'terms' | 'refunds' | 'cookies' | 'contact';
export interface Doc {
  id: DocId;
  name: T3;
  lead: T3;
  s: Section[];
}

/** The day these texts took effect. Set it to the day the site goes live. */
export const SINCE = '2026-12-25';

export interface Bit {
  text: string;
  to?: string;
}
/** "Write to [us](mailto:…)" becomes words and links. */
export function bits(text: string): Bit[] {
  const out: Bit[] = [];
  let at = 0;
  for (const m of text.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index) });
    out.push({ text: m[1]!, to: m[2] });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}
export const isRows = (b: Block): b is { rows: [T3, T3][] } => 'rows' in b;
export const isList = (b: Block): b is { list: T3[] } => 'list' in b;

export function dateText(iso: string, l: 0 | 1 | 2): string {
  const d = new Date(iso + 'T12:00:00Z');
  return new Intl.DateTimeFormat(['en-GB', 'ms-MY', 'zh-CN'][l], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}
