/* A made-up school that lives in this browser tab only, so anybody can try the school pages without an account.
   Nobody in it is a real person, and nothing is saved. */
import { t } from '../kit/i18n';
import type { Api, Homework, Klass, Mark, Notice, Person, Plan, Pupil, Register } from './types';

const DAY = 864e5;
export const dayKey = (d = new Date()): string => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
export const ago = (n: number): string => dayKey(new Date(Date.now() - n * DAY));
/** The last days on which schools are open, newest first. Today is left out. */
export function schoolDays(n: number, from = new Date()): string[] {
  const out: string[] = [];
  for (let i = 1; out.length < n; i++) {
    const d = new Date(from.getTime() - i * DAY);
    if (d.getDay() % 6) out.push(dayKey(d));
  }
  return out;
}

const pupil = (id: string, name: string, buddy: Pupil['buddy'], wear: Pupil['wear'], n: number[], mastery: number[], signs = 0): Pupil => ({
  id,
  name,
  buddy,
  wear,
  share: true,
  minutes: n[0]!,
  days: n[1]!,
  last: ago(n[2]!),
  lessons: n[3]!,
  stars: n[4]!,
  mastery: Object.fromEntries(['read', 'num', 'pat', 'feel', 'know', 'att', 'talk'].map((k, i) => [k, mastery[i]!])),
  signs: signs ? { asl: Object.fromEntries(Array.from({ length: signs }, (_, i) => ['s' + i, 1])) } : {},
});

