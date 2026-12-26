import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { asked, think } from '../src/features/pip/brain';
import { knownWords } from '../src/features/pip/library';
import { Library, readBook } from '../src/features/pip/search';
import type { L } from '../src/features/pip/text';
import { type Kid, type Talk, newTalk } from '../src/features/pip/types';

const dir = 'src/features/pip/book/',
  lib = new Library(
    readdirSync(dir).flatMap(f => readBook(f.replace('.txt', ''), readFileSync(dir + f, 'utf8'))),
    knownWords(),
  ),
  kid: Kid = { name: 'Aina', age: 6, likes: ['cats'], level: 1 },
  now = new Date(2026, 11, 25, 9, 30);
const ask = (text: string, l: L = 0, talk: Talk = newTalk(l)) => think(text, talk, l, kid, lib, now);
/** what Pip took the question for */
const got = (text: string, l: L = 0) => {
  const r = ask(text, l).reply;
  return r.about?.replace(/^page\./, '') ?? r.kind;
};

/* the way children ask, in other words than the books use */
const EN: [string, string][] = [
  ['why is sky blue', 'sky-blue'],
  ['pip why is the sky so blue??', 'sky-blue'],
  ['how come its raining', 'rain'],
  ['where does the rain come from', 'rain'],
  ['how do u make a rainbow', 'rainbow'],
  ['what is that loud bang in the sky', 'thunder'],
  ['im scared of the thunder', 'thunder'],
  ['whats a cloud made from', 'cloud'],
  ['why does it get dark', 'night'],
  ['why is the moon following our car', 'moon-shape'],
  ['why do stars shine', 'stars-day'],
  ['why cant i catch my shadow', 'shadow'],
  ['why dont we have snow', 'snow'],
  ['why do things fall', 'gravity'],
  ['how do rockets go to space', 'rocket'],
  ['are there aliens', 'alien'],
  ['why do my heart beat so fast', 'heart'],
  ['why am i bleeding red', 'blood'],
  ['why do i have to sleep', 'sleep'],
  ['i cant sleep', 'sleep'],
  ['i had a nightmare', 'dream'],
  ['my tooth is wobbly', 'teeth'],
  ['do i have to brush my teeth', 'brush'],
  ['why do i need to wash hands', 'wash-hands'],
  ['i dont want an injection', 'injection'],
  ['why do people fart', 'fart'],
  ['i need to pee', 'poo'],
  ['why do i get hiccups', 'hiccup'],
  ['how do i get taller', 'grow'],
  ['why do i cry', 'cry'],
  ['i hate vegetables', 'vegetables'],
  ['why cant i eat sweets all the time', 'sugar'],
  ['where does milk come from', 'milk'],
  ['how do bees make honey', 'honey'],
  ['how is chocolate made', 'chocolate'],
  ['why does ice melt', 'ice'],
  ['my mouth is burning from chilli', 'spicy'],
  ['why do durians stink', 'durian'],
  ['i am hungry', 'hungry'],
  ['how do planes fly', 'aeroplane'],
  ['how do airplanes stay in the sky', 'aeroplane'],
  ['how do big ships float', 'boat'],
  ['how does the internet work', 'internet'],
  ['what is electricity', 'electricity'],
  ['why do magnets stick together', 'magnet'],
  ['how do phones work', 'phone'],
  ['what do the traffic lights mean', 'traffic-light'],
  ['why did my balloon float away', 'balloon'],
  ['how do seeds grow into plants', 'seed'],
  ['why are leaves green', 'leaf-green'],
  ['how does a caterpillar turn into a butterfly', 'butterfly-life'],
  ['how do spiders make their web', 'spider-web'],
  ['why cant i fly like a bird', 'bird-fly'],
  ['how do fish breath under water', 'fish-breathe'],
  ['why do cats purr', 'cat-purr'],
  ['why is the sea salty', 'sea-salty'],
  ['why did the dinosaurs die', 'dinosaur'],
  ['what is the highest mountain', 'mountain'],
  ['which bin for paper', 'recycle'],
  ['i am angry', 'angry'],
  ['i am so angry at my brother', 'angry'],
  ['im sad', 'sad'],
  ['i feel sad today', 'sad'],
  ['im scared', 'scared'],
  ['im afraid of the dark', 'dark'],
  ['i feel nervous', 'worried'],
  ['nobody wants to play with me', 'lonely'],
  ['i dont have any friends', 'lonely'],
  ['im bored', 'bored'],
  ['im so tired', 'tired'],
  ['this is too difficult', 'frustrated'],
  ['i cant do it', 'frustrated'],
  ['its too noisy', 'loud'],
  ['thats not fair', 'jealous'],
  ['i lost the game', 'lost-game'],
  ['how can i make a friend', 'friend-make'],
  ['my friend is mad at me', 'friend-fight'],
  ['they laugh at me at school', 'bully'],
  ['a boy calls me names', 'bully'],
  ['why do i flap my hands', 'flap'],
  ['what does autism mean', 'autism'],
  ['why is that man in a wheelchair', 'wheelchair'],
  ['i am stupid', 'stupid'],
  ['does my mummy love me', 'love'],
  ['i got lost in the mall', 'lost'],
  ['a stranger wants to give me candy', 'stranger'],
  ['somebody touched me', 'body-mine'],
  ['what number for the police', 'emergency'],
  ['what do i do if there is a fire', 'fire-safe'],
  ['how to cross the road', 'road'],
  ['can i take the pills', 'medicine'],
  ['a dog is chasing me', 'animal-safe'],
  ['i fell and hurt my knee', 'first-aid'],
  ['how do i tie my laces', 'get-dressed'],
  ['i dont want to go to school', 'school-why'],
  ['i hate homework', 'homework'],
  ['my grandma died', 'death'],
  ['my dog died', 'death'],
  ['where do babies come from', 'baby'],
  ['mummy and daddy are fighting', 'divorce'],
  ['my brother took my toy', 'sibling'],
  ['what is hari raya', 'hari-raya'],
  ['why do we celebrate chinese new year', 'chinese-new-year'],
  ['what is deepavali about', 'deepavali'],
  ['is santa real', 'christmas'],
  ['what is the tallest building', 'twin-towers'],
  ['where is malaysia', 'malaysia'],
  ['are ghosts real', 'superhero'],
  ['who are you', 'who-pip'],
  ['whats your name', 'who-pip'],
  ['are you a real person', 'robot-pip'],
  ['how are you', 'how-are-you'],
  ['will you be my friend', 'pip-friend'],
  ['whats your favourite animal', 'pip-like'],
  ['tell me a joke', 'joke'],
  ['thank you pip', 'thanks'],
  ['bye bye', 'bye'],
  ['what do lions eat', 'animal.lion'],
  ['do penguins fly', 'animal.penguin'],
  ['how many legs does a spider have', 'animal.spider'],
  ['what noise does a cow make', 'animal.cow'],
  ['tell me about sharks', 'animal.shark'],
  ['12 + 7', 'sum'],
  ['what is five plus six', 'sum'],
  ['spell elephant', 'word'],
  ['opposite of hot', 'word'],
  ['what day is it today', 'time'],
];
const MS: [string, string][] = [
  ['kenapa langit warna biru', 'sky-blue'],
  ['knp hujan turun', 'rain'],
  ['macam mana pelangi jadi', 'rainbow'],
  ['saya takut dengan guruh', 'thunder'],
  ['kenapa malam gelap', 'night'],
  ['kenapa ais cair', 'ice'],
  ['dari mana datangnya susu', 'milk'],
  ['kenapa kena gosok gigi', 'brush'],
  ['gigi saya dah goyang', 'teeth'],
  ['kenapa saya kentut', 'fart'],
  ['saya tak boleh tidur', 'sleep'],
  ['saya marah sangat', 'angry'],
  ['saya sedih', 'sad'],
  ['saya takut gelap', 'dark'],
  ['tak ada orang nak main dengan saya', 'lonely'],
  ['saya bosan', 'bored'],
  ['susah sangat la', 'frustrated'],
  ['bising sangat', 'loud'],
  ['macam mana nak cari kawan', 'friend-make'],
  ['mereka ejek saya', 'bully'],
  ['ada orang sentuh saya', 'body-mine'],
  ['saya sesat', 'lost'],
  ['apa nombor kecemasan', 'emergency'],
  ['kucing saya mati', 'death'],
  ['saya tak nak pergi sekolah', 'school-why'],
  ['apa itu hari raya', 'hari-raya'],
  ['siapa awak', 'who-pip'],
  ['awak robot ke', 'robot-pip'],
  ['macam mana kapal terbang boleh terbang', 'aeroplane'],
  ['kenapa kapal tak tenggelam', 'boat'],
  ['kenapa dinosaur dah tiada', 'dinosaur'],
  ['apa makanan harimau', 'animal.tiger'],
  ['berapa kaki labah-labah', 'animal.spider'],
  ['berapa 5 tambah 3', 'sum'],
  ['eja kucing', 'word'],
  ['terima kasih pip', 'thanks'],
  ['ceritakan lawak', 'joke'],
];
const ZH: [string, string][] = [
  ['天空为什么是蓝的', 'sky-blue'],
  ['为什么下雨', 'rain'],
  ['彩虹怎么来的呀', 'rainbow'],
  ['我怕打雷', 'thunder'],
  ['为什么晚上天黑', 'night'],
  ['冰为什么会化', 'ice'],
  ['牛奶是从哪里来的', 'milk'],
  ['为什么要刷牙', 'brush'],
  ['我的牙齿在摇', 'teeth'],
  ['人为什么放屁', 'fart'],
  ['我睡不着觉', 'sleep'],
  ['我好生气', 'angry'],
  ['我不开心', 'sad'],
  ['我怕黑', 'dark'],
  ['没有人和我玩', 'lonely'],
  ['好无聊啊', 'bored'],
  ['太难了我不会', 'frustrated'],
  ['太吵了', 'loud'],
  ['怎么交新朋友', 'friend-make'],
  ['同学笑我', 'bully'],
  ['有人摸我', 'body-mine'],
  ['我迷路了怎么办', 'lost'],
  ['报警打几号', 'emergency'],
  ['我的狗死了', 'death'],
  ['我不想去上学', 'school-why'],
  ['开斋节是什么节日', 'hari-raya'],
  ['你是谁呀', 'who-pip'],
  ['你是机器人吗', 'robot-pip'],
  ['飞机为什么能飞', 'aeroplane'],
  ['船为什么不会沉下去', 'boat'],
  ['恐龙为什么没有了', 'dinosaur'],
  ['老虎吃什么', 'animal.tiger'],
  ['蜘蛛有几条腿', 'animal.spider'],
  ['5加3等于几', 'sum'],
  ['谢谢你', 'thanks'],
  ['讲个笑话吧', 'joke'],
];
const miss = (list: [string, string][], l: L) => list.filter(([q, id]) => got(q, l) !== id).map(([q, id]) => `${q} → ${got(q, l)} (${id})`);

