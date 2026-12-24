import { $, $$, esc, shuffle } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { go } from '../core/router.js';
import { DANCES, MK_HUB, SONGS, STORIES } from './content.js';
import { drawStart } from './drawing.js';
import { MOVES, MOVE_TAGS } from './movement.js';
import { TUNES, actStart, sceneShow } from './songs.js';
import { writeStart } from './writing.js';
import { recordAnswer, starTxt } from '../family/stars.js';
import { growCard, growDone, growMark, growShell } from '../grow/grow.js';
import { nmStory } from '../grow/story-names.js';
import { confettiAt } from '../learn/star-rush.js';
import { sfxStar } from '../sound/effects.js';
import { classicPages, flipBook } from '../stories/books.js';
import { say } from '../voice/say.js';
import { backBtn } from '../world/goals.js';

let MKS;

export const ACTS = [
  ['😊', 'Show a happy face', 'Smile big. Show your teeth. Clap your hands.'],
  ['😢', 'Show a sad face', 'Make your mouth turn down. Rub your eyes.'],
  ['😠', 'Show an angry face', 'Frown. Squeeze your fists. Then take a deep breath!'],
  ['😴', 'Be a sleepy bear', 'Yawn. Stretch. Close your eyes slowly.'],
  ['🐘', 'Be a big elephant', 'Stomp slowly. Swing your arm like a trunk.'],
  ['🌳', 'Be a tall tree', 'Stand tall. Wave your arms in the wind.'],
  ['🍦', 'Eat a pretend ice cream', 'Lick it. Oh no, it is cold! Say, "Yum!"'],
  ['👋', 'Meet a new friend', 'Wave. Say hello. Say your name.'],
  ['🚗', 'Drive a pretend car', 'Hold the steering wheel. Beep, beep!'],
  ['🧑‍🍳', 'Be a chef', 'Stir the pot. Taste it. Say, "Delicious!"'],
  ['🦸', 'Be a kind superhero', 'Help someone. Say, "Can I help you?"'],
  ['🎤', 'Be a singer', 'Hold a pretend microphone. Sing a little song.'],
];

