/* Small things a child tells Pip, kept with their progress. Grown-ups can read, change and delete them.
   Nothing that says who or where a child is: no addresses, schools, numbers or passwords. */
import { progress, save } from '../kit/app';
import { animalById, animalsIn, nameOf } from './animals';
import { type L, type Three, plain } from './text';
import { fill } from './types';

export interface Kept {
  id: string;
  k: string;
  g: string;
  /** in English, for the older parts of the app and for Pip's thinking helper */
  t: string;
  s: number;
  /** the child's own words in it */
  v?: string;
}
interface Memory {
  on: boolean;
  items: Kept[];
}
export function memory(): Memory {
  const G = progress();
  if (!G) return { on: true, items: [] };
  const m = (G.mem ??= { on: true, items: [] }) as Memory;
  if (!Array.isArray(m.items)) m.items = [];
  return m;
}
const PRIVATE =
  /\d{3,}|@|street|\broad\b|jalan|address|alamat|school|sekolah|password|kata laluan|phone|telefon|lorong|taman|apartment|\bflat\b|地址|学校|密码|电话|住在/i;
export const isPrivate = (text: string): boolean => PRIVATE.test(text);

const THING: Record<string, Three> = {
  color: ['colour', 'warna', '颜色'],
  food: ['food', 'makanan', '食物'],
  animal: ['animal', 'haiwan', '动物'],
  toy: ['toy', 'mainan', '玩具'],
  game: ['game', 'permainan', '游戏'],
  book: ['book', 'buku', '书'],
  song: ['song', 'lagu', '歌'],
  sport: ['sport', 'sukan', '运动'],
  fruit: ['fruit', 'buah', '水果'],
  shape: ['shape', 'bentuk', '形状'],
  number: ['number', 'nombor', '数字'],
};
const thingOf = (w: string): string | undefined =>
  Object.keys(THING).find(k => k === w || THING[k]!.includes(w) || (k === 'color' && w === 'colour'));
const Cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** how each kind of memory is said: to the grown-up, and to the child */
const LINES: Record<string, [grown: Three, child: Three]> = {
  name: [
    ['Likes to be called {v}', 'Suka dipanggil {v}', '喜欢被叫作{v}'],
    ['You like to be called {v}', 'Kamu suka dipanggil {v}', '你喜欢被叫作{v}'],
  ],
  fav: [
    ['Favourite {x}: {v}', '{X} kegemaran: {v}', '最喜欢的{x}：{v}'],
    ['Your favourite {x} is {v}', '{X} kegemaran kamu ialah {v}', '你最喜欢的{x}是{v}'],
  ],
  pet: [
    ['Has a {x}{v}', 'Ada seekor {x}{v}', '养了一只{x}{v}'],
    ['You have a {x}{v}', 'Kamu ada seekor {x}{v}', '你有一只{x}{v}'],
  ],
  sib: [
    ['Has a {x}{v}', 'Ada {x}{v}', '有{x}{v}'],
    ['You have a {x}{v}', 'Kamu ada {x}{v}', '你有{x}{v}'],
  ],
  friend: [
    ['Has a friend called {v}', 'Ada kawan bernama {v}', '有个朋友叫{v}'],
    ['You have a friend called {v}', 'Kamu ada kawan bernama {v}', '你有个朋友叫{v}'],
  ],
  learn: [
    ['Wants to learn about {v}', 'Mahu belajar tentang {v}', '想学{v}'],
    ['You want to learn about {v}', 'Kamu mahu belajar tentang {v}', '你想学{v}'],
  ],
  hard: [
    ['Finds {v} tricky', '{v} terasa susah', '觉得{v}有点难'],
    ['You find {v} tricky', '{v} terasa susah untuk kamu', '你觉得{v}有点难'],
  ],
  good: [
    ['Is good at {v}', 'Pandai {v}', '擅长{v}'],
    ['You are good at {v}', 'Kamu pandai {v}', '你擅长{v}'],
  ],
  fear: [
    ['Feels scared of {v}', 'Takut {v}', '怕{v}'],
    ['You feel scared of {v}', 'Kamu takut {v}', '你怕{v}'],
  ],
  dream: [
    ['Wants to be {v} when grown up', 'Mahu jadi {v} apabila besar', '长大想当{v}'],
    ['You want to be {v} when you grow up', 'Kamu mahu jadi {v} apabila besar', '你长大想当{v}'],
  ],
  no: [
    ['Does not like {v}', 'Tidak suka {v}', '不喜欢{v}'],
    ['You do not like {v}', 'Kamu tidak suka {v}', '你不喜欢{v}'],
  ],
  like: [
    ['Loves {v}', 'Suka {v}', '喜欢{v}'],
    ['You love {v}', 'Kamu suka {v}', '你喜欢{v}'],
  ],
};
const SIB: Record<string, Three> = {
  brother: ['brother', 'abang atau adik lelaki', '兄弟'],
  sister: ['sister', 'kakak atau adik perempuan', '姐妹'],
  baby: ['little brother or sister', 'adik', '弟弟或妹妹'],
};

