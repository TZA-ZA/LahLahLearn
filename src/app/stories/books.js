import { calmOpen } from '../billing/trial.js';
import { nfyAdd } from '../care/alerts.js';
import { BUD_IMG, pip } from '../core/buddy.js';
import { $, $$, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { go } from '../core/router.js';
import { teardowns } from '../core/routes.js';
import { P } from '../core/state.js';
import { award } from '../family/stars.js';
import { pipTalk, setPipTalk } from '../pip/config.js';
import { sfxPop } from '../sound/effects.js';
import { bestVoice, speakable } from '../voice/device.js';
import { ttsAu, vpkGet } from '../voice/playback.js';
import { WEMO, WTOP, wico } from '../world/goals-data.js';

/* ===== Story time: picture books with real page turns, read aloud in Pip's recorded voice ===== */
export const BOOKS = [
  {
    id: 'kite',
    title: 'Pip and the Lost Kite',
    lv: 'Seed',
    c: '#3f8f63',
    pages: [
      ['sky', 'Pip has a red kite. The kite is big and bright.'],
      ['wind', 'Whoosh! The wind blows. The kite flies up, up, up.'],
      ['tree', 'Oh no! The kite is stuck in a tall tree.'],
      ['fox', 'Fox comes to help. Fox stands on a rock. It is too high.'],
      ['cloud', 'Cloud floats by. Cloud gives a soft puff of air.'],
      ['kite', 'The kite wiggles free. It floats down to Pip.'],
      ['friends', 'Pip says thank you to Fox and Cloud. Friends help friends.'],
      ['end', 'The end. What colour was the kite?'],
    ],
  },
  {
    id: 'breath',
    title: 'Fox Takes a Big Breath',
    lv: 'Sprout',
    c: '#d9783f',
    pages: [
      ['fox', 'Fox wanted to build the tallest tower of blocks.'],
      ['blocks', 'One block, two blocks, three blocks. The tower grew and grew.'],
      ['fall', 'Crash! The tower fell down. Fox felt hot and cross.'],
      ['breath', 'Pip said, let us smell a flower, then blow out a candle.'],
      ['calm', 'Fox breathed in slowly, and breathed out slowly. Fox felt calm again.'],
      ['blocks', 'Fox tried again, one careful block at a time.'],
      ['tower', 'This time the tower stood tall. Fox gave a happy smile.'],
      ['end', 'The end. When you feel cross, you can take a big breath too.'],
    ],
  },
  {
    id: 'drop',
    title: 'The Little Water Drop',
    lv: 'Bloom',
    c: '#2f7fb0',
    pages: [
      ['drop', 'Dot is a little drop of water who lives in a river.'],
      ['sun', 'The warm sun shines, and Dot floats up into the sky as tiny mist.'],
      ['cloud', 'Dot joins a cloud with many other drops. The cloud grows heavy and grey.'],
      ['rain', 'Pitter patter! Dot falls down as rain onto a thirsty farm.'],
      ['farm', 'The plants drink the water and grow tall and green.'],
      ['tap', 'Some water travels through pipes to a tap, so children can drink and wash.'],
      ['save', 'Clean water is precious. We turn off the tap while we brush our teeth.'],
      ['end', 'The end. How can you help keep water clean?'],
    ],
  },
];

export function bkScene(k, st) {
  const sky = st.id === 'drop' ? ['#bfe6f7', '#e9f7fb'] : st.id === 'breath' ? ['#ffe3c9', '#fff4e6'] : ['#bfe3f6', '#eef8f2'];
  const G = `<defs><linearGradient id="bs${k}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="400" height="260" fill="url(#bs${k})"/>`;
  const hills =
    '<path d="M0 205 Q90 170 190 198 T400 190 V260 H0Z" fill="#9fd58b"/><path d="M0 225 Q120 200 250 222 T400 216 V260 H0Z" fill="#7fc46c"/>';
  const sun = (x, y, r) =>
    `<g><circle cx="${x}" cy="${y}" r="${r + 10}" fill="#ffe08a" opacity=".45"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffd34d"/></g>`;
  const cl = (x, y, s) =>
    `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff"><circle cx="0" cy="10" r="16"/><circle cx="20" cy="0" r="22"/><circle cx="44" cy="10" r="16"/><rect x="0" y="10" width="44" height="16" rx="8"/></g>`;
  const kite = (x, y, r) =>
    `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 -30 L22 0 L0 36 L-22 0Z" fill="#e8483f" stroke="#b8302a" stroke-width="2"/><path d="M0 -30V36M-22 0H22" stroke="#fff" stroke-width="2" opacity=".7"/><path d="M0 36 q-10 20 6 34 q-12 14 2 30" fill="none" stroke="#6b4b2a" stroke-width="1.6"/><path d="M-4 52l8 4-8 4z M-2 78l8 4-8 4z" fill="#ffd34d"/></g>`;
  const tree =
    '<rect x="270" y="110" width="22" height="110" rx="6" fill="#8a5a3a"/><circle cx="281" cy="95" r="58" fill="#5fae5a"/><circle cx="245" cy="120" r="34" fill="#6cbf63"/><circle cx="318" cy="118" r="36" fill="#6cbf63"/>';
  const block = (x, y, c) => `<rect x="${x}" y="${y}" width="40" height="30" rx="4" fill="${c}" stroke="rgba(0,0,0,.15)"/>`;
  const BC = ['#e8483f', '#ffb22e', '#4fae62', '#3f86d8', '#8a5fd0', '#f48fb8'];
  const tower = n => Array.from({ length: n }, (_, i) => block(180 + (i % 2 ? 4 : -4), 198 - i * 30, BC[i % 6])).join('');
  const floor = '<rect y="226" width="400" height="34" fill="#e9c99a"/><rect y="226" width="400" height="4" fill="#d4ae78"/>';
  const drop = (x, y, s, h) =>
    `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -34 C14 -14 24 -2 24 12 A24 24 0 0 1 -24 12 C-24 -2 -14 -14 0 -34Z" fill="#5bb8f0" stroke="#2f8fd0" stroke-width="2"/><ellipse cx="-9" cy="-2" rx="4" ry="7" fill="#fff" opacity=".7"/>${h ? '<circle cx="-7" cy="10" r="2.6" fill="#1d3a55"/><circle cx="7" cy="10" r="2.6" fill="#1d3a55"/><path d="M-6 18 q6 6 12 0" stroke="#1d3a55" stroke-width="2" fill="none" stroke-linecap="round"/>' : ''}</g>`;
  const river =
    '<path d="M0 215 Q100 200 200 214 T400 208 V260 H0Z" fill="#6cc3ea"/><path d="M20 232 q20 -6 40 0 M140 240 q20 -6 40 0 M280 230 q20 -6 40 0" stroke="#fff" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/>';
  const plants = t =>
    Array.from({ length: 7 }, (_, i) => {
      const x = 30 + i * 55,
        hh = t ? 50 + (i % 3) * 12 : 22;
      return `<path d="M${x} 226 V${226 - hh}" stroke="#3f8f3a" stroke-width="4"/><ellipse cx="${x - 10}" cy="${226 - hh * 0.6}" rx="11" ry="6" fill="#5fbf55" transform="rotate(-30 ${x - 10} ${226 - hh * 0.6})"/><ellipse cx="${x + 10}" cy="${226 - hh * 0.8}" rx="11" ry="6" fill="#5fbf55" transform="rotate(30 ${x + 10} ${226 - hh * 0.8})"/>`;
    }).join('');
  const tap = on =>
    `<g><rect x="150" y="70" width="110" height="22" rx="10" fill="#b8c4cc"/><rect x="236" y="70" width="22" height="60" rx="8" fill="#b8c4cc"/><rect x="190" y="52" width="16" height="22" rx="4" fill="#8e9aa3"/><rect x="176" y="46" width="44" height="10" rx="5" fill="${on ? '#3f86d8' : '#e8483f'}"/>${on ? '<path d="M247 132 V214" stroke="#6cc3ea" stroke-width="10" stroke-linecap="round"/>' : '<circle cx="247" cy="146" r="5" fill="#6cc3ea"/>'}<rect x="170" y="210" width="150" height="30" rx="12" fill="#e4edf2"/></g>`;
  let s = G,
    ch = '';
  switch (k) {
    case 'sky':
      s += sun(330, 58, 24) + cl(40, 40, 1) + cl(190, 70, 0.7) + hills + kite(150, 90, -10);
      break;
    case 'wind':
      s +=
        cl(260, 40, 0.9) +
        '<path d="M20 70 q60 -20 120 0 t120 0 M40 120 q60 -20 120 0 t120 0 M10 160 q60 -20 120 0" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>' +
        hills +
        kite(300, 70, 18);
      break;
    case 'tree':
      s += cl(40, 40, 0.8) + hills + tree + kite(296, 70, 30);
      break;
    case 'fox':
      s +=
        sun(60, 50, 20) +
        hills +
        (st.id === 'kite' ? tree + kite(296, 70, 30) + '<ellipse cx="140" cy="214" rx="56" ry="20" fill="#a3a3a3"/>' : floor);
      break;
    case 'cloud':
      s += hills + tree + kite(296, 70, 30);
      break;
    case 'kite':
      s += sun(330, 58, 22) + cl(60, 40, 0.8) + hills + kite(250, 120, -8);
      break;
    case 'friends':
      s += sun(340, 52, 22) + hills + kite(330, 120, -12);
      break;
    case 'blocks':
      s += floor + tower(4);
      break;
    case 'fall':
      s +=
        floor +
        [
          [90, 196, '#e8483f', -20],
          [150, 200, '#ffb22e', 12],
          [220, 198, '#4fae62', -8],
          [280, 200, '#3f86d8', 25],
          [330, 202, '#8a5fd0', -30],
        ]
          .map(([x, y, c, r]) => `<g transform="rotate(${r} ${x + 20} ${y + 15})">${block(x, y, c)}</g>`)
          .join('') +
        '<path d="M180 120 l10 -18 l6 14 l10 -16" stroke="#e8483f" stroke-width="4" fill="none"/>';
      break;
    case 'breath':
      s +=
        floor +
        '<g transform="translate(110 150)"><path d="M0 76 V20" stroke="#3f8f3a" stroke-width="5"/><circle cx="0" cy="12" r="10" fill="#ffd34d"/>' +
        [0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-8" rx="9" ry="14" fill="#f48fb8" transform="rotate(${a} 0 12)"/>`).join('') +
        '<circle cx="0" cy="12" r="8" fill="#ffd34d"/></g><g transform="translate(290 150)"><rect x="-12" y="10" width="24" height="66" rx="4" fill="#fff4d6" stroke="#e7c98a" stroke-width="2"/><path d="M0 10 V2" stroke="#333" stroke-width="2"/><path d="M0 -24 C10 -10 8 0 0 2 C-8 0 -10 -10 0 -24Z" fill="#ffb22e"/></g>';
      break;
    case 'calm':
      s += floor + '<circle cx="200" cy="120" r="90" fill="#fff" opacity=".35"/>';
      break;
    case 'tower':
      s += floor + tower(6) + '<path d="M300 60 l6 12 13 2 -10 9 3 13 -12 -7 -12 7 3 -13 -10 -9 13 -2z" fill="#ffd34d"/>';
      break;
    case 'drop':
      s += sun(330, 56, 20) + '<path d="M0 200 Q120 170 230 196 T400 190 V260 H0Z" fill="#9fd58b"/>' + river + drop(200, 170, 1.4, 1);
      break;
    case 'sun':
      s +=
        sun(300, 70, 34) +
        river +
        drop(200, 150, 0.9, 1) +
        [0, 1, 2, 3, 4]
          .map(i => `<circle cx="${150 + i * 25}" cy="${120 - i * 14}" r="${5 - i * 0.6}" fill="#fff" opacity=".8"/>`)
          .join('');
      break;
    case 'cloud2':
    case 'rain':
      s +=
        '<rect width="400" height="260" fill="#a9b8c6" opacity=".35"/>' +
        cl(120, 40, 1.6).replace('fill="#fff"', 'fill="#dfe6ee"') +
        Array.from(
          { length: 14 },
          (_, i) => `<path d="M${80 + i * 20} ${110 + (i % 3) * 14} l-6 18" stroke="#3f86d8" stroke-width="3" stroke-linecap="round"/>`,
        ).join('') +
        '<rect y="210" width="400" height="50" fill="#8a6a46"/>' +
        plants(false) +
        drop(300, 150, 0.6, 1);
      break;
    case 'farm':
      s +=
        sun(320, 56, 24) +
        '<rect y="210" width="400" height="50" fill="#8a6a46"/>' +
        plants(true) +
        '<path d="M330 210 V150 h40 v60 M320 150 l30 -26 30 26z" fill="#e8483f"/>';
      break;
    case 'tap':
      s += '<rect width="400" height="260" fill="#f2f6f8" opacity=".6"/>' + tap(true) + drop(110, 180, 0.7, 1);
      break;
    case 'save':
      s +=
        '<rect width="400" height="260" fill="#f2f6f8" opacity=".6"/>' +
        tap(false) +
        '<g transform="translate(90 170) rotate(-30)"><rect x="0" y="0" width="90" height="12" rx="6" fill="#3f86d8"/><rect x="62" y="-14" width="26" height="14" rx="3" fill="#fff" stroke="#9ac" /></g>';
      break;
    default:
      s += sun(200, 110, 40) + hills;
  }
  if (k === 'cloud' && st.id === 'drop') return bkScene('cloud2', st);
  /* characters */
  const img = (n, x, b, w, fl) =>
    `<img src="${BUD_IMG[n.split('-')[0]][n.split('-')[1]]}" alt="" class="bk-ch" style="left:${x}%;bottom:${b}%;width:${w}%${fl ? ';transform:scaleX(-1)' : ''}">`;
  const pp = (x, b, w) => `<span class="bk-ch" style="left:${x}%;bottom:${b}%;width:${w}%">${pip(120)}</span>`;
  if (st.id === 'kite') {
    ch =
      {
        sky: pp(16, 8, 26),
        wind: pp(10, 6, 24),
        tree: pp(14, 6, 24),
        fox: img('fox-hello', 22, 8, 30) + pp(66, 6, 20),
        cloud: img('cloud-hello', 22, 48, 34) + pp(8, 6, 22),
        kite: pp(26, 6, 28),
        friends: pp(8, 6, 26) + img('fox-cheer', 36, 6, 30) + img('cloud-cheer', 64, 44, 30),
        end: pp(36, 10, 30),
      }[k] || '';
  }
  if (st.id === 'breath') {
    ch =
      {
        fox: img('fox-hello', 34, 6, 36),
        blocks: img('fox-teach', 4, 8, 30),
        fall: img('fox-hello', 62, 6, 30, 1),
        breath: pp(40, 6, 22) + img('fox-hello', 62, 6, 28, 1),
        calm: img('fox-calm', 30, 4, 40),
        tower: img('fox-cheer', 4, 6, 32),
        end: img('fox-cheer', 8, 6, 30) + pp(60, 8, 24),
      }[k] || '';
  }
  if (st.id === 'drop' && k === 'end') ch = img('cloud-cheer', 8, 10, 34) + pp(60, 8, 24);
  return `<div class="bk-art"><svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>${ch}</div>`;
}

function bkPages(st) {
  const cover = `<div class="bk-cover" style="--bc:${st.c}"><div class="bk-cv-art">${bkScene(st.pages[0][0], st)}</div><p class="bk-lv">${st.lv} story</p><h2 class="bk-t" data-say="${esc(st.title + '.')}">${esc(st.title)}</h2><p class="bk-hint">Tap the corner to turn the page</p></div>`;
  const pages = st.pages.map(
    (p, i) =>
      `<div class="bk-pg">${bkScene(p[0], st)}<p class="bk-t" data-say="${esc(p[1])}">${esc(p[1])}</p><span class="bk-no">${i + 1}</span></div>`,
  );
  const back = `<div class="bk-cover bk-back" style="--bc:${st.c}"><p class="bk-fin">Well done, ${bkName()}!</p><p class="bk-hint">Pick another story any time.</p></div>`;
  return [cover, ...pages, back];
}

/* the fold: the line halfway between the corner's rest and where it is; the flap is the page mirrored across it */
function bkFold(turn, w, h) {
  const x0 = turn.dir === 1 ? w : 0,
    page = [
      { x: x0, y: 0 },
      { x: x0 + w, y: 0 },
      { x: x0 + w, y: h },
      { x: x0, y: h },
    ];
  const dx = turn.at.x - turn.corner.x,
    dy = turn.at.y - turn.corner.y,
    l = Math.hypot(dx, dy);
  if (l < 0.5) return null;
  const n = { x: dx / l, y: dy / l },
    m = { x: (turn.corner.x + turn.at.x) / 2, y: (turn.corner.y + turn.at.y) / 2 };
  const clip = neg => {
    const side = p => {
      const d = (p.x - m.x) * n.x + (p.y - m.y) * n.y;
      return neg ? -d : d;
    };
    const o = [];
    for (let i = 0; i < 4; i++) {
      const a = page[i],
        b = page[(i + 1) % 4],
        da = side(a),
        db = side(b);
      if (da >= 0) o.push(a);
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db);
        o.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      }
    }
    return o;
  };
  const poly = pts =>
    pts.length ? `polygon(${pts.map(p => `${(p.x - x0).toFixed(2)}px ${p.y.toFixed(2)}px`).join(',')})` : 'polygon(0 0)';
  const a = 1 - 2 * n.x * n.x,
    bc = -2 * n.x * n.y,
    dd = 1 - 2 * n.y * n.y,
    k = 2 * (m.x * n.x + m.y * n.y),
    e = a * x0 + k * n.x - x0,
    f = bc * x0 + k * n.y;
  return { front: poly(clip(false)), flap: poly(clip(true)), mx: `matrix(${a},${bc},${bc},${dd},${e},${f})`, pr: Math.min(1, l / (2 * w)) };
}

