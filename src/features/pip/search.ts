/* Finding the right page in Pip's books. */
import { type L, meant, pieces, plain, stem, weightOf } from './text';

export interface Page {
  id: string;
  /** the book it comes from: sky, body, food... */
  book: string;
  ask: readonly [string[], string[], string[]];
  say: readonly [string, string, string];
  /** a small question to keep talking */
  next: readonly [string, string, string];
  /** what Pip says when the child wants to hear more */
  more: readonly [string, string, string];
}

/** A book is a text file: a line with the name of the page, then one line for each language:
    question | another way to ask = answer > a small question back + something more */
export function readBook(book: string, text: string): Page[] {
  const pages: Page[] = [];
  for (const block of text.replace(/\r/g, '').split(/\n\s*\n/)) {
    const lines = block
      .split('\n')
      .map(l => l.trim())
      .filter(l => l && !l.startsWith('#'));
    if (!lines.length) continue;
    if (lines.length !== 4) throw new Error(`${book}: "${lines[0]}" has ${lines.length} lines and not 4`);
    const parts = lines.slice(1).map(l => {
      const m = /^(.*?)\s=\s(.*?)(?:\s>\s(.*?))?(?:\s\+\s(.*))?$/.exec(l);
      if (!m) throw new Error(`${book}: cannot read "${l.slice(0, 60)}"`);
      return { ask: m[1]!.split('|').map(q => q.trim()), say: m[2]!, next: m[3] ?? '', more: m[4] ?? '' };
    });
    const all = <K extends 'ask' | 'say' | 'next' | 'more'>(k: K) => parts.map(p => p[k]) as unknown as Page[K];
    pages.push({ id: lines[0]!, book, ask: all('ask'), say: all('say'), next: all('next'), more: all('more') });
  }
  return pages;
}

interface Phrase {
  page: Page;
  bits: Map<string, number>;
  sum: number;
  text: string;
}
export interface Found {
  page: Page;
  /** 0 to 1 */
  sure: number;
  /** the question in the book that was closest */
  phrase: string;
}

export class Library {
  private phrases: [Phrase[], Phrase[], Phrase[]] = [[], [], []];
  private worth: [Map<string, number>, Map<string, number>, Map<string, number>] = [new Map(), new Map(), new Map()];
  readonly byId = new Map<string, Page>();
  /** words that are spelled right, even when no question has them: "shark" must not turn into "share" */
  private right = new Set<string>();

  constructor(
    readonly pages: Page[],
    names: Iterable<string> = [],
  ) {
    for (const n of names) for (const w of plain(n).split(' ')) this.right.add(stem(w));
    for (const p of pages)
      for (const l of [0, 1] as const)
        for (const t of [p.say[l], p.next[l], p.more[l]]) for (const w of plain(t).split(' ')) this.right.add(stem(w));
    for (const p of pages) {
      if (this.byId.has(p.id)) throw new Error('two pages are called ' + p.id);
      this.byId.set(p.id, p);
    }
    for (const l of [0, 1, 2] as const) {
      const seen = new Map<string, Set<string>>();
      for (const page of pages)
        for (const text of page.ask[l]) {
          const bits = new Map<string, number>();
          for (const b of pieces(text, l)) {
            bits.set(b, 1);
            if (!seen.has(b)) seen.set(b, new Set());
            seen.get(b)!.add(page.id);
          }
          this.phrases[l].push({ page, bits, sum: 0, text: plain(text) });
        }
      // a word that many pages use says less about which page is meant
      const n = pages.length;
      for (const [b, s] of seen) this.worth[l].set(b, weightOf(b) * (0.2 + (1.3 * Math.log(1 + n / s.size)) / Math.log(1 + n)));
      for (const f of this.phrases[l]) {
        for (const b of f.bits.keys()) f.bits.set(b, this.worth[l].get(b)!);
        f.sum = [...f.bits.values()].reduce((a, b) => a + b, 0) || 1;
      }
    }
  }

  find(text: string, l: L, many = 1): Found[] {
    const known = this.worth[l],
      s = plain(text),
      ask = new Map<string, number>();
    for (const w of new Set(pieces(text, l))) {
      const k = known.has(w) ? w : l === 2 || this.right.has(w) ? null : meant(w, known.keys());
      if (k) ask.set(k, Math.max(ask.get(k) ?? 0, known.get(k)! * (k === w ? 1 : 0.85)));
      // a word that is in no book makes every page a little less likely
      else ask.set('-' + w, weightOf(w) * 0.8);
    }
    const all = [...ask.values()].reduce((a, b) => a + b, 0) || 1,
      // the word that says what the question is about
      main = Math.max(...ask.values()),
      key = [...ask].find(([b, v]) => v === main && !b.startsWith('-'))?.[0],
      best = new Map<string, Found>();
    for (const f of this.phrases[l]) {
      let both = 0,
        most = 0;
      for (const [b, v] of f.bits)
        if (ask.has(b)) {
          both += Math.min(v, ask.get(b)!);
          most = Math.max(most, v);
        }
      if (!both) continue;
      // when only small words are the same ("why does it get..."), it is another question
      const part = most < 0.45 && main > 0.6 ? 0.5 : key && !f.bits.has(key) ? 0.78 : 1,
        sure = f.text === s ? 1 : Math.min(0.98, 0.6 * (both / f.sum) + 0.4 * (both / all)) * part,
        old = best.get(f.page.id);
      if (!old || old.sure < sure) best.set(f.page.id, { page: f.page, sure, phrase: f.text });
    }
    return [...best.values()].sort((a, b) => b.sure - a.sure).slice(0, many);
  }
}
