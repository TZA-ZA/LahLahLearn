import { esc, pick, shuffle } from '../core/dom.js';
import { nmFam } from '../grow/story-names.js';
import { LSN2 } from './ask.js';

/* ===================== Curriculum: Seed (words) -> Sprout (sentences) -> Bloom (our world, the UN Global Goals) =====================
   Children move up by what they can do, not by age or time: units open one by one, and the level exam can be taken at any time.
   Passing it (8 of 10) moves the child up a level. Progress is kept in G.cur = {lv:0|1|2, done:{unitId:true}, best:{lvId:score}, grad:bool}. */
const CQ = (prompt, vis, ans, wrong, spoken, skill, kind) => {
  const all = shuffle([ans, ...wrong]);
  return {
    skill: skill || 'read',
    prompt,
    spoken: spoken || prompt,
    vis,
    ans: 'o' + all.indexOf(ans),
    opts: all.map((t, i) => ({
      id: 'o' + i,
      label: t,
      html: kind === 'emoji' ? `<span class="cq-em">${t}</span>` : t.length > 9 ? `<span class="cq-s">${esc(t)}</span>` : esc(t),
    })),
  };
};

const cqPic = (e, w) => `<span class="bigpic" aria-label="${esc(w || '')}">${e}</span>`;

const cqTxt = t => `<p class="cq-read">${esc(t)}</p>`;

const CW = [
  ['cat', '🐱'],
  ['dog', '🐶'],
  ['sun', '☀️'],
  ['bus', '🚌'],
  ['fish', '🐟'],
  ['bee', '🐝'],
  ['egg', '🥚'],
  ['pig', '🐷'],
  ['car', '🚗'],
  ['ball', '⚽'],
  ['bed', '🛏️'],
  ['box', '📦'],
  ['fox', '🦊'],
  ['hen', '🐔'],
  ['ant', '🐜'],
  ['owl', '🦉'],
  ['apple', '🍎'],
  ['tree', '🌳'],
  ['star', '⭐'],
  ['moon', '🌙'],
  ['duck', '🦆'],
  ['cake', '🎂'],
  ['book', '📖'],
  ['hat', '🎩'],
  ['milk', '🥛'],
  ['frog', '🐸'],
];

export const CABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/* Seed class exam: harder, exam-style questions with four choices, mixing letters, sounds, words, numbers, shapes and feelings */
const uniq4 = (ans, pool) => {
  const o = [];
  for (const x of shuffle(pool)) if (x !== ans && !o.includes(x) && o.length < 2) o.push(x);
  return o;
};

export const SEED_EXAM = [
  () => {
    const i = 1 + Math.floor(Math.random() * 23),
      A = CABC[i - 1],
      C = CABC[i + 1],
      B = CABC[i];
    return CQ(
      `Which letter goes in the gap? ${A} _ ${C}`,
      `<span class="bigword">${A} _ ${C}</span>`,
      B,
      uniq4(B, CABC),
      `Which letter goes in the gap between ${A} and ${C}?`,
    );
  },
  () => {
    const i = Math.floor(Math.random() * 24),
      L = CABC[i + 1];
    return CQ(
      `Which letter comes BEFORE ${CABC[i + 2] || 'Z'}?`,
      '',
      L,
      uniq4(L, CABC.slice(Math.max(0, i - 2), i + 5)),
      `Which letter comes before ${CABC[i + 2] || 'Z'}?`,
    );
  },
  () => {
    const [w, e] = pick(CW),
      end = w[w.length - 1],
      o = uniq4(
        e,
        CW.filter(x => x[0][x[0].length - 1] !== end).map(x => x[1]),
      );
    return CQ(`Which one ENDS with the sound "${end}"?`, '', e, o, `Which picture ends with the sound ${end}?`, 'read', 'emoji');
  },
  () => {
    const [w] = pick(CW.filter(x => x[0].length === 3)),
      bad = [w[1] + w[0] + w[2], w[0] + w[2] + w[1], w[2] + w[1] + w[0]].filter(x => x !== w);
    return CQ(
      'Which word is spelled correctly?',
      cqPic(pick(CW.filter(x => x[0] === w))[1], ''),
      w,
      shuffle([...new Set(bad)]).slice(0, 2),
      'Which word is spelled correctly?',
    );
  },
  () => {
    const a = 1 + Math.floor(Math.random() * 5),
      b = 1 + Math.floor(Math.random() * 4),
      n = a + b;
    return CQ(
      `${a} + ${b} = ?`,
      `<span class="cq-row">${'🍎'.repeat(a)} + ${'🍎'.repeat(b)}</span>`,
      String(n),
      uniq4(String(n), [n - 2, n - 1, n + 1, n + 2].filter(x => x > 0).map(String)),
      `What is ${a} plus ${b}?`,
      'num',
    );
  },
  () => {
    const a = 4 + Math.floor(Math.random() * 6),
      b = 1 + Math.floor(Math.random() * 3),
      n = a - b;
    return CQ(
      `${a} take away ${b} is…`,
      `<span class="cq-row">${'🎈'.repeat(a)}</span>`,
      String(n),
      uniq4(String(n), [n - 1, n + 1, n + 2, a].map(String)),
      `What is ${a} take away ${b}?`,
      'num',
    );
  },
  () => {
    const n = 2 + Math.floor(Math.random() * 8);
    return CQ(
      `Which number comes just AFTER ${n}?`,
      '',
      String(n + 1),
      uniq4(String(n + 1), [n - 1, n, n + 2, n + 3].map(String)),
      `Which number comes just after ${n}?`,
      'num',
    );
  },
  () => {
    const xs = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3),
      big = Math.max(...xs);
    return CQ(
      'Which number is the BIGGEST?',
      '',
      String(big),
      xs.filter(x => x !== big).map(String),
      'Which number is the biggest?',
      'num',
    );
  },
  () => {
    const S = [
        ['triangle', 3],
        ['square', 4],
        ['circle', 0],
        ['rectangle', 4],
      ],
      [n, k] = pick(S.filter(x => x[1])),
      ans = String(k);
    return CQ(
      `How many sides does a ${n} have?`,
      '',
      ans,
      uniq4(ans, ['0', '2', '3', '4', '5']),
      `How many sides does a ${n} have?`,
      'pat',
    );
  },
  () => {
    const G = [
        ['🍎', '🍌', '🍇', '🚗'],
        ['🐶', '🐱', '🐰', '🌳'],
        ['🔴', '🔵', '🟢', '⭐'],
        ['🚗', '🚌', '🚲', '🍰'],
      ].map(x => x.slice()),
      g = pick(G),
      two = shuffle(g.slice(0, 3)).slice(0, 2);
    return CQ(
      'Which one does NOT belong?',
      `<span class="cq-row">${shuffle([...two, g[3]]).join(' ')}</span>`,
      g[3],
      two,
      'Which one does not belong with the others?',
      'pat',
      'emoji',
    );
  },
  () => {
    const P = [
        ['🔴🔵🔴🔵🔴', '🔵'],
        ['⭐⭐🌙⭐⭐', '🌙'],
        ['🐱🐶🐱🐶🐱', '🐶'],
        ['1 2 3 1 2', '3'],
      ],
      [q, a] = pick(P);
    return CQ(
      'What comes next in the pattern?',
      `<span class="cq-row">${q} ?</span>`,
      a,
      uniq4(a, /\d/.test(a) ? ['1', '2', '3', '4'] : ['🔴', '🔵', '⭐', '🌙', '🐱', '🐶']),
      'What comes next in the pattern?',
      'pat',
      /\d/.test(a) ? '' : 'emoji',
    );
  },
  () => {
    const F = [
        ['Your toy breaks.', 'sad'],
        ['You get a present.', 'happy'],
        ['Someone takes your snack.', 'angry'],
        ['You hear a big bang in the dark.', 'scared'],
        ['It is time for bed.', 'tired'],
      ],
      [q, a] = pick(F);
    return CQ(
      `${q} How might you feel?`,
      '',
      a,
      uniq4(
        a,
        F.map(x => x[1]),
      ),
      `${q} How might you feel?`,
      'feel',
    );
  },
];