/** A memory as a sentence. Older ones have only their English text. */
export function line(m: Kept, l: L, toChild = false): string {
  const [kind = '', rest = ''] = m.k.split(/-(.*)/s),
    f = LINES[kind]?.[toChild ? 1 : 0];
  if (!f || m.v === undefined) return m.t;
  const called = m.v ? fill(l, [' called {v}', ' bernama {v}', '，叫{v}'], { v: m.v }) : '',
    x =
      kind === 'fav'
        ? THING[rest]![l]
        : kind === 'pet'
          ? animalById(rest)
            ? nameOf(animalById(rest)!, l)
            : rest
          : kind === 'sib'
            ? SIB[rest]![l]
            : '';
  return Cap(fill(l, f, { x, X: Cap(x), v: kind === 'pet' || kind === 'sib' ? called : m.v }));
}

type Found = [key: string, group: string, value: string];
const cut = (s: string): string =>
  s
    .replace(/\b(?:and|but|because|so|dan|tapi|tetapi|kerana|sebab)\b.*$/, '')
    .replace(/(?:因为|可是|但是|，).*$/, '')
    .trim()
    .slice(0, 40);
const ABOUT = 'About me',
  LIKES = 'Likes',
  LEARN = 'Learning';
function find(text: string, l: L): Found | null {
  const raw = text.trim().replace(/\s+/g, ' '),
    s = plain(raw);
  let m: RegExpExecArray | null;
  if (
    (m =
      /\b(?:call me|my name is|i am called|nama saya|panggil saya)\s+([\p{L}'-]{2,16})/iu.exec(raw.replace(/[Mm]y name's/, 'my name is')) ??
      /(?:我叫|我的名字(?:是|叫))\s*([\p{L}]{1,8})/u.exec(raw))
  )
    return /^(is|am|a|the|not|ialah|什么)$/i.test(m[1]!) ? null : ['name', ABOUT, Cap(m[1]!)];
  if (
    (m =
      /\bmy favourite (\w+) is (?:an? |the )?(.{2,30})/.exec(s) ??
      /^(?:(\w+) kegemaran saya)(?: ialah| adalah)? (.{2,30})/.exec(s) ??
      /我最(?:喜欢|爱)的(..?)是(.{1,14})/.exec(s))
  ) {
    const k = thingOf(m[1]!);
    if (k) return ['fav-' + k, LIKES, cut(m[2]!)];
  }
  if (
    (m =
      /\b(?:when i grow up )?i (?:want to be|will be|would like to be) (an? .{2,28})/.exec(s) ??
      /(?:bila besar )?saya (?:nak|mahu) jadi (.{2,28})/.exec(s) ??
      /我(?:长大)?(?:想|要)(?:当|做)(.{1,12})/.exec(s))
  )
    return ['dream', ABOUT, cut(m[1]!)];
  const name =
      /\b(?:called|named|name is|bernama|nama(?:nya)?(?: ialah)?)\s+([\p{L}'-]{2,16})/iu.exec(raw)?.[1] ??
      /(?:名字(?:是|叫)|叫(?:做|作)?)\s*([\p{L}]{1,8})/u.exec(raw)?.[1] ??
      '',
    has = /\b(?:i have|i got|we have|my|saya ada|kami ada)\b|\bsaya\b.*\b(?:nama|bernama)\b|我有|我家有|我的/.test(s);
  if (has) {
    const pet = animalsIn(raw, l)[0];
    if (
      pet &&
      /^(cat|dog|fish|rabbit|bird|hamster|turtle|parrot|chicken|duck|goldfish|guinea-pig|gecko)$/.test(pet.id) &&
      (name || /\b(?:have|got|ada)\b|有/.test(s)) &&
      !/\b(?:died|dead|mati|toy|scared)\b|死/.test(s)
    )
      return ['pet-' + pet.id, ABOUT, Cap(name)];
    if ((m = /\b(brother|sister|abang|kakak|adik)\b|(哥哥|姐姐|弟弟|妹妹)/.exec(s)) && (name || /\b(?:have|got|ada)\b|有/.test(s)))
      return ['sib-' + (/brother|abang|哥哥|弟弟/.test(m[0]) ? 'brother' : /adik/.test(m[0]) ? 'baby' : 'sister'), ABOUT, Cap(name)];
    if (/\b(?:friend|kawan)\b|朋友/.test(s) && name) return ['friend-' + name.toLowerCase(), ABOUT, Cap(name)];
  }
  if (
    (m =
      /\bi (?:want|would like) to (?:learn|know)(?: about)? (.{2,30})/.exec(s) ??
      /saya (?:nak|mahu) (?:belajar|tahu)(?: tentang)? (.{2,30})/.exec(s) ??
      /我想(?:学|知道)(.{1,14})/.exec(s))
  )
    return ['learn-' + cut(m[1]!), LEARN, cut(m[1]!)];
  if (
    (m =
      /\bi (?:find|think) (.{2,24}?) (?:is |are )?(?:too )?(?:hard|tricky|difficult)/.exec(s) ??
      /^(.{2,24}?) (?:itu )?susah untuk saya/.exec(s) ??
      /我觉得(.{1,12})(?:很|好|太)难/.exec(s))
  )
    return ['hard-' + cut(m[1]!), LEARN, cut(m[1]!)];
  if (
    (m =
      /\bi am (?:really |very )?good at (.{2,30})/.exec(s) ?? /saya pandai (.{2,30})/.exec(s) ?? /我(?:很)?(?:擅长|会)(.{1,12})/.exec(s)) &&
    !/不会/.test(s)
  )
    return ['good-' + cut(m[1]!), LEARN, cut(m[1]!)];
  if ((m = /\bi am (?:very |so )?scared of (.{2,30})/.exec(s) ?? /saya takut (.{2,30})/.exec(s) ?? /我(?:很|好)?怕(.{1,12})/.exec(s)))
    return ['fear-' + cut(m[1]!), ABOUT, cut(m[1]!)];
  if ((m = /\bi do not like (.{2,30})/.exec(s) ?? /saya tidak suka (.{2,30})/.exec(s) ?? /我不喜欢(.{1,12})/.exec(s)))
    return ['no-' + cut(m[1]!), LIKES, cut(m[1]!)];
  if (
    (m =
      /\bi (?:really )?(?:like|love|enjoy) (?!you\b|how\b|it\b|that\b|this\b)(.{2,30})/.exec(s) ??
      /saya (?:sangat )?(?:suka|minat) (?!awak|kamu)(.{2,30})/.exec(s) ??
      /我(?:很|最)?(?:喜欢|爱)(?!你)(.{1,12})/.exec(s))
  )
    return ['like-' + cut(m[1]!), LIKES, cut(m[1]!)];
  return null;
}

/** Keep it when it is something to remember. Gives back the new memory. */
export function remember(text: string, l: L): Kept | null {
  const M = memory();
  if (!M.on || isPrivate(text) || /[?？]\s*$/.test(text)) return null;
  const f = find(text, l);
  if (!f || (!f[2] && !/^(?:pet|sib)-/.test(f[0]))) return null;
  const it: Kept = { id: Date.now().toString(36), k: f[0].slice(0, 60), g: f[1], t: '', s: Date.now(), v: f[2] };
  it.t = line(it, 0);
  const at = M.items.findIndex(x => x.k === it.k);
  if (at >= 0 && M.items[at]!.t === it.t) return null;
  if (at >= 0) M.items[at] = it;
  else M.items.push(it);
  if (M.items.length > 30) M.items.shift();
  save();
  return it;
}
export function forget(id: string): Kept | null {
  const M = memory(),
    i = M.items.findIndex(x => x.id === id);
  if (i < 0) return null;
  const [it] = M.items.splice(i, 1);
  save();
  return it ?? null;
}
export function putBack(it: Kept): void {
  memory().items.push(it);
  save();
}
export function switchMemory(on: boolean): void {
  memory().on = on;
  save();
}

/** "What is my favourite colour?" and "Do you remember my cat?" */
export function recall(text: string, l: L): string | null {
  const s = plain(text),
    M = memory();
  const mine = /\b(?:my|me|i|saya)\b|我/.test(s),
    asks =
      /^(?:what|who|do you|did you|tell me what|can you remember|apa|siapa|awak ingat|kamu ingat|ingat)\b|\bremember\b|\bingat\b|什么|谁|记得/.test(
        s,
      );
  if (!mine || !asks) return null;
  const off: Three = [
      'My remembering is switched off right now. A grown-up can switch it on.',
      'Ingatan saya ditutup sekarang. Orang dewasa boleh membukanya.',
      '我的记忆现在关着，大人可以把它打开。',
    ],
    say = (m: Kept): string => fill(l, ['{x}. I remembered!', '{x}. Saya ingat!', '{x}。我记得！'], { x: line(m, l, true) }),
    not = (x: Three): string =>
      fill(l, ['You have not told me yet. What is {x}?', 'Kamu belum beritahu saya. Apa {x}?', '你还没告诉我呢。{x}是什么？'], { x: x[l] });
  const m = /\b(?:my )?favourite (\w+)/.exec(s) ?? /\b(\w+) kegemaran\b/.exec(s) ?? /最(?:喜欢|爱)的(..?)(?:是|$)/.exec(s);
  if (m) {
    const k = thingOf(m[1]!);
    if (!k) return null;
    if (!M.on) return off[l];
    const it = M.items.find(x => x.k === 'fav-' + k),
      name = THING[k]!;
    return it ? say(it) : not([`your favourite ${name[0]}`, `${name[1]} kegemaran kamu`, `你最喜欢的${name[2]}`]);
  }
  const pet = animalsIn(text, l)[0];
  if (pet && /\bname|called|remember|nama|ingat\b|名字|叫|记得/.test(s)) {
    if (!M.on) return off[l];
    const it = M.items.find(x => x.k === 'pet-' + pet.id);
    return it ? say(it) : not([`your ${nameOf(pet, 0)}'s name`, `nama ${nameOf(pet, 1)} kamu`, `你的${nameOf(pet, 2)}的名字`]);
  }
  const sib = /\b(brother|sister|abang|kakak|adik)\b|(哥哥|姐姐|弟弟|妹妹)/.exec(s);
  if (sib && /\bname|called|nama|名字|叫/.test(s)) {
    if (!M.on) return off[l];
    const it = M.items.find(x => x.k.startsWith('sib-') && x.v);
    return it ? say(it) : not([`your ${sib[0]}'s name`, `nama ${sib[0]} kamu`, `你${sib[0]}的名字`]);
  }
  if (!/\bremember\b|\bwhat do (?:you know about me|i like|i love)\b|\bingat\b|\bapa yang saya suka\b|记得|我喜欢什么/.test(s)) return null;
  if (!M.on) return off[l];
  const some = M.items.slice(-4);
  if (!some.length)
    return fill(l, [
      'You have not told me about you yet. What do you love to do?',
      'Kamu belum ceritakan tentang diri kamu. Apa yang kamu suka buat?',
      '你还没告诉我你的事呢。你喜欢做什么？',
    ]);
  const stop = l === 2 ? '。' : '. ';
  return fill(
    l,
    [
      'I remember! {x}Tell me something new about you.',
      'Saya ingat! {x}Ceritakan sesuatu yang baharu.',
      '我记得！{x}再告诉我一件新鲜事吧。',
    ],
    { x: some.map(x => line(x, l, true)).join(stop) + stop },
  );
}
/** for Pip's thinking helper: only what helps to talk, in English */
export const notes = (): string[] => {
  const M = memory();
  return M.on
    ? M.items
        .slice(-12)
        .map(x => (/^(?:name|friend|sib|pet)/.test(x.k) ? x.t.replace(/ called .*$/, '') : x.t))
        .filter(x => !/^Likes to be called/.test(x))
    : [];
};
