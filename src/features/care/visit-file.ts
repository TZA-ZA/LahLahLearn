/* "Add to calendar": a check-up as a file for the calendar of the phone. Names and notes are typed by people, so each stays on
   its own line, and the signs that mean something in such a file are marked as text. */

export interface Visit {
  when: number;
  note?: string;
}
const text = (x: string): string => x.replace(/\s+/g, ' ').replace(/[\\;,]/g, '\\$&');
const at = (t: number): string => new Date(t).toISOString().replace(/[-:]|\.\d+/g, '');

export function visitFile(a: Visit, title: string, about: string, now = Date.now()): string {
  const start = Number(a.when);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LahLahLearn//Care Circle//EN',
    'BEGIN:VEVENT',
    `UID:${start}@lahlahlearn`,
    `DTSTAMP:${at(now)}`,
    `DTSTART:${at(start)}`,
    `DTEND:${at(start + 3_600_000)}`,
    `SUMMARY:${text(title)}`,
    `DESCRIPTION:${text(a.note || about)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
