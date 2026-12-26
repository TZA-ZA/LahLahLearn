/* What Pip says and does after a child has said that somebody hurt them. The most important rule: when it may be somebody at home,
   the family is never told by itself. */
import { describe, expect, it } from 'vitest';
import { type Act, after, CHOICES, first, HELP, QUIET, type Step, silent, TEXT } from '../src/features/hurt/matter';
import type { Who } from '../src/features/hurt/words';

const STEPS = Object.keys(TEXT) as Step[],
  ACTS: Act[] = ['child', 'outside', 'home', 'unsaid', 'yes', 'no'];
/** every way through the talk that begins at this step */
function reach(from: Step): Set<string> {
  const seen = new Set<string>(),
    go = (s: Step): void => {
      if (seen.has(s)) return;
      seen.add(s);
      const quiet = silent(s);
      if (quiet) seen.add(quiet);
      for (const [a] of CHOICES[s] ?? []) {
        const n = after(s, a);
        if (n === 'tell') seen.add(n);
        else if (n) go(n);
      }
    };
  go(from);
  return seen;
}

describe('somebody hurt the child', () => {
  it('never tells the family when it is somebody at home', () => {
    expect(first('home')).toBe('home');
    expect([...reach('home')]).toEqual(['home']);
    expect(after('who', 'home')).toBe('home');
    expect(after('who', 'unsaid')).toBe('unsaid');
    expect([...reach('unsaid')]).toEqual(['unsaid']);
  });
  it('tells the family about another child or a grown-up from outside, unless the child says no', () => {
    for (const who of ['child', 'outside'] as Who[]) {
      expect(first(who)).toBe('offer');
      expect(after('who', who as Act)).toBe('offer');
    }
    expect(after('offer', 'yes')).toBe('tell');
    expect(after('offer', 'no')).toBe('kept');
    // a child who walks away has not said no
    expect(silent('offer')).toBe('tell');
  });
  it('asks first when it is a relative, and does nothing without an answer', () => {
    expect(first('relative')).toBe('ask');
    expect(after('ask', 'yes')).toBe('tell');
    expect(after('ask', 'no')).toBe('kept');
    expect(silent('ask')).toBe(null);
    expect(silent('who')).toBe(null);
  });
  it('asks who it was only once', () => {
    expect(first('unknown')).toBe('who');
    expect(CHOICES.who!.map(c => c[0])).toEqual(['child', 'outside', 'home', 'unsaid']);
    for (const s of STEPS.filter(x => x !== 'who')) for (const a of ACTS) expect(after(s, a), `${s} ${a}`).not.toBe('who');
  });
  it('shows the phone numbers whenever the family is not told', () => {
    for (const s of ['home', 'unsaid', 'kept'] as Step[]) {
      expect(HELP.has(s), s).toBe(true);
      for (const t of TEXT[s]) expect(t, s).toMatch(/15999[\s\S]*999/);
    }
  });
  it('is not read out loud when somebody at home could be meant', () => {
    for (const s of ['who', 'ask', 'home', 'unsaid', 'kept'] as Step[]) expect(QUIET.has(s), s).toBe(true);
    expect(QUIET.has('offer')).toBe(false);
  });
  it('speaks three languages in short sentences', () => {
    for (const s of STEPS) {
      expect(TEXT[s]).toHaveLength(3);
      expect(TEXT[s][2], s).toMatch(/\p{Script=Han}/u);
      expect(TEXT[s][1], s).not.toBe(TEXT[s][0]);
      for (const t of TEXT[s]) expect(t, s).not.toMatch(/[–—]/);
      for (const part of TEXT[s][0].split(/[.?!]/)) expect(part.trim().split(' ').length, `${s}: ${part}`).toBeLessThanOrEqual(22);
      for (const c of CHOICES[s] ?? []) expect(c[2], s).toHaveLength(3);
    }
  });
});
