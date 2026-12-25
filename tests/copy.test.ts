/* "A copy of your data" must hold everything, stay readable, and never run anything that somebody typed into a field. */
import { describe, expect, it } from 'vitest';
import { pageOf } from '../src/features/settings/copy';

describe('the copy of the data', () => {
  const page = pageOf(
    [
      {
        title: 'Children',
        rows: [
          {
            id: 'k1',
            display_name: '<img src=x onerror=alert(1)>',
            profile: { interests: ['trains', 'space'], traits: { sound: "it's loud" } },
          },
        ],
      },
      { title: 'Shared notes', rows: [] },
    ],
    new Date('2026-12-25T12:00:00Z'),
  );
  it('shows what is inside', () => {
    expect(page).toContain('trains, space');
    expect(page).toContain('it&#39;s loud');
    expect(page).toContain('Nothing is kept here.');
  });
  it('is plain text for the browser', () => {
    expect(page).not.toMatch(/<img|<script/);
    expect(page).toContain("default-src 'none'");
  });
  it('carries the same data for a program', () => {
    const json = decodeURIComponent(/href="data:application\/json;charset=utf-8,([^"]+)"/.exec(page)![1]!);
    expect(JSON.parse(json).Children[0].profile.interests).toEqual(['trains', 'space']);
  });
});
