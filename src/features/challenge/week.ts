import type { Topic } from '../questions';

const ROTATION: Topic[] = ['numbers', 'words', 'nature', 'patterns', 'feelings', 'world', 'mix'];
const DAY = 864e5;
const day = (d: Date) => d.toISOString().slice(0, 10);

export interface Competition {
  id: string;
  kind: 'world' | 'hosted';
  week: string | null;
  code?: string | null;
  title: string;
  topic: Topic;
  seed: number;
  starts_on: string;
  ends_on: string;
  host_name: string;
  mine?: boolean;
  open: boolean;
  entries?: number;
}

/** The week number that calendars use (ISO 8601, weeks start on Monday), in UTC. */
export function isoWeek(now: Date): { year: number; week: number; monday: Date } {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const monday = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY);
  const thursday = new Date(monday.getTime() + 3 * DAY);
  const year = thursday.getUTCFullYear();
  return { year, week: 1 + Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / (7 * DAY)), monday };
}

/** This week's world challenge, worked out on the device. The database makes exactly the same one (see challenge_now). */
export function worldWeek(now = new Date()): Competition {
  const { year, week, monday } = isoWeek(now);
  return {
    id: '',
    kind: 'world',
    week: `${year}-W${String(week).padStart(2, '0')}`,
    title: 'World challenge',
    topic: ROTATION[week % 7]!,
    seed: year * 100 + week,
    starts_on: day(monday),
    ends_on: day(new Date(monday.getTime() + 6 * DAY)),
    host_name: '',
    open: true,
  };
}

export const daysLeft = (c: Competition, now = new Date()): number =>
  Math.max(0, Math.ceil((Date.parse(c.ends_on + 'T00:00:00Z') + DAY - now.getTime()) / DAY));
