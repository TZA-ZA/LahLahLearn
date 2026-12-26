import { pip } from './buddy.js';
import { $, $$, lsSet } from './dom.js';
import { ic } from './icons.js';
import { cur } from './routes.js';
import { P } from './state.js';
import { tr } from '../i18n/translate.js';
import { mpOn } from '../motion/primitives.js';
import { curArg } from '../pip/config.js';
import { say } from '../voice/say.js';

/* Pip guide: a small "?" on each page with 3 short steps. Shows once by itself the first time. */
export const GUIDE = {
  dashboard: ['Your page', ['Press Learn to start a lesson.', 'Press My World to walk around and play.', 'Press Calm if you need a rest.']],
  learn: [
    'Learn',
    [
      'Press Start for your next lesson.',
      'Lessons open one by one. Finish one to open the next.',
      'Ready to move up? Try the exam at the bottom.',
    ],
  ],
  make: [
    'Create and move',
    ['Pick a card to draw, read, sing or move.', 'Press the speaker to listen.', 'Take your time. Stop whenever you like.'],
  ],
  grow: ['Grow every day', ['Watch the story, then pick the answer.', 'Tick each step in a routine.', 'Take your time. Pip is with you.']],
  lesson: [
    'This lesson',
    ['Press Hear it to listen.', 'Use the arrows to go next.', 'Press Watch lesson to see it like a video. It pauses if you look away.'],
  ],
  game: [
    'This game',
    [
      'Read the question. Press the speaker to hear it.',
      'Tap the answer you think is right.',
      'Wrong is okay. Pip will help you try again.',
    ],
  ],
  island: [
    'My World',
    [
      'Walk anywhere with the arrow keys, WASD or the stick. Or tap the ground.',
      'Today’s trail has 3 stops. Tap Walk there and your buddy goes by itself.',
      'Finish all 3 stops for a new flower. A new trail opens every day.',
    ],
  ],
  play: ['Games', ['Pick a game.', 'Take your time. There is no timer.', 'Press Back when you want to stop.']],
  study: ['Study with Pip', ['Choose how long to study.', 'Press Start. Pip studies with you.', 'You can take a calm break any time.']],
  together: [
    'Leaderboard',
    ['See stars from all the children.', 'Your stars come from lessons and games.', 'Be kind. Everyone is learning.'],
  ],
  care: [
    'Care Circle',
    ['This page is for parents and carers.', 'See time, focus and calm breaks.', 'Tracking is only on if you turn it on.'],
  ],
  signs: ['Hand signs', ['Pick a word or a letter.', 'Look at the picture and read how to sign it.', 'Practise with Pip.']],
  talk: ['Talk', ['Tap a picture to say it.', 'Build a sentence with pictures.', 'Pip says it out loud.']],
  world: ['Our World', ['Read each short card.', 'Try the small activity.', 'Take a break whenever you like.']],
  profile: [
    'My page',
    ['See your stars and your helpers.', 'Turn the camera and breathing helpers on or off.', 'Change how things look in Settings.'],
  ],
};

export const guideKey = () => {
  if (cur === 'explore') return curArg === 'island' ? 'island' : 'game';
  if (cur === 'learn')
    return !curArg
      ? 'learn'
      : curArg.startsWith('grow-')
        ? 'grow'
        : curArg.startsWith('make-')
          ? 'make'
          : curArg.startsWith('discover')
            ? 'lesson'
            : curArg.startsWith('story-')
              ? ''
              : 'game';
  return GUIDE[cur] ? cur : '';
};

export function guideClose() {
  const g = $('#guidepop');
  if (g) g.remove();
  const b = $('#guidebtn');
  if (b) b.setAttribute('aria-expanded', 'false');
}

/* a tiny looping "how to" video for each guide: a finger shows each step on a mini screen while the matching step lights up */
const GD_SCENE = {
  dashboard: 'play',
  learn: 'play',
  study: 'play',
  lesson: 'pick',
  game: 'pick',
  grow: 'pick',
  world: 'pick',
  island: 'keys',
  talk: 'cards',
  make: 'cards',
  play: 'cards',
  together: 'cards',
  care: 'cards',
  profile: 'cards',
  signs: 'cards',
};

