import { describe, expect, it } from 'vitest';
import { mergeProfile, mergeProgress } from '../src/features/offline/merge';

const start = {
  pts: 20,
  lessons: 10,
  streak: 2,
  best: 4,
  last: '2026-12-20',
  days: ['2026-12-19', '2026-12-20'],
  mins: { '2026-12-19': 600, '2026-12-20': 400 },
  mastery: { read: 40, num: 50 },
  st: { read: [10, 12] },
  month: { m: '2026-12', pts: 9 },
  sd: { d: '2026-12-20', n: 3 },
  cur: { lv: 0, done: { a1: true }, best: { 0: 6 } },
  wear: { on: { hat: 'crown' }, got: { crown: 1 } },
  rw: { got: { tree: 1 }, put: { tree: [1, 2, 0] }, hat: '', pal: '' },
  journey: JSON.stringify({ gems: 10, owned: { kite: 1 }, stop: 12 }),
  notes: 'Likes cats',
};
const copy = () => JSON.parse(JSON.stringify(start)) as typeof start & Record<string, never>;

describe('one child on two devices', () => {
  it('changes nothing when nothing changed', () => {
    expect(mergeProgress(start, copy(), copy())).toEqual(start);
    expect(mergeProgress(null, copy(), copy())).toEqual(start);
  });

  it('keeps the learning of both', () => {
    // the tablet, without internet on the 21st and 22nd
    const tablet = copy();
    Object.assign(tablet, { pts: 23, lessons: 13, streak: 4, last: '2026-12-22', days: [...start.days, '2026-12-21', '2026-12-22'] });
    Object.assign(tablet.mins, { '2026-12-21': 500, '2026-12-22': 320 });
    tablet.mastery.read = 48;
    tablet.st.read = [14, 17];
    tablet.month.pts = 12;
    Object.assign(tablet.cur.done, { a2: true });
    tablet.journey = JSON.stringify({ gems: 15, owned: { kite: 1, boat: 1 }, stop: 15 });
    Object.assign(tablet.wear.got, { cape: 2 });
    // the phone, online on the 22nd
    const phone = copy();
    Object.assign(phone, {
      pts: 21,
      lessons: 11,
      streak: 1,
      last: '2026-12-22',
      days: [...start.days, '2026-12-22'],
      notes: 'Likes cats and trains',
    });
    Object.assign(phone.mins, { '2026-12-22': 300 });
    phone.mastery.read = 42;
    phone.mastery.num = 47;
    phone.st.read = [11, 13];
    phone.month.pts = 10;
    phone.journey = JSON.stringify({ gems: 4, owned: { kite: 1, tent: 1 }, stop: 13 });

    for (const both of [mergeProgress(start, tablet, phone), mergeProgress(start, phone, tablet)]) {
      expect(both.pts).toBe(24);
      expect(both.lessons).toBe(14);
      expect(both.month).toEqual({ m: '2026-12', pts: 13 });
      expect(both.mins).toEqual({ '2026-12-19': 600, '2026-12-20': 400, '2026-12-21': 500, '2026-12-22': 620 });
      expect(both.mastery).toEqual({ read: 50, num: 47 });
      expect(both.st).toEqual({ read: [15, 18] });
      expect(both.days).toEqual(['2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22']);
      expect(both.streak).toBe(4);
      expect(both.cur).toEqual({ lv: 0, done: { a1: true, a2: true }, best: { 0: 6 } });
      expect(both.notes).toBe('Likes cats and trains');
      expect(both.wear).toEqual({ on: { hat: 'crown' }, got: { crown: 1, cape: 2 } });
      const j = JSON.parse(both.journey as string) as { gems: number; stop: number; owned: Record<string, number> };
      expect(j.owned).toEqual({ kite: 1, boat: 1, tent: 1 });
      expect(j.stop).toBe(15);
    }
  });

  it('never counts the same thing twice', () => {
    const tablet = Object.assign(copy(), { pts: 25 });
    const once = mergeProgress(start, tablet, copy());
    expect(once.pts).toBe(25);
    // sent again after the server already has it
    expect(mergeProgress(once, once, once).pts).toBe(25);
    expect(mergeProgress(null, tablet, once).pts).toBe(25);
    // one answer on each device is two answers, although both now show the same number
    const a = Object.assign(copy(), { pts: 21, notes: 'a' }),
      b = Object.assign(copy(), { pts: 21, notes: 'b' });
    expect(mergeProgress(start, a, b).pts).toBe(22);
    expect(mergeProgress(null, a, b).pts).toBe(21);
  });

  it('takes the newer day for what is counted per day', () => {
    const tablet = Object.assign(copy(), { sd: { d: '2026-12-21', n: 1 } });
    const phone = Object.assign(copy(), { sd: { d: '2026-12-22', n: 2 } });
    expect(mergeProgress(start, tablet, phone).sd).toEqual({ d: '2026-12-22', n: 2 });
    const later = Object.assign(copy(), { sd: { d: '2026-12-22', n: 1 } });
    expect(mergeProgress(start, later, phone).sd).toEqual({ d: '2026-12-22', n: 3 });
    const jan = (pts: number) => Object.assign(copy(), { month: { m: '2027-01', pts } });
    expect(mergeProgress(start, jan(2), jan(3)).month).toEqual({ m: '2027-01', pts: 5 });
    expect(mergeProgress(null, jan(2), jan(3)).month).toEqual({ m: '2027-01', pts: 3 });
  });

  it('keeps removed things removed and treats a position as one value', () => {
    const tablet = copy();
    tablet.wear.on = {} as never;
    tablet.rw.put = { tree: [5, 6, 1] };
    const phone = copy();
    phone.rw.put = { tree: [9, 9, 9] };
    const both = mergeProgress(start, tablet, phone);
    expect(both.wear).toEqual({ on: {}, got: { crown: 1 } });
    expect(both.rw).toMatchObject({ put: { tree: [5, 6, 1] } });
  });

  it('puts two profiles together field by field', () => {
    const was = { name: 'Aisha', buddy: 'pip', prefs: { voice: false, big: false } };
    expect(mergeProfile(was, { ...was, buddy: 'fox' }, { ...was, prefs: { voice: true, big: false } })).toEqual({
      name: 'Aisha',
      buddy: 'fox',
      prefs: { voice: true, big: false },
    });
  });
});