export function storyStart(id) {
  const st = BOOKS.find(s => s.id === id);
  if (!st) {
    go('learn');
    return;
  }
  flipBook({ title: st.title, pages: bkPages(st), back: 'learn' });
}

/* the page-turning book used by every story and Our World topic. cfg: {title, pages, back, endLabel, onEnd} */
export function flipBook(cfg) {
  const st = { title: cfg.title },
    pages = cfg.pages;
  $('#page').innerHTML =
    `<div class="wrap bk-wrap"><div class="bk-top"><button class="btn kq-back" data-go="${cfg.back || 'learn'}"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 20)}</span> Back</button><h2>${esc(st.title)}</h2>
   <button class="btn sm bk-rd on" id="bkRd" aria-pressed="true">${ic('vol', 16)} <span>Reading to me</span></button></div>
   <div class="bk-frame" id="bkF"><div class="bk-shift" id="bkS"><div class="bk" id="bk"></div></div></div>
   <div class="bk-nav"><button class="bk-nb" id="bkP" aria-label="Previous page">${'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4 6 8l4 4"/></svg>'}</button><span id="bkC" class="tn" aria-live="polite"></span><button class="bk-nb" id="bkN" aria-label="Next page"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m6 4 4 4-4 4"/></svg></button></div>${cfg.endLabel ? `<div class="bk-end" id="bkEnd" hidden><button class="btn pri lg" id="bkEndB">${esc(cfg.endLabel)} ${ic('arrow', 18)}</button></div>` : ''}</div>`;
  const F = $('#bkF'),
    S = $('#bkS'),
    B = $('#bk');
  let single = false,
    spread = 0,
    turn = null,
    size = { w: 0, h: 0 },
    anim = 0,
    committing = false,
    press = null,
    dead = false,
    readOn = true,
    rdId = 0,
    heading = null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const spreads = () => (single ? pages.length : Math.floor(pages.length / 2) + 1);
  const layers = (sp, dir) => {
    if (single) {
      if (dir === 1) return { right: pages[sp + 1], turning: pages[sp], back: '' };
      if (dir === -1) return { right: pages[sp], back: pages[sp - 1] };
      return { right: pages[sp] };
    }
    const L = s => (s > 0 ? pages[2 * s - 1] : undefined),
      Rr = s => pages[2 * s];
    if (!dir) return { left: L(sp), right: Rr(sp) };
    const t = sp + dir;
    return dir === 1
      ? { left: L(sp), right: Rr(t), turning: Rr(sp), back: L(t) }
      : { left: L(t), right: Rr(sp), turning: L(sp), back: Rr(t) };
  };
  const paper = (side, html, cls = '') =>
    `<div class="bk-pp ${side} ${cls}"><div class="bk-in${cls.includes('flap') ? ' mir' : ''}">${html == null ? '' : html}</div><span class="bk-gut"></span></div>`;
  let els = {};
  const build = () => {
    if (dead || !B.isConnected) return;
    const ly = layers(spread, turn && turn.dir);
    B.innerHTML =
      (ly.left !== undefined ? paper('left', ly.left) : '') +
      (ly.right !== undefined ? paper('right', ly.right) : '') +
      (turn && ly.turning !== undefined ? paper(turn.dir === 1 ? 'right' : 'left', ly.turning, 'turn') : '') +
      (turn && ly.back !== undefined ? `<div class="bk-sh">${paper(turn.dir === 1 ? 'right' : 'left', ly.back, 'flap')}</div>` : '');
    els = { turn: $('.bk-pp.turn', B), flap: $('.bk-pp.flap', B), sh: $('.bk-sh', B) };
    const shift = single
      ? -50
      : (() => {
          const l = layers(heading ?? spread);
          return l.left === undefined ? -25 : l.right === undefined ? 25 : 0;
        })();
    S.style.transform = `translateX(${shift}%)`;
    const first = single ? spread + 1 : Math.max(1, 2 * spread),
      last = single ? spread + 1 : Math.min(pages.length, 2 * spread + 1);
    $('#bkC').textContent = (first === last ? first : first + '–' + last) + ' of ' + pages.length;
    $('#bkP').setAttribute('aria-disabled', spread === 0);
    $('#bkN').setAttribute('aria-disabled', spread === spreads() - 1);
    const ce = $('#bkEnd');
    if (ce) ce.hidden = spread !== spreads() - 1;
  };
  const paintFold = () => {
    if (!turn) return;
    const f = bkFold(turn, size.w, size.h);
    if (!f) {
      if (els.turn) els.turn.style.clipPath = '';
      if (els.flap) els.flap.style.visibility = 'hidden';
      return;
    }
    if (els.turn) els.turn.style.clipPath = f.front;
    if (els.flap) {
      els.flap.style.visibility = '';
      els.flap.style.clipPath = f.flap;
      els.flap.style.transform = f.mx;
    }
    if (els.sh) els.sh.style.filter = `drop-shadow(0 ${2 + f.pr * 6}px ${6 + f.pr * 10}px rgba(0,0,0,${0.12 + (1 - f.pr) * 0.1}))`;
  };
  const setTurn = t => {
    const restructure = !turn !== !t || (turn && t && turn.dir !== t.dir);
    turn = t;
    if (restructure) build();
    paintFold();
  };
  const measure = () => {
    const n = F.clientWidth < 560;
    if (n !== single) {
      single = n;
      spread = n ? Math.max(0, 2 * spread - 1) : Math.ceil(spread / 2);
      F.classList.toggle('one', n);
    }
    size = { w: B.clientWidth / 2, h: B.clientHeight };
    build();
  };
  const ro = new ResizeObserver(() => {
    if (!turn) measure();
  });
  ro.observe(F);
  const can = d => (d === 1 ? spread < spreads() - 1 : spread > 0);
  const corner = (d, y) => ({ x: d === 1 ? 2 * size.w : 0, y: y < size.h / 2 ? 0 : size.h });
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    easeOut = t => 1 - Math.pow(1 - t, 3);
  const run = (from, to, complete) => {
    cancelAnimationFrame(anim);
    const s0 = from.at,
      lift = complete ? size.h * 0.14 * (from.corner.y === 0 ? 1 : -1) : 0,
      dur = complete ? 600 : 320,
      t0 = performance.now(),
      nx = spread + from.dir;
    committing = complete;
    if (complete) {
      heading = nx;
      stopRead();
    }
    const f = now => {
      if (dead) return;
      const t = Math.min(1, (now - t0) / dur),
        e = complete ? ease(t) : easeOut(t);
      setTurn({ ...from, at: { x: s0.x + (to.x - s0.x) * e, y: s0.y + (to.y - s0.y) * e + Math.sin(Math.PI * e) * lift } });
      if (t < 1) {
        anim = requestAnimationFrame(f);
        return;
      }
      anim = 0;
      committing = false;
      heading = null;
      if (complete) spread = nx;
      turn = null;
      build();
      if (complete) {
        try {
          sfxPop && sfxPop();
        } catch (e) {}
        readSpread();
      }
    };
    anim = requestAnimationFrame(f);
  };
  const goDir = d => {
    if (!can(d) || !size.w || committing) return;
    if (reduce) {
      spread += d;
      build();
      readSpread();
      return;
    }
    const c = corner(d, size.h);
    run({ dir: d, corner: c, at: { x: c.x - d, y: c.y - 1 } }, { x: c.x - d * 2 * size.w, y: c.y }, true);
  };
  const loc = e => {
    const r = B.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const reach = (p, c) => {
    const within = (p, c2, r) => {
      const dx = p.x - c2.x,
        dy = p.y - c2.y,
        l = Math.hypot(dx, dy);
      return l <= r ? p : { x: c2.x + (dx / l) * r, y: c2.y + (dy / l) * r };
    };
    return within(within(p, { x: size.w, y: c.y }, size.w), { x: size.w, y: c.y === 0 ? size.h : 0 }, Math.hypot(size.w, size.h));
  };
  B.onpointerdown = e => {
    if (e.button !== 0 || !size.w || committing || e.target.closest('button')) return;
    e.preventDefault();
    const p = loc(e),
      back = single && p.x < size.w * 1.3,
      d = p.x >= size.w && !back ? 1 : -1;
    if (!can(d)) return;
    if (reduce) {
      goDir(d);
      return;
    }
    cancelAnimationFrame(anim);
    anim = 0;
    try {
      B.setPointerCapture(e.pointerId);
    } catch (_) {}
    if (single && d === -1) {
      press = { s: p, drag: false, back: true };
      return;
    }
    press = { s: p, drag: false };
    const c = turn && turn.dir === d ? turn.corner : corner(d, p.y);
    setTurn({ dir: d, corner: c, at: turn && turn.dir === d ? turn.at : c });
  };
  B.onpointermove = e => {
    const p = loc(e);
    if (press && press.back) {
      press.drag = press.drag || Math.hypot(p.x - press.s.x, p.y - press.s.y) > 4;
      return;
    }
    if (press && turn) {
      if (!press.drag && Math.hypot(p.x - press.s.x, p.y - press.s.y) < 4) return;
      press.drag = true;
      setTurn({ ...turn, at: reach(p, turn.corner) });
      return;
    }
    if (e.pointerType === 'mouse' && !anim && !reduce) {
      const d = p.x >= size.w ? 1 : -1,
        c = corner(d, p.y),
        near = can(d) && Math.hypot(p.x - c.x, p.y - c.y) < 64;
      if (!near) {
        if (turn) run(turn, turn.corner, false);
        return;
      }
      const tx = p.x - c.x,
        ty = p.y - c.y,
        l = Math.max(1, Math.hypot(tx, ty)),
        lf = Math.min(34, l * 0.6 + 14);
      setTurn({ dir: d, corner: c, at: reach({ x: c.x + (tx / l) * lf, y: c.y + (ty / l) * lf }, c) });
    }
  };
  B.onpointerup = B.onpointercancel = () => {
    const pr = press;
    press = null;
    if (pr && pr.back) {
      if (!pr.drag) goDir(-1);
      return;
    }
    if (!pr || !turn) return;
    const crossed = turn.dir === 1 ? turn.at.x < size.w : turn.at.x > size.w,
      complete = pr.drag ? crossed : true;
    run(turn, complete ? { x: turn.corner.x - turn.dir * 2 * size.w, y: turn.corner.y } : turn.corner, complete);
  };
  B.onpointerleave = () => {
    if (!press && turn && !anim) run(turn, turn.corner, false);
  };
  $('#bkP').onclick = () => goDir(-1);
  $('#bkN').onclick = () => goDir(1);
  const keys = e => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goDir(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goDir(-1);
    }
  };
  document.addEventListener('keydown', keys);
  /* narration: the recorded voice when we have the line, otherwise the nicest voice on the device */
  let au = null;
  const stopRead = () => {
    rdId++;
    try {
      au && au.pause();
    } catch (e) {}
    au = null;
    try {
      speechSynthesis.cancel();
    } catch (e) {}
    $$('.bk-t.rd', B).forEach(x => x.classList.remove('rd'));
    setPipTalk(0);
  };
  const sayOne = (t, done) => {
    const id = rdId,
      url = vpkGet('af_heart', t),
      fin = () => {
        if (id === rdId) done();
      };
    if (calmOpen) {
      stopRead();
      return;
    }
    if (url) {
      au = ttsAu();
      au.src = url;
      au.volume = 0.55;
      au.playbackRate = au.defaultPlaybackRate = 0.82;
      au.preservesPitch = true;
      let fell = false;
      const fb = () => {
        if (fell || id !== rdId) return;
        fell = true;
        dev();
      };
      au.onended = () => {
        if (!fell) fin();
      };
      au.onerror = fb;
      setPipTalk(1);
      au.play().catch(fb);
      return;
    }
    dev();
    function dev() {
      try {
        const u = new SpeechSynthesisUtterance(speakable(t)),
          v = bestVoice();
        if (v) u.voice = v;
        u.rate = 0.74;
        u.volume = 0.55;
        u.pitch = 1.06;
        u.onend = fin;
        u.onerror = e => {
          if (e && e.error === 'interrupted') return;
          fin();
        };
        try {
          speechSynthesis.resume();
        } catch (e) {}
        speechSynthesis.speak(u);
      } catch (e) {
        setTimeout(fin, Math.min(6000, t.length * 70));
      }
    }
  };
  function readSpread() {
    stopRead();
    if (!readOn || dead || calmOpen) return;
    const id = rdId;
    const ts = $$('.bk-pp:not(.turn):not(.flap) .bk-t', B).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    let i = 0;
    const next = () => {
      if (id !== rdId || dead) return;
      $$('.bk-t.rd', B).forEach(x => x.classList.remove('rd'));
      if (i >= ts.length) {
        setPipTalk(0);
        if (can(1))
          setTimeout(() => {
            if (id === rdId && readOn && !dead && !turn && !calmOpen) goDir(1);
          }, 1400);
        else {
          try {
            nfyAdd('story', `${P.name} finished "${st.title}".`);
          } catch (e) {}
          try {
            award(3);
            save();
          } catch (e) {}
        }
        return;
      }
      const el = ts[i++];
      el.classList.add('rd');
      sayOne(el.dataset.say || el.textContent, () => setTimeout(next, 500));
    };
    setTimeout(next, 450);
  }
  $('#bkRd').onclick = () => {
    readOn = !readOn;
    const b = $('#bkRd');
    b.classList.toggle('on', readOn);
    b.setAttribute('aria-pressed', readOn);
    $('span', b).textContent = readOn ? 'Reading to me' : 'Read to me';
    if (readOn) readSpread();
    else stopRead();
  };
  const onCalm = e => {
    if (dead) return;
    if (e.detail && e.detail.on) stopRead();
    else if (readOn && !turn)
      setTimeout(() => {
        if (!dead && !calmOpen) readSpread();
      }, 500);
  };
  addEventListener('ll:calm', onCalm);
  teardowns.push(() => {
    dead = true;
    stopRead();
    removeEventListener('ll:calm', onCalm);
    cancelAnimationFrame(anim);
    ro.disconnect();
    document.removeEventListener('keydown', keys);
  });
  const eb = $('#bkEndB');
  if (eb)
    eb.onclick = () => {
      stopRead();
      cfg.onEnd && cfg.onEnd();
    };
  measure();
  setTimeout(readSpread, 300);
}

