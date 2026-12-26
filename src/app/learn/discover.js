import { calmOpen } from '../calm/state.js';
import { BUDDIES, buddy } from '../core/buddy.js';
import { $, $$, esc, toast, todayStr } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { go } from '../core/router.js';
import { teardowns } from '../core/routes.js';
import { G, session } from '../core/state.js';
import { award, starTxt, touchDay } from '../family/stars.js';
import { tr } from '../i18n/translate.js';
import { LSN2 } from './ask.js';
import { lookingAway } from '../../features/watch/bridge';
import { FSP } from '../signs/data.js';
import { openSign } from '../signs/page.js';
import { sfxPop } from '../sound/effects.js';
import { stopSay } from '../voice/playback.js';
import { hear, say } from '../voice/say.js';

/* ===== Discover: real things to learn (look, listen, tap) ===== */
const NUMW = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
  'twenty',
];

/** "An apple is", "Grapes are", "The sea is" */
const ONE = {
  grapes: 'Grapes are',
  blueberries: 'Blueberries are',
  broccoli: 'Broccoli is',
  chocolate: 'Chocolate is',
  milk: 'Milk is',
  sea: 'The sea is',
  'night sky': 'The night sky is',
};
const oneIs = w => ONE[w] || (/^[aeiou]/.test(w) ? 'An ' : 'A ') + w + ' is';

