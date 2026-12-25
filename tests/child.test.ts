import { describe, expect, it } from 'vitest';
import { ageNow, readsAloud } from '../src/app/family/children.js';

describe('a new child', () => {
  it('hears the questions until they can read a sentence alone', () => {
    expect(readsAloud({ sentence: 'no' })).toBe(true);
    expect(readsAloud({ sentence: 'help' })).toBe(true);
    expect(readsAloud({})).toBe(true);
    expect(readsAloud({ sentence: 'yes' })).toBe(false);
    expect(readsAloud({ read: 'sent' })).toBe(false);
  });
  it('is not surprised by a voice when sudden sounds are hard', () => {
    expect(readsAloud({ sentence: 'no', sens: ['light', 'sound'] })).toBe(false);
  });
  it('gets older every year', () => {
    const y = new Date().getFullYear();
    expect(ageNow({ ageN: 5, ageYr: y - 2 })).toBe(7);
    expect(ageNow({})).toBeNull();
  });
});
