import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import dictionary from '../src/app/i18n/dictionary.json';

vi.mock('../src/features/kit/app', () => ({ language: () => 'en' }));
vi.mock('../src/app/i18n/translate.js', () => ({ tr: (x: string) => x }));

const root = join(__dirname, '../src/features');
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [];
  });

/* Every sentence a new screen shows has to exist in Malay and Chinese. */
describe('new screens', () => {
  it('have all their words in three languages', async () => {
    const { known } = await import('../src/features/kit/i18n');
    for (const f of files(root)) if (/(strings|words)\.ts$/.test(f)) await import(f);
    // names of languages and of people are the same everywhere
    const own = new Set(['PBKDF2', 'SHA-256', 'Bahasa Malaysia', 'English', 'Aisyah', 'Nurul', 'Wei Han']);
    const missing: string[] = [];
    const said = /\bt\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g;
    // names kept in tables and shown through t(x.name)
    const named = /\b(?:name|label|title|place|hint|text):\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g;
    for (const f of files(root)) {
      // English sentences in the lessons are what the child is learning; lessons.test.ts checks the rest
      if (/(strings|words|types|brain|games|tale)\.ts$|\/data\/|\/lesson\/units\//.test(f)) continue;
      const src = readFileSync(f, 'utf8');
      for (const re of [said, named])
        for (const m of src.matchAll(re)) {
          const x = (m[1] ?? m[2] ?? '').replace(/\\(.)/g, '$1');
          if (!x || !/[A-Za-z]{2}/.test(x) || known(x) || x in dictionary || own.has(x)) continue;
          missing.push(f.slice(root.length + 1) + ': ' + x);
        }
    }
    expect([...new Set(missing)]).toEqual([]);
  });
});
