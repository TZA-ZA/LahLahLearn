/* The styles of a page stay loaded when a child goes on to the next one. So a class name may belong to one part of the
   app only: the third place in the Hall of Fame once took on the size of a whole 3D game, because both were called "p3". */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const src = join(__dirname, '../src');
const files = (dir: string, kind: RegExp): string[] =>
  readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p, kind) : kind.test(p) ? [p] : [];
  });
const partOf = (f: string) => /\/features\/([^/]+)/.exec(f)?.[1] ?? 'app';

/** Pieces that are shared on purpose: the kit, the look of a lesson, a room, a printed paper, the round game buttons. */
const SHARED = /^(fx(-|$)|le(-|$)|rm(-|$)|gu-|sc-|mh-|se-row$|jr-full$|noanim$|lots$|me$)/;

it('a class name belongs to one part of the app', () => {
  const owner = new Map<string, Set<string>>();
  for (const f of [...files(join(src, 'features'), /\.css$/), ...files(join(src, 'styles/app'), /\.css$/)]) {
    const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\([^()]*\)/g, '');
    for (const m of css.matchAll(/(?:^|[{},])\s*\.([A-Za-z][\w-]*)/g)) {
      if (SHARED.test(m[1]!)) continue;
      if (!owner.has(m[1]!)) owner.set(m[1]!, new Set());
      owner.get(m[1]!)!.add(partOf(f));
    }
  }
  const twice = [...owner].filter(([, parts]) => parts.size > 1).map(([c, parts]) => `.${c}: ${[...parts].join(', ')}`);
  expect(twice).toEqual([]);

  const borrowed = new Set<string>();
  for (const f of files(join(src, 'features'), /\.tsx$/))
    for (const m of readFileSync(f, 'utf8').matchAll(/className=(?:"([^"]*)"|\{([^}]*)\})/g)) {
      const text = m[1] ?? [...m[2]!.matchAll(/'([^']*)'/g)].map(x => x[1]).join(' ');
      for (const c of text.match(/[A-Za-z][\w-]*/g) ?? []) {
        const of = owner.get(c);
        if (of && !of.has(partOf(f)) && !of.has('kit') && !of.has('app')) borrowed.add(`.${c} of ${[...of][0]} in ${partOf(f)}`);
      }
    }
  expect([...borrowed]).toEqual([]);
});

it('every page that fills the screen has colours for the dark', () => {
  const css = files(join(src, 'features'), /\.css$/)
    .map(f => readFileSync(f, 'utf8'))
    .join('\n');
  // the forest and the calm corner are night by themselves, and the questions for new families use the colours of the app
  const night = new Set(['ny']);
  const pages = new Set<string>();
  for (const f of files(join(src, 'features'), /\.tsx$/))
    for (const m of readFileSync(f, 'utf8').matchAll(/<Full\s[^>]*?className=(?:"([a-z]+)|\{'([a-z]+))/g)) pages.add(m[1] ?? m[2]!);
  expect(pages.size).toBeGreaterThan(6);
  expect([...pages].filter(c => !night.has(c) && !css.includes(`html[data-theme='dark'] .${c} {`))).toEqual([]);
});

it('every colour or size with a name is set somewhere', () => {
  // the 3D Journey is a page of its own and does not see the names of the app
  const code = files(src, /\.(tsx?|js)$/),
    names = (list: string[], re: RegExp) => new Set(list.flatMap(f => [...readFileSync(f, 'utf8').matchAll(re)].map(m => m[1]!)));
  const check = (css: string[], js: string[]) => {
    const set = names([...css, ...js], /(--[\w-]+)['"`]?(?: as string)?\]?\s*[:,]/g);
    return [...names(css, /var\(\s*(--[\w-]+)\s*\)/g)].filter(n => !set.has(n));
  };
  const journey = (f: string) => f.includes('journey');
  expect(check(files(join(src, 'styles/journey'), /\.css$/), code.filter(journey))).toEqual([]);
  expect(
    check(
      [...files(join(src, 'styles/app'), /\.css$/), ...files(join(src, 'features'), /\.css$/)],
      code.filter(f => !journey(f)),
    ),
  ).toEqual([]);
});