/* ---- more books: the classic stories and every Our World topic, as page-turning books ---- */
const bkName = () => esc((P && (P.firstName || String(P.name || '').split(' ')[0])) || 'reader');

function scArt(bg, emo) {
  const B = {
    home: '<rect width="400" height="260" fill="#fbe9d3"/><rect y="200" width="400" height="60" fill="#d9b38c"/><rect x="230" y="40" width="120" height="100" rx="8" fill="#bfe3f6" stroke="#fff" stroke-width="8"/><path d="M290 40V140M230 90H350" stroke="#fff" stroke-width="6"/><rect x="40" y="150" width="90" height="50" rx="8" fill="#e8a27a"/>',
    rain:
      '<rect width="400" height="260" fill="#b9c8d6"/>' +
      Array.from(
        { length: 22 },
        (_, i) => `<path d="M${(i * 41) % 400} ${(i * 29) % 180} l-6 16" stroke="#5a8fc4" stroke-width="3" stroke-linecap="round"/>`,
      ).join('') +
      '<path d="M0 215 Q120 195 250 215 T400 210V260H0Z" fill="#7fae74"/>',
    park: '<rect width="400" height="260" fill="#bfe3f6"/><circle cx="335" cy="55" r="26" fill="#ffd34d"/><path d="M0 200 Q100 170 200 195 T400 188V260H0Z" fill="#9fd58b"/><path d="M0 222 Q130 200 260 222 T400 216V260H0Z" fill="#7fc46c"/><rect x="40" y="120" width="14" height="90" fill="#8a5a3a"/><circle cx="47" cy="110" r="36" fill="#5fae5a"/>',
    shop:
      '<rect width="400" height="260" fill="#d7ecf7"/><rect x="20" y="70" width="90" height="140" fill="#f2b8a2"/><rect x="120" y="40" width="110" height="170" fill="#f6d68a"/><rect x="240" y="80" width="140" height="130" fill="#a9cfe8"/>' +
      [0, 1, 2, 3]
        .map(i => `<rect x="${135 + (i % 2) * 45}" y="${60 + Math.floor(i / 2) * 45}" width="30" height="30" fill="#fff8e1"/>`)
        .join('') +
      '<rect y="210" width="400" height="50" fill="#c9c9c9"/>',
    school:
      '<rect width="400" height="260" fill="#cfe9f6"/><path d="M90 110 L200 50 L310 110Z" fill="#e8483f"/><rect x="100" y="110" width="200" height="100" fill="#f6e3b4"/><rect x="180" y="150" width="40" height="60" fill="#8a5a3a"/>' +
      [0, 1].map(i => `<rect x="${120 + i * 120}" y="130" width="40" height="30" fill="#bfe3f6"/>`).join('') +
      '<rect y="210" width="400" height="50" fill="#9fd58b"/>',
    night:
      '<rect width="400" height="260" fill="#1d2b55"/>' +
      Array.from(
        { length: 24 },
        (_, i) => `<circle cx="${(i * 53) % 400}" cy="${(i * 31) % 170}" r="${1 + (i % 3)}" fill="#fff6c8" opacity=".85"/>`,
      ).join('') +
      '<path d="M0 220 Q120 200 250 220 T400 214V260H0Z" fill="#2c3f6e"/>',
  };
  return `<div class="bk-art"><svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${B[bg] || B.park}</svg><span class="bk-emo" aria-hidden="true">${emo || ''}</span></div>`;
}

