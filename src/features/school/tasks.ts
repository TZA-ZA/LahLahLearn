import { CURR } from '../../app/learn/curriculum.js';

export interface Task {
  route: string;
  title: string;
  group: string;
}

/** Everything a teacher can give as homework. The titles are translated when they are shown. */
export const TASKS: Task[] = [
  { route: 'signs', title: 'Hand signs', group: 'For everyone' },
  { route: 'learn-grow-emo', title: 'Feelings', group: 'For everyone' },
  { route: 'learn-grow-talk', title: 'Talking', group: 'For everyone' },
  { route: 'learn-make-write', title: 'Writing', group: 'For everyone' },
  { route: 'challenge', title: 'World challenge', group: 'For everyone' },
  { route: 'clips', title: 'Clips', group: 'For everyone' },
  ...CURR.flatMap(l => l.units.map(u => ({ route: 'learn-cu-' + u.id, title: u.n, group: l.cls }))),
];

export const taskTitle = (route: string): string | undefined => TASKS.find(x => x.route === route)?.title;
