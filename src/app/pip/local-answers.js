import { pick } from '../core/dom.js';
import { P } from '../core/state.js';
import { LSN2 } from '../learn/ask.js';
import { curLv, curNext, curUnitDone } from '../learn/course-state.js';
import { CURR } from '../learn/curriculum.js';
import { PIPCHAT } from './chat.js';
import { PIP_TASKS } from './prompt.js';
import { PIP_TOPICS } from './topics.js';

/* Without an AI account Pip can still run the task buttons: questions come from the child's own class, and answers are checked */
/* a story adventure that works even without the AI helper: the child is the hero, picks what happens, and the story remembers their choices */
const STORY_W = {
  places: [
    ['the Whispering Woods', 'tall trees that hum softly'],
    ['Bubble Bay', 'sparkly water and pink shells'],
    ['Cloud Hill', 'fluffy clouds you can almost touch'],
    ['the Candy Meadow', 'lollipop flowers and a chocolate river'],
  ],
  finds: [
    ['a glowing map', 'shows a path of tiny stars'],
    ['a talking seed', 'wants to grow into a big tree'],
    ['a lost baby owl', 'is looking for its mummy'],
    ['a rainbow key', 'opens something special'],
  ],
  helpers: [
    ['a wise old turtle', 'slow but very clever'],
    ['a giggly squirrel', 'fast and full of jokes'],
    ['a gentle elephant', 'strong and kind'],
  ],
};

function pipStoryLocal(said) {
  const S =
    PIPCHAT.story && PIPCHAT.story.step < 6
      ? PIPCHAT.story
      : (PIPCHAT.story = { step: 0, seed: Math.floor(Math.random() * 1000), picks: [] });
  const nm = (P && (P.firstName || P.name)) || 'friend',
    bud = { pip: 'Pip', fox: 'Fox', cloud: 'Cloud' }[P && P.buddy] || 'Pip',
    like = (P && P.interests && P.interests[0]) || 'animals',
    nx = curNext(),
    word = nx && nx.n ? nx.n.toLowerCase() : 'counting',
    W = STORY_W,
    sd = S.seed;
  const pl = W.places[sd % 4],
    fd = W.finds[(sd >> 2) % 4],
    hp = W.helpers[(sd >> 4) % 3];
  const ch = String(said || '').match(/\b([123])\b/);
  const k = ch ? +ch[1] : /(left|first|one|yes)/i.test(said) ? 1 : /(right|second|two)/i.test(said) ? 2 : 3;
  if (S.step > 0) S.picks.push(k);
  S.step++;
  const opts = a => '\n' + a.map((x, i) => i + 1 + '. ' + x).join('\n');
  if (S.step === 1)
    return (
      `Chapter 1. One sunny morning, ${nm} and ${bud} walked into ${pl[0]}, full of ${pl[1]}. Right by a mossy rock, they found ${fd[0]}! It ${fd[1]}. What should they do?` +
      opts(['Follow where it leads', 'Ask a friend for help', 'Look closer first'])
    );
  if (S.step === 2)
    return k === 2
      ? `Chapter 2. ${nm} called out, and along came ${hp[0]}, who is ${hp[1]}. "I will help you!" it said. Together they counted ${3 + (sd % 5)} stepping stones across a little stream. Which way now?` +
          opts(['Over the bridge', 'Through the flowers', 'Up the hill'])
      : k === 3
        ? `Chapter 2. ${nm} looked very closely and spotted a tiny clue: a picture of something about ${like}! ${bud} clapped. "You are such a good detective!" Which clue should they follow?` +
          opts(['The shiny footprints', 'The singing bird', 'The arrow on the tree'])
        : `Chapter 2. ${nm} and ${bud} followed the trail, hop, skip, jump! On the way they practised ${word}, and the path lit up with every right answer. Where next?` +
          opts(['Into a cosy cave', 'Along the river', 'Into a field of flowers']);
  if (S.step === 3)
    return (
      `Chapter 3. They reached ${['a sparkly cave', 'a wooden bridge', 'a sunny clearing'][k - 1] || 'a sunny clearing'}. A little rabbit sat there looking sad. "I lost my ${['carrots', 'ball', 'hat'][sd % 3]}," it sniffed. How can ${nm} help?` +
      opts(['Share a snack', 'Help look for it', 'Give a big kind hug'])
    );
  if (S.step === 4)
    return (
      `Chapter 4. ${['The rabbit smiled and shared too!', 'They found it behind a bush, hooray!', 'The rabbit felt warm and happy inside.'][k - 1] || 'Everyone felt happy.'} To say thank you, the rabbit showed them a secret door with ${3 + (sd % 4)} buttons. ${bud} whispered, "Let's count them together!" What does ${nm} do?` +
      opts(['Count the buttons out loud', 'Press the biggest one', 'Knock three times'])
    );
  S.step = 6;
  return `Chapter 5. The door opened, and inside was a garden full of ${like}! Everyone ${pl[0] === 'Bubble Bay' ? 'splashed' : 'danced'} and laughed, and ${fd[0]} glowed brighter than ever, because ${nm} had been so kind and clever. The end! 🌟\nQuestion: who did ${nm} help in the story?`;
}