export function exampleSchool(): Api {
  const wait = <T>(v: T): Promise<T> => new Promise(r => setTimeout(() => r(structuredClone(v)), 90));
  const S = 'example';
  const people: Person[] = [
    { user_id: 'me', role: 'staff', display_name: 'Puan Rosnah', approved: true },
    { user_id: 't1', role: 'teacher', display_name: 'Cikgu Farah', approved: true },
    { user_id: 't2', role: 'teacher', display_name: 'Mr Lim', approved: true },
    { user_id: 't3', role: 'teacher', display_name: 'Ms Priya', approved: false },
  ];
  const classes: Klass[] = [
    { id: 'c1', school_id: S, name: 'Bright Stars', teacher_id: 't1', archived: false },
    { id: 'c2', school_id: S, name: 'Little Turtles', teacher_id: 't2', archived: false },
  ];
  const kids: Record<string, Pupil[]> = {
    c1: [
      pupil('k1', 'Aisyah', 'pip', { outfit: 'baju-kurung' }, [64, 5, 0, 31, 212], [72, 58, 66, 41, 55, 60, 70], 14),
      pupil('k2', 'Wei Han', 'fox', { hat: 'cap' }, [38, 4, 1, 22, 140], [44, 81, 77, 35, 52, 46, 30]),
      pupil('k3', 'Kavin', 'cloud', { face: 'round-glasses' }, [52, 5, 0, 27, 180], [36, 49, 58, 62, 71, 33, 64], 26),
      pupil('k4', 'Mei Xin', 'cloud', { outfit: 'overalls' }, [21, 2, 3, 12, 66], [28, 34, 30, 47, 39, 52, 22]),
      pupil('k5', 'Daniel', 'fox', { outfit: 'football' }, [45, 4, 0, 24, 151], [61, 55, 42, 58, 66, 29, 57]),
      { id: 'k6', name: 'Nurul', buddy: 'pip', wear: { hat: 'flowers' }, share: false },
    ],
    c2: [
      pupil('k7', 'Arjun', 'fox', { outfit: 'dino' }, [30, 3, 1, 15, 92], [40, 46, 38, 50, 44, 41, 48], 6),
      pupil('k8', 'Sofia', 'cloud', { hat: 'beret' }, [57, 5, 0, 29, 201], [68, 63, 59, 71, 60, 66, 74]),
      pupil('k9', 'Hakim', 'pip', { outfit: 'baju-melayu' }, [12, 1, 5, 6, 30], [18, 22, 25, 30, 21, 19, 26]),
    ],
  };
  const plans: Record<string, Plan> = {
    k1: {
      first: t('Signs and speaks. Face her when you talk.'),
      tags: ['face', 'signs', 'seat'],
      likes: t('Cats, drawing and being the one who hands out the books.'),
      hard: t('Noisy rooms and people talking at the same time.'),
      helps: t('Tap her desk before you speak. Write key words on the board.'),
      tells: t('She signs “stop” with a flat hand. A nod means she followed.'),
      upset: t('She goes quiet. Sit next to her and ask with a picture card.'),
    },
    k2: {
      first: t('Say what comes next, before it happens.'),
      tags: ['warn', 'steps', 'quiet'],
      likes: t('Trains, maps and counting anything.'),
      hard: t('A sudden change of plan and the school bell.'),
      helps: t('Show the day in pictures. Give a two minute warning.'),
      tells: t('He turns away when it is too much.'),
      upset: t('He rocks and hums. Let him. Take him to the reading corner when he is ready.'),
    },
    k3: {
      first: t('Let him listen first, then read.'),
      tags: ['time', 'steps'],
      likes: t('Stories read out loud and building bricks.'),
      hard: t('Long texts and reading in front of the class.'),
      helps: t('Big print, a ruler under the line and extra time.'),
      tells: t('He tells you, if you ask when nobody is listening.'),
      upset: t('He makes jokes to get out of reading. Offer to read together.'),
    },
    k5: {
      first: t('Give him a job that lets him move.'),
      tags: ['move', 'steps', 'toy'],
      likes: t('Football, helping and loud laughing.'),
      hard: t('Sitting still for longer than ten minutes.'),
      helps: t('One instruction at a time. A break after each task.'),
      tells: t('He taps the table when he needs a break.'),
      upset: t('He runs. Do not chase, walk with him and count steps.'),
    },
  };
  const register: Record<string, Register> = { c1: {}, c2: {} };
  const past = schoolDays(9);
  const odd: [string, number, Mark][] = [['k2', 1, 'late'], ['k4', 0, 'sick'], ['k4', 1, 'sick'], ['k9', 3, 'away'], ['k9', 4, 'away'], ['k7', 2, 'late']]; // prettier-ignore
  for (const c of ['c1', 'c2'])
    for (const k of kids[c]!)
      register[c]![k.id] = Object.fromEntries(past.map((d, i) => [d, odd.find(o => o[0] === k.id && o[1] === i)?.[2] ?? 'here']));
  const homework: Record<string, Homework[]> = {
    c1: [
      { id: 'h1', title: 'Feeling words', route: 'learn-cu-s-feel', note: t('Do it together and talk about one feeling from today.'), due_on: ago(-2), created_at: ago(1), done: ['k1', 'k3', 'k5'] },
      { id: 'h2', title: 'Numbers 1 to 10', route: 'learn-cu-s-count', note: '', due_on: ago(1), created_at: ago(5), done: ['k1', 'k2', 'k3', 'k5'] },
    ],
    c2: [{ id: 'h3', title: 'Hand signs', route: 'signs', note: t('Learn “help” and “stop” this week.'), due_on: ago(-4), created_at: ago(1), done: ['k8'] }],
  }; // prettier-ignore
  const notices: Notice[] = [
    { id: 'n1', class_id: null, title: t('Sports day is on Friday'), body: t('It will be loud from 9 to 11. The library stays open and quiet all morning for any child who needs it.'), by_name: 'Puan Rosnah', created_at: ago(1), mine: true, reads: 6, read: false },
    { id: 'n2', class_id: 'c1', title: t('New picture timetable'), body: t('We are using the same pictures at school and at home. A copy is in your child’s bag.'), by_name: 'Cikgu Farah', created_at: ago(3), mine: true, reads: 4, read: true },
  ]; // prettier-ignore
  let codes = 0;
  const code = (n: number) => 'EXAMPLE2345678'.slice(codes, codes + n).padEnd(n, 'X');
  let id = 100;
  return {
    example: true,
    people: () => wait(people),
    approve: async (_s, user, yes, role) => {
      const i = people.findIndex(p => p.user_id === user);
      if (yes) Object.assign(people[i]!, { approved: true, role });
      else {
        people.splice(i, 1);
        for (const c of classes) if (c.teacher_id === user) c.teacher_id = null;
      }
    },
    teacherCode: (_s, fresh) => wait((fresh && codes++, code(8))),
    classes: () => wait(classes),
    saveClass: async (_s, c) => {
      const old = classes.find(x => x.id === c.id);
      if (old) return Object.assign(old, { name: c.name, teacher_id: c.teacher, archived: c.archived ?? false }).id;
      const k = { id: 'c' + ++id, school_id: S, name: c.name, teacher_id: c.teacher, archived: false };
      classes.push(k);
      kids[k.id] = [];
      register[k.id] = {};
      homework[k.id] = [];
      return k.id;
    },
    classCode: (_c, fresh) => wait((fresh && codes++, code(6))),
    families: ids => wait(Object.fromEntries(ids.map(x => [x, kids[x]?.length ?? 0]))),
    pupils: c => wait(kids[c] ?? []),
    dropPupil: async (c, child) => void (kids[c] = kids[c]!.filter(k => k.id !== child)),
    register: ids => wait(Object.fromEntries(ids.map(x => [x, register[x] ?? {}]))),
    mark: async (c, day, marks) => {
      for (const k in marks) (register[c]![k] ??= {})[day] = marks[k]!;
    },
    homework: c => wait(homework[c] ?? []),
    give: async (c, h) => void homework[c]!.unshift({ id: 'h' + ++id, ...h, created_at: new Date().toISOString(), done: [] }),
    dropHomework: async x => {
      for (const c in homework) homework[c] = homework[c]!.filter(h => h.id !== x);
    },
    finish: async (x, child) => {
      for (const c in homework) homework[c]!.find(h => h.id === x)?.done.push(child);
    },
    notices: (_s, c) => wait(notices.filter(n => !c || !n.class_id || n.class_id === c)),
    post: async (_s, c, n) =>
      void notices.unshift({ id: 'n' + ++id, class_id: c, ...n, created_at: new Date().toISOString(), mine: true, reads: 0, read: true }),
    dropNotice: async x => {
      const i = notices.findIndex(n => n.id === x);
      if (i >= 0) notices.splice(i, 1);
    },
    seen: async x => {
      const n = notices.find(y => y.id === x);
      if (n) n.read = true;
    },
    plans: ids => wait(Object.fromEntries(ids.filter(k => plans[k]).map(k => [k, plans[k]!]))),
    savePlan: async (k, p) => void (plans[k] = p),
    mine: () => wait([{ klass: classes[0]!, school: t('Example school'), child: { id: 'k2', name: 'Wei Han' }, share: true }]),
    join: async () => ({ ok: true, class: classes[0]!.name, school: t('Example school') }),
    share: async () => undefined,
  };
}