export const CBANK = {
  /* ---------- Seed: words ---------- */
  abc: () => {
    const r = Math.random();
    if (r < 0.4) {
      const L = pick(CABC);
      return CQ(`Find the letter ${L}`, '', L, shuffle(CABC.filter(x => x !== L)).slice(0, 2), `Find the letter ${L}.`);
    }
    if (r < 0.75) {
      const i = Math.floor(Math.random() * 24),
        L = CABC[i],
        N = CABC[i + 1];
      return CQ(
        `What comes after ${L}?`,
        `<span class="bigword">${L} → ?</span>`,
        N,
        shuffle(CABC.filter(x => x !== N && x !== L)).slice(0, 2),
        `What letter comes after ${L}?`,
      );
    }
    const L = pick(CABC);
    return CQ(
      'Which one is a letter?',
      '',
      L,
      [String(1 + Math.floor(Math.random() * 9)), pick(['★', '●', '▲', '♥'])],
      'Which one is a letter?',
    );
  },
  sounds: () => {
    const [w, e] = pick(CW),
      others = shuffle(CW.filter(x => x[0][0] !== w[0])).slice(0, 2);
    return CQ(
      `Which one starts with ${w[0].toUpperCase()}?`,
      `<span class="bigword">${w[0].toUpperCase()} ${w[0]}</span>`,
      e,
      others.map(x => x[1]),
      `${w[0].toUpperCase()} says ${LSN2[w[0]] || w[0]}. Which picture starts with ${w[0].toUpperCase()}, ${LSN2[w[0]] || w[0]}?`,
      'read',
      'emoji',
    );
  },
  words: () => {
    const [w, e] = pick(CW),
      others = shuffle(CW.filter(x => x[0] !== w))
        .slice(0, 2)
        .map(x => x[0]);
    return Math.random() < 0.6
      ? CQ('Which word is this?', cqPic(e, w), w, others, 'Which word matches the picture?')
      : CQ(`Find the word "${w}"`, '', w, others, `Find the word ${w}.`);
  },
  count: () => {
    const n = 1 + Math.floor(Math.random() * 10),
      e = pick(['🍎', '⭐', '🐟', '🎈', '🌸', '🚗']),
      w = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(x => x !== n)).slice(0, 2);
    return CQ(
      'How many can you count?',
      `<span class="cq-row" aria-label="${n}">${e.repeat(n)}</span>`,
      String(n),
      w.map(String),
      'How many can you count?',
      'num',
    );
  },
  colshape: () => {
    const C = [
        ['red', '🔴'],
        ['yellow', '🟡'],
        ['blue', '🔵'],
        ['green', '🟢'],
        ['orange', '🟠'],
        ['purple', '🟣'],
      ],
      S = [
        ['circle', '⚪'],
        ['square', '⬜'],
        ['triangle', '🔺'],
        ['star', '⭐'],
        ['heart', '❤️'],
      ];
    if (Math.random() < 0.5) {
      const [c, e] = pick(C);
      return CQ(
        `Which one is ${c}?`,
        '',
        e,
        shuffle(C.filter(x => x[0] !== c))
          .slice(0, 2)
          .map(x => x[1]),
        `Which one is ${c}?`,
        'pat',
        'emoji',
      );
    }
    const [s, e] = pick(S);
    return CQ(
      `Find the ${s}`,
      '',
      e,
      shuffle(S.filter(x => x[0] !== s))
        .slice(0, 2)
        .map(x => x[1]),
      `Find the ${s}.`,
      'pat',
      'emoji',
    );
  },
  feelw: () => {
    const F = [
        ['happy', '😀'],
        ['sad', '😢'],
        ['angry', '😠'],
        ['scared', '😨'],
        ['tired', '😴'],
        ['surprised', '😮'],
      ],
      [f, e] = pick(F);
    return CQ(
      'How does this face feel?',
      cqPic(e, f),
      f,
      shuffle(F.filter(x => x[0] !== f))
        .slice(0, 2)
        .map(x => x[0]),
      'How does this face feel?',
      'feel',
    );
  },
  /* ---------- practical life: daily routines and staying safe (Seed), money, time and measuring (Sprout) ---------- */
  daily: () => {
    const B = [
        ['You just used the toilet. What do you do next?', 'Wash my hands with soap', ['Go and eat', 'Touch my face'], '🧼'],
        ['It is bedtime. What do you do first?', 'Brush my teeth', ['Eat sweets', 'Watch TV'], '🪥'],
        ['It is raining outside. What do you wear?', 'A raincoat', ['Swimsuit', 'Sunglasses'], '🌧️'],
        ['You wake up in the morning. What comes first?', 'Get up and wash my face', ['Go to bed', 'Eat dinner'], '🌅'],
        ['Where do shoes go?', 'On my feet', ['On my head', 'On my hands'], '👟'],
        ['Your hands are dirty before lunch. What do you do?', 'Wash my hands', ['Eat anyway', 'Wipe on my shirt'], '🍽️'],
        ['You finished playing with toys. What do you do?', 'Put them away', ['Leave them on the floor', 'Throw them'], '🧸'],
        ['You sneeze. What do you use?', 'A tissue or my elbow', ['My hands', 'Nothing'], '🤧'],
        ['It is hot and sunny. What helps?', 'A hat and water', ['A big coat', 'A scarf'], '☀️'],
      ],
      [q, a, w, e] = pick(B);
    return CQ(q, cqPic(e, ''), a, w, q, 'life');
  },
  safe: () => {
    const B = [
        ['How do you cross the road?', "Hold a grown-up's hand and look both ways", ['Run across fast', 'Cross alone'], '🚸'],
        ['The stove is hot. What do you do?', 'Stay away from it', ['Touch it', 'Climb on it'], '🔥'],
        ['Someone you do not know offers you a ride. What do you say?', 'No, and tell a grown-up', ['Yes, please', 'Get in the car'], '🚗'],
        ['You are lost in a shop. Who can help?', 'A shop worker or a police officer', ['Nobody', 'Go outside alone'], '👮'],
        ['In an emergency in Malaysia, which number do you call?', '999', ['123', '555'], '📞'],
        ['You find medicine on the table. What do you do?', 'Leave it and tell a grown-up', ['Eat it', 'Play with it'], '💊'],
        ['You are in the car. What do you wear?', 'A seat belt', ['Nothing', 'A hat'], '🚙'],
        ['Near the pool, what do you do?', 'Walk and stay with a grown-up', ['Run', 'Jump in alone'], '🏊'],
        ['What do you wear when you ride a bike?', 'A helmet', ['Slippers only', 'A crown'], '🚲'],
      ],
      [q, a, w, e] = pick(B);
    return CQ(q, cqPic(e, ''), a, w, q, 'life');
  },
  money: () => {
    const r = Math.random();
    if (r < 0.4) {
      const C = [10, 20, 50],
        a = pick(C),
        b = pick(C),
        t = a + b;
      return CQ(
        `You have a ${a} sen coin and a ${b} sen coin. How much is that?`,
        cqPic('🪙', ''),
        t + ' sen',
        shuffle([t + 10, Math.max(10, t - 10), t + 20])
          .slice(0, 2)
          .map(x => x + ' sen'),
        `${a} sen and ${b} sen. How much altogether?`,
        'num',
      );
    }
    if (r < 0.7) {
      const it = pick([
          ['an apple', '🍎', 2],
          ['a drink', '🧃', 3],
          ['a book', '📖', 8],
          ['a ball', '⚽', 5],
        ]),
        it2 = pick(
          [
            ['a sweet', '🍬', 1],
            ['a pencil', '✏️', 2],
            ['a kite', '🪁', 9],
            ['a toy car', '🚗', 6],
          ].filter(x => x[2] !== it[2]),
        );
      const big = it[2] > it2[2] ? it : it2;
      return CQ(
        `${it[0]} costs RM${it[2]}. ${it2[0]} costs RM${it2[2]}. Which costs more?`,
        cqPic(it[1] + it2[1], ''),
        big[0],
        [big === it ? it2[0] : it[0]],
        `Which costs more?`,
        'num',
      );
    }
    const have = pick([5, 10]),
      cost = 1 + Math.floor(Math.random() * (have - 1));
    return CQ(
      `You have RM${have}. You buy a snack for RM${cost}. How much is left?`,
      cqPic('🛒', ''),
      'RM' + (have - cost),
      shuffle([have - cost + 1, have - cost + 2, cost].filter(x => x !== have - cost))
        .slice(0, 2)
        .map(x => 'RM' + x),
      `You have ${have} ringgit. You spend ${cost}. How much is left?`,
      'num',
    );
  },
  time: () => {
    const r = Math.random();
    if (r < 0.45) {
      const h = 1 + Math.floor(Math.random() * 12),
        half = Math.random() < 0.4,
        lab = half ? `half past ${h}` : `${h} o'clock`;
      const o = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(x => x !== h);
      const w = shuffle(o)
        .slice(0, 2)
        .map(x => (half ? `half past ${x}` : `${x} o'clock`));
      return CQ(
        'What time does the clock show?',
        `<span class="bigpic cq-clock" aria-label="${lab}"><svg viewBox="0 0 100 100" width="150" height="150" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#fff" stroke="#3b2c22" stroke-width="4"/>${[
          ...Array(12),
        ]
          .map((_, i) => {
            const a = ((i + 1) / 12) * Math.PI * 2;
            return `<text x="${50 + Math.sin(a) * 36}" y="${54 - Math.cos(a) * 36}" text-anchor="middle" font-size="10" font-weight="700" fill="#3b2c22">${i + 1}</text>`;
          })
          .join(
            '',
          )}<line x1="50" y1="50" x2="${50 + Math.sin((((h % 12) + (half ? 0.5 : 0)) / 12) * Math.PI * 2) * 22}" y2="${50 - Math.cos((((h % 12) + (half ? 0.5 : 0)) / 12) * Math.PI * 2) * 22}" stroke="#3b2c22" stroke-width="5" stroke-linecap="round"/><line x1="50" y1="50" x2="50" y2="${half ? 84 : 16}" stroke="#e5484d" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="50" r="3.5" fill="#3b2c22"/></svg></span>`,
        lab,
        w,
        'What time does the clock show?',
        'num',
      );
    }
    if (r < 0.75) {
      const D = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        i = Math.floor(Math.random() * 7),
        a = D[(i + 1) % 7];
      return CQ(
        `Today is ${D[i]}. What day is tomorrow?`,
        cqPic('📅', ''),
        a,
        shuffle(D.filter(x => x !== a && x !== D[i])).slice(0, 2),
        `Today is ${D[i]}. What day is tomorrow?`,
        'num',
      );
    }
    const B = [
        ['When do we eat breakfast?', 'In the morning', ['At night', 'At midnight'], '🥣'],
        ['When do we see the moon and stars?', 'At night', ['At lunchtime', 'In the morning'], '🌙'],
        ['Which is longer?', 'One hour', ['One minute', 'One second'], '⏰'],
      ],
      [q, a, w, e] = pick(B);
    return CQ(q, cqPic(e, ''), a, w, q, 'num');
  },
  measure: () => {
    const B = [
        ['Which is heavier?', '🐘', ['An elephant', 'A mouse'], 'An elephant'],
        ['Which is longer?', '🦒', ["A giraffe's neck", 'A pencil'], "A giraffe's neck"],
        ['Which holds more water?', '🛁', ['A bathtub', 'A cup'], 'A bathtub'],
        ['Which is lighter?', '🪶', ['A feather', 'A brick'], 'A feather'],
        ['Which is taller?', '🏢', ['A building', 'A chair'], 'A building'],
        ['Which is shorter?', '🐜', ['An ant', 'A horse'], 'An ant'],
        ['Which is hotter?', '☕', ['A hot drink', 'Ice cream'], 'A hot drink'],
      ],
      [q, e, o, a] = pick(B);
    return CQ(
      q,
      cqPic(e, ''),
      a,
      o.filter(x => x !== a),
      q,
      'num',
    );
  },
  /* ---------- Sprout: sentences ---------- */
  sight: () => {
    const B = [
        ['I ___ a dog.', 'have', ['the', 'up']],
        ['The sun ___ hot.', 'is', ['go', 'an']],
        ['We ___ to school.', 'go', ['is', 'big']],
        ['She can ___ fast.', 'run', ['red', 'a']],
        ['This is ___ ball.', 'my', ['run', 'at']],
        ['Look ___ the bird.', 'at', ['he', 'was']],
        ['I can ___ you.', 'see', ['the', 'is']],
        ['The fish is ___ the water.', 'in', ['up', 'sad']],
        ['He ___ a red hat.', 'has', ['go', 'on']],
      ],
      [s, a, w] = pick(B);
    return CQ('Which word fits?', cqTxt(s.replace('___', '____')), a, w, s.replace('___', 'blank') + ' Which word fits?');
  },
  readpic: () => {
    const B = [
        ['The fish swims in the water.', '🐟', ['🐦', '🚗']],
        ['The bird can fly.', '🐦', ['🐟', '🐢']],
        ['We read a book at night.', '📖', ['⚽', '🍎']],
        ['The cake has candles on top.', '🎂', ['🥛', '🌳']],
        ['The car goes very fast.', '🚗', ['🐢', '🛏️']],
        ['The baby is fast asleep.', '😴', ['😀', '🏃']],
        ['It is raining today.', '🌧️', ['☀️', '⭐']],
        ['The cat drinks some milk.', '🐱', ['🐶', '🐸']],
      ],
      [s, a, w] = pick(B);
    return CQ('Read it. Which picture shows it?', cqTxt(s), a, w, s + ' Which picture shows it?', 'read', 'emoji');
  },
  order: () => {
    const B = [
        'I like red apples.',
        'The dog runs to the park.',
        'We play with a ball.',
        'My cat is very soft.',
        'Dad cooks rice for us.',
        'The bird sings in the tree.',
      ],
      s = nmFam(pick(B)),
      w = s.replace('.', '').split(' ');
    const m1 = shuffle(w.slice()).join(' ') + '.',
      m2 = w.slice().reverse().join(' ') + '.';
    const lc = t => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
    const rot = k => lc(w.slice(k).concat(w.slice(0, k)).join(' ') + '.'),
      cand = [lc(m1), lc(m2), rot(1), rot(2), rot(w.length - 1)].filter((x, i, A) => x !== s && A.indexOf(x) === i);
    return CQ('Which sentence is in the right order?', '', s, cand.slice(0, 2), 'Which sentence is in the right order?');
  },
  capital: () => {
    const B = [
        ['My name is Ali.', 'my name is Ali', 'My name is ali.'],
        ['The sun is bright.', 'the sun is bright.', 'The sun is bright'],
        ['I have two cats.', 'i have two cats.', 'I have two cats'],
        ['We live in Malaysia.', 'we live in malaysia', 'We live in malaysia.'],
        ['Sara likes to draw.', 'sara likes to draw.', 'Sara likes to draw'],
      ],
      [a, ...w] = pick(B);
    return CQ(
      'Which sentence is written the right way?',
      '',
      a,
      w,
      'Which sentence starts with a capital letter and ends with a full stop?',
    );
  },
  story: () => {
    const a = 1 + Math.floor(Math.random() * 9),
      b = 1 + Math.floor(Math.random() * 9),
      add = Math.random() < 0.6 || b > a;
    const n = pick(['Sam', 'Mia', 'Adam', 'Lin', 'Aisha']),
      o = pick([
        ['balloons', '🎈'],
        ['apples', '🍎'],
        ['stars', '⭐'],
        ['books', '📖'],
      ]);
    const ans = add ? a + b : a - b,
      s = add
        ? `${n} has ${a} ${o[0]}. ${n} gets ${b} more. How many now?`
        : `${n} has ${a} ${o[0]}. ${n} gives away ${b}. How many are left?`;
    return CQ(
      'Read the number story',
      cqTxt(s),
      String(ans),
      shuffle([ans + 1, ans + 2, Math.max(0, ans - 1), ans + 3].filter(x => x !== ans && x >= 0))
        .slice(0, 2)
        .map(String),
      s,
      'num',
    );
  },
  feels: () => {
    const B = [
        ['Mia drops her ice cream on the floor. How does Mia feel?', 'sad', ['happy', 'sleepy']],
        ['Ben gets a present on his birthday. How does Ben feel?', 'happy', ['sad', 'angry']],
        ['A big dog barks loudly at Lin. How does Lin feel?', 'scared', ['happy', 'bored']],
        ['Adam stayed up very late. How does Adam feel today?', 'tired', ['excited', 'angry']],
        ["Someone takes Sara's toy without asking. How does Sara feel?", 'angry', ['happy', 'sleepy']],
        ['Aisha finishes her puzzle all by herself. How does Aisha feel?', 'proud', ['sad', 'scared']],
      ],
      [s, a, w] = pick(B);
    return CQ('Read and think', cqTxt(s), a, w, s, 'feel');
  },
  ask: () => {
    const B = [
        ['Where is my hat?', ['My hat is red.', 'I like hats.']],
        ['Can I play too?', ['I can play.', 'We play outside.']],
        ['What is your name?', ['My name is Lin.', 'Names are fun.']],
        ['Do you like cats?', ['I like cats.', 'Cats are soft.']],
        ['How old are you?', ['I am six.', 'You are tall.']],
      ],
      [a, w] = pick(B);
    return CQ('Which one is a question?', '', a, w, 'Which one is a question? Look for the question mark.');
  },

  /* ---------- more Seed: calculations, vocabulary, word meanings ---------- */
  addten: () => {
    const a = 1 + Math.floor(Math.random() * 6),
      b = 1 + Math.floor(Math.random() * Math.min(4, 10 - a)),
      e = pick(['🍎', '⭐', '🐟', '🎈', '🍪']),
      ans = a + b;
    return CQ(
      `${a} + ${b} = ?`,
      `<span class="cq-row" aria-label="${a} plus ${b}">${e.repeat(a)} <b>+</b> ${e.repeat(b)}</span>`,
      String(ans),
      shuffle([ans + 1, ans - 1, ans + 2].filter(x => x > 0 && x !== ans))
        .slice(0, 2)
        .map(String),
      `${a} plus ${b}. How many altogether?`,
      'num',
    );
  },
  taketen: () => {
    const a = 3 + Math.floor(Math.random() * 7),
      b = 1 + Math.floor(Math.random() * (a - 1)),
      ans = a - b,
      e = pick(['🍎', '🐥', '🎈', '🍩']);
    return CQ(
      `${a} − ${b} = ?`,
      `<span class="cq-row" aria-label="${a} take away ${b}">${e.repeat(ans)}<span style="opacity:.3;text-decoration:line-through">${e.repeat(b)}</span></span>`,
      String(ans),
      shuffle([ans + 1, ans + 2, Math.max(0, ans - 1)].filter(x => x !== ans))
        .slice(0, 2)
        .map(String),
      `${a} take away ${b}. How many are left?`,
      'num',
    );
  },
  vocab: () => {
    const V = [
        ['umbrella', '☂️'],
        ['doctor', '🧑‍⚕️'],
        ['teacher', '🧑‍🏫'],
        ['bridge', '🌉'],
        ['rocket', '🚀'],
        ['island', '🏝️'],
        ['clock', '🕰️'],
        ['ladder', '🪜'],
        ['kite', '🪁'],
        ['glasses', '👓'],
        ['volcano', '🌋'],
        ['rainbow', '🌈'],
        ['toothbrush', '🪥'],
        ['backpack', '🎒'],
        ['scissors', '✂️'],
        ['tractor', '🚜'],
        ['ambulance', '🚑'],
        ['carrot', '🥕'],
        ['mushroom', '🍄'],
      ],
      [w, e] = pick(V),
      o = shuffle(V.filter(x => x[0] !== w))
        .slice(0, 2)
        .map(x => x[0]);
    return CQ('What is this called?', cqPic(e, w), w, o, 'What is this called?');
  },
  meaning: () => {
    const B = [
        ['What does "huge" mean?', 'very big', ['very small', 'very wet']],
        ['What does "tiny" mean?', 'very small', ['very loud', 'very fast']],
        ['What does "giggle" mean?', 'a little laugh', ['a loud cry', 'a big jump']],
        ['What does "freezing" mean?', 'very cold', ['very hot', 'very sweet']],
        ['What does "quick" mean?', 'fast', ['slow', 'sleepy']],
        ['What is the opposite of "hot"?', 'cold', ['warm', 'big']],
        ['What is the opposite of "up"?', 'down', ['top', 'high']],
        ['What is the opposite of "happy"?', 'sad', ['glad', 'funny']],
        ['What is the opposite of "open"?', 'closed', ['wide', 'new']],
      ],
      [q, a, w] = pick(B);
    return CQ(q, '', a, w, q);
  },
  /* ---------- more Sprout: sums to 20, groups, sentence parts, word meanings, past tense ---------- */
  sum20: () => {
    const r = Math.random();
    if (r < 0.35) {
      const a = 5 + Math.floor(Math.random() * 10),
        b = 1 + Math.floor(Math.random() * (20 - a)),
        ans = a + b;
      return CQ(
        `${a} + ${b} = ?`,
        `<span class="bigword">${a} + ${b} = ?</span>`,
        String(ans),
        shuffle([ans + 1, ans - 1, ans + 10, ans - 2].filter(x => x > 0 && x !== ans))
          .slice(0, 2)
          .map(String),
        `${a} plus ${b}?`,
        'num',
      );
    }
    if (r < 0.7) {
      const a = 8 + Math.floor(Math.random() * 12),
        b = 1 + Math.floor(Math.random() * (a - 2)),
        ans = a - b;
      return CQ(
        `${a} − ${b} = ?`,
        `<span class="bigword">${a} − ${b} = ?</span>`,
        String(ans),
        shuffle([ans + 1, ans - 1, ans + 2, ans + 10].filter(x => x >= 0 && x !== ans))
          .slice(0, 2)
          .map(String),
        `${a} take away ${b}?`,
        'num',
      );
    }
    const a = 2 + Math.floor(Math.random() * 9),
      ans = 1 + Math.floor(Math.random() * 9),
      t = a + ans;
    return CQ(
      `${a} + ? = ${t}`,
      `<span class="bigword">${a} + <u>?</u> = ${t}</span>`,
      String(ans),
      shuffle([ans + 1, ans - 1, ans + 2].filter(x => x > 0 && x !== ans))
        .slice(0, 2)
        .map(String),
      `${a} plus what makes ${t}?`,
      'num',
    );
  },
  groups: () => {
    const g = 2 + Math.floor(Math.random() * 3),
      n = 2 + Math.floor(Math.random() * 4),
      e = pick(['🍓', '🐞', '⚽', '🌼']),
      ans = g * n;
    return CQ(
      `${g} groups of ${n}. How many?`,
      `<span class="cq-row" aria-label="${g} groups of ${n}">${Array.from({ length: g }, () => `<span class="cq-grp">${e.repeat(n)}</span>`).join(' ')}</span>`,
      String(ans),
      shuffle([...new Set([ans + 1, ans - 1, g + n, ans + n])].filter(x => x > 0 && x !== ans))
        .slice(0, 2)
        .map(String),
      `${g} groups of ${n}. How many altogether?`,
      'num',
    );
  },
  parts: () => {
    const r = Math.random();
    if (r < 0.4) {
      const B = [
          ['The cat sleeps.', 'sleeps', ['The', 'cat']],
          ['Ali kicks the ball.', 'kicks', ['Ali', 'ball']],
          ['Birds sing in the morning.', 'sing', ['Birds', 'morning']],
          ['We eat rice.', 'eat', ['We', 'rice']],
          ['The baby cries.', 'cries', ['The', 'baby']],
        ],
        [t, a, w] = pick(B);
      return CQ('Which word is the action (verb)?', cqTxt(t), a, w, t + ' Which word is the doing word?');
    }
    if (r < 0.75) {
      const B = [
          ['The dog runs fast.', 'The dog', ['runs', 'fast']],
          ['My sister reads a book.', 'My sister', ['reads', 'a book']],
          ['The red bus stops here.', 'The red bus', ['stops', 'here']],
          ['Grandpa waters the plants.', 'Grandpa', ['waters', 'the plants']],
        ],
        [t, a, w] = pick(B);
      return CQ('Who or what is the sentence about?', cqTxt(t), a, w, t + ' Who is this sentence about?');
    }
    const B = [
        ['Which word is a naming word (noun)?', 'apple', ['run', 'happy']],
        ['Which word is a describing word (adjective)?', 'fluffy', ['jump', 'table']],
        ['Which word joins two ideas?', 'and', ['cat', 'blue']],
      ],
      [q, a, w] = pick(B);
    return CQ(q, '', a, w, q);
  },
  wordmean: () => {
    const B = [
        ['Which word means the same as "big"?', 'large', ['small', 'short']],
        ['Which word means the same as "happy"?', 'glad', ['cross', 'tired']],
        ['Which word means the same as "begin"?', 'start', ['finish', 'stop']],
        ['Which word means the same as "shout"?', 'yell', ['whisper', 'smile']],
        ['"The puppy was exhausted after the long walk." What does exhausted mean?', 'very tired', ['very hungry', 'very excited']],
        ['"Mia was furious when her tower fell." What does furious mean?', 'very angry', ['very happy', 'very sleepy']],
        ['"The soup was scorching." What does scorching mean?', 'very hot', ['very cold', 'very salty']],
      ],
      [q, a, w] = pick(B);
    return CQ('Word meanings', cqTxt(q), a, w, q);
  },
  tense: () => {
    const B = [
        ['Yesterday I ___ football.', 'played', ['play', 'playing']],
        ['Last night we ___ a film.', 'watched', ['watch', 'watches']],
        ['Yesterday she ___ to school.', 'walked', ['walk', 'walking']],
        ['Last week Ben ___ a cake.', 'made', ['make', 'makes']],
        ['Yesterday they ___ to the park.', 'went', ['go', 'goes']],
        ['This morning I ___ my breakfast.', 'ate', ['eat', 'eats']],
      ],
      [t, a, w] = pick(B);
    return CQ(
      'Which word fits? (it already happened)',
      cqTxt(t.replace('___', '____')),
      a,
      w,
      t.replace('___', 'blank') + ' Which word fits?',
    );
  },
  /* ---------- more Bloom: essays, real life, logic ---------- */
  essay: () => {
    const r = Math.random();
    if (r < 0.3) {
      const B = [
          ['My best day', 'My best day was the day we went to the beach.', ['The beach.', 'I like sand and the sea is blue and big.']],
          ['My pet', 'I have a pet cat called Tiger.', ['Cats.', 'Tiger.']],
          ['My school', 'My school is a big, happy place where I learn every day.', ['School.', 'I go.']],
        ],
        [t, a, w] = pick(B);
      return CQ(`Best first sentence for "${t}"?`, '', a, w, `Which is the best first sentence for an essay called ${t}?`);
    }
    if (r < 0.6) {
      const B = [
          ['First, I brushed my teeth. ___, I ate breakfast.', 'Next', ['Finally', 'Once upon']],
          ['We packed our bags. ___ we drove to the beach.', 'Then', ['First', 'Because']],
          ['___, we said goodbye and went home.', 'Finally', ['First', 'Next']],
          ['I wore a coat ___ it was cold.', 'because', ['but', 'first']],
        ],
        [t, a, w] = pick(B);
      return CQ('Which joining word fits?', cqTxt(t.replace('___', '____')), a, w, t.replace('___', 'blank') + ' Which word fits best?');
    }
    if (r < 0.8) {
      const B = [
          ['Which part comes in the middle of a story?', 'The problem and what happens', ['The title', 'The end']],
          ['What should the last part of an essay do?', 'Sum up and finish the idea', ['Start a new topic', 'Repeat the title only']],
          ['Which sentence gives a reason?', 'I like rain because I can splash in puddles.', ['I like rain.', 'Rain is wet.']],
        ],
        [q, a, w] = pick(B);
      return CQ(q, '', a, w, q);
    }
    const B = [
        [
          'Which sentence adds a detail to "I saw a dog"?',
          'The dog was big and brown with a wagging tail.',
          ['I saw it.', 'Dogs are animals.'],
        ],
        [
          'Which is the best ending for "My trip to the zoo"?',
          'It was a wonderful day and I want to go again.',
          ['The zoo has animals.', 'First we got on the bus.'],
        ],
      ],
      [q, a, w] = pick(B);
    return CQ(q, '', a, w, q);
  },
  life: () => {
    const r = Math.random();
    if (r < 0.3) {
      const have = pick([5, 10, 10, 20]),
        cost = 1 + Math.floor(Math.random() * (have - 1)),
        ans = have - cost,
        it = pick([
          ['a book', '📖'],
          ['a toy car', '🚗'],
          ['an ice cream', '🍦'],
          ['a pencil box', '✏️'],
        ]);
      return CQ(
        `You have RM${have}. ${it[0]} costs RM${cost}. How much change?`,
        cqPic(it[1], ''),
        'RM' + ans,
        shuffle([...new Set([ans + 1, ans + 2, Math.max(0, ans - 1), cost])].filter(x => x !== ans))
          .slice(0, 2)
          .map(x => 'RM' + x),
        `You have ${have} ringgit. It costs ${cost} ringgit. How much change do you get?`,
        'num',
      );
    }
    if (r < 0.5) {
      const h = 7 + Math.floor(Math.random() * 4),
        m = pick([30, 40, 45, 50]),
        wait = 60 - m;
      return CQ(
        `It is ${h}:${m}. The bus comes at ${h + 1}:00. How long to wait?`,
        cqPic('🚌', ''),
        wait + ' minutes',
        [wait + 10 + ' minutes', '1 hour'],
        `It is ${h} ${m}. The bus comes at ${h + 1} o'clock. How long do we wait?`,
        'num',
      );
    }
    const B = [
        [
          'A stranger says, "Come with me, I have sweets." What do you do?',
          'Say no and tell a grown-up you trust',
          ['Go with them', 'Take the sweets quietly'],
          '🛑',
        ],
        [
          'You feel lost in a big shop. What is a good choice?',
          'Stay where you are and ask a shop worker',
          ['Leave the shop alone', 'Hide under a shelf'],
          '🏬',
        ],
        [
          'Your friend falls and hurts their knee. What do you do first?',
          'Ask if they are okay and get a grown-up',
          ['Laugh', 'Walk away'],
          '🩹',
        ],
        [
          'You broke a cup by mistake. What is the honest thing to do?',
          'Tell a grown-up and say sorry',
          ['Hide the pieces', 'Blame your sister'],
          '🍵',
        ],
        [
          'The fire alarm rings at school. What do you do?',
          'Walk calmly outside with your class',
          ['Hide in the toilet', 'Run back for your bag'],
          '🚨',
        ],
        [
          'You have homework and want to play. What is a good plan?',
          'Do the homework first, then play',
          ['Never do it', 'Copy a friend'],
          '📝',
        ],
      ],
      [q, a, w, e] = pick(B);
    return CQ(q, cqPic(e, ''), a, w, q, 'know');
  },
  logic: () => {
    const r = Math.random();
    if (r < 0.25) {
      const st = 1 + Math.floor(Math.random() * 5),
        d = pick([2, 3, 5, 10]),
        seq = [0, 1, 2, 3].map(i => st + d * i),
        ans = st + d * 4;
      return CQ(
        'What comes next?',
        `<span class="bigword">${seq.join(', ')}, ?</span>`,
        String(ans),
        shuffle([ans + 1, ans - d + 1, ans + d].filter(x => x !== ans))
          .slice(0, 2)
          .map(String),
        `${seq.join(', ')}. What comes next?`,
        'pat',
      );
    }
    if (r < 0.45) {
      const B = [
          ['Which one does not belong?', '🚗', ['🍎', '🍌'], '🍇'],
          ['Which one does not belong?', '🐟', ['🐶', '🐱'], '🐰'],
          ['Which one does not belong?', '☀️', ['🔺', '⬛'], '⚪'],
          ['Which one does not belong?', '🎸', ['👕', '👖'], '🧦'],
        ],
        [q, a, w, x] = pick(B);
      return CQ(
        q,
        `<span class="cq-row">${shuffle([a, ...w, x]).join(' ')}</span>`,
        a,
        [w[0], x],
        'Which one does not belong with the others?',
        'pat',
        'emoji',
      );
    }
    if (r < 0.7) {
      const B = [
          ['Ali is taller than Ben. Ben is taller than Cai. Who is the tallest?', 'Ali', ['Ben', 'Cai']],
          ['Mia finished before Zoe. Zoe finished before Sam. Who finished last?', 'Sam', ['Mia', 'Zoe']],
          [
            'The red box is heavier than the blue box. The blue box is heavier than the green box. Which is lightest?',
            'green',
            ['red', 'blue'],
          ],
        ],
        [q, a, w] = pick(B);
      return CQ('Think it through', cqTxt(q), a, w, q, 'pat');
    }
    const B = [
        ['All birds have feathers. A robin is a bird. Does a robin have feathers?', 'Yes', ['No', 'Only in winter']],
        [
          'If it rains, the grass gets wet. It rained today. What happened to the grass?',
          'It got wet',
          ['It stayed dry', 'It turned blue'],
        ],
        ['Every Monday we have art. Today is Monday. What do we have today?', 'Art', ['Swimming', 'Nothing']],
        ['You have 3 red socks and 3 blue socks. You take out 2 red socks. How many red socks are left?', '1', ['3', '5']],
      ],
      [q, a, w] = pick(B);
    return CQ('Think it through', cqTxt(q), a, w, q, 'pat');
  },
  /* ---------- Bloom: our world (UN Global Goals) ---------- */
  water: () =>
    pickQ(
      [
        ['Which helps save water?', 'Turn off the tap while brushing', ['Leave the tap running', 'Play with the hose all day'], '🚰'],
        ['Why do people need clean water?', 'To drink and stay healthy', ['To make it dirty', 'Only for washing cars'], '💧'],
        ['Where should rubbish go?', 'In the bin', ['In the river', 'On the beach'], '🗑️'],
        [
          'Some children walk a long way to get water. How could we help?',
          'Help build wells and taps',
          ['Use more water', 'Throw rubbish in rivers'],
          '🌍',
        ],
      ],
      'know',
    ),
  food: () =>
    pickQ(
      [
        ['Which is a healthy snack?', 'An apple', ['Lots of sweets', 'A bag of chips'], '🍎'],
        ['What can we do with food we do not need?', 'Share it with others', ['Throw it away', 'Hide it'], '🤝'],
        ['What should we do before eating?', 'Wash our hands', ['Run around', 'Touch the floor'], '🧼'],
        ['Some families do not have enough food. What helps?', 'Giving to a food bank', ['Wasting food', 'Laughing at them'], '🥫'],
      ],
      'know',
    ),
  planet: () =>
    pickQ(
      [
        ['What should we do with empty bottles?', 'Recycle them', ['Throw them in the sea', 'Leave them on the road'], '♻️'],
        ['How can we save energy?', 'Switch off lights we do not use', ['Leave the TV on all night', 'Keep the fridge door open'], '💡'],
        ['Which is kind to our planet?', 'Walking or cycling', ['Burning rubbish', 'Cutting all the trees'], '🚲'],
        ['Why do we plant trees?', 'They clean the air', ['They make noise', 'They make rubbish'], '🌳'],
      ],
      'know',
    ),
  ocean: () =>
    pickQ(
      [
        ['What hurts sea animals?', 'Plastic in the sea', ['Clean water', 'Sand'], '🐢'],
        ['Where do sea turtles live?', 'In the ocean', ['In the desert', 'In the sky'], '🌊'],
        ['How can we keep beaches clean?', 'Take our rubbish home', ['Leave bottles on the sand', 'Bury plastic'], '🏖️'],
        ['What is coral?', 'A home for many sea animals', ['A kind of rock candy', 'A type of bird'], '🪸'],
      ],
      'know',
    ),
  land: () =>
    pickQ(
      [
        ['Why are bees important?', 'They help plants grow', ['They make cars', 'They clean rivers'], '🐝'],
        ['Where do orangutans live?', 'In the rainforest', ['Under the sea', 'In the snow'], '🦧'],
        ['What happens when forests are cut down?', 'Animals lose their homes', ['Animals get new houses', 'Nothing at all'], '🌲'],
        ['How can we help wild animals?', 'Protect their homes', ['Chase them', 'Take them home as toys'], '🐾'],
      ],
      'know',
    ),
  together: () =>
    pickQ(
      [
        ['Who can go to school?', 'Every child', ['Only boys', 'Only girls'], '🏫'],
        ['A new child is alone at play time. What can you do?', 'Ask them to play', ['Ignore them', 'Laugh at them'], '🤗'],
        ['What can girls and boys grow up to be?', 'Anything they work hard for', ['Only some jobs', 'Nothing'], '👩‍🚀'],
        ['Two friends want the same toy. What is fair?', 'Take turns', ['Grab it', 'Break it'], '🧸'],
      ],
      'know',
    ),
  readw: () =>
    pickQ(
      [
        [
          'Lina saw plastic on the beach. She picked it up and put it in the bin. Why?',
          'To keep the sea animals safe',
          ['Because she was bored', 'To make the beach dirty'],
          '🏖️',
        ],
        [
          'Omar turns off the tap while he brushes his teeth. What is he doing?',
          'Saving water',
          ['Wasting water', 'Washing the car'],
          '🪥',
        ],
        [
          'The class planted ten trees at school. What will the trees do?',
          'Give shade and clean air',
          ['Make the air dirty', 'Make loud noises'],
          '🌳',
        ],
        ['Mei shares her lunch with a friend who forgot his. How is Mei being?', 'Kind', ['Unkind', 'Sleepy'], '🍱'],
      ],
      'know',
    ),
};

function pickQ(B, skill) {
  const [q, a, w, e] = pick(B);
  return CQ(q, e ? cqPic(e, '') : '', a, w, q, skill);
}
