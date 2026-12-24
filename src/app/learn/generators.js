import { esc, pick, ri, shuffle } from '../core/dom.js';
import { P } from '../core/state.js';

export const OBJ = {
  animals: '\u{1F436}',
  dinosaurs: '\u{1F995}',
  space: '★',
  vehicles: '\u{1F697}',
  sea: '\u{1F420}',
  music: '\u{1F3B5}',
};

const objE = () => OBJ[pick(P.interests && P.interests.length ? P.interests : ['animals', 'space', 'vehicles'])] || '\u{1F34E}';

const objs = (n, e) =>
  `<div class="objs" role="img" aria-label="${n} things">${Array.from({ length: n }, () => `<span>${e}</span>`).join('')}</div>`;

const nearNums = (a, lo = 0, hi = 20) => {
  const s = [a];
  for (const d of shuffle([-2, -1, 1, 2, 3, -3])) {
    const v = a + d;
    if (v >= lo && v <= hi && !s.includes(v) && s.length < 3) s.push(v);
  }
  while (s.length < 3) {
    const v = ri(lo, hi);
    if (!s.includes(v)) s.push(v);
  }
  return shuffle(s);
};

function genNum(l) {
  const e = objE();
  let ans, vis, prompt, spoken;
  if (l <= 2) {
    ans = l === 1 ? ri(1, 5) : ri(3, 10);
    vis = objs(ans, e);
    prompt = 'How many?';
    spoken = 'How many are there?';
  } else if (l === 3) {
    const a = ri(1, 6),
      b = ri(1, 10 - a);
    ans = a + b;
    vis = `${objs(a, e)}<span class="plus">+</span>${objs(b, e)}`;
    prompt = 'How many altogether?';
    spoken = 'How many altogether? ' + a + ' plus ' + b;
  } else if (Math.random() < 0.5) {
    const a = ri(4, 12),
      b = ri(3, 20 - a);
    ans = a + b;
    vis = `<span class="bigsum">${a} + ${b} = ?</span>`;
    prompt = 'What is the answer?';
    spoken = a + ' plus ' + b;
  } else {
    const a = ri(5, 15),
      b = ri(1, a - 1);
    ans = a - b;
    vis = `<span class="bigsum">${a} − ${b} = ?</span>`;
    prompt = 'What is the answer?';
    spoken = a + ' minus ' + b;
  }
  return {
    skill: 'num',
    prompt,
    spoken,
    vis,
    opts: nearNums(ans, 0, 20).map(v => ({ id: String(v), html: String(v), label: String(v) })),
    ans: String(ans),
  };
}

export const WORDS = [
  ['cat', '\u{1F431}'],
  ['dog', '\u{1F436}'],
  ['sun', '☀️'],
  ['fish', '\u{1F41F}'],
  ['bus', '\u{1F68C}'],
  ['apple', '\u{1F34E}'],
  ['book', '\u{1F4D6}'],
  ['tree', '\u{1F333}'],
  ['moon', '\u{1F319}'],
  ['star', '★'],
  ['boat', '⛵'],
  ['cake', '\u{1F370}'],
  ['duck', '\u{1F986}'],
  ['frog', '\u{1F438}'],
  ['milk', '\u{1F95B}'],
  ['hat', '\u{1F3A9}'],
  ['bed', '\u{1F6CF}️'],
  ['cup', '\u{1F964}'],
];

const RHY = [
  ['cat', 'hat', 'bat'],
  ['dog', 'log', 'frog'],
  ['sun', 'bun', 'fun'],
  ['bed', 'red', 'head'],
  ['cake', 'lake', 'snake'],
  ['star', 'car', 'jar'],
  ['moon', 'spoon', 'balloon'],
  ['duck', 'truck', 'luck'],
];

const txtOpt = w => ({ id: w, html: `<span class="tx" style="font:600 1.5rem var(--f-d)">${w}</span>`, label: w });

function genRead(l) {
  const [w, p] = pick(WORDS);
  if (l === 1) {
    const others = shuffle(WORDS.filter(x => x[0][0] !== w[0]))
      .slice(0, 2)
      .map(x => x[0]);
    return {
      skill: 'read',
      prompt: 'Which word matches the picture?',
      spoken: 'Which word matches the picture?',
      vis: `<span class="bigpic" aria-label="${w}">${p}</span>`,
      opts: shuffle([w, ...others]).map(txtOpt),
      ans: w,
    };
  }
  if (l === 2) {
    const ls = shuffle([...new Set(WORDS.map(x => x[0][0]).filter(c => c !== w[0]))]).slice(0, 2);
    return {
      skill: 'read',
      prompt: 'Which letter does it start with?',
      spoken: 'Which letter does it start with?',
      vis: `<span class="bigpic" aria-hidden="true">${p}</span>`,
      opts: shuffle([w[0], ...ls]).map(c => ({ id: c, html: c, label: c })),
      ans: w[0],
    };
  }
  if (l === 3) {
    const three = WORDS.filter(x => x[0].length === 3);
    const [w3, p3] = pick(three);
    const v = ['a', 'e', 'i', 'o', 'u'];
    const c = w3[1];
    const o = shuffle(v.filter(x => x !== c)).slice(0, 2);
    return {
      skill: 'read',
      prompt: 'Which letter is missing?',
      spoken: 'Which letter is missing?',
      vis: `<span class="bigpic" aria-hidden="true">${p3}</span><span class="bigword">${w3[0]} _ ${w3[2]}</span>`,
      opts: shuffle([c, ...o]).map(x => ({ id: x, html: x, label: x })),
      ans: c,
    };
  }
  const g = pick(RHY),
    base = pick(g),
    ans = pick(g.filter(x => x !== base)),
    others = shuffle(RHY.filter(x => x !== g).map(x => pick(x))).slice(0, 2);
  return {
    skill: 'read',
    prompt: 'Which word rhymes with ' + base + '?',
    spoken: 'Which word rhymes with ' + base + '?',
    vis: `<span class="bigword">${base}</span>`,
    opts: shuffle([ans, ...others]).map(txtOpt),
    ans,
  };
}

