/* The weekly report: the numbers, the three languages, and that a name cannot carry code into an email. */
import { describe, expect, it } from 'vitest';
import { langOf, reportEmail, reportText, summarise } from '../supabase/functions/_shared/report';

const NOW = new Date('2026-12-25T12:00:00Z'),
  TZ = 'Asia/Kuala_Lumpur';
const data = {
  mins: { '2026-12-25': 600, '2026-12-24': 300, '2026-12-10': 9000 },
  days: ['2026-12-25'],
  lessons: 4,
  cur: { lv: 1 },
  mastery: { read: 60.4, num: 40, pat: 80, feel: 20 },
  st: { read: [6, 5], num: [7, 3], pat: [9, 8], feel: [5, 1], know: [2, 2] },
  calm: 2,
  upsetN: { '2026-12-24': 1, '2026-11-01': 5 },
};

describe('the weekly report', () => {
  const c = summarise({ name: 'Aisyah' }, data, NOW, TZ);
  it('counts the last seven days only', () => {
    expect([c.minutes, c.days, c.upsets, c.cls]).toEqual([15, 2, 1, 1]);
  });
  it('never calls the same skill a strength and a worry', () => {
    expect(c.strong.map(x => x[0])).toEqual(['pat', 'read']);
    expect(c.help.map(x => x[0])).toEqual(['feel', 'num']);
    const one = summarise({}, { st: { read: [9, 9] }, mastery: { read: 50 } }, NOW, TZ);
    expect([one.strong.length, one.help.length]).toEqual([1, 0]);
  });
  it('says it in English, Malay and Chinese', () => {
    const en = reportText([c], 'en', NOW, TZ, { when: new Date('2026-12-28T02:00:00Z'), who: 'Dr Raj' });
    expect(en).toContain('Learning time: 15 minutes on 2 days');
    expect(en).toContain('Sprout class');
    expect(en).toContain('28 Dec 2026');
    expect(reportText([c], 'ms', NOW, TZ)).toContain('Masa belajar: 15 minit dalam 2 hari');
    expect(reportText([c], 'zh', NOW, TZ)).toContain('学习时间：2天，共15分钟');
    for (const l of ['en', 'ms', 'zh'] as const) expect(reportEmail([c], l, NOW, TZ).text).not.toMatch(/[{}]|undefined|NaN/);
  });
  it('works for a child who has not started', () => {
    for (const l of ['en', 'ms', 'zh'] as const) {
      const r = reportEmail([summarise({}, {}, NOW, TZ)], l, NOW, TZ);
      expect(r.text).not.toMatch(/undefined|NaN|\{/);
    }
    expect(langOf('xx')).toBe('en');
  });
  it('keeps names and notes as plain text', () => {
    const x = summarise({ name: '<img src=x onerror=alert(1)>' }, data, NOW, TZ);
    x.notes = '<script>1</script>';
    expect(reportEmail([x], 'en', NOW, TZ).html).not.toMatch(/<img|<script/);
  });
});
