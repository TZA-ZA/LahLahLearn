/* The weekly report in three languages. The app shows it (src/app/care/strengths.js) and the server emails it, both from
   this file, so a parent reads the same numbers and the same words in both places. Nothing here needs Deno. */

export type Lang = 'en' | 'ms' | 'zh';
type Three = readonly [en: string, ms: string, zh: string];
const AT: Record<Lang, 0 | 1 | 2> = { en: 0, ms: 1, zh: 2 };
export const langOf = (x: unknown): Lang => (x === 'ms' || x === 'zh' ? x : 'en');

const esc = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const SKILL: Record<string, Three> = {
  read: ['Early reading', 'Bacaan awal', '早期阅读'],
  num: ['Number sense', 'Kefahaman nombor', '数感'],
  pat: ['Patterns', 'Corak', '规律'],
  feel: ['Feelings', 'Perasaan', '情绪'],
  know: ['World knowledge', 'Pengetahuan dunia', '世界知识'],
  life: ['Daily life', 'Kehidupan harian', '日常生活'],
  att: ['Attention', 'Perhatian', '专注力'],
  talk: ['Communication', 'Komunikasi', '沟通'],
};
/** the classes, called as in src/features/lesson/classes.ts */
const CLASS: Three[] = [
  ['Seed class', 'Kelas Benih', '种子班'],
  ['Sprout class', 'Kelas Tunas', '嫩芽班'],
  ['Bloom class', 'Kelas Mekar', '花开班'],
];
const W = {
  subject: ["{names}'s week on LahLahLearn", 'Minggu {names} di LahLahLearn', '{names}在 LahLahLearn 的一周'],
  and: [' and ', ' dan ', '和'],
  until: ['The week until {date}', 'Minggu hingga {date}', '截至{date}的一周'],
  time: ['Learning time: {m} minutes on {d} days', 'Masa belajar: {m} minit dalam {d} hari', '学习时间：{d}天，共{m}分钟'],
  time1: ['Learning time: {m} minutes on 1 day', 'Masa belajar: {m} minit dalam 1 hari', '学习时间：1天，共{m}分钟'],
  none: ['No learning time this week', 'Tiada masa belajar minggu ini', '这周没有学习时间'],
  lessons: ['Lessons finished so far: {n}', 'Pelajaran yang telah siap: {n}', '到目前为止完成的课程：{n}'],
  strong: ['Strengths', 'Kekuatan', '优势'],
  help: ['Needs support', 'Perlu sokongan', '需要支持'],
  early: ['It takes a few more lessons to say.', 'Perlu beberapa pelajaran lagi untuk mengetahuinya.', '还需要再上几节课才能看出来。'],
  feel: ['Feelings', 'Perasaan', '情绪'],
  calm: ['Calm breaks so far: {n}', 'Rehat tenang setakat ini: {n}', '到目前为止的安静休息：{n}'],
  upset: ['Upset moments noticed this week: {n}', 'Saat kecewa yang dikesan minggu ini: {n}', '本周注意到的不开心时刻：{n}'],
  next: ['Next check-up: {when} with {who}', 'Temu janji seterusnya: {when} dengan {who}', '下次复诊：{when}，{who}'],
  notes: ['Shared notes', 'Nota dikongsi', '共享笔记'],
  child: ['your child', 'anak anda', '您的孩子'],
  stop: [
    'You get this email because the weekly report is switched on for your family. To stop it, open the Care Circle, go to Report and switch it off, or answer this email and we do it for you.',
    'Anda menerima e-mel ini kerana laporan mingguan dihidupkan untuk keluarga anda. Untuk menghentikannya, buka Bulatan Penjagaan, pergi ke Laporan dan matikannya, atau balas e-mel ini dan kami akan melakukannya untuk anda.',
    '您收到这封邮件，是因为您的家庭开启了每周报告。如需停止，请打开关爱圈，进入“报告”并关闭，或回复这封邮件，由我们为您处理。',
  ],
  open: ['Open the Care Circle', 'Buka Bulatan Penjagaan', '打开关爱圈'],
} satisfies Record<string, Three>;

function say(l: Lang, k: keyof typeof W, fill: Record<string, string | number> = {}): string {
  let s: string = W[k][AT[l]];
  for (const [n, v] of Object.entries(fill)) s = s.replaceAll(`{${n}}`, String(v));
  return s;
}
export const openCare = (l: Lang): string => say(l, 'open');