function pipTaskLocal(t, mode) {
  const lv = curLv(),
    nx = curNext(),
    hard = mode === 'adv',
    L = CURR.indexOf(lv),
    q = PIPCHAT.lq;
  const num = String(t).match(/-?\d+/),
    said = String(t).toLowerCase().trim();
  if (q && q.mode === mode) {
    const ok = q.num != null ? num && +num[0] === q.num : said.replace(/[^a-z]/g, '') === q.ans;
    PIPCHAT.lq = null;
    q.n = (q.n || 0) + 1;
    q.sc = (q.sc || 0) + (ok ? 1 : 0);
    const lead = ok
      ? pick(['Yes! That is right!', 'Brilliant, you got it!', 'Correct! Well done!'])
      : `Good try! The answer is ${q.num != null ? q.num : q.ans.toUpperCase()}.`;
    if (mode === 'quiz' && q.n >= 3) return `${lead} You scored ${q.sc} out of 3. ${q.sc === 3 ? 'Amazing!' : 'You are learning so well!'}`;
    return lead + ' ' + pipTaskQ(mode, hard, L, q);
  }
  if (mode === 'quiz' || mode === 'adv')
    return (
      (mode === 'adv' ? 'Here is a challenge, one step at a time. ' : 'Quiz time! 3 questions. ') + pipTaskQ(mode, hard, L, { n: 0, sc: 0 })
    );
  if (mode === 'explain')
    return nx
      ? `Your lesson is "${nx.n}". ${nx.d || ''} Let's try it together: tap Start lesson on your home page, and I will cheer you on!`
      : `You finished every lesson in ${lv.cls}! The class test is next. You can do it!`;
  if (mode === 'plan') {
    const ups = lv.units
      .filter(u => !curUnitDone(u))
      .slice(0, 2)
      .map(u => u.n);
    return `Here is a plan: 1. ${ups[0] || 'Your class test'}. 2. ${ups[1] || 'A story with Pip'}. 3. A fun game or drawing. Which one first?`;
  }
  if (mode === 'story') return pipStoryLocal(t);
  if (mode === 'hw') return 'I can help! Tell me the question one bit at a time, and we will solve it together, step by step.';
  return null;
}

function pipTaskQ(mode, hard, L, prev) {
  const R = n => 1 + Math.floor(Math.random() * n),
    lvl = Math.min(2, L + (hard ? 1 : 0));
  let q;
  if (lvl === 0 && Math.random() < 0.5) {
    const w = pick(['cat', 'sun', 'dog', 'hat', 'bus', 'pig']);
    q = { txt: `What letter does "${w}" start with?`, ans: w[0] };
  } else if (lvl === 0) {
    const a = R(4),
      b = R(4);
    q = { txt: `What is ${a} + ${b}?`, num: a + b };
  } else if (lvl === 1) {
    const a = R(9),
      b = R(9);
    q = Math.random() < 0.5 ? { txt: `What is ${a + b} − ${b}?`, num: a } : { txt: `What is ${a} + ${b}?`, num: a + b };
  } else {
    const a = R(5),
      b = R(5),
      c = R(9);
    q =
      Math.random() < 0.5
        ? { txt: `Try this two-step one: ${a} × ${b}, then add ${c}. What do you get?`, num: a * b + c }
        : { txt: `Pip has ${a * b} apples and shares them with ${b} friends. How many does each friend get?`, num: a };
  }
  PIPCHAT.lq = Object.assign(prev || {}, q, { mode });
  return q.txt;
}

/* Pip can work some things out itself even without the AI: sums, spelling and first letters */
const PNUM = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  satu: 1,
  dua: 2,
  tiga: 3,
  empat: 4,
  lima: 5,
  enam: 6,
  tujuh: 7,
  lapan: 8,
  sembilan: 9,
  sepuluh: 10,
};

