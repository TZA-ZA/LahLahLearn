import { esc, pick, ri, shuffle } from '../core/helpers.js';
import { L, T_ } from '../core/language.js';
import { MODE } from '../core/play-styles.js';
import { FAR_LESSONS } from '../far/lessons';

/* ================= learning quizzes ================= */
const COUNT_E = {
  0: [
    ['🍎', 'apples'],
    ['🌸', 'flowers'],
    ['🐥', 'chicks'],
    ['🐞', 'ladybirds'],
  ],
  1: [
    ['🍄', 'mushrooms'],
    ['🍁', 'leaves'],
    ['🦔', 'hedgehogs'],
    ['🐿️', 'squirrels'],
  ],
  2: [
    ['🐚', 'shells'],
    ['🦀', 'crabs'],
    ['⭐', 'starfish'],
    ['🏖️', 'umbrellas'],
  ],
  3: [
    ['🐠', 'fish'],
    ['🐢', 'turtles'],
    ['🐙', 'octopuses'],
  ],
  4: [
    ['🍬', 'sweets'],
    ['🧁', 'cupcakes'],
    ['🍭', 'lollipops'],
    ['🍩', 'doughnuts'],
  ],
  5: [
    ['❄️', 'snowflakes'],
    ['⛄', 'snowmen'],
    ['🐧', 'penguins'],
  ],
  6: [
    ['🦕', 'dinosaurs'],
    ['🥚', 'eggs'],
    ['🌴', 'palm trees'],
  ],
  7: [
    ['👑', 'crowns'],
    ['💎', 'jewels'],
    ['🎈', 'balloons'],
  ],
};

const SHAPES = {
  circle: '<circle cx="50" cy="50" r="40"/>',
  square: '<rect x="12" y="12" width="76" height="76" rx="6"/>',
  triangle: '<path d="M50 8 92 88H8z"/>',
  star: '<path d="M50 5l12.6 27 29.4 3.3-21.8 20 6 29.2L50 70 23.8 84.5l6-29.2L8 35.3l29.4-3.3z"/>',
  heart: '<path d="M50 90S8 63 8 35a21 21 0 0142-7 21 21 0 0142 7c0 28-42 55-42 55z"/>',
  rectangle: '<rect x="4" y="26" width="92" height="48" rx="6"/>',
  oval: '<ellipse cx="50" cy="50" rx="45" ry="28"/>',
  diamond: '<path d="M50 4 92 50 50 96 8 50z"/>',
};

const COLS = [
  ['red', '#ef4444'],
  ['blue', '#3b82f6'],
  ['yellow', '#facc15'],
  ['green', '#22c55e'],
  ['purple', '#a855f7'],
  ['orange', '#fb923c'],
  ['pink', '#f472b6'],
];

const WORDS = [
  ['🍎', 'Apple'],
  ['🐝', 'Bee'],
  ['🐱', 'Cat'],
  ['🐶', 'Dog'],
  ['🥚', 'Egg'],
  ['🐟', 'Fish'],
  ['🍇', 'Grapes'],
  ['🎩', 'Hat'],
  ['🦁', 'Lion'],
  ['🌙', 'Moon'],
  ['👃', 'Nose'],
  ['🐙', 'Octopus'],
  ['🐷', 'Pig'],
  ['🌈', 'Rainbow'],
  ['☀️', 'Sun'],
  ['🐢', 'Turtle'],
  ['🦄', 'Unicorn'],
  ['🐋', 'Whale'],
  ['🦓', 'Zebra'],
  ['🪁', 'Kite'],
  ['🦊', 'Fox'],
  ['🐸', 'Frog'],
  ['🍌', 'Banana'],
  ['🚗', 'Car'],
  ['🦆', 'Duck'],
  ['🐰', 'Rabbit'],
  ['🐭', 'Mouse'],
];