/* ---- hand-drawn faces for the Feelings deck, instead of emoji ---- */
function hdFace(mood, size) {
  size = size || 'clamp(5rem,16vw,8rem)';
  const s = `style="width:${size};height:auto;display:block" viewBox="0 0 64 64" aria-hidden="true"`;
  const head = skin => `<circle cx="32" cy="32" r="26" fill="${skin || '#ffd9a0'}" stroke="#3b342c" stroke-width="2.4"/>`;
  const dots = `<circle cx="23" cy="29" r="2.6" fill="#3b342c"/><circle cx="41" cy="29" r="2.6" fill="#3b342c"/>`;
  const closed = `<path d="M18 29q5-4 10 0M36 29q5-4 10 0" stroke="#3b342c" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  const F = {
    happy: `<svg ${s}>${head()}${dots}<path d="M20 37q12 11 24 0" fill="none" stroke="#3b342c" stroke-width="2.6" stroke-linecap="round"/></svg>`,
    sad: `<svg ${s}>${head('#cfe0ff')}${dots}<path d="M20 42q12-10 24 0" fill="none" stroke="#3b342c" stroke-width="2.6" stroke-linecap="round"/><path d="M18 23q5-3 10 0M36 23q5-3 10 0" fill="none" stroke="#3b342c" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    angry: `<svg ${s}>${head('#ffb3a0')}${dots}<path d="M22 40q10-6 20 0" fill="none" stroke="#3b342c" stroke-width="2.6" stroke-linecap="round"/><path d="M18 22l9 6M46 22l-9 6" stroke="#3b342c" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    scared: `<svg ${s}>${head('#dfe3ff')}<ellipse cx="23" cy="29" rx="3.4" ry="4.2" fill="#3b342c"/><ellipse cx="41" cy="29" rx="3.4" ry="4.2" fill="#3b342c"/><ellipse cx="32" cy="41" rx="6" ry="5" fill="#3b342c"/></svg>`,
    tired: `<svg ${s}>${head('#ffe8cf')}${closed}<path d="M22 42q10 4 20 0" fill="none" stroke="#3b342c" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    excited: `<svg ${s}>${head('#ffe6a0')}<circle cx="23" cy="29" r="3.4" fill="#3b342c"/><circle cx="41" cy="29" r="3.4" fill="#3b342c"/><path d="M20 35q12 13 24 0" fill="none" stroke="#3b342c" stroke-width="2.6" stroke-linecap="round"/><path d="M12 15l3 6M52 15l-3 6" stroke="#f2c14e" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    worried: `<svg ${s}>${head()}${dots}<path d="M24 41q8-3 16 0" fill="none" stroke="#3b342c" stroke-width="2.4" stroke-linecap="round"/><path d="M18 24q5-2 10 1M36 25q5-3 10-1" fill="none" stroke="#3b342c" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    calm: `<svg ${s}>${head('#cdeedd')}${closed}<path d="M23 38q9 5 18 0" fill="none" stroke="#3b342c" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  };
  return F[mood] || '';
}

export const ABCW = [
  ['apple', '🍎'],
  ['ball', '⚽'],
  ['cat', '🐱'],
  ['dog', '🐶'],
  ['elephant', '🐘'],
  ['fish', '🐟'],
  ['grapes', '🍇'],
  ['house', '🏠'],
  ['ice cream', '🍦'],
  ['juice', '🧃'],
  ['kite', '🪁'],
  ['lion', '🦁'],
  ['moon', '🌙'],
  ['nest', '🪺'],
  ['orange', '🍊'],
  ['pig', '🐷'],
  ['queen', '👑'],
  ['rainbow', '🌈'],
  ['sun', '☀️'],
  ['tree', '🌳'],
  ['umbrella', '☂️'],
  ['van', '🚐'],
  ['whale', '🐳'],
  ['xylophone', '🎶'],
  ['yo-yo', '🪀'],
  ['zebra', '🦓'],
];

export const DISC = {
  abc: {
    n: 'Letters',
    d: 'Say each letter and its word.',
    c: '--coral',
    ic: 'abc',
    go: 'learn-read',
    items: () =>
      ABCW.map(([w, e], i) => {
        const L = String.fromCharCode(65 + i),
          l = L.toLowerCase();
        return {
          k: L,
          big: L + l,
          art: e,
          label: w[0].toUpperCase() + w.slice(1),
          sub: L + ' for ' + w[0].toUpperCase() + w.slice(1) + '.',
          say: L + ' for ' + w + '.',
          hi: w,
          L,
          snd: LSN2[l],
          sign: FSP[l],
          sid: 'L-' + l,
        };
      }),
  },
  num: {
    n: 'Numbers',
    d: 'Count from 1 to 20.',
    c: '--sun',
    ic: 'hash',
    go: 'learn-num',
    items: () =>
      Array.from({ length: 20 }, (_, i) => {
        const n = i + 1,
          e = ['🍎', '⭐', '🐟', '🌸', '🎈'][i % 5];
        return {
          k: String(n),
          big: String(n),
          count: n,
          emoji: e,
          label: NUMW[n][0].toUpperCase() + NUMW[n].slice(1),
          sub: 'Tap each one to count.',
          say: NUMW[n] + '.',
        };
      }),
  },
  col: {
    n: 'Colours',
    d: 'Find colours all around you.',
    c: '--brand2',
    ic: 'palette',
    go: 'learn-pat',
    items: () =>
      [
        [
          'Red',
          '#e0463c',
          [
            ['🍎', 'apple'],
            ['🍓', 'strawberry'],
            ['🚒', 'fire truck'],
            ['🌹', 'rose'],
          ],
        ],
        [
          'Blue',
          '#3f86d8',
          [
            ['🐳', 'whale'],
            ['🌊', 'sea'],
            ['🫐', 'blueberries'],
            ['🦋', 'butterfly'],
          ],
        ],
        [
          'Yellow',
          '#f5c842',
          [
            ['🍌', 'banana'],
            ['⭐', 'star'],
            ['🌻', 'sunflower'],
            ['🐥', 'chick'],
          ],
        ],
        [
          'Green',
          '#4fae62',
          [
            ['🐸', 'frog'],
            ['🥦', 'broccoli'],
            ['🌳', 'tree'],
            ['🐢', 'turtle'],
          ],
        ],
        [
          'Orange',
          '#f28c28',
          [
            ['🍊', 'orange'],
            ['🥕', 'carrot'],
            ['🎃', 'pumpkin'],
            ['🦊', 'fox'],
          ],
        ],
        [
          'Purple',
          '#8a5fd0',
          [
            ['🍇', 'grapes'],
            ['🍆', 'aubergine'],
            ['☂️', 'umbrella'],
            ['🔮', 'crystal ball'],
          ],
        ],
        [
          'Pink',
          '#f48fb8',
          [
            ['🌸', 'flower'],
            ['🐷', 'pig'],
            ['🍭', 'lollipop'],
            ['🦩', 'flamingo'],
          ],
        ],
        [
          'Brown',
          '#8a5a3a',
          [
            ['🐻', 'bear'],
            ['🍫', 'chocolate'],
            ['🪵', 'log'],
            ['🥔', 'potato'],
          ],
        ],
        [
          'Black',
          '#26302b',
          [
            ['🐈‍⬛', 'black cat'],
            ['🕷️', 'spider'],
            ['🎩', 'hat'],
            ['🌑', 'night sky'],
          ],
        ],
        [
          'White',
          '#f4f4ee',
          [
            ['☁️', 'cloud'],
            ['🥛', 'milk'],
            ['⛄', 'snowman'],
            ['🐑', 'sheep'],
          ],
        ],
      ].map(([n, c, ex]) => ({
        k: n,
        big: n,
        swatch: c,
        ex,
        label: n,
        sub: 'Look for ' + n.toLowerCase() + ' things: ' + ex.map(e => e[1]).join(', ') + '.',
        say: n + '. ' + ex.map(e => oneIs(e[1]) + ' ' + n.toLowerCase()).join('. ') + '.',
      })),
  },
  shp: {
    n: 'Shapes',
    d: 'Meet circles, squares and more.',
    c: '--kb',
    ic: 'shape',
    go: 'learn-pat',
    items: () =>
      [
        ['Circle', '<circle cx="50" cy="50" r="38"/>', 'It is round. It has no corners.'],
        ['Square', '<rect x="14" y="14" width="72" height="72" rx="4"/>', 'It has 4 equal sides and 4 corners.'],
        ['Triangle', '<path d="M50 10 92 88H8z" stroke-linejoin="round"/>', 'It has 3 sides and 3 corners.'],
        ['Rectangle', '<rect x="8" y="26" width="84" height="48" rx="4"/>', 'It has 4 sides. Two are long and two are short.'],
        ['Star', '<path d="M50 8l12 27 29 3-22 20 7 29-26-15-26 15 7-29L9 38l29-3z" stroke-linejoin="round"/>', 'It has 5 points.'],
        [
          'Heart',
          '<path d="M50 88C14 62 8 40 22 26c12-11 24-4 28 6 4-10 16-17 28-6 14 14 8 36-28 62z" stroke-linejoin="round"/>',
          'A heart shape means love and care.',
        ],
        ['Diamond', '<path d="M50 6 92 50 50 94 8 50z" stroke-linejoin="round"/>', 'It has 4 equal sides, standing on a corner.'],
        ['Oval', '<ellipse cx="50" cy="50" rx="42" ry="28"/>', 'It is like a stretched circle.'],
      ].map(([n, p, s], i) => ({
        k: n,
        big: n,
        svg: p,
        label: n,
        sub: s,
        say: n + '. ' + s,
        col: ['#e0765c', '#5f9c78', '#e9b949', '#6a9ad0', '#f2b84a', '#e583ad', '#8a5fd0', '#4fc0cc'][i],
      })),
  },
  ani: {
    n: 'Animals',
    d: 'Hear what animals say.',
    c: '--coral',
    ic: 'paw',
    go: 'learn-read',
    items: () =>
      [
        ['Cow', '🐮', 'moo', 'Cows give us milk.'],
        ['Dog', '🐶', 'woof', 'Dogs are loyal friends.'],
        ['Cat', '🐱', 'meow', 'Cats purr when they are happy.'],
        ['Duck', '🦆', 'quack', 'Ducks love to swim.'],
        ['Sheep', '🐑', 'baa', 'Sheep have soft wool.'],
        ['Pig', '🐷', 'oink', 'Pigs love to roll in mud.'],
        ['Horse', '🐴', 'neigh', 'Horses can run very fast.'],
        ['Lion', '🦁', 'roar', 'Lions live in groups called prides.'],
        ['Frog', '🐸', 'ribbit', 'Frogs jump and swim.'],
        ['Bee', '🐝', 'buzz', 'Bees make honey.'],
        ['Elephant', '🐘', 'toot', 'Elephants have long trunks.'],
        ['Owl', '🦉', 'hoo hoo', 'Owls wake up at night.'],
      ].map(([n, e, s, f]) => ({
        k: n,
        big: n,
        art: e,
        label: n,
        sub: 'The ' + n.toLowerCase() + ' says ' + s + '. ' + f,
        say: 'The ' + n.toLowerCase() + ' says ' + s + '. ' + f,
      })),
  },
  fee: {
    n: 'Feelings',
    d: 'Name how you feel.',
    c: '--sun',
    ic: 'smile',
    go: 'learn-feel',
    items: () =>
      [
        ['Happy', 'I can smile and share it.'],
        ['Sad', 'I can ask for a hug.'],
        ['Angry', 'I can stop and take a deep breath.'],
        ['Scared', 'I can tell a grown-up.'],
        ['Tired', 'I can rest for a little while.'],
        ['Excited', 'I can jump and wiggle gently.'],
        ['Worried', 'I can say what is on my mind.'],
        ['Calm', 'I can breathe slowly and feel safe.'],
      ].map(([n, t]) => ({
        k: n,
        big: n,
        art: hdFace(n.toLowerCase()),
        label: n,
        sub: 'When I feel ' + n.toLowerCase() + ': ' + t,
        say: 'I feel ' + n.toLowerCase() + '. ' + t,
      })),
  },
};

export const DISC_ORDER = ['abc', 'num', 'col', 'shp', 'ani', 'fee'];

export function discoverStart(id) {
  const D = DISC[id];
  if (!D) {
    go('learn');
    return;
  }
  const items = D.items(),
    seen = new Set();
  let i = 0;
  $('#page').innerHTML =
    `<div class="wrap dv" style="--c:var(${D.c})"><div class="row"><button class="btn sm ghost" data-go="learn"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 15)}</span> Back</button></div>
   <section class="dv-card" id="dvc"><div class="dv-top"><span class="dv-n tn" id="dvn"></span><span class="row" style="gap:8px"><button class="btn" id="dvplay">${ic('play', 16)} <span id="dvplayt">Watch lesson</span></button><button class="btn sun" id="dvhear">${ic('vol', 18)} Hear it</button></span></div><div class="dv-bar" id="dvbar" hidden><i id="dvbari"></i></div><p class="dv-away" id="dvaway" hidden>Paused. Look at the screen to keep watching.</p>
    <div class="dv-big" id="dvbig"></div><div class="dv-art" id="dvart"></div><h3 class="dv-lab" id="dvlab"></h3><p class="dv-sub" id="dvsub"></p><div class="dv-pair" id="dvpair"></div>
    <div class="dv-nav"><button class="btn lg" id="dvp" aria-label="Previous"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 22)}</span></button><div class="dv-dots" id="dvd"></div><button class="btn pri lg" id="dvx" aria-label="Next">${ic('arrow', 22)}</button></div></section>
   <div class="dv-grid" id="dvg">${items.map((x, k) => `<button class="dv-chip" data-k="${k}" aria-label="${esc(x.label)}">${esc(x.k)}</button>`).join('')}</div>
   <div class="card dv-try"><div class="stack" style="gap:2px"><h3>Ready to try it?</h3><p class="muted">Play a short practice with ${esc(BUDDIES.find(b => b[0] === buddy())[1])}.</p></div><button class="btn pri" data-go="${D.go}">Practice ${ic('arrow', 17)}</button></div></div>`;
  const art = x => {
    if (x.swatch)
      return `<span class="dv-sw" style="background:${x.swatch}"></span>${x.ex ? `<div class="dv-ex">${x.ex.map(e => `<span class="dv-exi"><i aria-hidden="true">${e[0]}</i><b data-notr>${e[1]}</b></span>`).join('')}</div>` : ''}`;
    if (x.svg)
      return `<svg viewBox="0 0 100 100" width="150" height="150" fill="${x.col}" stroke="rgba(0,0,0,.18)" stroke-width="3" aria-hidden="true">${x.svg}</svg>`;
    if (x.count)
      return `<div class="dv-cnt" aria-label="${x.count}">${Array.from({ length: x.count }, (_, n) => `<button class="dv-o" data-o="${n + 1}" aria-label="${n + 1}">${x.emoji}<i></i></button>`).join('')}</div>`;
    return `<span class="dv-em" aria-hidden="true">${x.art}</span>`;
  };
  const draw = () => {
    const x = items[i];
    seen.add(i);
    $('#dvn').textContent = i + 1 + ' / ' + items.length;
    $('#dvbig').innerHTML = esc(x.big);
    $('#dvbig').dataset.notr = '';
    $('#dvart').innerHTML = art(x);
    $('#dvsub').textContent = x.sub;
    if (x.sign) {
      $('#dvlab').innerHTML = `<b class="dv-hl">${esc(x.label[0])}</b>${esc(x.label.slice(1))}`;
      $('#dvpair').innerHTML =
        `<div class="dv-p2"><span class="dv-pem">${x.art}</span><span class="dv-pw"><b>${x.L}</b> for ${esc(x.hi)}</span></div><button class="dv-p3" data-sid="${x.sid}" aria-label="See the hand sign for ${x.L}"><span class="dv-hand" aria-hidden="true">${ic('hand', 34)}</span><span><b>Sign for ${x.L}</b><br><small>${esc(x.sign)}</small></span></button>`;
      $('#dvpair').hidden = false;
      $('.dv-p3', box).onclick = () => {
        try {
          openSign(x.sid);
        } catch (e) {}
      };
      ['.dv-pem', '.dv-pw'].forEach(s => {
        const n = $(s, box);
        if (n) n.setAttribute('data-notr', '');
      });
    } else {
      $('#dvlab').textContent = x.label;
      $('#dvpair').innerHTML = '';
      $('#dvpair').hidden = true;
    }
    ['#dvbig', '#dvlab', '#dvsub'].forEach(s => $(s).setAttribute('data-notr', ''));
    const c = $('#dvc');
    c.classList.remove('swap');
    void c.offsetWidth;
    c.classList.add('swap');
    $$('.dv-chip', box).forEach((b, k) => {
      b.classList.toggle('on', k === i);
      b.classList.toggle('seen', seen.has(k) && k !== i);
    });
    $('#dvd').textContent = '';
    $$('.dv-o', box).forEach(
      b =>
        (b.onclick = () => {
          const n = +b.dataset.o;
          b.classList.add('on');
          b.querySelector('i').textContent = n;
          say(NUMW[n]);
          sfxPop && sfxPop();
        }),
    );
    if (seen.size === items.length && G && session) {
      const d = todayStr();
      G.disc = G.disc || {};
      if (G.disc[id] !== d) {
        G.disc[id] = d;
        award(5);
        touchDay();
        save();
        toast(tr('You learned them all!') + ' ' + starTxt());
      }
    }
  };
  const box = $('#page');
  const go2 = n => {
    i = (n + items.length) % items.length;
    draw();
  };
  $('#dvp').onclick = () => go2(i - 1);
  $('#dvx').onclick = () => go2(i + 1);
  $('#dvhear').onclick = () => hear(items[i].say);
  $$('.dv-chip', box).forEach(b => (b.onclick = () => go2(+b.dataset.k)));
  const kd = e => {
    if (e.key === 'ArrowRight') go2(i + 1);
    else if (e.key === 'ArrowLeft') go2(i - 1);
  };
  addEventListener('keydown', kd);
  teardowns.push(() => removeEventListener('keydown', kd));
  /* watch lesson: plays like a short video. Each slide is spoken, then moves on. Pauses when the child looks away. */
  let wOn = false,
    wPause = false,
    wT = 0,
    wStart = 0,
    wDur = 0,
    awaySince = 0;
  const dur = x => (x.sign ? 9000 : x.count ? 9000 : 6500);
  const wStop = fin => {
    wOn = false;
    wPause = false;
    clearInterval(wT);
    $('#dvplayt').textContent = fin ? 'Watch again' : 'Watch lesson';
    $('#dvplay').firstElementChild && 0;
    $('#dvbar').hidden = true;
    $('#dvaway').hidden = true;
    $('#dvc').classList.remove('watching');
    stopSay();
  };
  const wSlide = () => {
    draw();
    wStart = Date.now();
    wDur = dur(items[i]);
    say(items[i].say);
  };
  const wTick = () => {
    if (!wOn) return;
    const away = lookingAway(),
      tooMany = calmOpen;
    if (tooMany) return;
    if (away) {
      if (!awaySince) awaySince = Date.now();
      if (!wPause && Date.now() - awaySince > 3500) {
        wPause = true;
        stopSay();
        $('#dvaway').hidden = false;
        $('#dvplayt').textContent = 'Keep watching';
      }
    } else {
      awaySince = 0;
      if (wPause && !$('#dvplay').dataset.manual) {
        wPause = false;
        $('#dvaway').hidden = true;
        $('#dvplayt').textContent = 'Pause';
        wStart = Date.now();
        say(items[i].say);
      }
    }
    if (wPause) return;
    const f = (Date.now() - wStart) / wDur;
    $('#dvbari').style.width = Math.min(100, f * 100) + '%';
    if (f >= 1) {
      if (i < items.length - 1) {
        i++;
        wSlide();
      } else {
        wStop(true);
        toast('That was the whole lesson. Well done!');
      }
    }
  };
  $('#dvplay').onclick = () => {
    const b = $('#dvplay');
    if (!wOn) {
      wOn = true;
      wPause = false;
      delete b.dataset.manual;
      i = 0;
      $('#dvc').classList.add('watching');
      $('#dvbar').hidden = false;
      $('#dvplayt').textContent = 'Pause';
      wSlide();
      clearInterval(wT);
      wT = setInterval(wTick, 250);
    } else if (wPause) {
      wPause = false;
      delete b.dataset.manual;
      awaySince = 0;
      $('#dvaway').hidden = true;
      $('#dvplayt').textContent = 'Pause';
      wStart = Date.now();
      say(items[i].say);
    } else {
      wPause = true;
      b.dataset.manual = '1';
      stopSay();
      $('#dvplayt').textContent = 'Play';
    }
  };
  teardowns.push(() => {
    clearInterval(wT);
    stopSay();
  });
  const mv = () => {
    if (wOn) wStart = Date.now();
  };
  $('#dvp').addEventListener('click', mv);
  $('#dvx').addEventListener('click', mv);
  draw();
}