function pipMath(s) {
  const n = w => (w == null ? NaN : /^\d+$/.test(w) ? +w : (PNUM[w] ?? NaN));
  const s2 = s.replace(/what('?s| is)|how much is|berapa/g, ''),
    m =
      /(\d+|[a-z]+)\s*(\+|plus|add|and|tambah|-|minus|take away|tolak|x|\*|×|times|multiplied by|darab|÷|\/|divided by|bahagi)\s*(\d+|[a-z]+)/.exec(
        s2,
      );
  if (!m) return null;
  const a = n(m[1]),
    b = n(m[3]);
  if (isNaN(a) || isNaN(b) || a > 1000 || b > 1000) return null;
  const op = m[2];
  let r, sym, how;
  if (/\+|plus|add|and|tambah/.test(op)) {
    r = a + b;
    sym = '+';
    how =
      a + b <= 20
        ? `Start at ${a} and count on ${b}: ${Array.from({ length: b }, (_, i) => a + i + 1).join(', ')}.`
        : `Add the tens, then the ones.`;
  } else if (/-|minus|take away|tolak/.test(op)) {
    r = a - b;
    sym = '−';
    how =
      a >= b && a <= 20
        ? `Start with ${a} and take away ${b}, counting back: ${Array.from({ length: b }, (_, i) => a - i - 1).join(', ')}.`
        : '';
  } else if (/x|\*|×|times|multipl|darab/.test(op)) {
    r = a * b;
    sym = '×';
    how = b <= 6 && a <= 12 ? `That is ${b} groups of ${a}: ${Array.from({ length: b }, (_, i) => a * (i + 1)).join(', ')}.` : '';
  } else {
    if (b === 0) return "We can't share into zero groups! Try another number.";
    r = a / b;
    sym = '÷';
    how = Number.isInteger(r) ? `Share ${a} into ${b} equal groups. Each group gets ${r}.` : '';
  }
  if (op === 'and' && !/\b(add|plus|together|altogether)\b/.test(s) && !/^\s*(\d|[a-z]+\s+and\s+[a-z0-9]+\s*\??\s*$)/.test(s2)) return null;
  const rs = Number.isInteger(r) ? r : Math.round(r * 100) / 100;
  return `${a} ${sym} ${b} = ${rs}. ${how} Want to try one yourself?`.replace(/\s+/g, ' ');
}

function pipWord(s) {
  let m = /how (do you|do i|to|can i) spell (\w+)/.exec(s) || /\bspell (\w+)$/.exec(s);
  if (m) {
    const w = (m[2] || m[1]).toLowerCase();
    if (w.length > 12) return null;
    return `${w.toUpperCase().split('').join('-')}. ${w[0].toUpperCase() + w.slice(1)}! Say each sound slowly: ${w.split('').join(', ')}.`;
  }
  m = /what (letter|sound) does (an? )?(\w+) (start|begin)s? with/.exec(s);
  if (m) {
    const w = m[3],
      l = w[0].toLowerCase();
    return `${w[0].toUpperCase() + w.slice(1)} starts with ${l.toUpperCase()}. ${l.toUpperCase()} says ${LSN2[l] || l}. Can you think of another word that starts with ${l.toUpperCase()}?`;
  }
  return null;
}

export function pipScripted(t, mode, failed) {
  if (PIP_TASKS[mode]) {
    const r = pipTaskLocal(t, mode);
    if (r) return r;
  }
  const s = (t || '').toLowerCase();
  const pre = failed ? "I couldn't reach my thinking helper just now, but I'm still here with you. " : '';
  if (/^(hi|hello|hey)\b/.test(s)) return pre + "Hi friend! I'm so happy to talk with you. What shall we learn today?";
  if (mode === 'feyn') {
    const f = [
      'I think I understand a little! Can you tell me why that happens?',
      'Thank you for teaching me! What part comes next?',
      'That makes sense so far. Can you explain it in an even simpler way?',
      "I'm listening carefully. What is the most important part?",
    ];
    return pre + f[Math.floor(Math.random() * f.length)];
  }
  {
    const mx = pipMath(s) || pipWord(s);
    if (mx) return pre + mx;
  }
  for (const [re, replies] of PIP_TOPICS)
    if (re.test(s)) {
      const r = replies[Math.floor(Math.random() * replies.length)];
      return pre + (typeof r === 'function' ? r() : r);
    }
  /* nothing matched: be honest, pick up the child's own words, and offer a next step */
  const STOPW = new Set([
    'what',
    'why',
    'how',
    'who',
    'where',
    'when',
    'does',
    'with',
    'that',
    'this',
    'there',
    'they',
    'them',
    'have',
    'about',
    'your',
    'would',
    'could',
    'should',
    'like',
    'want',
    'know',
    'tell',
    'please',
    'really',
    'very',
    'just',
    'some',
    'because',
    'from',
    'will',
    'been',
    'were',
    'make',
    'many',
    'much',
    'pip',
    'hello',
  ]);
  const kw = (s.match(/[a-z]{4,}/g) || []).filter(w => !STOPW.has(w)).sort((a, b) => b.length - a.length)[0];
  const ask = /\?\s*$|^(what|why|how|who|where|when|which|can|could|do|does|did|is|are|will)\b/.test(s);
  if (ask && kw)
    return (
      pre +
      [
        `Ooh, a question about ${kw}! I don't know that one by myself yet. A grown-up can help us find out together. Shall we do a quick quiz while we wait?`,
        `That's a clever question about ${kw}. I need my thinking helper for that one. Can you ask a grown-up, or shall I tell you a fun fact about animals instead?`,
      ][Math.floor(Math.random() * 2)]
    );
  if (kw)
    return (
      pre +
      [
        `Tell me more about ${kw}! What do you like about it?`,
        `${kw[0].toUpperCase() + kw.slice(1)}! That sounds interesting. What else do you know about it?`,
      ][Math.floor(Math.random() * 2)]
    );
  return pre + "I'm listening. Can you tell me a little more? You can also tap Quiz me or Story adventure.";
}