const SPELL3 = [
  ['🐱', 'CAT'],
  ['🐶', 'DOG'],
  ['☀️', 'SUN'],
  ['🚌', 'BUS'],
  ['🐷', 'PIG'],
  ['🎩', 'HAT'],
  ['🐝', 'BEE'],
  ['🦊', 'FOX'],
  ['🐮', 'COW'],
  ['🥚', 'EGG'],
  ['🐜', 'ANT'],
  ['🛏️', 'BED'],
];

const SPELL4 = [
  ['🐟', 'FISH'],
  ['🐸', 'FROG'],
  ['🎂', 'CAKE'],
  ['⭐', 'STAR'],
  ['🌙', 'MOON'],
  ['🦆', 'DUCK'],
  ['⚽', 'BALL'],
  ['🚢', 'SHIP'],
  ['🌳', 'TREE'],
  ['🐻', 'BEAR'],
  ['🦁', 'LION'],
  ['🪁', 'KITE'],
];

const SPELL_DINO = [
  ['🦕', 'DINO'],
  ['🥚', 'EGG'],
  ['🌋', 'LAVA'],
  ['🦴', 'BONE'],
  ['🌴', 'PALM'],
  ['🐾', 'PAWS'],
];

const PAT = ['🔴', '🔵', '🟡', '🟢', '🟣', '⭐', '🍎', '🐟', '🌸', '🐥'];

const OPP = [
  ['🔥', 'hot', '❄️', 'cold'],
  ['🐘', 'big', '🐭', 'small'],
  ['☀️', 'day', '🌙', 'night'],
  ['😀', 'happy', '😢', 'sad'],
  ['⬆️', 'up', '⬇️', 'down'],
  ['🐇', 'fast', '🐢', 'slow'],
  ['🦒', 'tall', '🐧', 'short'],
  ['📢', 'loud', '🤫', 'quiet'],
  ['🌊', 'wet', '🏜️', 'dry'],
  ['🔓', 'open', '🔒', 'closed'],
];

const ODD = [
  ['🍎', '🍌', '🍇', '🍓', '🍐', '🍊'],
  ['🐶', '🐱', '🐰', '🐻', '🐼', '🐸'],
  ['🚗', '🚌', '🚲', '🚀', '✈️', '🚂'],
  ['🐟', '🐙', '🦀', '🐬', '🐳', '🐠'],
  ['☀️', '🌧️', '❄️', '🌈', '⛅', '🌪️'],
  ['🍕', '🍔', '🍟', '🌭', '🧁', '🍩'],
  ['⚽', '🏀', '🎾', '🏈', '🏐', '⚾'],
];

const SHADOW_E = ['🐘', '🦒', '🐇', '🐢', '🦀', '🐟', '🦋', '🐌', '🦕', '🐧', '🦉', '🐎', '🐿️', '🦔', '🐳', '🦜'];

const WORLDQ = [
  {
    q: 'Which one helps our planet?',
    g: [
      ['♻️', 'Recycle'],
      ['🌱', 'Plant a tree'],
      ['🚲', 'Ride a bike'],
      ['💡', 'Switch off lights'],
      ['🚰', 'Turn off the tap'],
    ],
    b: [
      ['🚯', 'Drop litter'],
      ['🚿', 'Leave water running'],
      ['🪓', 'Chop all the trees'],
      ['💡', 'Leave lights on all day'],
    ],
  },
  {
    q: 'Which one is kind?',
    g: [
      ['🤝', 'Share your toys'],
      ['🤗', 'Hug a sad friend'],
      ['🙋', 'Help someone'],
      ['👋', 'Say hello'],
      ['🙏', 'Say sorry'],
    ],
    b: [
      ['😠', 'Shout at a friend'],
      ['👊', 'Push someone'],
      ['🙅', 'Leave a friend out'],
      ['😝', 'Laugh at someone'],
    ],
  },
  {
    q: 'Which one keeps you healthy?',
    g: [
      ['🧼', 'Wash your hands'],
      ['🍎', 'Eat fruit'],
      ['🥦', 'Eat vegetables'],
      ['😴', 'Sleep well'],
      ['💧', 'Drink water'],
      ['🪥', 'Brush your teeth'],
    ],
    b: [
      ['🍬', 'Only eat sweets'],
      ['📱', 'Screens all night'],
      ['🥤', 'Only fizzy drinks'],
      ['🦠', 'Skip washing hands'],
    ],
  },
  {
    q: 'Which one helps animals?',
    g: [
      ['🐦', 'Feed the birds'],
      ['🐝', 'Plant flowers for bees'],
      ['🐢', 'Keep the beach clean'],
    ],
    b: [
      ['🗑️', 'Throw rubbish in the sea'],
      ['🪺', 'Take eggs from a nest'],
      ['🔊', 'Scare the animals'],
    ],
  },
];

