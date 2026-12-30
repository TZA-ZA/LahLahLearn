import { describe, expect, it } from 'vitest';
import { MANNER, type Mood, moodOf, moodOfAll, SPEAK } from '../src/features/kit/mood';

describe('the feeling in a sentence', () => {
  const list: [Mood, string[]][] = [
    ['wow', ['Hooray!', 'Wow, you did it!', 'Syabas!', '太棒了！']],
    ['cheer', ['Well done.', 'Hello!', 'That is right.', 'I am so happy to see you.', 'Bagus!', '你好']],
    ['gentle', ['It is okay.', 'I am sorry.', 'Not quite.', 'Try again.', 'The bear is sad.', 'Jangan risau.', '没关系']],
    ['calm', ['Breathe in slowly.', 'Close your eyes.', 'Let us rest.', 'Tarik nafas.', '慢慢来']],
    ['ask', ['Which one is red?', 'How many apples are there?', 'Yang mana merah?', '哪一个是红色的？']],
    ['plain', ['Tap each one.', 'This is the letter B.', 'A square has four sides.']],
  ];
  for (const [mood, all] of list)
    it(`hears "${mood}"`, () => {
      for (const s of all) expect(`${s} ${moodOf(s)}`).toBe(`${s} ${mood}`);
    });
  it('asks kindly about something sad', () => {
    expect(moodOf('Are you scared?')).toBe('gentle');
  });
  it('gives a quiet sentence of a story a melody', () => {
    expect(moodOf('The little boat went over the sea.', true)).toBe('tell');
    expect(moodOf('The little boat went over the sea.')).toBe('plain');
  });
  it('comforts first when a text holds two feelings', () => {
    expect(moodOfAll('Hello! Do not worry. We try again.')).toBe('gentle');
    expect(moodOfAll('This is a cat. Well done!')).toBe('cheer');
    expect(moodOfAll('This is a cat.')).toBe('plain');
  });
  it('is slowest and quietest when calm, and never shouts', () => {
    for (const m of Object.keys(SPEAK) as Mood[]) {
      expect(SPEAK[m].loud).toBeLessThanOrEqual(1);
      if (m !== 'calm') {
        expect(SPEAK[m].rate).toBeGreaterThan(SPEAK.calm.rate);
        expect(SPEAK[m].loud).toBeGreaterThan(SPEAK.calm.loud);
      }
      expect(MANNER[m]).toBeTruthy();
    }
    expect(SPEAK.wow.pitch).toBeGreaterThan(SPEAK.gentle.pitch);
  });
});
