import { language, progress, save, store } from '../kit/app';
import data from './data/signs.json';

export type SignLang = 'ms' | 'en' | 'zh' | 'ta';
export type Group = 'words' | 'feel' | 'letters' | 'numbers';

interface Raw {
  /** the word in this language */
  w: string;
  /** how to make it, step by step: English, Bahasa Melayu, Chinese */
  s: string[][];
  /** length of the clip in seconds */
  d: number;
  /** where the hands are in the picture: left, top, right, bottom (0 to 1) */
  z: number[];
  /** when the second step begins */
  c?: number;
}

export interface Sign {
  id: string;
  group: Group;
  word: string;
  meaning: string;
  steps: string[];
  seconds: number;
  hands: [number, number, number, number];
  cut?: number;
}

export const SIGN_LANGS: { id: SignLang; name: string; tag: string; full: string; friend: string; source: string; link: string }[] = [
  {
    id: 'ms',
    name: 'Bahasa Malaysia',
    tag: 'BIM',
    full: 'Bahasa Isyarat Malaysia',
    friend: 'Suria',
    source: 'Made by following the BIM Sign Bank of the Malaysian Federation of the Deaf.',
    link: 'https://www.bimsignbank.org',
  },
  {
    id: 'en',
    name: 'English',
    tag: 'ASL',
    full: 'American Sign Language',
    friend: 'Bramble',
    source: 'American Sign Language, which many BIM signs also come from.',
    link: 'https://www.lifeprint.com',
  },
  {
    id: 'zh',
    name: '中文',
    tag: '中国手语',
    full: 'Chinese Sign Language',
    friend: 'Doudou',
    source: 'Made by following a Chinese sign dictionary and the official Chinese finger alphabet.',
    link: 'https://shouyu.bmcx.com',
  },
  {
    id: 'ta',
    name: 'தமிழ்',
    tag: 'ISL',
    full: 'Indian Sign Language',
    friend: 'Maani',
    source: 'Made by following Indian Sign Language videos. Many Deaf Tamil families in Malaysia use BIM.',
    link: 'https://islrtc.nic.in',
  },
];

const MEANING: Record<string, string> = {
  hello: 'Hello', yes: 'Yes', no: 'No', please: 'Please', thanks: 'Thank you', sorry: 'Sorry', help: 'Help', more: 'More', done: 'All done',
  stop: 'Stop', wait: 'Wait', good: 'Good', play: 'Play', friend: 'Friend', family: 'Family', eat: 'Eat', drink: 'Drink', water: 'Water',
  sleep: 'Sleep', toilet: 'Toilet', school: 'School', home: 'Home', love: 'Love', me: 'Me', you: 'You', name: 'Name', learn: 'Learn',
  happy: 'Happy', sad: 'Sad', angry: 'Angry', scared: 'Scared', tired: 'Tired', calm: 'Calm', proud: 'Proud', worried: 'Worried',
}; // prettier-ignore

const FEEL = new Set(['happy', 'sad', 'angry', 'scared', 'tired', 'calm', 'proud', 'worried']);
const all = data as unknown as Record<SignLang, Record<string, Raw>>;

export const groupOf = (id: string): Group =>
  id.startsWith('L-') ? 'letters' : id.startsWith('N-') ? 'numbers' : FEEL.has(id) ? 'feel' : 'words';
export const signIds = (group: Group): string[] => Object.keys(all.en).filter(id => groupOf(id) === group);
export const hasSign = (id: string): boolean => id in all.en;

export function sign(lang: SignLang, id: string): Sign {
  const r = all[lang][id] ?? all.en[id]!;
  const l = { en: 0, ms: 1, zh: 2 }[language()];
  const s: Sign = {
    id,
    group: groupOf(id),
    word: r.w,
    meaning: MEANING[id] ?? r.w,
    steps: r.s[l] ?? r.s[0]!,
    seconds: r.d,
    hands: r.z as Sign['hands'],
  };
  if (r.c) s.cut = r.c;
  return s;
}

export const clipOf = (lang: SignLang, id: string): string => `signs/${lang}/${id}.mp4`;
export const pictureOf = (lang: SignLang, id: string): string => `signs/${lang}/${id}.webp`;
export const friendOf = (lang: SignLang): string => `signs/who-${lang}.webp`;

const KEY = 'll.signlang';
export function signLang(): SignLang {
  const saved = store.get<SignLang | ''>(KEY, '');
  return SIGN_LANGS.some(l => l.id === saved) ? (saved as SignLang) : language();
}
export const setSignLang = (l: SignLang): void => store.set(KEY, l);

export const learned = (lang: SignLang): Record<string, number> => progress()?.sg?.[lang] ?? {};
export function setLearned(lang: SignLang, id: string, on: boolean): void {
  const g = progress();
  if (!g) return;
  g.sg ??= {};
  const mine = (g.sg[lang] ??= {});
  if (on) mine[id] = Date.now();
  else delete mine[id];
  save();
}
