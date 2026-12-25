import { describe, expect, it } from 'vitest';
import { set_P } from '../src/app/core/state.js';
import { ageNow } from '../src/app/family/children.js';
import { START_PLAN } from '../src/app/billing/prices.js';
import { classFor, qCount, readsAloud, tidyProfile } from '../src/app/family/ways.js';

describe('a new child', () => {
  it('hears the questions until they can read sentences alone', () => {
    expect(readsAloud({ read: 'pre' })).toBe(true);
    expect(readsAloud({ read: 'words' })).toBe(true);
    expect(readsAloud({ read: 'sent' })).toBe(false);
  });
  it('is not surprised by a voice when quiet helps', () => {
    expect(readsAloud({ read: 'pre', ways: ['quiet'] })).toBe(false);
  });
  it('starts in the class that fits', () => {
    expect(classFor('pre', 7)).toBe(0);
    expect(classFor('words', 4)).toBe(1);
    expect(classFor('sent', 4)).toBe(1);
    expect(classFor('sent', 7)).toBe(2);
  });
  it('gets older every year', () => {
    const y = new Date().getFullYear();
    expect(ageNow({ ageN: 5, ageYr: y - 2 })).toBe(7);
    expect(ageNow({})).toBeNull();
  });
  it('has short lessons where that helps', () => {
    set_P({ age: '7-8', att: 10, ways: [] });
    expect(qCount()).toBe(8);
    set_P({ age: '7-8', att: 10, ways: ['short'] });
    expect(qCount()).toBe(4);
    set_P(null);
  });
});

describe('a profile from an earlier version', () => {
  const old = {
    vx: 1,
    name: 'Mei Tan',
    read: 'letters',
    gender: 'girl',
    names: { hero: true },
    diffs: ['autism', 'adhd'],
    traits: { react: ['meltdown'], energy: ['restless'], social: ['alone'], routine: ['sleep'], sens: ['light'], comm: 'cards' },
    sens: ['light'],
    tone: 'gentle',
    time: 'any',
    prefs: { voice: false },
  };
  it('keeps what helps and loses what was concluded about the child', () => {
    const p = tidyProfile(structuredClone(old));
    expect(p.ways).toEqual(['short', 'plain', 'calm', 'soft']);
    expect(p.comm).toBe('cards');
    expect(p.names.says).toBe('she');
    expect(p.prefs.voice).toBe(true);
    for (const k of ['diffs', 'traits', 'sens', 'gender', 'tone', 'time']) expect(p).not.toHaveProperty(k);
    expect(JSON.stringify(p)).not.toMatch(/autism|adhd|meltdown/);
  });
  it('gives a family back what the end of the old free week took away', () => {
    const over = tidyProfile({ ...structuredClone(old), plan: 'free', trialEnded: 1 } as never) as Record<string, unknown>;
    expect(over.plan).toBe(START_PLAN);
    expect(over).not.toHaveProperty('trialEnded');
    const running = tidyProfile({ ...structuredClone(old), plan: 'family', trial: { start: 1, end: 2 } } as never) as Record<
      string,
      unknown
    >;
    expect(running.plan).toBe(START_PLAN);
    expect(running).not.toHaveProperty('trial');
    // who chose the Free plan keeps it
    expect((tidyProfile({ ...structuredClone(old), plan: 'free' } as never) as Record<string, unknown>).plan).toBe('free');
  });
  it('is not changed twice', () => {
    const p = tidyProfile(structuredClone(old));
    p.ways = ['quiet'];
    p.prefs.voice = false;
    expect(tidyProfile(p).ways).toEqual(['quiet']);
    expect(p.prefs.voice).toBe(false);
  });
});
