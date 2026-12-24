import { CASTLE, CASTLE_POS, NZ, ROCKET_POS, START, TRANS, Y_W, ZONES, terrainH } from './zones.js';

/* 60 stops: 5 per land, learning quizzes and 3D action games take turns */
export const PLAN = [
  [
    ['count', 'Count the apples', '🍎'],
    ['coins', 'Coin dash', '🪙'],
    ['bigger', 'Bigger or smaller', '🐘'],
    ['moles', 'Bop the moles', '🐹'],
    ['shapes', 'Find the shape', '🔺'],
  ],
  [
    ['colours', 'Colour hunt', '🎨'],
    ['balloons', 'Leaf balloons', '🎈'],
    ['order', 'Number order', '🔢'],
    ['lantern', 'Lantern Quest', '🏮'],
    ['odd', 'Odd one out', '🧩'],
  ],
  [
    ['letters', 'Letter match', '🔤'],
    ['sort', 'Shell sort', '🐚'],
    ['sounds', 'Letter sounds', '🐝'],
    ['race', 'Crab race', '🦀'],
    ['balloons', 'Balloon pop', '🎈'],
  ],
  [
    ['rings', 'Swim rings', '🏊'],
    ['shadow', 'Match the shadow', '🌓'],
    ['pearls', 'Pearl dive', '🦪'],
    ['pattern', 'What comes next?', '🔴'],
    ['catch', 'Starfish catch', '⭐'],
  ],
  [
    ['spell', 'Build the word', '🔡'],
    ['sled', 'Candy rush', '🍬'],
    ['opp', 'Opposites', '🔥'],
    ['music', 'Music stones', '🎵'],
    ['memory', 'Memory match', '🃏'],
  ],
  [
    ['count', 'Count the snowflakes', '⛄'],
    ['sled', 'Snow slide', '🛷'],
    ['feelings', 'How do they feel?', '😊'],
    ['hop', 'Ice tower climb', '🧊'],
    ['shapes', 'Ice shapes', '🔷'],
  ],
  [
    ['world', 'Our World', '🌍'],
    ['eggs', 'Dino egg hunt', '🥚'],
    ['bigger', 'Big dino, small dino', '🦕'],
    ['hop', 'Lava rock hop', '🌋'],
    ['spell', 'Dino words', '🦖'],
  ],
  [
    ['feelings', 'Kind hearts', '💖'],
    ['balloons', 'Castle balloons', '🎈'],
    ['music', 'Royal music', '🎺'],
    ['memory', 'Castle memory', '👑'],
    ['party', 'Rainbow party', '🌈'],
  ],
  [
    ['money', 'At the market', '🥭'],
    ['kites', 'Fly the wau', '🪁'],
    ['add', 'Add the fruit', '🍌'],
    ['plant', 'Plant the rice', '🌾'],
    ['sentence', 'Words in order', '💬'],
  ],
  [
    ['calls', 'Who says that?', '🐘'],
    ['lantern', 'Firefly lamps', '🏮'],
    ['rhyme', 'Rhyme time', '🎶'],
    ['hop', 'Up to the treetops', '🌳'],
    ['measure', 'Long and short', '🐍'],
  ],
  [
    ['clock', 'What time is it?', '🕒'],
    ['race', 'Camel race', '🐪'],
    ['takeaway', 'Take some away', '🌴'],
    ['dig', 'Dig for fossils', '🦴'],
    ['left', 'Left or right?', '🧭'],
  ],
  [
    ['planets', 'Meet the planets', '🪐'],
    ['stars', 'Join the stars', '✨'],
    ['signs', 'Talk with your hands', '🤟'],
    ['coins', 'Moon jumps', '🌙'],
    ['rocket', 'Fly the rocket', '🚀'],
  ],
];

/* the first stop of chapter 2 */
export const CH2 = 40;

export const LEARN_TYPES = [
  'count',
  'bigger',
  'order',
  'shapes',
  'colours',
  'shadow',
  'letters',
  'sounds',
  'spell',
  'opp',
  'odd',
  'pattern',
  'memory',
  'world',
  'feelings',
  'money',
  'add',
  'sentence',
  'calls',
  'rhyme',
  'measure',
  'clock',
  'takeaway',
  'left',
  'planets',
  'signs',
];

const WIGGLE = [0.5, -0.62, 0.68, -0.62, 0.42];

const LAG_WIGGLE = [1.28, -0.3, 1.32, -0.3, 1.25];

export const STOPS = [];

/* counted from the plan, because STOPS itself is only filled in init() */
export const N_STOPS = PLAN.reduce((n, land) => n + land.length, 0);

export function init() {
  ZONES.forEach((Z, k) => {
    const E = k === 0 ? START : TRANS[k - 1].B,
      /* both chapters end in front of a landmark: the castle gate and the rocket */
      gate = k === CASTLE ? CASTLE_POS : k === NZ - 1 ? ROCKET_POS : null,
      X = gate ? [gate[0], gate[1] + 8.5] : TRANS[k].A,
      dx = X[0] - E[0],
      dz = X[1] - E[1],
      L = Math.hypot(dx, dz),
      px = -dz / L,
      pz = dx / L;
    PLAN[k].forEach((p, j) => {
      const t = (j + 1) / 6,
        amp = (k === 3 ? LAG_WIGGLE : WIGGLE)[j] * Z.r;
      let x = E[0] + dx * t + px * amp,
        z = E[1] + dz * t + pz * amp;
      if (gate && j === 4) {
        x = X[0];
        z = X[1];
      }
      const d = Math.hypot(x - Z.c[0], z - Z.c[1]),
        lim = k === 3 ? Z.r + 11 : Z.r - 5;
      if (d > lim) {
        x = Z.c[0] + ((x - Z.c[0]) * lim) / d;
        z = Z.c[1] + ((z - Z.c[1]) * lim) / d;
      }
      const idx = STOPS.length;
      STOPS.push({ idx, t: p[0], n: p[1], i: p[2], zone: k, pos: [x, z], raft: terrainH(x, z) < Y_W - 0.4, last: j === 4 });
    });
  });
}