const FACES = [
  ['😀', 'happy'],
  ['😢', 'sad'],
  ['😠', 'angry'],
  ['😨', 'scared'],
  ['😲', 'surprised'],
  ['😴', 'sleepy'],
];

const FEEL_S = [
  ['🍦', 'Your ice cream fell on the floor.', 'sad'],
  ['🎁', 'You got a big present!', 'happy'],
  ['⛈️', 'There is loud thunder outside.', 'scared'],
  ['🧸', 'Someone grabbed your teddy.', 'angry'],
  ['🎉', 'Surprise! A party for you!', 'surprised'],
  ['🛏️', 'It is bedtime and you yawn.', 'sleepy'],
  ['🐶', 'A puppy licks your face!', 'happy'],
];

const numBtn = v => `<span class="num">${v}</span>`;

const labBtn = (e, l) => `<span class="lab"><span class="le">${e}</span><small>${esc(l)}</small></span>`;

function numOpts(n, max, k) {
  const s = new Set([n]);
  let g = 0;
  while (s.size < (k || 3) && g++ < 80) {
    const d = n + pick([-3, -2, -1, 1, 2, 3]);
    if (d >= 0 && d <= max + 3) s.add(d);
  }
  let q = 1;
  while (s.size < (k || 3)) s.add(n + q++);
  return shuffle([...s]);
}