describe('Pip finds the right page', () => {
  it('for children who write English', () => {
    const wrong = miss(EN, 0);
    expect(wrong, wrong.join('\n')).toHaveLength(0);
  });
  it('for children who write Malay', () => {
    const wrong = miss(MS, 1);
    expect(wrong, wrong.join('\n')).toHaveLength(0);
  });
  it('for children who write Chinese', () => {
    const wrong = miss(ZH, 2);
    expect(wrong, wrong.join('\n')).toHaveLength(0);
  });
  it('knows every question in his own books', () => {
    const wrong: string[] = [];
    for (const p of lib.pages)
      for (const l of [0, 1, 2] as const)
        for (const q of p.ask[l]) if (lib.find(q, l)[0]?.page.id !== p.id) wrong.push(`${q} → ${lib.find(q, l)[0]?.page.id} (${p.id})`);
    expect(wrong, wrong.join('\n')).toHaveLength(0);
  });
  it('answers every question in his books with that page', () => {
    const wrong: string[] = [];
    for (const p of lib.pages)
      for (const l of [0, 1, 2] as const) for (const q of p.ask[l]) if (got(q, l) !== p.id) wrong.push(`${q} → ${got(q, l)} (${p.id})`);
    expect(wrong, wrong.join('\n')).toHaveLength(0);
  });
  it('writes questions a child can tap', () => {
    for (const p of lib.pages) for (const l of [0, 1, 2] as const) expect(asked(p, l)).toMatch(/[?？]$/);
  });
});

