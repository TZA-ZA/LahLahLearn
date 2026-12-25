import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PETS, animalById } from '../src/features/pip/animals';
import { digits, numbers } from '../src/features/pip/numbers';
import { langOf, meant, plain } from '../src/features/pip/text';

describe('Pip reads numbers', () => {
  it('in words, in three languages', () => {
    expect(digits('twenty five and one hundred and three')).toBe('25 and 103');
    expect(digits('a hundred')).toBe('100');
    expect(digits('seven three')).toBe('7 3');
    expect(digits('dua puluh lima tambah tiga belas')).toBe('25 tambah 13');
    expect(digits('seratus dua puluh satu')).toBe('121');
    expect(digits('二十五加十三').replace(/\s+/g, ' ').trim()).toBe('25 加 13');
    expect(digits('一百零三').trim()).toBe('103');
  });
  it('works sums out and shows how', () => {
    const cases: [string, 0 | 1 | 2, RegExp][] = [
      ['what is 7 + 5?', 0, /= 12\b.*8, 9, 10, 11, 12/],
      ['how much is nine plus eight', 0, /= 17\b/],
      ['12 take away 4', 0, /= 8\b/],
      ['34+27', 0, /= 61\b.*50.*11/],
      ['6 x 4', 0, /= 24\b/],
      ['20 divided by 5', 0, /= 4\b/],
      ['17 / 5', 0, /3 with 2 left over/],
      ['5 / 0', 0, /no answer/],
      ['2 + 3 x 4', 0, /= 14\b/],
      ['3 + 4 - 2', 0, /= 5\b/],
      ['what plus 3 is 7', 0, /missing number is 4/],
      ['5 + ? = 9', 0, /missing number is 4\b/],
      ['__ + 3 = 10', 0, /missing number is 7\b/],
      ['10 - ? = 6', 0, /missing number is 4\b/],
      ['tiga tambah dua', 1, /= 5\b/],
      ['berapa 12 tolak 5?', 1, /= 7\b/],
      ['8加7等于多少', 2, /= 15/],
      ['六乘三', 2, /= 18/],
      ['I have 5 apples and I eat 2. How many are left?', 0, /answer is 3\b/],
      ['Ali has 3 cars. He gets 4 more. How many now?', 0, /answer is 7\b/],
      ['there are 4 bags with 5 sweets each. how many sweets?', 0, /answer is 20\b/],
      ['12 cookies shared between 3 friends, how many each', 0, /4\b/],
      ['Saya ada 6 epal. Saya makan 2. Berapa tinggal?', 1, /Jawapannya 4\b/],
      ['which is bigger 7 or 9', 0, /^9 is bigger/],
      ['is 12 smaller than 21', 0, /^12 is smaller/],
      ['what comes after 19', 0, /comes 20/],
      ['what number is before 10', 0, /comes 9\b/],
      ['what is between 4 and 6', 0, /^5 is between/],
      ['half of 10', 0, /is 5\b/],
      ['double 8', 0, /is 16\b/],
      ['is 7 odd or even', 0, /odd/],
      ['count to 10', 0, /^1, 2, 3, 4, 5, 6, 7, 8, 9, 10/],
      ['count backwards from 5', 0, /^5, 4, 3, 2, 1, 0/],
      ['count in 5s to 30', 0, /^5, 10, 15, 20, 25, 30/],
      ['the 3 times table', 0, /3, 6, 9, 12/],
      ['what is 34', 0, /3 tens and 4 ones/],
    ];
    for (const [q, l, a] of cases) expect(numbers(q, l)?.text ?? 'nothing', q).toMatch(a);
  });
  it('leaves other questions alone', () => {
    for (const q of ['how many legs does a spider have', 'I am 5 years old', 'my birthday is on 12 may', 'tell me a story about 3 bears'])
      expect(numbers(q, 0), q).toBe(null);
  });
});

describe('Pip reads words', () => {
  it('knows the language', () => {
    expect(langOf('kenapa langit biru', 0)).toBe(1);
    expect(langOf('why is the sky blue', 1)).toBe(0);
    expect(langOf('天空为什么是蓝色的', 0)).toBe(2);
    expect(langOf('dinosaur', 1)).toBe(1);
  });
  it('understands wobbly spelling', () => {
    expect(plain("wat's ur name?")).toBe('what is your name');
    expect(meant('elefant', ['elephant', 'eleven', 'planet'])).toBe('elephant');
    expect(meant('dinasor', ['dinosaur', 'doctor'])).toBe('dinosaur');
    expect(meant('cat', ['car'])).toBe(null);
  });
});

describe('the animals to tap', () => {
  it('are all known to Pip and have a picture', () => {
    for (const a of PETS) {
      expect(animalById(a), a).toBeTruthy();
      expect(existsSync(`public/assets/things/${a}.webp`), a).toBe(true);
    }
  });
});
