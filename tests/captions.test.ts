import { describe, expect, it } from 'vitest';
import { shortL } from '../src/app/learn/ask.js';

describe('the word under a picture button', () => {
  it('is the whole name when that is short', () => {
    expect(['All about me', 'Let us talk', 'Act it out', 'Numbers'].map(shortL)).toEqual([
      'All about me',
      'Let us talk',
      'Act it out',
      'Numbers',
    ]);
  });
  it('never ends in the middle of a thought', () => {
    expect(shortL('Feelings in real life')).toBe('Feelings');
    expect(shortL('Letters and their sounds')).toBe('Letters');
    expect(shortL('Move breaks for everybody')).toBe('Move breaks');
    expect(shortL('')).toBe('');
  });
});