/** a whole talk; gives back what Pip said each time */
function chat(l: L, ...said: string[]) {
  let talk = newTalk(l);
  return said.map(text => {
    const t = think(text, talk, l, kid, lib, now);
    talk = t.talk;
    return { ...t.reply, talk };
  });
}
/** the right answer to what Pip just asked */
const right = (r: ReturnType<typeof chat>[number], l: L): string =>
  r.wait?.kind === 'number' ? String(r.wait.answer) : r.wait?.kind === 'word' ? r.wait.show[l] : '';

describe('Pip keeps the thread', () => {
  it('goes on about the same thing', () => {
    const [a, b, c] = chat(0, 'why does it rain', 'tell me more', 'yes');
    expect(a!.about).toBe('page.rain');
    expect(b!.about).toBe('page.rain');
    expect(b!.text).toContain('water cycle');
    expect(c!.kind).toBe('fact');
    expect(c!.about).not.toBe('page.rain');
    const [d, e, f] = chat(0, 'tell me about lions', 'what do they eat', 'where do they live');
    expect([d, e, f].map(x => x!.about)).toEqual(['animal.lion', 'animal.lion', 'animal.lion']);
    expect(e!.text).toMatch(/eat/);
    expect(f!.text).toMatch(/live/);
  });
  it('takes a small answer kindly and says something new', () => {
    const [, b] = chat(0, 'why does it rain', 'I like the sound on the roof');
    expect(b!.kind).not.toBe('none');
    expect(b!.text).toContain('water cycle');
  });
  it('says things again', () => {
    const [a, b] = chat(1, 'kenapa langit biru', 'sekali lagi');
    expect(b!.text).toBe(a!.text);
  });
  it('is honest when he does not know', () => {
    for (const [l, q] of [
      [0, 'what is the stock price of petronas'],
      [1, 'siapa juara liga perdana tahun 1987'],
      [2, '量子色动力学怎么推导'],
    ] as [L, string][]) {
      const r = ask(q, l).reply;
      expect(r.kind, r.text).toBe('none');
      expect(r.next!.length).toBeGreaterThan(0);
    }
  });
  it('plays a quiz to the end in every language, and it gets harder and easier', () => {
    for (const l of [0, 1, 2] as const)
      for (let game = 0; game < 60; game++) {
        let r = chat(l, ['quiz me', 'kuiz', '考考我'][l]!)[0]!,
          talk = r.talk;
        for (let i = 0; i < 5; i++) {
          expect(r.wait?.kind, `${l} ${i} ${r.text}`).toMatch(/number|word/);
          expect(r.text).not.toMatch(/undefined|\{|NaN/);
          if (r.choices) {
            expect(r.choices.length).toBeGreaterThan(1);
            expect(r.choices.map(c => c.text)).toContain(right(r, l));
          }
          const t = think(right(r, l), talk, l, kid, lib, now);
          talk = t.talk;
          r = { ...t.reply, talk };
        }
        expect(r.text, r.text).toMatch(/5/);
        expect(r.wait).toBeUndefined();
      }
  });
  it('helps after a wrong answer and tells the right one after the second', () => {
    const talk = newTalk(0),
      a = think('give me some sums', talk, 0, kid, lib, now),
      b = think('99999', a.talk, 0, kid, lib, now),
      c = think('88888', b.talk, 0, kid, lib, now);
    expect(a.reply.wait?.kind).toBe('number');
    expect(b.reply.text).toMatch(/Try once more|Have another go/);
    expect(c.reply.text).toMatch(/^The answer is \d+/);
  });
  it('tells riddles that can be solved', () => {
    for (const l of [0, 1, 2] as const)
      for (let i = 0; i < 40; i++) {
        const a = think(['tell me a riddle', 'teka-teki', '讲个谜语'][l]!, newTalk(l), l, kid, lib, now),
          b = think(right({ ...a.reply, talk: a.talk }, l), a.talk, l, kid, lib, now);
        expect(b.reply.wait?.kind, a.reply.text + ' / ' + b.reply.text).toBe('offer');
      }
  });
  it('makes a story with the child', () => {
    for (const l of [0, 1, 2] as const)
      for (let i = 0; i < 20; i++) {
        let t = think(['tell me a story', 'ceritakan satu cerita', '讲个故事'][l]!, newTalk(l), l, kid, lib, now);
        const said: string[] = [];
        for (let step = 0; step < 5; step++) {
          said.push(t.reply.text);
          expect(t.reply.choices!.length, t.reply.text).toBeGreaterThan(1);
          const w = t.reply.wait;
          t = think(
            w?.kind === 'number' ? String(w.answer) : t.reply.choices![i % t.reply.choices!.length]!.text,
            t.talk,
            l,
            kid,
            lib,
            now,
          );
        }
        expect(t.talk.tale).toBe(null);
        expect(said.join(' ')).not.toMatch(/undefined|\{|NaN/);
        expect(said.join(' ')).toContain('Aina');
      }
  });
  it('stops when the child wants to stop, and listens when something is wrong', () => {
    expect(chat(0, 'quiz me', 'stop')[1]!.wait).toBeUndefined();
    expect(chat(1, 'kuiz', 'berhenti')[1]!.wait).toBeUndefined();
    expect(chat(2, '讲个故事', '不玩了')[1]!.talk.tale).toBe(null);
    expect(chat(0, 'tell me a story', 'somebody touched me')[1]!.about).toBe('page.body-mine');
    expect(chat(0, 'quiz me', 'i am sad')[1]!.about).toBe('page.sad');
  });
  it('answers something else in the middle of a game and comes back to it', () => {
    const a = think('quiz me', newTalk(0), 0, kid, lib, now),
      b = think('why is the sky blue', a.talk, 0, kid, lib, now),
      c = think(right({ ...a.reply, talk: a.talk }, 0), b.talk, 0, kid, lib, now);
    expect(b.reply.text).toMatch(/scatters|spreads the blue/);
    expect(b.reply.text).toContain(a.talk.open!.ask);
    expect(b.reply.choices).toEqual(a.reply.choices);
    expect(c.reply.wait).toMatchObject({ game: { right: 1, round: 2 } });
    const cow = think('what does a cow eat?', a.talk, 0, kid, lib, now);
    expect(cow.reply.text).toMatch(/grass/i);
    expect(cow.reply.text).toContain(a.talk.open!.ask);
    expect(cow.reply.choices).toEqual(a.reply.choices);
    const s = think('tell me a story', newTalk(0), 0, kid, lib, now),
      t = think('why did the dinosaurs die', s.talk, 0, kid, lib, now);
    expect(t.reply.text).toMatch(/66 million/);
    expect(t.talk.tale).toEqual(s.talk.tale);
  });
  it('does not take a question for the answer, even when the answer is in it', () => {
    const colour = (ask: string, answers: string[]): Talk => ({
      ...newTalk(0),
      wait: {
        kind: 'word',
        answers,
        show: ['Blue.', 'Biru.', '蓝色。'],
        help: ['Look up.', 'Tengok atas.', '看天上。'],
        choices: [{ text: 'blue' }, { text: 'red' }],
        game: { name: 'quiz', round: 1, right: 0, level: 1, row: 0, used: [] },
      },
      open: { ask, choices: [{ text: 'blue' }, { text: 'red' }] },
    });
    const sea = colour('What colour is the sea?', ['blue']);
    expect(ask('why is the sky blue', 0, sea).reply.text).toMatch(/spreads the blue/);
    expect(ask('why is the sky blue', 0, sea).reply.text).toContain('What colour is the sea?');
    for (const x of ['blue', 'it is blue', 'is it blue?', 'Blue!']) expect(ask(x, 0, sea).reply.right, x).toBe(true);
  });
  it('lets a child find the homework answer', () => {
    const r = think('what is 8 + 5', newTalk(0), 0, kid, lib, now, 'homework').reply;
    expect(r.wait).toMatchObject({ kind: 'number', answer: 13 });
    expect(r.text).not.toMatch(/\b13\b/);
  });
  it('knows statements from questions', () => {
    expect(ask('i have a cat').reply.about).toBe('animal.cat');
    expect(ask('i love my dog').reply.about).toBe('animal.dog');
    expect(ask('my name is Zara').reply.text).toContain('Zara');
    expect(ask('saya 7 tahun', 1).reply.text).toContain('7');
    expect(ask('hello pip').reply.text).toContain('Aina');
    expect(ask('assalamualaikum', 1).reply.text).toContain('Waalaikumussalam');
  });
});
