import { readFileSync } from 'node:fs';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';
import { plainColours, plainValue, work } from '../tools/plain-colours';

const vars = new Map([
  ['--brand', '#3f7a58'],
  ['--surf', '#fff'],
  ['--line', 'rgba(31, 43, 34, 0.13)'],
  ['--soft', 'color-mix(in srgb, var(--brand) 50%, var(--surf))'],
]);

describe('colours for browsers that cannot mix them', () => {
  it('are worked out as a browser would', () => {
    expect(plainValue('color-mix(in srgb, #000 50%, #fff)', vars)).toBe('rgba(128, 128, 128, 1)');
    expect(plainValue('color-mix(in srgb, var(--brand) 16%, var(--surf))', vars)).toBe('rgba(224, 234, 228, 1)');
    expect(plainValue('color-mix(in srgb, #ff0000 30%, transparent)', vars)).toBe('rgba(255, 0, 0, 0.3)');
    expect(plainValue('1px solid color-mix(in srgb, var(--soft) 50%, var(--surf))', vars)).toBe('1px solid rgba(207, 222, 213, 1)');
  });
  it('take the colour that is known when the other is set on the page', () => {
    expect(work('color-mix(in srgb, var(--c) 20%, var(--surf))', vars)).toEqual([255, 255, 255, 1]);
    expect(plainValue('var(--c)', vars)).toBe('var(--c)');
  });
  it('are added for those browsers only, and not for the dark look', async () => {
    const css = `.a{color:red;background:color-mix(in srgb, #000 50%, #fff)} :root[data-theme='dark'] .a{background:color-mix(in srgb, #000 50%, #fff)}`,
      out = (await postcss([plainColours()]).process(css, { from: 'x.css' })).css;
    expect(out.match(/@supports not/g)).toHaveLength(1);
    expect(out).toContain('.a{background:rgba(128, 128, 128, 1)}');
  });
  it('knows the colours of the app', () => {
    const css = readFileSync('src/styles/app/tokens.css', 'utf8');
    expect(/--brand:\s*#[0-9a-f]{6}/.test(css)).toBe(true);
  });
});
