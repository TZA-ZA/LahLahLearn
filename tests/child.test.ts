import { afterEach, describe, expect, it } from 'vitest';
import { set_P } from '../src/app/core/state.js';
import { ageNow } from '../src/app/family/children.js';
import { noGuess, qCount, way } from '../src/app/family/ways.js';
import { needs } from '../src/app/learn/support.js';

const answers = {
  react: ['meltdown'],
  energy: ['restless', 'distracted'],
  social: ['alone'],
  routine: ['sleep'],
  sens: ['light'],
  comm: 'words',
};
const kid = (traits: Partial<typeof answers> = {}, more = {}) =>
  set_P({ age: '7-8', att: 10, traits: { react: [], energy: [], social: [], routine: [], sens: [], comm: 'speaks', ...traits }, ...more });
afterEach(() => set_P(null));

describe('a child', () => {
  it('gets older every year', () => {
    const y = new Date().getFullYear();
    expect(ageNow({ ageN: 5, ageYr: y - 2 })).toBe(7);
    expect(ageNow({})).toBeNull();
  });
  it('has short lessons where that helps', () => {
    kid();
    expect(qCount()).toBe(8);
    kid({ energy: ['restless'] });
    expect(qCount()).toBe(4);
  });
});

describe('what the parent answered at sign-up', () => {
  it('decides how the app speaks and when it offers a break', () => {
    kid(answers);
    expect(['short', 'plain', 'calm', 'soft', 'quiet'].filter(k => way(k))).toEqual(['short', 'plain', 'calm', 'soft']);
    expect(needs()).toEqual({ plain: true, quick: true, deaf: false });
    kid();
    expect(['short', 'plain', 'calm', 'soft', 'quiet'].filter(k => way(k))).toEqual([]);
    expect(needs()).toEqual({ plain: false, quick: false, deaf: false });
  });
  it('brings plain words and signs for a child who signs', () => {
    kid({ comm: 'sign' });
    expect(way('plain')).toBe(true);
    expect(needs().deaf).toBe(true);
  });
  it('is never kept as the name of a condition', () => {
    const old = { name: 'Mei', diffs: ['autism', 'adhd'], traits: answers };
    expect(JSON.stringify(noGuess(old))).not.toMatch(/diffs|autism|adhd/);
    expect(noGuess(old).traits).toBe(answers);
    expect(noGuess(null)).toBeNull();
  });
});
