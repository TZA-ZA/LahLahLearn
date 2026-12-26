/* "Add to calendar" makes a file. Names and notes come from people, so they may not break out of their line. */
import { expect, it } from 'vitest';
import { visitFile } from '../src/features/care/visit-file';

const lines = (note: string, title: string): string[] =>
  visitFile({ when: Date.UTC(2027, 0, 4, 2, 30), note }, title, 'LahLahLearn check-up', 0).split('\r\n');

it('holds the time, the child and the therapist', () => {
  const x = lines('Bring the picture cards', 'Check-up for Mei with Ms Lim');
  expect(x).toContain('DTSTART:20270104T023000Z');
  expect(x).toContain('DTEND:20270104T033000Z');
  expect(x).toContain('SUMMARY:Check-up for Mei with Ms Lim');
  expect(x).toContain('DESCRIPTION:Bring the picture cards');
  // some calendars refuse a file that does not say who made it
  expect(x.some(l => l.startsWith('PRODID:'))).toBe(true);
});
it('keeps every text on its own line', () => {
  const x = lines('a; b, c\\d\nATTACH:http://bad.example', 'Mei\nURL:http://bad.example\r\nEND:VEVENT\r\nBEGIN:VEVENT');
  expect(x.filter(l => /^(BEGIN|END):VEVENT/.test(l))).toHaveLength(2);
  expect(x.some(l => /^(URL|ATTACH)/.test(l))).toBe(false);
  expect(x.find(l => l.startsWith('DESCRIPTION:'))).toBe('DESCRIPTION:a\\; b\\, c\\\\d ATTACH:http://bad.example');
});
