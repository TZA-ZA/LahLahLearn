/* iPads from 2014 and 2015 stay on iPadOS 15, which cannot mix colours in a style sheet: a chosen button would lose its
   background there. This step of the build works every mix out with the light colours of the app and adds the result for
   those browsers only. src/shared/older.ts keeps them on the light look. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { AtRule, Container, Plugin, Rule } from 'postcss';

const NO_MIX = 'not (color: color-mix(in srgb, red, red))';
type Rgba = [r: number, g: number, b: number, a: number];
const NAMES: Record<string, Rgba> = { transparent: [0, 0, 0, 0], white: [255, 255, 255, 1], black: [0, 0, 0, 1] };

function read(file: string): Map<string, string> {
  const css = readFileSync(resolve(import.meta.dirname, '../src/styles', file), 'utf8'),
    first = /:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
  return new Map([...first.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(m => [m[1]!, m[2]!.trim()]));
}

function plain(text: string): Rgba | null {
  const s = text.trim().toLowerCase();
  if (NAMES[s]) return NAMES[s];
  const hex = /^#([0-9a-f]{3,8})$/.exec(s)?.[1];
  if (hex) {
    const f = hex.length < 5 ? [...hex].map(c => c + c).join('') : hex,
      n = (i: number) => parseInt(f.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), f.length > 6 ? n(6) / 255 : 1];
  }
  const rgb = /^rgba?\(([^)]+)\)$/
    .exec(s)?.[1]
    ?.split(/[\s,/]+/)
    .map(x => (x.endsWith('%') ? parseFloat(x) / 100 : Number(x)));
  return rgb && rgb.length >= 3 && rgb.every(x => !Number.isNaN(x)) ? [rgb[0]!, rgb[1]!, rgb[2]!, rgb[3] ?? 1] : null;
}
/** splits at commas that are not inside brackets */
function split(s: string): string[] {
  const out = [''];
  let depth = 0;
  for (const c of s) {
    if (c === '(') depth++;
    if (c === ')') depth--;
    if (c === ',' && !depth) out.push('');
    else out[out.length - 1] += c;
  }
  return out.map(x => x.trim());
}

export function work(text: string, vars: Map<string, string>): Rgba | null {
  const s = text.trim(),
    v = /^var\((--[\w-]+)(?:\s*,\s*(.+))?\)$/s.exec(s);
  if (v) return vars.has(v[1]!) ? work(vars.get(v[1]!)!, vars) : v[2] ? work(v[2], vars) : null;
  const m = /^color-mix\(in srgb\s*,(.+)\)$/s.exec(s);
  if (!m) return plain(s);
  const [x, y] = split(m[1]!).map(p => {
    const q = /\s+([\d.]+)%$/.exec(p);
    return { c: work(q ? p.slice(0, q.index) : p, vars), p: q ? Number(q[1]) / 100 : null };
  });
  if (!x || !y) return null;
  const a = x.p ?? (y.p === null ? 0.5 : 1 - y.p),
    b = y.p ?? 1 - a;
  // a colour that is only known on the page: the other one alone is closer than nothing
  if (!x.c || !y.c) return x.c ?? y.c;
  const alpha = x.c[3] * a + y.c[3] * b,
    mix = (i: 0 | 1 | 2) => (alpha ? (x.c![i] * x.c![3] * a + y.c![i] * y.c![3] * b) / alpha : 0);
  return [mix(0), mix(1), mix(2), alpha * Math.min(1, a + b)];
}
const show = (c: Rgba): string => `rgba(${c.slice(0, 3).map(Math.round).join(', ')}, ${+c[3].toFixed(3)})`;

/** every color-mix(…) in a value, worked out; null when one of them cannot be */
export function plainValue(value: string, vars: Map<string, string>): string | null {
  let out = '',
    rest = value;
  for (;;) {
    const at = rest.indexOf('color-mix(');
    if (at < 0) return out + rest;
    let depth = 0,
      end = at + 9;
    do {
      if (rest[end] === '(') depth++;
      if (rest[end] === ')') depth--;
      end++;
    } while (depth && end < rest.length);
    const c = work(rest.slice(at, end), vars);
    if (!c) return null;
    out += rest.slice(0, at) + show(c);
    rest = rest.slice(end);
  }
}

const inDark = (r: Rule): boolean => {
  if (/data-theme=['"]?dark/.test(r.selector)) return true;
  for (let p: Container | undefined = r.parent as Container | undefined; p; p = p.parent as Container | undefined)
    if (
      p.type === 'atrule' &&
      /prefers-color-scheme:\s*dark|keyframes/.test((p as unknown as AtRule).name + (p as unknown as AtRule).params)
    )
      return true;
  return false;
};

export function plainColours(): Plugin {
  const app = read('app/tokens.css'),
    game = new Map([...app, ...read('journey/base.css')]);
  return {
    postcssPlugin: 'plain-colours',
    OnceExit(root, { atRule }) {
      const vars = /styles\/journey\//.test(root.source?.input.file ?? '') ? game : app,
        rules: Rule[] = [];
      root.walkRules(r => {
        if (!inDark(r) && r.nodes.some(d => d.type === 'decl' && d.value.includes('color-mix('))) rules.push(r);
      });
      for (const r of rules) {
        const copy = r.clone({ nodes: [] });
        for (const d of r.nodes)
          if (d.type === 'decl' && d.value.includes('color-mix(')) {
            const value = plainValue(d.value, vars);
            if (value) copy.append(d.clone({ value }));
          }
        if (copy.nodes.length) {
          const box = atRule({ name: 'supports', params: NO_MIX });
          box.append(copy);
          r.after(box);
        }
      }
    },
  };
}