function guideDemo(k) {
  const sc = GD_SCENE[k] || 'cards';
  const body = {
    play: `<b class="gd-t gd-play" style="left:50%;top:44%">▶</b><span class="gd-t gd-dots" style="left:50%;top:80%"><i></i><i></i><i></i><i></i></span><b class="gd-t gd-medal" style="left:86%;top:80%">🏅</b>`,
    pick: `<span class="gd-t gd-q" style="left:50%;top:20%">🔊 ? ? ?</span><span class="gd-opts"><i class="gd-o" style="left:22%"></i><i class="gd-t gd-o ok" style="left:50%"></i><i class="gd-o" style="left:78%"></i></span><b class="gd-t gd-nx" style="left:84%;top:86%">➜</b>`,
    cards: `<i class="gd-t gd-c" style="left:24%;top:50%;--c:#ffd36b"></i><i class="gd-t gd-c" style="left:50%;top:50%;--c:#ff9fb3"></i><i class="gd-t gd-c" style="left:76%;top:50%;--c:#8fd3ff"></i>`,
    keys: `<span class="gd-t gd-keys" style="left:22%;top:66%"><i>▲</i><i>◀</i><i>▼</i><i>▶</i></span><b class="gd-t gd-sign" style="left:58%;top:40%">🪧</b><b class="gd-t gd-fl" style="left:84%;top:66%">🌸</b><b class="gd-kid">🙂</b>`,
  }[sc];
  return `<div class="gd" data-scene="${sc}" data-st="0" aria-hidden="true"><div class="gd-scr">${body}<svg class="gd-f" viewBox="0 0 24 24"><path d="M9 11V5a1.5 1.5 0 013 0v5l1-.2V4a1.5 1.5 0 013 0v6l1 .1V6a1.5 1.5 0 013 0v8c0 4-2.5 7-6.5 7S8 19 6.5 16L4 11.6a1.6 1.6 0 012.6-1.8z" fill="#fff" stroke="#1d2a3a" stroke-width="1.4" stroke-linejoin="round"/></svg></div><span class="gd-lbl">▶ How it works</span></div>`;
}

function guideDemoRun(d) {
  const g = $('.gd', d);
  if (!g) return;
  const ts = $$('.gd-t', g),
    f = $('.gd-f', g),
    li = $$('ol li', d);
  let st = 0;
  const show = () => {
    if (!g.isConnected) {
      clearInterval(iv);
      return;
    }
    const t = ts[st % ts.length];
    g.dataset.st = st % 3;
    ts.forEach(x => x.classList.toggle('on', x === t));
    li.forEach((x, i) => x.classList.toggle('on', i === st % 3));
    f.style.left = t.style.left;
    f.style.top = t.style.top;
    f.classList.remove('tap');
    void f.offsetWidth;
    f.classList.add('tap');
    st++;
  };
  show();
  const iv = setInterval(show, 2600);
}

export function guideOpen(k) {
  guideClose();
  const G0 = GUIDE[k];
  if (!G0) return;
  lsSet('ll.g.' + k, '1');
  const d = document.createElement('div');
  d.id = 'guidepop';
  d.className = 'guidepop';
  d.setAttribute('role', 'dialog');
  d.setAttribute('aria-label', 'Guide');
  d.innerHTML = `<div class="gp-h"><span class="gp-pip" aria-hidden="true">${pip(52)}</span><b>${tr(G0[0])}</b><button class="gp-x" aria-label="Close">${ic('x', 16)}</button></div>${guideDemo(k)}<ol>${G0[1].map(s => `<li>${tr(s)}</li>`).join('')}</ol><button class="btn pri sm" id="gpok">Got it</button>`;
  {
    const q = $('#qtool');
    q ? q.insertBefore(d, q.firstChild) : document.body.appendChild(d);
  }
  $('#guidebtn') && $('#guidebtn').setAttribute('aria-expanded', 'true');
  if (mpOn())
    d.animate(
      [
        { clipPath: 'inset(100% 0 0 0 round 24px)', opacity: 0, transform: 'translateY(10px)' },
        { clipPath: 'inset(0 0 0 0 round 24px)', opacity: 1, transform: 'none' },
      ],
      { duration: 520, easing: 'cubic-bezier(.34,1.4,.64,1)' },
    );
  $('.gp-x', d).onclick = guideClose;
  $('#gpok', d).onclick = guideClose;
  guideDemoRun(d);
  if (P && P.prefs.voice) say([G0[0] + '.', ...G0[1]].map(x => tr(x)).join(' '));
}
