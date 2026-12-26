/* What Pip answers by himself: no server, no credits, works offline.
   Sums, words and animals are worked out; everything else is looked up in his books. When he does not know, he says so. */
import { animalById, animals, animalsIn, animalTalk, many, nameOf } from './animals';
import { answer, fits, start } from './games';
import { numberIn, numbers } from './numbers';
import type { Found, Library, Page } from './search';
import { tale } from './tale';
import { type L, type Three, langOf, plain } from './text';
import { type Kid, type Reply, type Talk, type Wait, fill, take } from './types';
import { words } from './words';
import { world } from './world';

const Cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
/** what a child may say in every place, in three languages; the text is already in small letters without signs */
const SAID = {
  stop: /^(?:please )?(?:stop(?: it| now| the (?:quiz|game|story))?|enough|no more|quit|exit|finish(?:ed)?|i (?:am done|want to stop|do not want to(?: play| do this)?(?: any ?more)?)|berhenti|cukup|tamat(?:kan)?|tidak nak main(?: lagi)?|saya nak berhenti|停(?:止|下来)?|不玩了|够了|结束|我不想玩了)$/,
  again:
    /^(?:again|say (?:it|that) again|repeat(?: it| that)?|what did you say|pardon|sorry what|sekali lagi|ulang(?:i)?|cakap sekali lagi|apa (?:awak|kamu) cakap(?: tadi)?|再说一次|再讲一次|重复|你说什么|再说一遍)$/,
  more: /^(?:more|(?:tell|teach|show) me more|and|and then|what else|go on|continue|why|but why|why is that|how come|how|really|is that true|wow|cool|next|interesting|lagi|beritahu (?:saya )?lagi|cerita(?:kan)? lagi|apa lagi|sambung|kenapa|tapi kenapa|betul ke|ya ke|wah|还有呢|还有吗|还有什么|再多说一点|多说一点|再说一点|继续|为什么|为什么呢|可是为什么|真的吗|然后呢|哇)$/,
  yes: /^(?:yes|yeah|yep|yup|ya|yes please|ok|okay|sure|of course|please|let us (?:go|do it)|i (?:do|want to|would)|boleh|nak|mahu|baik|baiklah|jom|ya nak|mesti|好|好的|好啊|好呀|要|想|是|是的|对|可以|当然|嗯|行)$/,
  no: /^(?:no|nope|nah|no thank you|no thanks|not now|i do not|never|tidak|tak|tak nak|tidak nak|tak mahu|tidak mahu|bukan|belum|不|不要|不想|不用|不是|不好|没有|不了)$/,
  dunno:
    /^(?:i do not know|do not know|dont know|dunno|idk|no idea|not sure|maybe|hmm+|um+|tak tahu|tidak tahu|saya tidak tahu|entah|entahlah|mungkin|不知道|我不知道|不确定|也许|可能吧|嗯嗯)$/,
  quiz: /\b(?:quiz|kuiz)\b|\b(?:test me|ask me (?:a|some|something)|uji saya|tanya saya)\b|考考我|问答|测验|问我问题/,
  riddle: /\briddles?\b|\bteka[- ]?teki\b|谜语|猜谜|猜一个谜/,
  sums: /\bchallenge me\b|\b(?:give me|do|play|practi[sc]e|more|some|another)\b.*\b(?:sums?|maths?|numbers|challenge)\b|\bmaths? (?:game|questions?)\b|\bteach me (?:maths?|numbers|to count|counting)\b|\bajar\b.*\b(?:matematik|kira|nombor)\b|教我(?:数学|算术|算|数数)|\bcabar saya\b|\b(?:beri|buat|main|lagi)\b.*\b(?:kira-kira|matematik|cabaran)\b|\bkira-kira lagi\b|\bsoalan matematik\b|出.*题|算几题|再算|挑战我|练.*(?:算术|数学)/,
  story:
    /^(?:please )?(?:(?:can|could) you |let us |i want (?:to )?|i would like )?(?:tell|read|make(?: up)?|play|hear|go on|start|have|give)?(?: me| us)?(?: an?| another| one| the| some)?(?: more| new| funny| bedtime| short| long)?\s?(?:story|stories|adventure|story adventure)\b|\b(?:cerita|ceritakan|buat|reka|dengar|main)\b.*\bcerita\b|^cerita(?: lagi)?$|\bpengembaraan\b|(?:讲|编|听|说|再来).*故事|^故事/,
  hello:
    /^(?:hi|hello|hey|hiya|good (?:morning|afternoon|evening)|hai|helo|selamat (?:pagi|petang|tengah hari|datang)|assalamualaikum|salam|vanakkam|你好|您好|嗨|哈[喽啰罗]|早(?:上好|安)?|下午好|晚上好)(?: (?:there|pip|friend|kawan|semua|小pip))*(?:pip|啊|呀)?$/,
  salam: /assalamu?alaikum|^salam/,
  mine: /^(?:my name is|call me|i am called|nama saya|panggil saya|我叫|我的名字(?:是|叫))\s*([\p{L}'-]{2,16})/iu,
  old: /^(?:i am|umur saya|saya(?: berumur)?|我)\s*(.{1,14}?)\s*(?:years? old|tahun|岁)?$/,
  like: /^(?:i (?:really |also |just )?(?:like|love|enjoy|adore)|my favourite(?: [a-z]+)? (?:is|are)|saya (?:sangat |juga )?(?:suka|sayang|minat)|kegemaran saya(?: ialah)?|我(?:也|最|很|真的)?(?:喜欢|爱))\s*(.{2,40})$/,
  dislike: /^(?:i (?:do not like|hate)|saya (?:tidak suka|benci)|我(?:不喜欢|讨厌))\s*(.{2,40})$/,
  have: /^(?:i (?:have|got|have got)|we have|my|saya ada|kami ada|我有|我家有)\b/,
};

const TX = {
  hello: [
    ['Hi {name}! What shall we find out today?', 'Hai {name}! Apa yang kita cari hari ini?', '嗨，{name}！今天我们来找什么答案？'],
    ['Hello {name}! I was hoping you would come. What are you thinking about?', 'Helo {name}! Seronok kamu datang. Apa yang kamu fikirkan?', '你好，{name}！你来啦。你在想什么？'],
    ['Hey {name}! Ask me anything, or say "riddle".', 'Hai {name}! Tanya apa-apa, atau kata "teka-teki".', '嘿，{name}！随便问我，或者说“谜语”。'],
  ] as Three[],
  salam: ['Waalaikumussalam, {name}! What shall we find out today?', 'Waalaikumussalam, {name}! Apa yang kita cari hari ini?', 'Waalaikumussalam，{name}！今天我们来找什么答案？'] as Three,
  stopped: ['Okay, we stop here. That was fun. What would you like to do now?', 'Baik, kita berhenti di sini. Seronok tadi. Apa yang kamu mahu buat sekarang?', '好，就到这里。刚才真有趣。现在你想做什么？'] as Three,
  fine: ['Okay! What would you like instead?', 'Baik! Kamu mahu apa pula?', '好的！那你想做什么？'] as Three,
  heard: [
    ['Thank you for telling me.', 'Terima kasih kerana beritahu saya.', '谢谢你告诉我。'],
    ['That is good to know.', 'Bagus saya tahu.', '原来是这样。'],
    ['I like how you say that.', 'Saya suka cara kamu menyebutnya.', '你说得真有意思。'],
  ] as Three[],
  oh_yes: [
    ['Lovely!', 'Bagusnya!', '真好！'],
    ['Me too, in my own way.', 'Saya pun, dengan cara saya.', '我也是，用我的方式。'],
    ['Good!', 'Bagus!', '好呀！'],
  ] as Three[],
  oh_no: [
    ['That is okay.', 'Tidak mengapa.', '没关系。'],
    ['Fair enough.', 'Baiklah.', '也可以。'],
  ] as Three[],
  dunno: ['That is fine. You do not have to know.', 'Tidak mengapa. Tidak perlu tahu semuanya.', '没关系，不用什么都知道。'] as Three,
  also: ['Shall I tell you: {q}', 'Mahu saya jawab: {q}', '要不要我告诉你：{q}'] as Three,
  more: ['Tell me more', 'Ceritakan lagi', '再多说一点'] as Three,
  quiz: ['Quiz me', 'Kuiz', '考考我'] as Three,
  riddle: ['Tell me a riddle', 'Teka-teki', '讲个谜语'] as Three,
  story: ['Tell me a story', 'Ceritakan satu cerita', '讲个故事'] as Three,
  sums: ['Give me some sums', 'Beri saya kira-kira', '出几道算术题'] as Three,
  joke: ['Tell me a joke', 'Ceritakan lawak', '讲个笑话'] as Three,
  end: ['That is all I know about it. You could look it up in a book with a grown-up.', 'Itu sahaja yang saya tahu. Kamu boleh cari dalam buku bersama orang dewasa.', '我知道的就这些了。你可以和大人一起查书。'] as Three,
  maybe: ['I am not sure what you mean. Is it one of these?', 'Saya kurang pasti maksud kamu. Adakah salah satu ini?', '我不太确定你的意思。是下面这些吗？'] as Three,
  no_idea: [
    ['I do not know that one yet. Ask a grown-up to look it up with you, and then you can teach me.', 'Saya belum tahu yang itu. Minta orang dewasa cari bersama kamu, kemudian ajar saya.', '这个我还不知道。请大人和你一起查一查，然后你来教我。'],
    ['Good question, and I have no answer to it. A grown-up can help you find out.', 'Soalan bagus, dan saya tiada jawapannya. Orang dewasa boleh bantu kamu mencari.', '好问题，可是我答不上来。大人可以帮你找答案。'],
  ] as Three[],
  listen: [
    ['I am listening. What happened next?', 'Saya mendengar. Apa yang berlaku selepas itu?', '我在听。后来呢？'],
    ['Thank you for telling me. Do you want to say more, or play something?', 'Terima kasih kerana beritahu. Mahu cerita lagi, atau main sesuatu?', '谢谢你告诉我。想再说一点，还是玩点什么？'],
  ] as Three[],
  named: ['{x} is a good name. I am Pip!', '{x} nama yang bagus. Saya Pip!', '{x}，这个名字真好听。我是Pip！'] as Three,
  aged: ['{n} years old! Then you have travelled round the Sun {n} times.', 'Umur {n} tahun! Maksudnya kamu sudah mengelilingi Matahari {n} kali.', '{n}岁！那你已经绕着太阳走了{n}圈。'] as Three,
  liked: ['That is a good thing to like. What is the best part of it?', 'Pilihan yang bagus. Apa bahagian yang paling seronok?', '这个很棒。你最喜欢它的哪一点？'] as Three,
  good_choice: ['Good choice!', 'Pilihan yang bagus!', '选得好！'] as Three,
  disliked: ['That is okay. Nobody has to like everything. What do you like more?', 'Tidak mengapa. Tiada siapa perlu suka semuanya. Apa yang kamu lebih suka?', '没关系，谁也不用什么都喜欢。那你更喜欢什么？'] as Three,
  pet: ['A {n} at home! What is its name?', 'Ada {n} di rumah! Siapa namanya?', '家里有{n}呀！它叫什么名字？'] as Three,
  together: ['Let us find it together. {h} What do you get?', 'Mari kita cari bersama. {h} Berapa jawapannya?', '我们一起找答案。{h}你算出来是多少？'] as Three,
}; // prettier-ignore

/** books about how a child feels and is kept safe; they go before facts */
const HEART = new Set(['feelings', 'safety', 'days']);
const CALM = new Set(['angry', 'calm-down', 'meltdown', 'loud', 'frustrated', 'worried', 'scared', 'sad']);
/** books that are good for "what else could I ask?" */
const OPEN = new Set(['sky', 'food', 'things', 'nature', 'body', 'malaysia']);
const QUESTION = [
  /^(what|why|how|where|who|when|do|does|did|is|are|can|could|will|which)\b/,
  /^(apa|kenapa|bagaimana|macam mana|siapa|di mana|dari mana|ke mana|mana|berapa|bila|adakah|boleh|ada)\b/,
  /什么|为什么|怎么|怎样|吗|哪|谁|几|多少|有没有|是不是|会不会/,
] as const;
export const isQuestion = (text: string, l: L): boolean => /[?？]\s*$/.test(text) || QUESTION[l].test(plain(text));

/** the question a page answers, written the way a child would tap it */
export function asked(p: Page, l: L): string {
  const q = Cap(p.ask[l][0]!)
    .replace(/\bi\b/g, 'I')
    .replace(/\bmalaysia\b/g, 'Malaysia');
  return q + (l === 2 ? '？' : '?');
}
function others(lib: Library, l: L, book: string, told: string[], n: number): Page[] {
  const fit = (p: Page): boolean =>
      OPEN.has(p.book) && !told.includes(p.id) && QUESTION[l].test(p.ask[l][0]!) && !/\b(i|my|saya)\b|我/.test(p.ask[l][0]!),
    same = lib.pages.filter(p => p.book === book && fit(p)),
    rest = lib.pages.filter(p => p.book !== book && fit(p)),
    out: Page[] = [];
  // walk through the books and do not always begin at the first page
  const at = (told.length * 7 + told.join('').length) % 97;
  for (const list of [same, rest]) for (let i = 0; i < list.length && out.length < n; i++) out.push(list[(at + i * 3) % list.length]!);
  return [...new Set(out)];
}

function page(p: Page, l: L, sure = 1): Reply {
  const calm = CALM.has(p.id);
  return {
    kind: calm ? 'calm' : HEART.has(p.book) || p.book === 'pip' ? 'talk' : 'fact',
    sure,
    about: 'page.' + p.id,
    text: (p.say[l] + ' ' + p.next[l]).trim(),
    wait: p.next[l] ? { kind: 'chat' } : undefined,
  };
}

/** For homework: say how to begin and let the child find the answer. */
function together(r: Reply, l: L): Reply {
  const n = numberIn((/(?:=|answer is|jawapannya|答案是)\s*(-?\d+)/i.exec(r.text) ?? [])[1] ?? '');
  if (n === null) return r;
  // everything Pip would say about the way, without the numbers of the answer
  const steps = (r.text.match(/[^.。!]+[.。!]*/g) ?? [])
      .map(x => x.trim())
      .filter(s => s && !/=|answer is|Jawapannya|答案是|\?|？/.test(s)),
    cut = (steps[0] ?? '').replace(/[:：].*$/, l === 2 ? '。' : '.'),
    help = (
      cut && !new RegExp(`\\b${n}\\b`).test(cut)
        ? cut
        : fill(l, [
            'Draw dots for the first number, then for the second.',
            'Lukis titik untuk nombor pertama, kemudian nombor kedua.',
            '先画第一个数的点，再画第二个数的点。',
          ])
    ).trim(),
    wait: Wait = {
      kind: 'number',
      answer: n,
      help: [help, help, help],
      game: { name: 'homework', round: 1, right: 0, level: 1, row: 0, used: [] },
    };
  return { kind: 'sum', sure: 1, text: fill(l, TX.together, { h: help }), wait };
}

export interface Thought {
  reply: Reply;
  talk: Talk;
}
export type Mode = 'homework' | null;

/** One turn of the talk. Nothing outside is changed: the new talk comes back with the reply. */
export function think(text: string, talk: Talk, app: L, kid: Kid, lib: Library, now = new Date(), mode: Mode = null): Thought {
  const raw = text.slice(0, 400).trim(),
    s = plain(raw),
    playing = (talk.wait && talk.wait.kind !== 'chat' && talk.wait.kind !== 'offer') || !!talk.tale,
    guess = langOf(raw, app),
    // a short answer or "why?" stays in the language of the talk
    l: L = playing || (s.split(' ').length <= 2 && guess === app) ? talk.lang : guess;
  const reply = decide(raw, s, l, talk, kid, lib, now, mode),
    about = reply.about === undefined ? (reply.kind === 'game' || reply.kind === 'sum' ? null : talk.about) : reply.about,
    told = about?.startsWith('page.') && !talk.told.includes(about.slice(5)) ? [...talk.told, about.slice(5)].slice(-60) : talk.told;
  if (!reply.next && !reply.choices) reply.next = ideas(reply, l, lib, told, about);
  return {
    reply,
    talk: {
      lang: l,
      about,
      wait: reply.wait ?? null,
      told,
      tale: reply.tale === undefined ? null : reply.tale,
      last: reply.text,
      open:
        (reply.wait && 'game' in reply.wait && reply.wait.game) || reply.tale
          ? { ask: question(reply.text, talk), choices: reply.choices }
          : null,
    },
  };
}

/** the last sentence, which is what Pip asked; a hint keeps the question from before */
function question(text: string, talk: Talk): string {
  if (talk.open && text.includes(talk.open.ask)) return talk.open.ask;
  const all = text
      .split('\n')
      .pop()!
      .match(/[^.!?。！？]+[.!?。！？]*/g) ?? [text],
    q = [...all]
      .reverse()
      .find(x => /[?？]/.test(x))
      ?.trim();
  return q ?? talk.open?.ask ?? all[all.length - 1]!.trim();
}
/** Something else was asked in the middle of a game or a story: answer it, and come back. */
function aside(r: Reply, l: L, talk: Talk): Reply {
  return {
    ...r,
    about: talk.about ?? undefined,
    text: r.text + '\n' + fill(l, ['Back to us: {q}', 'Kembali kepada kita: {q}', '回到刚才：{q}'], { q: talk.open!.ask }),
    wait: talk.wait ?? undefined,
    tale: talk.tale,
    choices: talk.open!.choices,
  };
}

/** what to tap next */
function ideas(r: Reply, l: L, lib: Library, told: string[], about: string | null): string[] {
  const p = about?.startsWith('page.') ? lib.byId.get(about.slice(5)) : undefined;
  if (r.kind === 'calm' || (p && HEART.has(p.book))) return p?.more[l] ? [TX.more[l]] : [];
  if (r.kind === 'sum') return [TX.sums[l], TX.quiz[l]];
  if (r.kind === 'word') return [TX.quiz[l], TX.riddle[l]];
  const next = others(lib, l, p?.book ?? 'nature', told, 2).map(x => asked(x, l));
  if (r.kind === 'none' || r.kind === 'talk') return [next[0]!, take([TX.riddle, TX.quiz, TX.story])[l]].filter(Boolean);
  return [TX.more[l], ...next.slice(0, 1), take([TX.quiz, TX.riddle])[l]].filter(Boolean);
}

function decide(raw: string, s: string, l: L, talk: Talk, kid: Kid, lib: Library, now: Date, mode: Mode): Reply {
  const say = (t: Three, v: Record<string, string | number> = {}, more: Partial<Reply> = {}): Reply => ({
      kind: 'talk',
      sure: 1,
      text: fill(l, t, v),
      ...more,
    }),
    beasts = animalsIn(raw, l),
    find = (): Found[] => {
      const all = lib.find(raw, l, 4);
      // "do snakes have ears" is about snakes: a page that says nothing about them is not the answer
      if (beasts.length)
        for (const f of all) if (f.sure < 0.95 && !f.page.ask[l].some(q => animalsIn(q, l).some(a => beasts.includes(a)))) f.sure *= 0.6;
      return all.sort((a, b) => b.sure - a.sure);
    };
  if (!s) return say(take(TX.listen));

  /* stop, again */
  // "why is the sky blue?" is a new question, also when the answer to the quiz is "blue"
  const asks = isQuestion(raw, l) && s.length > (l === 2 ? 5 : 13),
    fit = !!talk.wait && !asks && fits(raw, talk.wait);
  if (!fit && SAID.stop.test(s)) return say(TX.stopped, {}, { next: [TX.story[l], TX.riddle[l], TX.quiz[l]] });
  if (SAID.again.test(s) && talk.last)
    return { kind: 'talk', sure: 1, text: talk.last, wait: talk.wait ?? undefined, about: talk.about ?? undefined, tale: talk.tale };

  /* the heart comes first, also in the middle of a game */
  const pages = find(),
    near = pages.find(p => HEART.has(p.page.book) && p.sure >= 0.55 && p.sure > (pages[0]!.sure === 1 ? 0.999 : pages[0]!.sure - 0.08)),
    top: Found | undefined = near ?? pages[0];

  /* in the middle of an adventure */
  if (talk.tale) {
    if (talk.wait?.kind === 'number') {
      const n = numberIn(raw);
      if (n !== talk.wait.answer) {
        if (near && n === null) return page(near.page, l, near.sure);
        return {
          kind: 'story',
          sure: 1,
          text: fill(l, ['The gate stays shut and hums. {h}', 'Pintu itu masih tertutup dan berdengung. {h}', '门没有动，嗡嗡地响。{h}'], {
            h: talk.wait.help[l],
          }),
          wait: talk.wait,
          tale: talk.tale,
          choices: talk.open?.choices,
        };
      }
    } else if (near && near.sure > 0.85) return page(near.page, l, near.sure);
    else if (top && top.sure > 0.85 && isQuestion(raw, l) && talk.open) return aside(page(top.page, l, top.sure), l, talk);
    return tale(raw, l, talk.tale, kid);
  }
  /* "my name is Zara" is never an answer */
  const name = SAID.mine.exec(raw);
  if (name && talk.open && talk.wait)
    return {
      kind: 'talk',
      sure: 1,
      text: fill(l, TX.named, { x: Cap(name[1]!) }) + '\n' + talk.open.ask,
      wait: talk.wait,
      choices: talk.open.choices,
    };
  /* in the middle of a game */
  if (talk.wait && (talk.wait.kind === 'number' || talk.wait.kind === 'word')) {
    const a = answer(raw, talk.wait, l),
      asks = isQuestion(raw, l) && (l === 2 ? s.length > 4 : s.split(' ').length > 2),
      life = asks && !fit && beasts.length ? animals(raw, l, null) : null;
    if (life?.sure === 1 && talk.open) return aside(life, l, talk);
    if (a && (fit || (!(near && near.sure > 0.85) && !(asks && top && top.sure > 0.8)))) return a;
    if (asks && top && !near && top.sure > 0.8 && talk.open) return aside(page(top.page, l, top.sure), l, talk);
    // "I don't know" and other words that are no number: ask again in a friendly way
    if (!a && !asks && !near)
      return {
        kind: 'game',
        sure: 1,
        text: fill(l, ['I am waiting for a number. {h}', 'Saya menunggu satu nombor. {h}', '我在等一个数字。{h}'], {
          h: talk.wait.help[l],
        }),
        wait: talk.wait,
        choices: talk.open?.choices,
      };
  }

  /* games and stories */
  if (SAID.riddle.test(s)) return start('riddle', l, kid.level);
  if (SAID.quiz.test(s)) return start('quiz', l, kid.level);
  if (SAID.sums.test(s) && !/\d|^(?:why|what|how|kenapa|apa|bagaimana)\b|为什么/.test(s)) return start('sums', l, kid.level);
  if (SAID.story.test(s) && !(l === 1 && /\btentang\b/.test(s) && !/\b(satu|sebuah) cerita\b/.test(s))) return tale(raw, l, null, kid);

  /* hello */
  if (SAID.hello.test(s))
    return say(
      SAID.salam.test(s) ? TX.salam : take(TX.hello),
      { name: kid.name },
      { next: [others(lib, l, 'nature', talk.told, 1).map(p => asked(p, l))[0]!, TX.riddle[l], TX.story[l]] },
    );

  /* yes and no belong to what Pip asked */
  const last = talk.about?.startsWith('page.') ? lib.byId.get(talk.about.slice(5)) : undefined,
    beast = talk.about?.startsWith('animal.') ? animalById(talk.about.slice(7)) : undefined;
  if (talk.wait?.kind === 'offer') {
    if (SAID.yes.test(s)) return decide(talk.wait.yes, plain(talk.wait.yes), l, { ...talk, wait: null }, kid, lib, now, mode);
    if (SAID.no.test(s))
      return say(TX.fine, {}, { next: [TX.story[l], TX.quiz[l], others(lib, l, 'sky', talk.told, 1).map(p => asked(p, l))[0]!] });
  }
  const yes = SAID.yes.test(s),
    no = SAID.no.test(s),
    dunno = SAID.dunno.test(s);
  if (SAID.more.test(s) || yes || no || dunno) {
    const lead = yes ? fill(l, take(TX.oh_yes)) + ' ' : no ? fill(l, take(TX.oh_no)) + ' ' : dunno ? fill(l, TX.dunno) + ' ' : '';
    if (last && last.more[l] && !talk.last.includes(last.more[l])) return offerNext(lead + last.more[l], last, l, lib, talk);
    if (beast) return { kind: 'animal', sure: 1, about: talk.about!, text: lead + life(beast.id, l, talk.last) };
    if (last) return offerNext(lead + (SAID.more.test(s) ? fill(l, TX.end) : ''), last, l, lib, talk);
    if (yes || no || dunno) return say(TX.fine, {}, { next: [TX.story[l], TX.riddle[l], TX.quiz[l]] });
  }

  /* "what do they eat?" is about the animal we were talking about */
  if (beast && !beasts.length && !(near && near.sure > 0.9)) {
    const more = animals(raw, l, talk.about);
    if (more?.sure === 1) return { ...more, wait: { kind: 'chat' } };
  }

  /* "I have a cat" and "I love my dog" */
  const like = SAID.like.exec(s),
    hate = SAID.dislike.exec(s);
  if (beasts.length && !isQuestion(raw, l) && !(top && top.sure > 0.9)) {
    const a = beasts[0]!;
    if (like)
      return { kind: 'animal', sure: 1, about: 'animal.' + a.id, text: fill(l, TX.good_choice) + ' ' + a.fact[l], wait: { kind: 'chat' } };
    if (SAID.have.test(s) && !(near && near.sure > 0.8))
      return say(TX.pet, { n: nameOf(a, l) }, { kind: 'animal', about: 'animal.' + a.id, wait: { kind: 'chat' } });
  }

  /* worked out: sums, words */
  const sum = numbers(raw, l);
  if (sum && !(near && near.sure > 0.9))
    return mode === 'homework' ? together(sum, l) : { ...sum, wait: { kind: 'offer', yes: TX.sums[l] } };
  if (near && near.sure >= 0.66) return page(near.page, l, near.sure);
  const word = words(raw, l);
  if (word) return word;

  /* about the child */
  const me = aboutMe(raw, s, l, kid);
  if (me) return me;

  const animal = animals(raw, l, talk.about),
    place = world(raw, l, now);
  if (top && top.sure > 0.86) return page(top.page, l, top.sure);
  if (animal?.sure === 1) return { ...animal, wait: { kind: 'chat' } };
  if (place) return place;
  if (near) return page(near.page, l, near.sure);

  /* an answer to a small question Pip asked */
  if (talk.wait?.kind === 'chat' && !isQuestion(raw, l) && !(top && top.sure > 0.62)) {
    const lead = fill(l, take(TX.heard));
    if (last?.more[l] && !talk.last.includes(last.more[l])) return offerNext(lead + ' ' + last.more[l], last, l, lib, talk);
    if (beast) return { kind: 'animal', sure: 1, about: talk.about!, text: lead + ' ' + life(beast.id, l, talk.last) };
    if (last) return offerNext(lead, last, l, lib, talk);
    return say(take(TX.listen));
  }

  /* what the child likes */
  if (like) {
    if (top && top.sure >= 0.42 && OPEN.has(top.page.book))
      return { ...page(top.page, l, top.sure), text: fill(l, TX.good_choice) + ' ' + top.page.say[l] + ' ' + top.page.next[l] };
    return say(TX.liked, {}, { wait: { kind: 'chat' }, about: undefined });
  }
  if (hate && !(top && top.sure > 0.5)) return say(TX.disliked, {}, { wait: { kind: 'chat' } });

  /* the books */
  if (top && top.sure >= 0.5) return page(top.page, l, top.sure);
  if (animal) return { ...animal, wait: { kind: 'chat' } };
  const close = pages.filter(p => p.sure >= 0.3 && !HEART.has(p.page.book) && QUESTION[l].test(p.page.ask[l][0]!)).slice(0, 3);
  if (isQuestion(raw, l)) {
    if (close.length && close[0]!.sure >= 0.36)
      return { kind: 'none', sure: 0.3, text: TX.maybe[l], next: close.map(c => asked(c.page, l)) };
    return {
      kind: 'none',
      sure: 0.1,
      text: fill(l, take(TX.no_idea)),
      next: [...close.map(c => asked(c.page, l)), ...others(lib, l, 'sky', talk.told, 2).map(p => asked(p, l))].slice(0, 3),
    };
  }
  return {
    kind: 'none',
    sure: 0.2,
    text: fill(l, take(TX.listen)),
    next: [TX.story[l], TX.riddle[l], ...others(lib, l, 'nature', talk.told, 1).map(p => asked(p, l))],
  };
}

/** more about a page, and then a new question from the same book */
function offerNext(text: string, p: Page, l: L, lib: Library, talk: Talk): Reply {
  const n = others(lib, l, p.book, [...talk.told, p.id], 1)[0];
  if (HEART.has(p.book) || p.book === 'pip' || !n) return { kind: 'talk', sure: 1, about: 'page.' + p.id, text: text.trim() };
  const q = asked(n, l);
  return {
    kind: 'fact',
    sure: 1,
    about: 'page.' + p.id,
    text: `${text} ${fill(l, TX.also, { q: q.charAt(0).toLowerCase() + q.slice(1) })}`.trim(),
    wait: { kind: 'offer', yes: q },
    next: [q, TX.quiz[l], TX.riddle[l]],
  };
}
/** the next thing about an animal that was not said yet */
function life(id: string, l: L, said: string): string {
  const a = animalById(id)!,
    n = l ? nameOf(a, l) : many(a, l),
    list = [
      fill(l, ['{N} live {x}.', '{N} tinggal {x}.', '{N}住{x}。'], { N: Cap(n), x: a.lives[l] }),
      fill(l, ['{N} eat {x}.', '{N} makan {x}.', '{N}吃{x}。'], { N: Cap(n), x: a.eats[l] }),
      a.fact[l],
    ].filter(x => !said.includes(x));
  return `${take(list.length ? list : [a.fact[l]])} ${animalTalk(l)}`;
}

function aboutMe(raw: string, s: string, l: L, kid: Kid): Reply | null {
  const called = SAID.mine.exec(
    raw
      .trim()
      .replace(/^[Mm]y [Nn]ame's/, 'my name is')
      .replace(/^(My|I|Call|Nama|Panggil)\b/, x => x.toLowerCase()),
  );
  if (called && !/^(is|am|a|the|not|ialah)$/i.test(called[1]!))
    return { kind: 'talk', sure: 1, text: fill(l, TX.named, { x: Cap(called[1]!) }) };
  const old = SAID.old.exec(s);
  if (old && /years? old|tahun|岁/.test(s) && !isQuestion(raw, l)) {
    const n = numberIn(old[1]!);
    if (n && n > 1 && n < 100) return { kind: 'talk', sure: 1, text: fill(l, TX.aged, { n }) };
  }
  if (/^(what is my name|who am i|siapa nama saya|siapa saya|我叫什么(名字)?|我是谁)$/.test(s) && kid.name)
    return { kind: 'talk', sure: 1, text: fill(l, ['You are {n}!', 'Kamu {n}!', '你是{n}！'], { n: kid.name }) };
  if (/^(how old am i|berapa umur saya|我几岁(了)?)$/.test(s) && kid.age)
    return { kind: 'talk', sure: 1, text: fill(l, TX.aged, { n: kid.age }) };
  return null;
}