/** YYYY-MM-DD for a moment in a time zone (the app keeps minutes by the date on the child's device) */
export function dayStr(d: Date, tz: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
/** 0 = Monday ... 6 = Sunday */
export function weekday(d: Date, tz: string): number {
  const w = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short' }).format(d);
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(w);
}
export function weekStart(d: Date, tz: string): string {
  return dayStr(new Date(d.getTime() - weekday(d, tz) * 864e5), tz);
}
const LOCALE: Record<Lang, string> = { en: 'en-GB', ms: 'ms-MY', zh: 'zh-Hans' };
export const longDate = (d: Date, l: Lang, tz: string): string =>
  new Intl.DateTimeFormat(LOCALE[l], { timeZone: tz, dateStyle: 'long' }).format(d);
export const dateTime = (d: Date, l: Lang, tz: string): string =>
  new Intl.DateTimeFormat(LOCALE[l], { timeZone: tz, dateStyle: 'medium', timeStyle: 'short' }).format(d);

type Saved = Record<string, unknown>;
const obj = (x: unknown): Saved => (x && typeof x === 'object' ? (x as Saved) : {});
const n0 = (x: unknown): number => Number(x) || 0;

export interface ChildReport {
  name: string;
  minutes: number;
  days: number;
  lessons: number;
  /** 0 = Seed, 1 = Sprout, 2 = Bloom */
  cls: number;
  /** skill and percent, the strongest first */
  strong: [string, number][];
  /** skill and percent, the weakest first */
  help: [string, number][];
  calm: number;
  upsets: number;
  notes: string;
}

/** The numbers of one child, from the same progress data that the app saves. */
export function summarise(profile: Saved, g: Saved, now: Date, tz: string): ChildReport {
  const days = Array.from({ length: 7 }, (_, i) => dayStr(new Date(now.getTime() - i * 864e5), tz)),
    mins = obj(g.mins),
    mastery = obj(g.mastery),
    tries = obj(g.st),
    upset = obj(g.upsetN),
    learned = Array.isArray(g.days) ? g.days : [];
  const evidence = (k: string): number => (k === 'talk' ? n0(g.speaks) : n0(Array.isArray(tries[k]) ? (tries[k] as unknown[])[0] : 0));
  const ranked = Object.keys(SKILL)
    .filter(k => evidence(k) >= 5)
    .map((k): [string, number] => [k, Math.round(n0(mastery[k]))])
    .sort((a, b) => b[1] - a[1]);
  // with only a few skills tried, nothing is both a strength and a worry
  const top = Math.min(3, Math.ceil(ranked.length / 2)),
    low = Math.min(3, ranked.length - top);
  return {
    name: String(profile.name ?? ''),
    minutes: Math.round(days.reduce((t, d) => t + n0(mins[d]), 0) / 60),
    days: days.filter(d => learned.includes(d) || n0(mins[d]) > 0).length,
    lessons: n0(g.lessons),
    cls: Math.min(2, Math.max(0, n0(obj(g.cur).lv))),
    strong: ranked.slice(0, top),
    help: low ? ranked.slice(-low).reverse() : [],
    calm: n0(g.calm),
    upsets: days.reduce((t, d) => t + n0(upset[d]), 0),
    notes: '',
  };
}

const skills = (l: Lang, x: [string, number][]): string[] => x.map(([k, v]) => `${SKILL[k]![AT[l]]} (${v}%)`);
const learning = (c: ChildReport, l: Lang): string =>
  c.minutes || c.days ? say(l, c.days === 1 ? 'time1' : 'time', { m: c.minutes, d: c.days }) : say(l, 'none');

/** One child as plain text. */
export function childText(c: ChildReport, l: Lang): string {
  const list = (x: string[]): string => (x.length ? x : [say(l, 'early')]).map(y => '- ' + y).join('\n');
  return [
    c.name || say(l, 'child'),
    `- ${CLASS[c.cls]![AT[l]]}\n- ${learning(c, l)}\n- ${say(l, 'lessons', { n: c.lessons })}`,
    `${say(l, 'strong')}\n${list(skills(l, c.strong))}`,
    `${say(l, 'help')}\n${list(skills(l, c.help))}`,
    `${say(l, 'feel')}\n- ${say(l, 'calm', { n: c.calm })}\n- ${say(l, 'upset', { n: c.upsets })}`,
    ...(c.notes ? [`${say(l, 'notes')}\n${c.notes}`] : []),
  ].join('\n\n');
}
export interface Visit {
  when: Date;
  who: string;
}
const visit = (v: Visit, l: Lang, tz: string): string => say(l, 'next', { when: dateTime(v.when, l, tz), who: v.who });

/** The whole report as plain text, for the page in the app and for email programs without pictures. */
export function reportText(children: ChildReport[], l: Lang, now: Date, tz: string, next?: Visit): string {
  return [
    `LahLahLearn. ${say(l, 'until', { date: longDate(now, l, tz) })}`,
    ...children.map(c => childText(c, l)),
    ...(next ? [visit(next, l, tz)] : []),
  ].join('\n\n');
}

export function reportEmail(children: ChildReport[], l: Lang, now: Date, tz: string, next?: Visit) {
  const subject = say(l, 'subject', { names: children.map(c => c.name || say(l, 'child')).join(say(l, 'and')) }),
    head = (s: string): string => `<p style="margin:12px 0 4px;color:#6c746d">${esc(s)}</p>`,
    list = (x: string[]): string =>
      `<ul style="margin:0;padding-left:18px">${(x.length ? x : [say(l, 'early')]).map(y => `<li>${esc(y)}</li>`).join('')}</ul>`;
  const block = (c: ChildReport): string => `
    <h2 style="font-size:18px;font-weight:500;margin:26px 0 8px">${esc(c.name || say(l, 'child'))}</h2>
    ${list([CLASS[c.cls]![AT[l]], learning(c, l), say(l, 'lessons', { n: c.lessons })])}
    ${head(say(l, 'strong'))}${list(skills(l, c.strong))}
    ${head(say(l, 'help'))}${list(skills(l, c.help))}
    ${head(say(l, 'feel'))}${list([say(l, 'calm', { n: c.calm }), say(l, 'upset', { n: c.upsets })])}
    ${c.notes ? `${head(say(l, 'notes'))}<p style="margin:2px 0 0;white-space:pre-wrap">${esc(c.notes)}</p>` : ''}`;
  const html = `<p style="margin:0">${esc(say(l, 'until', { date: longDate(now, l, tz) }))}</p>${children.map(block).join('')}${
    next ? `<p style="margin:22px 0 0">${esc(visit(next, l, tz))}</p>` : ''
  }<p style="margin:26px 0 0;font-size:12px;color:#6c746d">${esc(say(l, 'stop'))}</p>`;
  return { subject, html, text: `${reportText(children, l, now, tz, next)}\n\n${say(l, 'stop')}` };
}
