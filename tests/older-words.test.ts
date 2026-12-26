import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../src/app/core/dom.js', () => ({ lsGet: () => null, lsSet: () => {}, toast: () => {} }));
vi.mock('../src/app/core/router.js', () => ({ route: () => {} }));
vi.mock('../src/app/core/segments.js', () => ({ segPill: () => {} }));
vi.mock('../src/features/kit/app', () => ({ language: () => 'en' }));

const root = join(__dirname, '..'),
  HOLE = '\u0001';
const files = (dir: string, kind: RegExp): string[] =>
  readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p, kind) : kind.test(p) ? [p] : [];
  });

let tr: (text: string, language: string) => string;
beforeAll(async () => {
  const m = await import('../src/app/i18n/translate.js');
  await m.loadLists();
  tr = m.tr as typeof tr;
});

/** All texts in a file of the older pages: between the tags and in the attributes of its HTML, and what it says or shows. */
function textsOf(file: string): string[] {
  const found: string[] = [],
    html = (s: string) => {
      const plain = s.replace(/<!--[\s\S]*?-->/g, '').replace(/<(style|script|svg)[\s\S]*?<\/\1>/g, '<b>');
      for (const m of plain.matchAll(/\s(?:placeholder|aria-label|title|alt)="([^"]*)"/g)) found.push(m[1]!);
      found.push(...plain.split(/<[^>]*>/));
    };
  const visit = (n: ts.Node) => {
    if (ts.isTemplateExpression(n))
      html(
        n.head.text +
          n.templateSpans.map(x => (/^(ic|buddySVG)\(|<svg/.test(x.expression.getText()) ? '<i>' : HOLE) + x.literal.text).join(''),
      );
    else if (ts.isNoSubstitutionTemplateLiteral(n)) html(n.text);
    else if (ts.isStringLiteral(n)) {
      const p = n.parent;
      if (/<[a-z]/.test(n.text)) html(n.text);
      else if (ts.isCallExpression(p) && /^(tr|toast|say)$/.test(p.expression.getText())) found.push(n.text);
      else if (ts.isBinaryExpression(p) && /\.(textContent|placeholder|title)$/.test(p.left.getText())) found.push(n.text);
    }
    ts.forEachChild(n, visit);
  };
  visit(ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JS));
  return found
    .map(x =>
      x
        .replace(/&amp;/g, '&')
        .replace(/&(rsquo|#39);/g, '’')
        .replace(/&quot;/g, '"')
        .replace(/&nbsp;/g, ' ')
        .replace(/&copy;/g, '©')
        .replace(/&minus;/g, '−')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(x => /[A-Za-z]{2}/.test(x.replaceAll(HOLE, '')));
}

/* Changing parts are tried with a number, a name and a class. */
const TRY = [
  ['5', '5', '5'],
  ['Mei', 'Mei', 'Mei'],
  ['Mei’s', 'Mei’s', 'Mei’s'],
  ['Seed class', '5', '5'],
  ['Mei', 'a lesson'],
  ['Mei', '3', 'Counting', '2', 's'],
  ['Family', '5,000', ''],
  ['5', 's'],
  ['1', ''],
  ['day'],
  ['b'],
  [''],
  ['Seed', 'Class'],
];
const fill = (x: string, v: string[]) => {
  let i = 0;
  return x.replaceAll(HOLE, () => v[i++] ?? '5');
};
const same = (x: string) => (x.includes(HOLE) ? TRY.every(v => tr(fill(x, v), 'ms') === fill(x, v)) : tr(x, 'ms') === x);

describe('older pages', () => {
  it('have all their words in Malay and Chinese', () => {
    // addresses, names and selectors are the same everywhere
    const own = new RegExp(
      [
        '^@?lahlahlearn$|@(example|gmail|clinic)\\.com|^https?:|^sk-|^[.#[]|\\[data-|\\[role=|->|^[\\w-]+=|<svg|<voice|^jr-|^--',
        '^(translate|saturate|left:|BEGIN:|(perspective|rotate[XY]?|scale[XY]?|matrix|polygon|drop-shadow)\\(|width:|.px )',
        '^(Pip( AI)?|Kai|OpenMoji|\\(CC BY-SA 4\\.0\\)|API URL|Status|Model|Aa|CC|0 min|.(Instagram|LinkedIn))$',
        // a mail to the team stays in English, and pieces that only stand inside a longer sentence
        '^Hello LahLahLearn|From: |^, . less$|^\\(includes',
      ].join('|'),
      'i',
    );
    const missing = files(join(root, 'src/app'), /\.js$/)
      .filter(f => !f.includes('/i18n/'))
      .flatMap(f =>
        textsOf(f)
          .filter(x => !own.test(x) && same(x))
          .map(x => f.slice(root.length + 9) + ': ' + x.replaceAll(HOLE, '…')),
      );
    expect([...new Set(missing)]).toEqual([]);
  });

  it('can say every message of the server', async () => {
    const { known } = await import('../src/features/kit/i18n');
    for (const f of files(join(root, 'src/features'), /(strings|words)\.ts$/)) await import(f);
    const read = (dir: string, kind: RegExp) =>
      files(join(root, dir), kind)
        .map(f => readFileSync(f, 'utf8'))
        .join('\n');
    const said = new Set<string>();
    for (const m of read('supabase/migrations', /\.sql$/).matchAll(/raise exception '((?:[^']|'')+)'/g))
      said.add(m[1]!.replaceAll("''", "'"));
    const server = read('supabase/functions', /(handler|http|clients)\.ts$/);
    for (const m of server.matchAll(/HttpError\(\s*\d+,\s*['"`]([^'"`\n]+)['"`]/g)) said.add(m[1]!);
    // only a programming mistake or the team's own page leads to these
    const never =
      /^(Unknown child|A child cannot move|Role changes|Only a parent can start the trial|bad setting|Missing |Expected a JSON|Server is missing|Use POST|Bad cron|Could not check Pip|This page is for the LahLahLearn team|That setting cannot|That value is|That does not look like an Anthropic|Please type a whole number|Could not save the setting)/;
    expect(said.size).toBeGreaterThan(60);
    expect([...said].filter(x => !never.test(x) && !known(x) && tr(x, 'ms') === x)).toEqual([]);
  });
});
