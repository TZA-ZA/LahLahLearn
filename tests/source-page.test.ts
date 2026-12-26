/* GitHub Pages can be set to show the source itself. That cannot run in a browser, so its visitors are sent to the real site. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { finished } from '../tools/headers';

describe('the start page', () => {
  const source = readFileSync('index.html', 'utf8');
  it('sends visitors of the unbuilt copy on GitHub Pages to lahlahlearn.com, with the page they wanted', () => {
    const code = /<script data-source-only>([\s\S]*?)<\/script>/.exec(source)![1]!,
      visit = (hostname: string, hash = ''): string[] => {
        const went: string[] = [];
        new Function('location', code)({ hostname, hash, replace: (u: string) => went.push(u) });
        return went;
      };
    expect(visit('tza-za.github.io', '#dashboard')).toEqual(['https://lahlahlearn.com/#dashboard']);
    expect(visit('lahlahlearn.com')).toEqual([]);
    expect(visit('localhost')).toEqual([]);
  });
  it('has nothing of that when it is built, because the policy allows no script inside a page', () => {
    const html = finished(source);
    expect(html).not.toMatch(/source-only|Only in the source|github\.io/);
    expect(html).toContain('<title>LahLahLearn');
    expect(html.match(/<script(?![^>]*(src=|ld\+json))/g)).toBeNull();
  });
});