export function classicPages(S, lv, c) {
  const cover = `<div class="bk-cover" style="--bc:${c}"><div class="bk-cv-art">${scArt(S.sc[0][0], S.e)}</div><p class="bk-lv">${esc(lv)}</p><h2 class="bk-t" data-say="${esc(S.t + '.')}">${esc(S.t)}</h2><p class="bk-hint">Tap the corner to turn the page</p></div>`;
  const pg = S.sc.map(
    (s, i) =>
      `<div class="bk-pg">${scArt(s[0], s[1])}<p class="bk-t" data-say="${esc(s[2])}">${esc(s[2])}</p><span class="bk-no">${i + 1}</span></div>`,
  );
  const back = `<div class="bk-cover bk-back" style="--bc:${c}"><p class="bk-fin">Well done, ${bkName()}!</p><p class="bk-hint">${S.q ? 'Now answer one little question.' : 'Pick another story any time.'}</p></div>`;
  return [cover, ...pg, back];
}

const WBG = ['#d8efe4', '#fde8cf', '#dcebfa', '#f6e0ea', '#e7e4fb', '#fff1c4'];

export function worldPages(t) {
  const k = WTOP.indexOf(t),
    bg = WBG[k % WBG.length],
    c = ['#3f7a58', '#c47a2c', '#2f7fb0', '#b8507a', '#6a59c4', '#9a7a14'][k % 6];
  const art = s =>
    `<div class="bk-art" style="background:${bg}">${WEMO[t.id] ? `<span class="bk-emo" aria-hidden="true">${WEMO[t.id]}</span>` : ''}<span class="bk-ico${WEMO[t.id] ? ' sm' : ''}" aria-hidden="true">${ic(s, 64)}</span></div>`;
  const cover = `<div class="bk-cover" style="--bc:${c}"><div class="bk-cv-art"><div class="bk-art" style="background:${bg}">${WEMO[t.id] ? `<span class="bk-emo">${WEMO[t.id]}</span>` : `<span class="bk-ico">${wico(t.ic, 120)}</span>`}</div></div><p class="bk-lv">Our world</p><h2 class="bk-t" data-say="${esc(t.n + '.')}">${esc(t.n)}</h2><p class="bk-hint">${esc(t.d || '')}</p></div>`;
  const pg = t.slides.map(
    (s, i) =>
      `<div class="bk-pg">${art(s[0])}<p class="bk-t" data-say="${esc(s[1])}">${esc(s[1])}</p><span class="bk-no">${i + 1}</span></div>`,
  );
  const back = `<div class="bk-cover bk-back" style="--bc:${c}"><p class="bk-fin">Well done, ${bkName()}!</p><p class="bk-hint">Ready for a quick quiz?</p></div>`;
  return [cover, ...pg, back];
}

export function storyShelf() {
  return `<h3 class="kq-h">Story time</h3><div class="bk-shelf">${BOOKS.map(s => `<button class="bk-sb" data-go="learn-story-${s.id}" style="--bc:${s.c}" aria-label="${esc(s.title)}. A ${s.lv} story, read aloud."><span class="bk-sb-art">${bkScene(s.pages[0][0], s)}</span><span class="bk-sb-t"><small>${s.lv} story</small><b>${esc(s.title)}</b><span>${ic('vol', 14)} Read to me</span></span></button>`).join('')}</div>`;
}
