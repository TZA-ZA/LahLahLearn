import { $, $$, esc, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { P } from '../core/state.js';
import { EMO_SC } from './scenes.js';
import { tr } from '../i18n/translate.js';

/* ===== Grow every day: feelings in real life, my interests, talking, daily life ===== */
export const FACE = {
  happy: ['😊', 'Happy'],
  sad: ['😢', 'Sad'],
  angry: ['😠', 'Angry'],
  scared: ['😨', 'Scared'],
  excited: ['🤩', 'Excited'],
  worried: ['😟', 'Worried'],
  lonely: ['🥺', 'Lonely'],
  frustrated: ['😤', 'Frustrated'],
  proud: ['😌', 'Proud'],
  tired: ['😴', 'Tired'],
};

/* ---- names in stories: parents choose what their child calls them, and can make their child the hero ---- */
const HERO = {
  friend: ['Kai', 'm'],
  parade: ['Noah', 'm'],
  school: ['Mia', 'f', 1],
  ball: ['Ben', 'm'],
  ice: ['Sam', 'n'],
  puppy: ['Leo', 'm'],
  toy: ['Mia', 'f'],
  loud: ['Ava', 'f'],
  party: ['Noah', 'm'],
  alone: ['Zoe', 'f'],
  wait: ['Ben', 'm'],
  test: ['Lily', 'f'],
};

const STORY_FRIEND = { friend: 'Lily' };

export function nmGet() {
  return Object.assign({ hero: false, main: '', second: '', third: '', mum: '', dad: '', gran: '', friend: '' }, (P && P.names) || {});
}

/* the other people in a story, in the order they first appear: a friend, then grown-ups */
const STORY_CAST = ['Mum', 'Dad', 'Grandma', 'Grandpa', 'Teacher'];

function storyCast(S) {
  const all = [S.t]
      .concat(...S.sc.map(x => x))
      .concat(S.q ? [S.q[0]] : [])
      .join(' '),
    seen = [];
  const cand = (STORY_FRIEND[S.id] ? [STORY_FRIEND[S.id]] : []).concat(STORY_CAST);
  cand
    .map(w => [w, all.search(new RegExp('\\b' + w + '\\b'))])
    .filter(x => x[1] >= 0)
    .sort((a, b) => a[1] - b[1])
    .forEach(x => seen.push(x[0]));
  return seen;
}

export function nmFam(t) {
  const N = nmGet();
  if (typeof t !== 'string') return t;
  if (N.mum) t = t.replace(/\bMum\b/g, N.mum);
  if (N.dad) t = t.replace(/\bDad\b/g, N.dad);
  if (N.gran) t = t.replace(/\bGrandma\b/g, N.gran);
  return t;
}

function nmPron(t, to) {
  if (to === 'f')
    return t.replace(
      /\b(He|he|Him|him|His|his|Himself|himself)\b/g,
      w => ({ He: 'She', he: 'she', Him: 'Her', him: 'her', His: 'Her', his: 'her', Himself: 'Herself', himself: 'herself' })[w],
    );
  return t
    .replace(/\b(She|she|Herself|herself)\b/g, w => ({ She: 'He', she: 'he', Herself: 'Himself', herself: 'himself' })[w])
    .replace(/\b(Her|her)\b(\s+(?:make|to|go|feel|and|so)\b|[.,!?])?/g, (m, w, nx) => {
      const obj = !!nx;
      const r = obj ? (w === 'Her' ? 'Him' : 'him') : w === 'Her' ? 'His' : 'his';
      return r + (nx || '');
    });
}

export function nmStory(S) {
  if (!S || !P) return S;
  const N = nmGet(),
    h = HERO[S.id],
    g = P.gender === 'girl' ? 'f' : P.gender === 'boy' ? 'm' : '';
  const kid = (P.firstName || P.name || '').trim().split(/\s+/)[0],
    cast = storyCast(S),
    sub = [];
  /* main character: the child (pronouns follow the child) or any name the family picked */
  let useHero = N.hero && h && kid && (h[1] === 'n' || (g && (g === h[1] || !h[2])));
  if (h && !useHero && N.main) sub.push([h[0], N.main]);
  if (cast[0] && N.second) sub.push([cast[0], N.second]);
  if (cast[1] && N.third) sub.push([cast[1], N.third]);
  const fx = t => {
    if (typeof t !== 'string') return t;
    sub.forEach(([a, b]) => {
      t = t.replace(new RegExp('\\b' + a + '\\b', 'g'), '\u0001' + b + '\u0002');
    });
    t = t.replace(/[\u0001\u0002]/g, '');
    if (!N.second && !N.third) {
      t = nmFam(t);
      if (N.friend && STORY_FRIEND[S.id]) t = t.replace(new RegExp('\\b' + STORY_FRIEND[S.id] + '\\b', 'g'), N.friend);
    }
    if (useHero) {
      t = t.replace(new RegExp('\\b' + h[0] + '\\b', 'g'), kid);
      if (h[1] !== 'n' && g && g !== h[1]) t = nmPron(t, g);
    }
    return t;
  };
  const C = Object.assign({}, S, { t: fx(S.t), sc: S.sc.map(x => x.map(fx)) });
  if (S.q) C.q = [fx(S.q[0]), S.q[1].map(fx), S.q[2]];
  if (S.help) C.help = S.help.map(x => [fx(x[0]), x[1]]);
  return C;
}

export function namesHTML() {
  const N = nmGet(),
    kid = esc((P.firstName || P.name || '').split(' ')[0]) || tr('your child');
  const f = (k, l, ph, hint, dis) =>
    `<label class="nm-f${dis ? ' off' : ''}"><b>${l}</b><input class="in" data-nm="${k}" maxlength="24" placeholder="${ph}" value="${esc(N[k] || '')}" ${dis ? 'disabled' : ''}><small class="muted">${hint}</small></label>`;
  return `<div class="card stack nm-card" style="gap:14px"><div class="row" style="gap:12px;flex-wrap:nowrap"><span class="nm-ic" aria-hidden="true">${ic('book', 22)}</span><div class="stack" style="gap:2px"><b>Names in stories</b><span class="muted small">Give the people in every story any names you like. Leave a box empty to keep the story's own name.</span></div></div>
   <label class="row nm-hero" style="justify-content:space-between;gap:12px;flex-wrap:nowrap"><span><b>Make ${kid} the main character</b><br><span class="muted small">Every story is about ${kid}.</span></span><input type="checkbox" data-nm="hero" ${N.hero ? 'checked' : ''}></label>
   <div class="nm-grid">${f('main', 'Main character', 'Kai', 'The hero of each story', N.hero)}${f('second', 'Second character', 'Aunty May', 'A friend or grown-up who helps')}${f('third', 'Third character', 'Grandpa', 'Someone else in the story')}</div>
   <div class="nm-pv"><span class="muted small">${tr('Example')}</span><p id="nmPv"></p></div>
   <div class="row"><button class="btn pri" id="nmSave">${ic('check', 16)} Save names</button></div></div>`;
}

export function namesBind(box) {
  const pv = () => {
    const N = Object.assign({}, P.names || {});
    $$('[data-nm]', box).forEach(x => (N[x.dataset.nm] = x.type === 'checkbox' ? x.checked : x.value.trim()));
    const mi = $('[data-nm=main]', box);
    if (mi) {
      mi.disabled = !!N.hero;
      mi.closest('.nm-f').classList.toggle('off', !!N.hero);
    }
    const old = P.names;
    P.names = N;
    const S = nmStory(EMO_SC.find(x => x.id === 'test'));
    P.names = old;
    const e = $('#nmPv', box);
    if (e) e.textContent = S.sc[0][2] + ' ' + S.sc[3][2];
  };
  $$('[data-nm]', box).forEach(x => (x.oninput = x.onchange = pv));
  pv();
  const b = $('#nmSave', box);
  if (b)
    b.onclick = () => {
      const N = Object.assign({}, P.names || {});
      $$('[data-nm]', box).forEach(
        x => (N[x.dataset.nm] = x.type === 'checkbox' ? x.checked : x.value.replace(/[<>]/g, '').trim().slice(0, 24)),
      );
      P.names = N;
      save(true);
      toast(tr('Names saved.'));
    };
}