const SPORTS = [
  {
    id: 'football',
    t: 'Football',
    e: '⚽',
    bg: 'park',
    sc: [
      ['⚽🧒', 'Stand behind the ball. Look at the ball.'],
      ['🦶⚽', 'Use the inside of your foot. Tap the ball gently.'],
      ['⚽➡️🧒', 'Pass to a friend. Aim at their feet.'],
      ['🛑⚽', 'Stop the ball with the bottom of your foot.'],
      ['🥅⚽', 'Kick towards the goal. Strong but kind.'],
      ['🤝😄', 'Play fair. Shake hands at the end.'],
    ],
  },
  {
    id: 'swim',
    t: 'Swimming (water safety)',
    e: '🏊',
    bg: 'pool',
    sc: [
      ['👩‍🦺🧒', 'Always swim with a grown-up watching.'],
      ['🚿🧒', 'Take a shower first. Put on your swimsuit.'],
      ['🧒💧', 'Walk slowly at the pool. Do not run.'],
      ['🫧🧒', 'Blow bubbles in the water. Hum a tune.'],
      ['🧒🏊', 'Kick your legs. Hold the side or a float.'],
      ['🧒😄', 'Float on your back. Breathe slowly. Great job!'],
    ],
  },
  {
    id: 'badminton',
    t: 'Badminton',
    e: '🏸',
    bg: 'court',
    sc: [
      ['🏸🧒', 'Hold the racket like a handshake.'],
      ['🧒🏸', 'Stand with your feet apart. Knees a little bent.'],
      ['🏸⬆️', 'Drop the shuttle. Hit it up gently.'],
      ['👀🏸', 'Watch the shuttle all the way.'],
      ['🏸🧒🧑', 'Hit it over the net to a friend.'],
      ['🤝😄', 'Say, "Good shot!" and shake hands.'],
    ],
  },
  {
    id: 'run',
    t: 'Running',
    e: '🏃',
    bg: 'park',
    sc: [
      ['👟🧒', 'Put on your running shoes. Tie the laces.'],
      ['🧒🤸', 'Warm up. Stretch your legs and arms.'],
      ['🏃💨', 'Start slowly. Swing your arms.'],
      ['🫁🏃', 'Breathe in your nose, out your mouth.'],
      ['🏁🏃', 'Run to the line. Keep your own pace.'],
      ['💧😄', 'Drink water. Walk slowly to cool down.'],
    ],
  },
  {
    id: 'cycle',
    t: 'Cycling',
    e: '🚲',
    bg: 'park',
    sc: [
      ['⛑️🧒', 'Always wear your helmet. Click the strap.'],
      ['🚲🧒', 'Sit on the seat. Feet can touch the ground.'],
      ['🦶🚲', 'Push one pedal down. Then the other.'],
      ['👀🚲', 'Look ahead. Hold the handlebars.'],
      ['✋🚲', 'Squeeze the brakes to stop.'],
      ['🛣️🧒', 'Ride only in safe places with a grown-up.'],
    ],
  },
  {
    id: 'rope',
    t: 'Skipping Rope',
    e: '🪢',
    bg: 'school',
    sc: [
      ['🪢🧒', 'Hold the handles. The rope is behind you.'],
      ['🔄🪢', 'Swing the rope over your head.'],
      ['🦘🪢', 'Jump when the rope reaches your feet.'],
      ['🧒🔢', 'Count your jumps. 1, 2, 3…'],
      ['🎵🪢', 'Jump to a happy beat.'],
      ['😄🧒', 'Rest. Drink water. Try again.'],
    ],
  },
  {
    id: 'basket',
    t: 'Basketball',
    e: '🏀',
    bg: 'court',
    sc: [
      ['🏀🧒', 'Hold the ball with both hands.'],
      ['⬇️🏀', 'Bounce the ball. Push it down.'],
      ['🏀🏃', 'Bounce and walk. Keep your head up.'],
      ['🏀🧑', 'Pass with both hands to a friend.'],
      ['🏀🧺', 'Look at the hoop. Bend your knees. Shoot!'],
      ['🤝🏀', 'Cheer for everyone. Good game!'],
    ],
  },
  {
    id: 'yoga',
    t: 'Yoga stretches',
    e: '🧘',
    bg: 'night',
    sc: [
      ['🧘', 'Sit with your legs crossed. Hands on knees.'],
      ['🐱', 'Cat pose: round your back like a cat.'],
      ['🐶', 'Dog pose: bottom up, hands down.'],
      ['🌳', 'Tree pose: stand on one foot. Arms up.'],
      ['🐍', 'Snake pose: lie on your tummy. Lift your head.'],
      ['😌', 'Rest. Breathe in. Breathe out.'],
    ],
  },
];

const MK_DESC = {
  move: 'Watch the video, then copy the move. Good for calm, focus, balance and strength.',
  story: 'Read along. Pip reads each page to you.',
  sing: 'Sing along. Pip says each line, then it is your turn.',
  dance: 'Follow the moves. Move your body with Pip.',
  sport: 'Learn how to play, one small step at a time.',
};

export function mkStart(arg) {
  const [k, ...r] = arg.split('-'),
    id = r.join('-');
  if (k === 'draw') return drawStart();
  if (k === 'write') return writeStart(id);
  if (k === 'act') return actStart();
  if (MKS[k]) return id ? mkShow(k, id) : mkList(k);
  go('learn');
}

function mkList(k) {
  const L = MKS[k],
    title = { story: 'Stories', sing: 'Sing along', dance: 'Dance', sport: 'Sports', move: 'Move breaks' }[k],
    hub = MK_HUB.find(x => x[0] === k);
  if (!L || !hub) return go('learn');
  const dn = L.filter(x => growDone('mk', k + x.id)).length;
  $('#page').innerHTML = growShell(
    title,
    'learn',
    `<div class="gr-list">${L.map((s, i) => growCard('learn-make-' + k + '-' + s.id, s.e, s.t, k === 'story' ? 'Story · ' + s.sc.length + ' pages' : k === 'sing' ? 'Song · ' + s.sc.length + ' lines' : k === 'dance' ? 'Dance · ' + s.sc.length + ' moves' : k === 'move' ? (MOVE_TAGS[s.tag] || ['Move'])[0] + ' · ' + s.sc.length + ' steps' : 'How to play · ' + s.sc.length + ' steps', growDone('mk', k + s.id), i)).join('')}</div>`,
    { e: hub[5], sub: MK_DESC[k], c: hub[4], done: dn, total: L.length },
  );
}

