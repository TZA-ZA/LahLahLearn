import { S } from './save.js';

/* ================= play styles =================
   Each play style is built around what some children find hard, and is only a starting point:
   every knob below can be changed in "Change things".
   words   0 pictures only, 1 a few words, 2 all the words
   hud     0 few buttons (menu only), 1 some, 2 all on screen
   pops    0 only the stars after a game, 1 some pop-ups, 2 every pop-up (gift calendar, quest news, magic cards)
   motion  0 still, 1 soft, 2 lively (confetti, sparkles, bouncing, swaying trees)
   sound   0 soft (gentle sounds, lower music), 1 medium, 2 lively
   colour  0 soft colours, 1 bright
   length  0 short games (3 rounds, small hunts close by, short tunes, fewer cards), 1 normal
   timers  0 no clock (nobody is hurried), 1 a clock during the games
   busy    0 quiet world (no birds, weather, fireflies, jumping fish), 1 lively
   startle 0 gentle versions of games that can startle (moles wave instead of being bopped, balloons float instead of popping, the slide has no bumps), 1 normal
   reading 0 off, 1 reading help (clear spaced font, lower-case words, no b d p q, every word read aloud and lit up, fewer letter choices, first letter given in spelling)
   plan    0 off, 1 a picture plan before each game and a "last one" warning before it ends
   breaks  0 off, 1 a short movement break every 3 games
   Sources: National Autistic Society (sensory differences, predictability), British Dyslexia Association style guide 2023, Dyslexia Scotland (spacing),
   Xbox Accessibility Guideline 118 (flashing), movement breaks for ADHD (PMC11583342), gamified support for ADHD (Frontiers in Education 2025). */
export const MODES = {
  adventure: {
    name: 'Adventure',
    kid: 'Everything on!',
    good: ['Loves surprises', 'Likes racing the clock'],
    desc: 'Music, sparkles, surprises and races.',
    k: {
      words: 1,
      hud: 1,
      pops: 2,
      motion: 2,
      sound: 2,
      colour: 1,
      length: 1,
      timers: 0,
      busy: 1,
      startle: 1,
      reading: 0,
      plan: 0,
      breaks: 0,
    },
    rate: 0.95,
  },
  calm: {
    name: 'Calm & Steady',
    kid: 'Soft and quiet',
    good: ['Loud or sudden sounds feel like too much', 'Bright, busy screens are tiring', 'Likes to know what comes next'],
    desc: 'Soft colours and sounds, no flashing, timers or races, gentle versions of games that can startle, and a picture plan before every game.',
    k: {
      words: 1,
      hud: 1,
      pops: 1,
      motion: 1,
      sound: 0,
      colour: 0,
      length: 1,
      timers: 0,
      busy: 0,
      startle: 0,
      reading: 0,
      plan: 1,
      breaks: 0,
    },
    rate: 0.88,
  },
  simple: {
    name: 'Simple',
    kid: 'One thing at a time',
    good: ['Too many things at once is hard', 'Likes pictures more than words'],
    desc: 'The fewest things at once: pictures instead of words, one button to play, no pop-ups, short and gentle games.',
    k: {
      words: 0,
      hud: 0,
      pops: 0,
      motion: 0,
      sound: 0,
      colour: 0,
      length: 0,
      timers: 0,
      busy: 0,
      startle: 0,
      reading: 0,
      plan: 1,
      breaks: 0,
    },
    rate: 0.88,
  },
  read: {
    name: 'Easy Reading',
    kid: 'Words are read to me',
    good: ['Letters seem to jump or swap', 'Reading takes a lot of energy', 'Learns best by listening'],
    desc: 'Fewer words, a clear spaced-out font, every word read aloud and lit up, no b, d, p or q, fewer letter choices and no time pressure.',
    k: {
      words: 1,
      hud: 1,
      pops: 1,
      motion: 1,
      sound: 2,
      colour: 1,
      length: 1,
      timers: 0,
      busy: 1,
      startle: 1,
      reading: 1,
      plan: 0,
      breaks: 0,
    },
    rate: 0.82,
  },
  focus: {
    name: 'Focus & Move',
    kid: 'Quick and wiggly',
    good: ['Gets bored or distracted quickly', 'Needs to move a lot', 'Finds waiting hard'],
    desc: 'Short games, one goal at a time, a coin for every right answer, small hunts close by, fewer things moving and a wiggle break every 3 games.',
    k: {
      words: 1,
      hud: 0,
      pops: 1,
      motion: 1,
      sound: 2,
      colour: 1,
      length: 0,
      timers: 0,
      busy: 0,
      startle: 1,
      reading: 0,
      plan: 0,
      breaks: 1,
    },
    rate: 1,
    instant: 1,
  },
};

const KNOB_KEYS = ['words', 'hud', 'pops', 'motion', 'sound', 'colour', 'length', 'timers', 'busy', 'startle', 'reading', 'plan', 'breaks'];

export let MV = 0;

let MCK = '';

let MC = null;

function modeCalc() {
  const P = MODES[S.settings.mode] || MODES.adventure,
    a = S.settings.adj || {},
    k = {};
  KNOB_KEYS.forEach(n => {
    k[n] = a[n] != null ? a[n] : P.k[n];
  });
  const m = Object.assign({}, P, k);
  m.k = k;
  m.fx = [0.15, 0.5, 1][k.motion];
  m.conf = [0, 0.35, 1][k.motion];
  m.pulse = k.motion > 1 ? 1 : 0;
  m.snd = [0.5, 0.75, 1][k.sound];
  m.mus = [0.5, 0.8, 1][k.sound];
  m.gentle = k.sound === 0 || k.motion === 0 || k.startle === 0 ? 1 : 0;
  m.sat = k.colour ? 1 : 0.8;
  m.soft = !k.colour;
  m.rounds = k.length ? 5 : 3;
  m.items = k.length ? 1 : 0.7;
  m.short = !k.length;
  m.timer = k.timers;
  m.rival = k.startle;
  m.weather = k.busy;
  m.life = k.busy;
  m.minimal = k.hud === 0 ? 1 : 0;
  m.calmGames = !k.startle;
  m.read = k.reading;
  m.breaks = k.breaks;
  m.plan = k.plan;
  m.nowNext = k.plan || k.words === 0 ? 1 : 0;
  m.instant = P.instant ? 1 : 0;
  return m;
}

export const MODE = () => {
  const key = S.settings.mode + '|' + MV;
  if (key !== MCK) {
    MCK = key;
    MC = modeCalc();
  }
  return MC;
};

/* games that can be hard for some children get a gentler version and a matching name */
export const GENTLE_GAME = {
  moles: ['Wave at the moles', 'The moles peek out slowly. Walk up to them or tap them to wave hello.'],
  balloons: ['Float the balloons', 'Touch each balloon and it floats up into the sky.'],
  sled: ['Gentle slide', 'A slow ride round the track. Steer to catch the coins. No bumps.'],
};

export const stopName = st =>
  MODE().calmGames && GENTLE_GAME[st.t] ? (st.t === 'sled' && st.zone === 5 ? 'Gentle snow slide' : GENTLE_GAME[st.t][0]) : st.n;

export const TODS = [
  ['auto', 'Auto', '🕒'],
  ['sunrise', 'Sunrise', '🌅'],
  ['day', 'Day', '☀️'],
  ['sunset', 'Sunset', '🌇'],
  ['night', 'Night', '🌙'],
];

export const priceTxt = x => (x.gems ? x.gems + ' gems' : (x.price || 0) + ' coins');

export function set_MV(value) {
  return (MV = value);
}
