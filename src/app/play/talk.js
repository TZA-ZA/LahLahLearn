import { escKey, overlayClose, withPage } from '../core/overlay.js';
import { sp } from '../core/buddy.js';
import { $, $$, clamp, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { R } from '../core/routes.js';
import { G } from '../core/state.js';
import { touchDay } from '../family/stars.js';
import { LANG, tr, trAs } from '../i18n/translate.js';
import { say } from '../voice/say.js';

export const W = {
  want: ['\u{1F449}', 'I want'],
  more: ['➕', 'more'],
  help: ['\u{1F91D}', 'help'],
  stop: ['✋', 'stop'],
  yes: ['\u{1F44D}', 'yes'],
  no: ['\u{1F44E}', 'no'],
  done: ['✅', 'all done'],
  water: ['\u{1F4A7}', 'water'],
  milk: ['\u{1F95B}', 'milk'],
  apple: ['\u{1F34E}', 'apple'],
  bread: ['\u{1F35E}', 'bread'],
  rice: ['\u{1F35A}', 'rice'],
  hungry: ['\u{1F37D}️', 'hungry'],
  ball: ['⚽', 'ball'],
  run: ['\u{1F3C3}', 'run'],
  friend: ['\u{1F9D1}‍\u{1F91D}‍\u{1F9D1}', 'friend'],
  play: ['\u{1F938}', 'play'],
  tired: ['\u{1F634}', 'tired'],
  book: ['\u{1F4D6}', 'book'],
  pencil: ['✏️', 'pencil'],
  teacher: ['\u{1F469}‍\u{1F3EB}', 'teacher'],
  listen: ['\u{1F442}', 'listen'],
  quiet: ['\u{1F92B}', 'quiet'],
  toilet: ['\u{1F6BB}', 'toilet'],
  sleep: ['\u{1F6CF}️', 'sleep'],
  light: ['\u{1F4A1}', 'light'],
  story: ['\u{1F4DA}', 'story'],
  hug: ['\u{1F917}', 'hug'],
  cold: ['\u{1F976}', 'cold'],
  hot: ['\u{1F975}', 'hot'],
  happy: ['\u{1F60A}', 'happy'],
  sad: ['\u{1F622}', 'sad'],
  angry: ['\u{1F620}', 'angry'],
  loud: ['\u{1F50A}', 'too loud'],
  hurts: ['\u{1F915}', 'it hurts'],
};

export const CTX = {
  Kitchen: ['water', 'milk', 'apple', 'bread', 'rice', 'hungry'],
  Playground: ['ball', 'run', 'friend', 'play', 'water', 'tired'],
  Classroom: ['book', 'pencil', 'teacher', 'listen', 'quiet', 'toilet'],
  Bedroom: ['sleep', 'light', 'story', 'hug', 'cold', 'hot'],
};

const suggestPlace = () => {
  const h = new Date().getHours();
  return (h >= 6 && h < 9) || h === 12 || (h >= 18 && h < 19)
    ? ['Kitchen', 'it is mealtime']
    : h >= 9 && h < 15
      ? ['Classroom', 'it is school time']
      : h >= 15 && h < 18
        ? ['Playground', 'it is play time']
        : ['Bedroom', 'it is quiet time'];
};

let talkPlace = null;

let sentence = [];

/* what was tapped, in the language of the app: a sentence that is written down, or else word by word */
function spoken() {
  const words = sentence.map(id => W[id][1]),
    all = words.join(' '),
    known = tr(all);
  if (LANG === 'en' || known !== all) return known;
  if (LANG === 'ms') return words.map(w => tr(w)).join(' ');
  return words.map((w, i) => (i && sentence[i - 1] !== 'want' ? '，' : '') + tr(w)).join('');
}

function pageTalk() {
  const [sp0] = suggestPlace();
  if (!talkPlace) talkPlace = sp0;
  const draw = () => {
    const cards = ids =>
      ids
        .map(
          id =>
            `<button class="pcard" data-w="${id}"><span class="e" aria-hidden="true">${W[id][0]}</span><span class="l">${W[id][1]}</span></button>`,
        )
        .join('');
    $('#page').innerHTML = `<div class="wrap stack" style="gap:20px"><h2>${sp('Talk with pictures')}</h2>
     <div class="strip" id="strip" aria-live="polite">${sentence.length ? sentence.map(id => `<span class="wd"><span aria-hidden="true">${W[id][0]}</span> ${W[id][1]}</span>`).join('') : '<span class="muted">Tap pictures</span>'}</div>
     <div class="row"><button class="btn" data-go="signs">Hand signs</button><button class="btn pri" id="sp"${sentence.length ? '' : ' disabled'}>${ic('vol', 17)} Say it</button><button class="btn sun" id="sh"${sentence.length ? '' : ' disabled'}>Show someone</button><button class="btn ghost" id="bk"${sentence.length ? '' : ' disabled'}>Delete last</button><button class="btn ghost" id="cl" data-notr${sentence.length ? '' : ' disabled'}>${trAs('Clear', 'Clear all')}</button></div>
     <div class="stack" style="gap:10px"><h3>Where are you?</h3><div class="chipbar">${Object.keys(CTX)
       .map(p => `<button data-p="${p}" aria-pressed="${p === talkPlace}">${p}</button>`)
       .join('')}</div><p class="muted small">Place: ${sp0}</p></div>
     <div class="cards">${cards(CTX[talkPlace])}</div>
     <h3>Always here</h3><div class="cards">${cards(['want', 'more', 'help', 'stop', 'yes', 'no', 'done'])}</div>
     <h3>Feelings</h3><div class="cards">${cards(['happy', 'sad', 'angry', 'loud', 'hurts'])}</div></div>`;
    $$('[data-p]').forEach(
      b =>
        (b.onclick = () => {
          talkPlace = b.dataset.p;
          draw();
        }),
    );
    $$('[data-w]').forEach(
      b =>
        (b.onclick = () => {
          if (sentence.length < 8) sentence.push(b.dataset.w);
          draw();
          // a child who shows that something hurts can point at the place, and tell the family from there
          if (b.dataset.w === 'hurts') import('../../features/hurt/ask').then(m => m.askWhere()).catch(e => console.warn(e));
        }),
    );
    $('#sp').onclick = () => {
      if (!say(spoken())) toast('Your device cannot read aloud here. Use Show someone.');
      G.speaks++;
      G.mastery.talk = clamp(G.mastery.talk + 0.5, 5, 99);
      touchDay();
      save();
    };
    $('#sh').onclick = () => {
      $('#overlay').innerHTML =
        `<div class="showbig" role="dialog" aria-modal="true" aria-label="Sentence"><div class="stack" style="align-items:center;gap:30px"><div class="t">${sentence.map(id => `<span>${W[id][0]} ${W[id][1]}</span>`).join('')}</div><button class="btn lg" id="sbc">Close</button></div></div>`;
      $('#sbc').onclick = overlayClose;
      $('#sbc').focus();
      document.addEventListener('keydown', escKey, true);
      withPage(overlayClose);
    };
    $('#bk').onclick = () => {
      sentence.pop();
      draw();
    };
    $('#cl').onclick = () => {
      sentence = [];
      draw();
    };
  };
  draw();
}

export function init() {
  R.talk = pageTalk;
}