function mkShow(k, id) {
  const S = k === 'story' ? nmStory(MKS[k].find(x => x.id === id)) : MKS[k].find(x => x.id === id);
  if (!S) return mkList(k);
  const scenes = S.sc.map(s => (k === 'sport' ? [S.bg, s[0], s[1], ''] : s));
  const idx = MKS[k].findIndex(x => x.id === id),
    nxt = MKS[k][(idx + 1) % MKS[k].length];
  const after = box => {
    const first = growMark('mk', k + id, 4);
    const fin = (ok, msg) => `<div class="fb"><strong>${msg}</strong><span>${first ? starTxt() : 'Well done.'}</span></div>`;
    if (S.q) {
      const [q, ops, ci] = S.q;
      box.innerHTML = `<div class="card stack" style="gap:14px"><h3>${esc(q)}</h3><div class="gr-opts">${shuffle(
        ops.map((o, i) => [o, i === ci]),
      )
        .map(([o, g]) => `<button class="qopt" data-g="${g ? 1 : 0}">${esc(o)}</button>`)
        .join('')}</div><div id="mkfb" aria-live="polite"></div></div>`;
      say(q);
      $$('.qopt', box).forEach(
        b =>
          (b.onclick = () => {
            const ok = b.dataset.g === '1';
            recordAnswer('know', ok);
            if (ok) {
              $$('.qopt', box).forEach(x => (x.disabled = true));
              b.classList.add('right');
              $('#mkfb').innerHTML =
                fin(1, 'Yes! Great reading.') +
                `<div class="row"><button class="btn pri" data-go="learn-make-${k}-${nxt.id}">Next ${ic('arrow', 17)}</button><button class="btn" data-go="learn-make-${k}">All</button></div>`;
              sfxStar(4, true);
              confettiAt(innerWidth / 2, innerHeight / 2);
            } else {
              b.classList.add('soft');
              b.disabled = true;
              $('#mkfb').innerHTML = '<div class="fb"><span>Think about the story. Try another.</span></div>';
            }
          }),
      );
    } else {
      box.innerHTML = `<div class="card stack" style="gap:14px">${fin(1, k === 'sing' ? 'Lovely singing!' : k === 'dance' ? 'What a great dancer!' : k === 'move' ? 'Great moving!' : 'Nice learning!')}<div class="row"><button class="btn pri" data-go="learn-make-${k}-${nxt.id}">Next ${ic('arrow', 17)}</button><button class="btn" data-go="learn-make-${k}">All</button><button class="btn ghost" id="mkre">Again</button></div></div>`;
      $('#mkre').onclick = () => mkShow(k, id);
      sfxStar(4, true);
      confettiAt(innerWidth / 2, innerHeight / 2);
    }
  };
  if (k === 'story') {
    const col = ['#c4577f', '#2f7fb0', '#3f7a58', '#c47a2c', '#6a59c4', '#9a7a14'][idx % 6];
    return flipBook({
      title: S.t,
      pages: classicPages(S, 'Story', col),
      back: 'learn-make-story',
      endLabel: S.q ? 'Answer the question' : 'Next story',
      onEnd: () => {
        if (!S.q) return go('learn-make-story-' + nxt.id);
        $('#page').innerHTML =
          `<div class="wrap stack" style="gap:16px;max-width:760px;padding-top:12px">${backBtn('learn-make-story', 'All stories')}<div id="mkq"></div></div>`;
        after($('#mkq'));
        scrollTo(0, 0);
      },
    });
  }
  sceneShow({
    title: S.t,
    back: 'learn-make-' + k,
    hero: { e: S.e, sub: MK_DESC[k], c: (MK_HUB.find(x => x[0] === k) || [])[4] || '--sun' },
    scenes,
    video: k === 'dance' || k === 'move' ? '' : 'videos/' + k + '-' + id + '.mp4',
    sing: k === 'sing',
    tune: k === 'sing' ? TUNES[id] : null,
    steps: k === 'sport' || k === 'dance' || k === 'move',
    rig: k === 'dance' || k === 'move',
    after,
  });
}

export function init() {
  MKS = { story: STORIES, sing: SONGS, dance: DANCES, sport: SPORTS, move: MOVES };
}