const SHP = [
  { t: 'circle', c: 'sun' },
  { t: 'circle', c: 'brand' },
  { t: 'square', c: 'coral' },
  { t: 'tri', c: 'brand' },
  { t: 'square', c: 'sun' },
  { t: 'tri', c: 'coral' },
];

export const shp = (o, x) => `<span class="shp ${o.t} ${x || ''}" style="--c:var(--${o.c})"></span>`;

const sk = o => o.t + '-' + o.c;

function genPat(l) {
  const s = shuffle(SHP),
    A = s[0],
    B = s[1],
    C = s[2];
  let seq, ans;
  if (l === 1) {
    seq = [A, B, A, B, A];
    ans = B;
  } else if (l === 2) {
    seq = [A, A, B, A, A];
    ans = B;
  } else if (l === 3) {
    seq = [A, B, C, A, B];
    ans = C;
  } else {
    seq = [A, B, B, A, B];
    ans = B;
  }
  const o = [ans, ...shuffle([A, B, C].filter(x => sk(x) !== sk(ans))).slice(0, 2)];
  return {
    skill: 'pat',
    prompt: 'What comes next?',
    spoken: 'What comes next?',
    vis: `${seq.map(x => shp(x)).join('')}${shp({ t: 'circle', c: 'brand' }, 'q')}`,
    opts: shuffle(o).map(x => ({ id: sk(x), html: shp(x), label: x.t + ' ' + x.c })),
    ans: sk(ans),
  };
}

const FEEL = [
  ['happy', '\u{1F60A}'],
  ['sad', '\u{1F622}'],
  ['angry', '\u{1F620}'],
  ['scared', '\u{1F628}'],
  ['surprised', '\u{1F632}'],
  ['tired', '\u{1F634}'],
];

const SCEN = [
  ['Mia dropped her ice cream. \u{1F366}', 'sad'],
  ['Leo got a new puppy. \u{1F436}', 'happy'],
  ['Someone took Sam’s toy. \u{1F9F8}', 'angry'],
  ['It is dark and Ava hears a noise. \u{1F319}', 'scared'],
  ['Ben opens a surprise box. \u{1F381}', 'surprised'],
  ['Nora played all day and yawns. \u{1F971}', 'tired'],
];

const HELP = [
  ['Mia feels angry. What can help her calm down?', 'Take slow breaths', ['Shout loudly', 'Keep it all inside']],
  ['Sam feels worried about school. What can help?', 'Tell a grown-up', ['Hide and say nothing', 'Stay up all night']],
  ['Leo feels too noisy inside. What can help?', 'Take a break somewhere quiet', ['Make more noise', 'Cover everything with toys']],
];

const fo = ([k, e]) => ({ id: k, html: `<span class="em" aria-hidden="true">${e}</span><span class="tx">${k}</span>`, label: k });

function genFeel(l) {
  if (l === 1) {
    const [k, e] = pick(FEEL),
      o = shuffle(FEEL.filter(x => x[0] !== k))
        .slice(0, 2)
        .concat([[k, e]]);
    return {
      skill: 'feel',
      prompt: 'How does this face feel?',
      spoken: 'How does this face feel?',
      vis: `<span class="bigpic" aria-hidden="true">${e}</span>`,
      opts: shuffle(o).map(x => ({ id: x[0], html: `<span class="tx" style="font:600 1.4rem var(--f-d)">${x[0]}</span>`, label: x[0] })),
      ans: k,
    };
  }
  if (l === 2 || l === 4) {
    const [s, k] = pick(SCEN),
      o = shuffle(FEEL.filter(x => x[0] !== k))
        .slice(0, 2)
        .concat([FEEL.find(x => x[0] === k)]);
    return {
      skill: 'feel',
      prompt: 'How might they feel?',
      spoken: s.replace(/[^\w\s'.’]/g, '') + ' How might they feel?',
      vis: `<p class="qtext" style="text-align:center;max-width:22ch">${esc(s)}</p>`,
      opts: shuffle(o).map(fo),
      ans: k,
    };
  }
  const [q, good, bad] = pick(HELP);
  return {
    skill: 'feel',
    prompt: 'What can help?',
    spoken: q,
    vis: `<p class="qtext" style="text-align:center;max-width:24ch">${esc(q)}</p>`,
    opts: shuffle([good, ...bad]).map(w => ({ id: w, html: `<span class="tx">${w}</span>`, label: w })),
    ans: good,
  };
}

export const GEN = { num: genNum, read: genRead, pat: genPat, feel: genFeel };

export const PRAISE = {
  gentle: ['Well done.', 'Lovely work.', 'That was calm and careful.'],
  cheerful: ['Great job!', 'Hooray!', 'You did it!'],
  simple: ['Yes.', 'Good.', 'Correct.'],
};

export const TRYAGAIN = { gentle: 'Good try. Let us look together.', cheerful: 'Nice try!', simple: 'Not this one.' };