export const QZ = {
  count(l, st) {
    const pool = COUNT_E[st.zone] || COUNT_E[0];
    if (l >= 2 && Math.random() < 0.45) {
      const m = l >= 3 ? 5 : 3,
        a = ri(1, m),
        b = ri(1, m),
        [e, nm] = pick(pool),
        n = a + b;
      return {
        p: `${a} + ${b} = ?`,
        say: `${a} plus ${b}. How many ${nm}?`,
        stage: `<div class="grp">${e.repeat(a)}</div><b class="op">+</b><div class="grp">${e.repeat(b)}</div>`,
        opts: numOpts(n, 10).map(v => ({ h: numBtn(v), ok: v === n })),
      };
    }
    const max = l === 1 ? 5 : l === 2 ? 8 : 10,
      n = ri(1, max),
      [e, nm] = pick(pool);
    return {
      p: `How many ${e}?`,
      say: `How many ${nm}? Count them!`,
      stage: `<div class="grp">${Array.from({ length: n }, () => `<span>${e}</span>`).join('')}</div>`,
      opts: numOpts(n, max).map(v => ({ h: numBtn(v), ok: v === n })),
    };
  },
  bigger(l, st) {
    if (l >= 2 && Math.random() < 0.5) {
      const m = l >= 3 ? 20 : 10,
        a = ri(1, m);
      let b = ri(1, m);
      while (b === a) b = ri(1, m);
      const big = Math.random() < 0.6,
        ans = big ? Math.max(a, b) : Math.min(a, b);
      return {
        p: big ? 'Which number is BIGGER?' : 'Which number is SMALLER?',
        say: big ? 'Which number is bigger?' : 'Which number is smaller?',
        opts: shuffle([a, b]).map(v => ({ h: numBtn(v), ok: v === ans })),
      };
    }
    const e =
        st.zone === 6 ? pick(['🦕', '🦖', '🥚', '🌋']) : pick(['🐘', '🐻', '🍎', '🌳', '🐟', '🚗', '🎈', '🐶', '⭐', '🍩', '🐢', '🍓']),
      big = Math.random() < 0.5,
      n = l >= 2 ? 3 : 2,
      sz = [4.6, 3.1, 1.8].slice(0, n);
    if (n === 2) sz[1] = 1.9;
    return {
      p: big ? 'Tap the BIG one' : 'Tap the SMALL one',
      say: big ? 'Tap the big one!' : 'Tap the small one!',
      opts: shuffle(sz).map(s => ({
        h: `<span style="font-size:${s}rem;line-height:1">${e}</span>`,
        ok: big ? s === sz[0] : s === sz[n - 1],
      })),
    };
  },
  order(l) {
    const k = l === 1 ? 4 : 5,
      max = l === 1 ? 4 : l === 2 ? 10 : 20,
      set = new Set();
    if (l === 1) {
      for (let i = 1; i <= 4; i++) set.add(i);
    } else while (set.size < k) set.add(ri(1, max));
    const sorted = [...set].sort((a, b) => a - b);
    return {
      p: 'Tap from smallest to biggest',
      say: 'Tap the numbers in order, from the smallest to the biggest!',
      seq: true,
      cols: k === 4 ? 4 : 5,
      stage: `<div class="slots">${sorted.map(() => '<i></i>').join('')}</div>`,
      opts: shuffle(sorted).map(v => ({ h: numBtn(v), o: sorted.indexOf(v), v })),
    };
  },
  shapes(l, st) {
    const pool = l === 1 ? ['circle', 'square', 'triangle', 'star', 'heart'] : Object.keys(SHAPES),
      k = pick(pool),
      n = l === 1 ? 3 : 4,
      opts = shuffle([k, ...shuffle(pool.filter(x => x !== k)).slice(0, n - 1)]),
      cols = shuffle(
        st.zone === 5
          ? [
              ['', '#7cc8ff'],
              ['', '#b8e2ff'],
              ['', '#4f9bff'],
              ['', '#9fd8ff'],
            ]
          : COLS,
      );
    return {
      p: `Find the ${k}`,
      key: k,
      say: `Can you find the ${k}?`,
      cols: n === 4 ? 2 : 3,
      opts: opts.map((s, i) => ({
        h: `<svg viewBox="0 0 100 100" width="76" height="76" aria-label="${s}"><g fill="${cols[i % cols.length][1]}">${SHAPES[s]}</g></svg>`,
        ok: s === k,
      })),
    };
  },
  colours(l) {
    const pool = l === 1 ? COLS.slice(0, 4) : COLS,
      [nm, c] = pick(pool),
      n = l === 1 ? 3 : 4,
      opts = shuffle([[nm, c], ...shuffle(pool.filter(x => x[0] !== nm)).slice(0, n - 1)]);
    const ball = col =>
      `<svg viewBox="0 0 60 92" width="58" height="88"><path d="M30 4C14 4 6 17 6 30c0 17 14 30 24 34 10-4 24-17 24-34C54 17 46 4 30 4z" fill="${col}"/><path d="M26 64l4 6 4-6z" fill="${col}"/><path d="M30 70c-4 6 4 10 0 18" stroke="#8a8f8a" stroke-width="2" fill="none"/><ellipse cx="21" cy="22" rx="5" ry="8" fill="#fff" opacity=".45"/></svg>`;
    return {
      p: L('Tap the {c} balloon', { c: `<b style="color:${c}">${T_(nm).toUpperCase()}</b>` }),
      key: nm,
      say: `Tap the ${nm} balloon!`,
      cols: n === 4 ? 2 : 3,
      opts: opts.map(o => ({ h: ball(o[1]), ok: o[0] === nm, t: o[0] })),
    };
  },
  shadow(l) {
    const n = l === 1 ? 3 : 4,
      set = shuffle(SHADOW_E).slice(0, n),
      k = set[0];
    return {
      p: L('Which shadow belongs to {x}?', { x: `<span class="bigemo">${k}</span>` }),
      say: 'Which shadow matches?',
      cols: n === 4 ? 2 : 3,
      opts: shuffle(set).map(e => ({ h: `<span class="shadow">${e}</span>`, ok: e === k })),
    };
  },
  letters(l) {
    const A = (MODE().read ? 'ACEFGHKLORSTVXYZ' : 'ABCDEFGHKLMNOPRSTW').split(''),
      k = pick(A),
      n = l === 1 || MODE().read ? 3 : 4,
      opts = shuffle([k, ...shuffle(A.filter(x => x !== k)).slice(0, n - 1)]);
    if (l === 1)
      return {
        p: `Find the letter <span class="lt">${k}</span>`,
        say: `Find the letter ${k}`,
        opts: opts.map(v => ({ h: numBtn(v), ok: v === k })),
      };
    return {
      p: L('Which little letter goes with {x}?', { x: `<span class="lt">${k}</span>` }),
      say: `Find the little ${k}`,
      cols: n === 4 ? 2 : 3,
      opts: opts.map(v => ({ h: numBtn(v.toLowerCase()), ok: v === k })),
    };
  },
  sounds(l) {
    const rd = MODE().read,
      pool = rd ? WORDS.filter(x => !'BDPQMNUW'.includes(x[1][0])) : WORDS,
      [e, w] = pick(pool),
      k = w[0],
      L = (rd ? 'ACEFGHKLORSTVZ' : 'ABCDEFGHKLMNOPRSTWZ').split('').filter(x => x !== k),
      n = l === 1 || rd ? 3 : 4,
      opts = shuffle([k, ...shuffle(L).slice(0, n - 1)]);
    return {
      p: `<span class="bigemo">${e}</span> ${w} starts with…`,
      key: w,
      say: `${w}. What letter does ${w} start with?`,
      opts: opts.map(v => ({ h: numBtn(v), ok: v === k })),
    };
  },
  spell(l, st) {
    const rd = MODE().read,
      noLook = x => !/[BDPQ]/.test(x[1]),
      base = st.zone === 6 ? SPELL_DINO : l === 1 || rd ? SPELL3 : SPELL4.concat(SPELL3),
      pool = rd ? (base.filter(noLook).length > 2 ? base.filter(noLook) : SPELL3.filter(noLook)) : base;
    const [e, w] = pick(pool),
      letters = w.split(''),
      extra = l >= 2 && !rd ? [pick('BCDFGHKLMNPRST'.split('').filter(x => !letters.includes(x)))] : [],
      pre = rd ? 1 : 0;
    /* reading help: the first letter is already there, so only the rest is spelled */
    const opts = shuffle(
        letters
          .map((c, i) => ({ c, o: i }))
          .filter(x => x.o >= pre)
          .concat(extra.map(c => ({ c, o: -1 }))),
      ),
      cs = c => (rd ? c.toLowerCase() : c);
    return {
      p: `<span class="bigemo">${e}</span> Spell <b>${cs(w)}</b>`,
      say: `Let's spell ${w}! ${letters.join(', ')}.`,
      seq: true,
      pre,
      cols: Math.min(5, opts.length),
      stage: `<div class="slots">${letters.map((c, i) => (i < pre ? `<i class="on">${cs(c)}</i>` : '<i></i>')).join('')}</div>`,
      opts: opts.map(x => ({ h: numBtn(cs(x.c)), o: x.o, v: cs(x.c), t: x.c })),
    };
  },
  opp(l) {
    const P = pick(OPP),
      flip = Math.random() < 0.5,
      [ae, aw, be, bw] = flip ? [P[2], P[3], P[0], P[1]] : P,
      others = shuffle(OPP.filter(x => x !== P))
        .slice(0, l === 1 ? 1 : 2)
        .map(x => (Math.random() < 0.5 ? [x[0], x[1]] : [x[2], x[3]]));
    return {
      p: L('What is the opposite of {x}?', { x: `<b>${T_(aw).toUpperCase()}</b> <span class="bigemo">${ae}</span>` }),
      key: aw,
      say: `What is the opposite of ${aw}?`,
      opts: shuffle([[be, bw], ...others]).map(o => ({ h: labBtn(o[0], o[1]), ok: o[1] === bw })),
    };
  },
  odd(l) {
    const [A, B] = shuffle(ODD),
      same = shuffle(A).slice(0, l === 1 ? 2 : 3),
      odd = pick(B);
    return {
      p: 'Which one is different?',
      say: 'Which one does not belong?',
      cols: same.length + 1 === 4 ? 2 : 3,
      opts: shuffle(same.concat([odd])).map(e => ({ h: `<span class="bigemo">${e}</span>`, ok: e === odd })),
    };
  },
  pattern(l) {
    const it = shuffle(PAT).slice(0, 3),
      unit =
        l === 1
          ? [it[0], it[1]]
          : pick([
              [it[0], it[1]],
              [it[0], it[0], it[1]],
              [it[0], it[1], it[2]],
            ]),
      len = unit.length === 2 ? 5 : unit.length === 3 ? (unit[0] === unit[1] ? 5 : 6) : 5,
      seq = Array.from({ length: len }, (_, i) => unit[i % unit.length]),
      ans = unit[len % unit.length];
    const pool = [...new Set([ans, ...it, pick(PAT)])],
      opts = shuffle([ans, ...shuffle(pool.filter(x => x !== ans)).slice(0, 2)]);
    return {
      p: 'What comes next?',
      say: 'What comes next in the pattern?',
      stage: `<div class="grp">${seq.map(s => `<span>${s}</span>`).join('')}<span class="what">?</span></div>`,
      opts: opts.map(v => ({ h: v, ok: v === ans })),
    };
  },
  world(l) {
    const Q = pick(WORLDQ),
      g = pick(Q.g),
      bs = shuffle(Q.b).slice(0, l === 1 ? 1 : 2),
      opts = shuffle([g].concat(bs));
    return {
      p: Q.q,
      say: Q.q + ' ' + opts.map(o => o[1]).join(', or ') + '?',
      cols: opts.length === 2 ? 2 : 3,
      opts: opts.map(o => ({ h: labBtn(o[0], o[1]), ok: o === g })),
    };
  },
  feelings(l, st) {
    if ((l === 1 && Math.random() < 0.7) || (st.zone !== 7 && Math.random() < 0.4)) {
      const n = l === 1 ? 3 : 4,
        set = shuffle(FACES).slice(0, n),
        k = set[0];
      return {
        p: L('Find the {x} face', { x: `<b>${T_(k[1]).toUpperCase()}</b>` }),
        say: `Find the ${k[1]} face!`,
        cols: n === 4 ? 2 : 3,
        opts: shuffle(set).map(f => ({ h: `<span class="bigemo">${f[0]}</span>`, ok: f === k, t: f[1] })),
      };
    }
    const S2 = pick(FEEL_S),
      k = FACES.find(f => f[1] === S2[2]),
      others = shuffle(FACES.filter(f => f !== k)).slice(0, 2);
    return {
      p: `<span class="bigemo">${S2[0]}</span> ${S2[1]} How do you feel?`,
      say: S2[1] + ' How do you feel?',
      opts: shuffle([k].concat(others)).map(f => ({ h: labBtn(f[0], f[1]), ok: f === k })),
    };
  },
  ...FAR_LESSONS,
};
