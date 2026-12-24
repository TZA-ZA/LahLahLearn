import { TF } from '../account/onboarding.js';
import { calmOpen } from '../billing/trial.js';
import { pip } from '../core/buddy.js';
import { $, $$, esc, shuffle, toast, todayStr } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { go } from '../core/router.js';
import { teardowns } from '../core/routes.js';
import { G, P } from '../core/state.js';
import { calmMotion } from '../core/theme.js';
import { award, recordAnswer, starTxt, touchDay } from '../family/stars.js';
import { DISL_L, EMO_SC, INT_L, LIFE, LIKE_L, TALK_SC, TALK_ST, TALK_STEPS, intWord } from './scenes.js';
import { FACE, nmStory } from './story-names.js';
import { confettiAt } from '../learn/star-rush.js';
import { HS } from '../safety/helpers.js';
import { sfxPop, sfxStar } from '../sound/effects.js';
import { stopSay } from '../voice/playback.js';
import { hear, say } from '../voice/say.js';

let dooSeg;

const GROW_HUB = [
  ['emo', 'Feelings in real life', 'Watch short stories and learn how people feel.', 'smile', '--sun'],
  ['int', 'All about me', 'Tell Pip what you love and what you do not.', 'heart', '--coral'],
  ['talk', 'Let us talk', 'How to start a conversation and keep it going.', 'chat', '--brand2'],
  ['life', 'Daily life', 'Steps for brushing, dressing, mealtime and more.', 'check', '--kb'],
];

export function growOrder() {
  const f = TF(),
    t = (P && P.traits) || {},
    sc = {
      emo: f.big ? 3 : t.react && t.react.length && !t.react.includes('calm') ? 2 : 0,
      talk: f.soc ? 2.5 : 0,
      life: f.rout ? 2.2 : 0,
      int: 1,
    };
  const why = { emo: 'Picked for big feelings', talk: 'Picked for talking and playing', life: 'Picked for daily routines', int: '' };
  const a = GROW_HUB.map(g => [...g.slice(0, 5), sc[g[0]] >= 2 ? why[g[0]] : '', sc[g[0]]]);
  return a.sort((x, y) => y[6] - x[6]);
}

export const growG = () => {
  const g = G.grow || (G.grow = { emo: {}, talk: {}, life: {} });
  if (!g.mk) g.mk = {};
  return g;
};

export function growDone(kind, id) {
  const g = growG();
  if (kind === 'life') {
    const d = todayStr();
    return !!(g.life[d] && g.life[d][id]);
  }
  return !!g[kind][id];
}

export function growMark(kind, id, pts) {
  const g = growG();
  let first = false;
  if (kind === 'life') {
    const d = todayStr();
    g.life[d] = g.life[d] || {};
    if (!g.life[d][id]) {
      g.life[d][id] = 1;
      first = true;
    }
    const ks = Object.keys(g.life);
    if (ks.length > 14) delete g.life[ks.sort()[0]];
  } else if (!g[kind][id]) {
    g[kind][id] = todayStr();
    first = true;
  }
  if (first) {
    award(pts);
    touchDay();
  }
  save();
  return first;
}

const GR_LC = { '--sun': '#c98a12', '--coral': '#d4654a', '--brand2': '#3f9a62', '--kb': '#3a7fc0', '--brand': '#3f9a62' };

export function growShell(title, back, body, hero) {
  const top = `<div class="kq-top gr-top"><button class="btn lg kq-back" data-go="${back}"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 22)}</span> Back</button>${hero ? '' : `<h2>${esc(title)}</h2>`}</div>`;
  if (!hero)
    return `<div class="wrap gr stack" style="gap:18px;max-width:960px">${top}${body}<p class="gr-cred" data-notr>Pictures adapted from <a href="https://openmoji.org" target="_blank" rel="noopener">OpenMoji</a> (CC BY-SA 4.0)</p></div>`;
  const lc = GR_LC[hero.c] || '#3f9a62',
    pct = hero.total ? Math.round((hero.done / hero.total) * 100) : 0;
  return `<div class="wrap gr gr2 skl" style="--lc:${lc};max-width:1100px">${top}
   <div class="sk-board"><div class="sk-chalk"><span class="sk-eb">${esc(hero.eb || (['Stories', 'Sing along', 'Dance', 'Sports'].includes(title) ? 'Make and move' : 'Feelings and life'))}</span><h2>${esc(title)}</h2>${hero.sub ? `<p class="gr-chalkp">${hero.sub}</p>` : ''}
    ${hero.total ? `<div class="sk-prog"><span class="sk-bar"><i style="width:${pct}%"></i></span><small>${hero.done}/${hero.total}</small></div>` : ''}
    <button class="sk-go" id="grGo" hidden>Start ${ic('arrow', 18)}</button></div><div class="sk-teacher" aria-hidden="true">${pip(150)}</div></div>
   ${body}<p class="gr-cred" data-notr>Pictures adapted from <a href="https://openmoji.org" target="_blank" rel="noopener">OpenMoji</a> (CC BY-SA 4.0)</p></div>`;
}

/* after a list page renders: point the chalkboard's Start at the first thing not done yet */
export function grGoSync() {
  const g = $('#grGo');
  if (!g) return;
  const n = $('.gr-list .sk-nb:not(.done)') || $('.gr-list .sk-nb');
  if (!n) {
    return;
  }
  g.hidden = false;
  g.dataset.go = n.dataset.go;
  $$('.gr-list .sk-nb').forEach(x => x.classList.toggle('now', x === n && !n.classList.contains('done')));
  if (!$('.gr-list .sk-nb:not(.done)')) g.innerHTML = 'Again ' + ic('arrow', 18);
}

export function growStart(arg) {
  const [k, id] = [arg.split('-')[0], arg.split('-').slice(1).join('-')];
  if (k === 'emo') return id ? emoScene(id) : emoList();
  if (k === 'int') return intPage();
  if (k === 'talk') return id ? talkChat(id) : talkList();
  if (k === 'life') return id ? lifeRoutine(id) : lifeList();
  go('learn');
}

export const growCard = (go2, e, t, sub, done, i = 0) =>
  `<button class="sk-nb ${done ? 'done' : ''}" data-go="${go2}" aria-label="${esc(t + '. ' + sub + (done ? '. Done' : ''))}"><span class="sk-pg" aria-hidden="true">${i + 1}</span><span class="gr-nbt"><b>${esc(t)}</b><small>${esc(sub)}</small></span><span class="sk-st" aria-hidden="true">${done ? ic('check', 18) : ic('arrow', 18)}</span></button>`;

/* hand-drawn pictures for Feelings and life (OpenMoji, CC BY-SA 4.0, redrawn with a wobbly marker look) */
const DOO = {
  '💬': '1f4ac',
  '🧒': '1f9d2',
  '👀': '1f440',
  '👋': '1f44b',
  '🙋': '1f64b',
  '❓': '2753',
  '👂': '1f442',
  '🙌': '1f64c',
  '🐶': '1f436',
  '🦕': '1f995',
  '🚀': '1f680',
  '🚗': '1f697',
  '🐠': '1f420',
  '🎵': '1f3b5',
  '🚂': '1f682',
  '🤖': '1f916',
  '🎨': '1f3a8',
  '🧱': '1f9f1',
  '⚽': '26bd',
  '🍳': '1f373',
  '🌳': '1f333',
  '🦸': '1f9b8',
  '💃': '1f483',
  '🎮': '1f3ae',
  '✏️': '270f',
  '🧩': '1f9e9',
  '🏃': '1f3c3',
  '📖': '1f4d6',
  '🎧': '1f3a7',
  '🤫': '1f92b',
  '🌤️': '1f324',
  '🎭': '1f3ad',
  '🔊': '1f50a',
  '👥': '1f465',
  '💡': '1f4a1',
  '🧶': '1f9f6',
  '🎁': '1f381',
  '🔀': '1f500',
  '😊': '1f60a',
  '😢': '1f622',
  '😠': '1f620',
  '😨': '1f628',
  '🤩': '1f929',
  '😟': '1f61f',
  '🥺': '1f97a',
  '😤': '1f624',
  '😌': '1f60c',
  '😴': '1f634',
  '🌅': '1f305',
  '🛏️': '1f6cf',
  '🚽': '1f6bd',
  '🪥': '1faa5',
  '🧼': '1f9fc',
  '👕': '1f455',
  '🥣': '1f963',
  '😁': '1f601',
  '🦷': '1f9b7',
  '👅': '1f445',
  '💧': '1f4a7',
  '🧻': '1f9fb',
  '🚰': '1f6b0',
  '🧴': '1f9f4',
  '👏': '1f44f',
  '💦': '1f4a6',
  '🩲': '1fa72',
  '👖': '1f456',
  '🧦': '1f9e6',
  '👟': '1f45f',
  '🪞': '1fa9e',
  '🎒': '1f392',
  '📚': '1f4da',
  '🍎': '1f34e',
  '📒': '1f4d2',
  '🍽️': '1f37d',
  '🪑': '1fa91',
  '🥛': '1f95b',
  '🙂': '1f642',
  '🧹': '1f9f9',
  '🧸': '1f9f8',
  '🗑️': '1f5d1',
  '✨': '2728',
  '🚸': '1f6b8',
  '🛑': '1f6d1',
  '🚦': '1f6a6',
  '🤝': '1f91d',
  '🚶': '1f6b6',
  '⏸️': '23f8',
  '🗣️': '1f5e3',
  '🛒': '1f6d2',
  '🪙': '1fa99',
  '🍪': '1f36a',
  '🧍': '1f9cd',
  '🌙': '1f319',
  '🛁': '1f6c1',
  '💛': '1f49b',
  '🤔': '1f914',
  '🔄': '1f504',
  '🍦': '1f366',
  '💥': '1f4a5',
  '🫂': '1fac2',
  '👩': '1f469',
  '📦': '1f4e6',
  '😄': '1f604',
  '🐕': '1f415',
  '👦': '1f466',
  '🔥': '1f525',
  '🌬️': '1f32c',
  '📢': '1f4e2',
  '🙉': '1f649',
  '👨': '1f468',
  '🚪': '1f6aa',
  '🎈': '1f388',
  '🎉': '1f389',
  '👨‍👩‍👧': '1f468-200d-1f469-200d-1f467',
  '🎂': '1f382',
  '👧': '1f467',
  '💭': '1f4ad',
  '⏰': '23f0',
  '💨': '1f4a8',
  '🔢': '1f522',
};

function doo(str) {
  if (!str) return '';
  const parts = dooSeg ? [...dooSeg.segment(str)].map(x => x.segment) : [...str];
  return parts
    .map(g => {
      const h = DOO[g] || DOO[g.replace(/\uFE0F/g, '')];
      return h ? `<img class="doo" src="assets/doodle/${h}.svg" alt="" draggable="false" loading="lazy">` : esc(g);
    })
    .join('');
}

function emoList() {
  const dn = EMO_SC.filter(s => growDone('emo', s.id)).length;
  $('#page').innerHTML = growShell(
    'Feelings in real life',
    'learn',
    `<div class="gr-list">${EMO_SC.map((s, i) => growCard('learn-grow-emo-' + s.id, FACE[s.feel][0], s.t, 'Story · ' + FACE[s.feel][1].toLowerCase(), growDone('emo', s.id), i)).join('')}</div>`,
    { e: '🎬', sub: 'Watch a short story. Say how the person feels. Pick what they can do.', c: '--sun', done: dn, total: EMO_SC.length },
  );
}

function emoScene(id) {
  const S = nmStory(EMO_SC.find(x => x.id === id));
  if (!S) return emoList();
  let i = 0,
    playing = true,
    t0 = Date.now(),
    dur = 0,
    tm = 0,
    away = 0,
    manual = false,
    phase = 'watch';
  const phs = n =>
    $$('#grph li').forEach((l, k) => {
      l.classList.toggle('on', k === n);
      l.classList.toggle('dn', k < n);
    });
  const nsc = S.sc.length,
    dFor = s => 3800 + s[2].length * 55;
  const draw = () => {
    const s = S.sc[i];
    dur = dFor(s);
    t0 = Date.now();
    const st = $('#grst');
    if (!st) return;
    st.className = 'gr-stage bg-' + s[0];
    $('#grch').innerHTML = doo(s[1]);
    $('#grch').classList.remove('gin');
    void $('#grch').offsetWidth;
    $('#grch').classList.add('gin');
    $('#grcap').textContent = s[2];
    $('#grcap').setAttribute('data-notr', '');
    $$('.gr-seg i').forEach((e, k) => {
      e.style.setProperty('--w', k < i ? '100%' : '0');
    });
    say(s[2]);
  };
  const quiz = () => {
    phase = 'quiz';
    clearInterval(tm);
    stopSay();
    phs(1);
    const ops = shuffle([S.feel, ...shuffle(Object.keys(FACE).filter(k => k !== S.feel)).slice(0, 2)]);
    $('#grbox').innerHTML =
      `<div class="card stack" style="gap:16px"><h3>How does the person feel?</h3><div class="gr-faces">${ops.map(k => `<button class="gr-face" data-k="${k}"><span>${doo(FACE[k][0])}</span><b>${FACE[k][1]}</b></button>`).join('')}</div><div id="grfb" aria-live="polite"></div></div>`;
    say('How does the person feel?');
    $$('.gr-face').forEach(
      b =>
        (b.onclick = () => {
          const ok = b.dataset.k === S.feel;
          recordAnswer('feel', ok);
          if (ok) {
            $$('.gr-face').forEach(x => (x.disabled = true));
            b.classList.add('right');
            $('#grfb').innerHTML =
              `<div class="fb"><strong>Yes! ${FACE[S.feel][1]}.</strong><span>Now, what can they do?</span></div><button class="btn pri" id="grnx">Next ${ic('arrow', 17)}</button>`;
            $('#grnx').onclick = help;
            sfxStar(2);
          } else {
            b.classList.add('soft');
            b.disabled = true;
            $('#grfb').innerHTML = '<div class="fb"><span>Look at the story again. Try another face.</span></div>';
          }
        }),
    );
  };
  const help = () => {
    phase = 'help';
    phs(2);
    const ops = shuffle(S.help.slice());
    $('#grbox').innerHTML =
      `<div class="card stack" style="gap:16px"><h3>What can they do?</h3><div class="gr-opts">${ops.map((o, k) => `<button class="qopt" data-g="${o[1]}">${esc(o[0])}</button>`).join('')}</div><div id="grfb" aria-live="polite"></div></div>`;
    say('What can they do?');
    $$('.qopt', $('#grbox')).forEach(
      b =>
        (b.onclick = () => {
          const ok = b.dataset.g === '1';
          recordAnswer('feel', ok);
          if (ok) {
            $$('.qopt', $('#grbox')).forEach(x => (x.disabled = true));
            b.classList.add('right');
            const f = growMark('emo', S.id, 5);
            const ni = EMO_SC[(EMO_SC.findIndex(x => x.id === S.id) + 1) % EMO_SC.length];
            $('#grfb').innerHTML =
              `<div class="fb"><strong>Great choice!</strong><span>${f ? starTxt() : 'Well done.'}</span></div><div class="row"><button class="btn pri" data-go="learn-grow-emo-${ni.id}">Next story ${ic('arrow', 17)}</button><button class="btn" data-go="learn-grow-emo">All stories</button><button class="btn ghost" id="grre">Watch again</button></div>`;
            $('#grre').onclick = () => emoScene(id);
            sfxStar(4, true);
          } else {
            b.classList.add('soft');
            b.disabled = true;
            $('#grfb').innerHTML = '<div class="fb"><span>That could make things harder. Try another.</span></div>';
          }
        }),
    );
  };
  $('#page').innerHTML = growShell(
    S.t,
    'learn-grow-emo',
    `<ol class="gr-ph" id="grph"><li class="on"><i>1</i>Watch</li><li><i>2</i>Feel</li><li><i>3</i>Help</li></ol><div class="gr-stage" id="grst"><div class="gr-chars" id="grch" aria-hidden="true"></div><div class="gr-cap" id="grcap" aria-live="polite"></div><video class="gr-vid" id="grvid" muted playsinline hidden></video></div>
   <div class="gr-seg">${S.sc.map(() => '<i></i>').join('')}</div>
   <div class="row" style="justify-content:center;gap:10px"><button class="btn" id="grp">${ic('pause', 16)} <span id="grpt">Pause</span></button><button class="btn" id="grn">Next ${ic('arrow', 16)}</button></div><p class="dv-away" id="graway" hidden>Paused. Look at the screen to keep watching.</p><div id="grbox"></div>`,
    { e: FACE[S.feel][0], sub: 'Story ' + (EMO_SC.findIndex(x => x.id === S.id) + 1) + ' of ' + EMO_SC.length, c: '--sun' },
  );
  /* optional real clip: put videos/emo-<id>.mp4 next to this file. It plays instead of the story pictures. */
  const vd = $('#grvid');
  vd.onloadeddata = () => {
    vd.hidden = false;
    $('#grch').hidden = true;
    $('#grcap').hidden = true;
    vd.controls = true;
    clearInterval(tm);
    stopSay();
    vd.onended = quiz;
  };
  vd.src = 'videos/emo-' + id + '.mp4';
  const adv = () => {
    if (i < nsc - 1) {
      i++;
      draw();
    } else quiz();
  };
  $('#grn').onclick = () => {
    if (phase === 'watch') adv();
    else quiz();
  };
  $('#grp').onclick = () => {
    if (phase !== 'watch') return;
    if (playing) {
      playing = false;
      manual = true;
      stopSay();
      $('#grpt').textContent = 'Play';
    } else {
      playing = true;
      manual = false;
      t0 = Date.now();
      say(S.sc[i][2]);
      $('#grpt').textContent = 'Pause';
    }
  };
  tm = setInterval(() => {
    if (phase !== 'watch' || calmOpen) return;
    const c = HS.cam,
      aw = c.on && (c.state === 'away' || c.state === 'drift');
    if (aw) {
      if (!away) away = Date.now();
      if (playing && Date.now() - away > 3500) {
        playing = false;
        stopSay();
        $('#graway').hidden = false;
        $('#grpt').textContent = 'Play';
      }
    } else {
      away = 0;
      if (!playing && !manual) {
        playing = true;
        $('#graway').hidden = true;
        $('#grpt').textContent = 'Pause';
        t0 = Date.now();
        say(S.sc[i][2]);
      }
    }
    if (!playing) return;
    const f = (Date.now() - t0) / dur,
      segs = $$('.gr-seg i');
    if (segs[i]) segs[i].style.setProperty('--w', Math.min(100, f * 100) + '%');
    if (f >= 1) adv();
  }, 200);
  teardowns.push(() => {
    clearInterval(tm);
    stopSay();
  });
  draw();
}

function intPage() {
  const sel = new Set(P.interests || []),
    lk = new Set(P.likes || []),
    dl = new Set(P.dislikes || []);
  const tiles = (L, set, name, max) =>
    L.map(
      ([k, e, n]) =>
        `<button class="gr-tile ${set.has(k) ? 'on' : ''}" data-set="${name}" data-k="${k}" aria-pressed="${set.has(k)}"><span class="gt-e" aria-hidden="true">${doo(e)}</span><b>${n}</b><i class="gt-ck" aria-hidden="true">${ic('check', 14)}</i></button>`,
    ).join('');
  const sec = (n, t, sub, cnt, body) =>
    `<section class="gr-sec"><div class="gr-sh"><span class="gr-n" data-notr>${n}</span><div><h3>${t}</h3>${sub ? `<p class="muted small">${sub}</p>` : ''}</div>${cnt ? `<span class="chip" data-notr>${cnt}</span>` : ''}</div><div class="gr-tiles">${body}</div></section>`;
  const draw = () => {
    $('#page').innerHTML = growShell(
      'All about me',
      'learn',
      `<div class="gr-say"><span style="flex:none">${pip(64)}</span><p>Hi ${esc(P.name)}! Tell me what you love. I will use it in your lessons and games.</p></div>
     ${sec(1, 'I love…', 'Pick up to 5.', sel.size + ' / 5', tiles(INT_L, sel, 'interests'))}
     ${sec(2, 'I like to…', 'Pick any.', '', tiles(LIKE_L, lk, 'likes'))}
     ${sec(3, 'I do not like…', 'This helps Pip be gentle with you.', '', tiles(DISL_L, dl, 'dislikes'))}
     ${sel.size ? `<div class="gr-tip ok" style="align-self:stretch">Pip will use ${[...sel].map(k => INT_L.find(x => x[0] === k)[2].toLowerCase()).join(', ')} in your lessons.</div>` : ''}`,
      { e: '💛', sub: 'Tell Pip about you.', c: '--coral' },
    );
    $$('.gr-tile').forEach(
      b =>
        (b.onclick = () => {
          const set = b.dataset.set === 'interests' ? sel : b.dataset.set === 'likes' ? lk : dl,
            k = b.dataset.k;
          if (set.has(k)) set.delete(k);
          else {
            if (b.dataset.set === 'interests' && set.size >= 5) {
              toast('Pick up to 5. Tap one to remove it.');
              return;
            }
            set.add(k);
            sfxPop && sfxPop();
          }
          P.interests = [...sel];
          P.likes = [...lk];
          P.dislikes = [...dl];
          if (!growG().intDone) {
            growG().intDone = 1;
            award(3);
          }
          const y = scrollY;
          save(true);
          draw();
          scrollTo(0, y);
        }),
    );
  };
  draw();
}

function talkList() {
  const dn = TALK_SC.filter(s => growDone('talk', s.id)).length;
  $('#page').innerHTML = growShell(
    'Let us talk',
    'learn',
    `<section class="gr-sec"><div class="gr-sh"><span class="gr-n" data-notr>1</span><div><h3>How to start a conversation</h3><p class="muted small">Seven small steps.</p></div></div>
    <ol class="gr-tl">${TALK_STEPS.map(([e, t, d], i) => `<li><span class="gr-tn" data-notr>${i + 1}</span><span class="gr-te" aria-hidden="true">${doo(e)}</span><div class="gr-tx"><b>${t}</b><small>${d}</small></div><button class="btn sm ghost" data-say="${esc(t + '. ' + d)}" aria-label="Hear it">${ic('vol', 15)}</button></li>`).join('')}</ol></section>
   <section class="gr-sec"><div class="gr-sh"><span class="gr-n" data-notr>2</span><div><h3>Things I can say</h3><p class="muted small">Tap one to hear it.</p></div></div><div class="gr-bubs">${TALK_ST.map(s => `<button class="gr-bub" data-say="${esc(s)}"><span aria-hidden="true">${doo('💬')}</span>${esc(s)}</button>`).join('')}</div></section>
   <section class="gr-sec"><div class="gr-sh"><span class="gr-n" data-notr>3</span><div><h3>Practice with Pip</h3><p class="muted small">Pick a chat.</p></div></div><div class="gr-list">${TALK_SC.map((s, i) => growCard('learn-grow-talk-' + s.id, s.e, s.t, 'Chat practice', growDone('talk', s.id), i)).join('')}</div></section>`,
    { e: '💬', sub: 'Learn what to say, then practise.', c: '--brand2', done: dn, total: TALK_SC.length },
  );
  $$('[data-say]').forEach(b => (b.onclick = () => hear(b.dataset.say)));
}

function talkChat(id) {
  const S = TALK_SC.find(x => x.id === id);
  if (!S) return talkList();
  let n = 0,
    good = 0;
  const fill = s => s.replace('{me}', P.name).replace('{int}', intWord());
  const turn = () => {
    if (n >= S.turns.length) {
      const f = growMark('talk', S.id, 5),
        ni = TALK_SC[(TALK_SC.findIndex(x => x.id === S.id) + 1) % TALK_SC.length];
      $('#grchat').insertAdjacentHTML(
        'beforeend',
        `<div class="fb"><strong>You did it!</strong><span>${f ? starTxt() : 'Nice practice.'}</span></div><div class="row"><button class="btn pri" data-go="learn-grow-talk-${ni.id}">Next ${ic('arrow', 17)}</button><button class="btn" data-go="learn-grow-talk">All chats</button></div>`,
      );
      sfxStar(5, true);
      return;
    }
    const [fr, ops] = S.turns[n];
    $('#grchat').insertAdjacentHTML(
      'beforeend',
      `<div class="gr-b fr"><span class="gr-av" aria-hidden="true">${doo('🧒')}</span><p>${esc(fill(fr))}</p></div><div class="gr-ans" id="gra${n}">${shuffle(
        ops.slice(),
      )
        .map(o => `<button class="gr-o" data-g="${o[1]}" data-fb="${esc(o[2])}">${esc(fill(o[0]))}</button>`)
        .join('')}</div>`,
    );
    say(fill(fr));
    const box = $('#gra' + n);
    $$('.gr-o', box).forEach(
      b =>
        (b.onclick = () => {
          const ok = b.dataset.g === '1';
          recordAnswer('talk', ok);
          if (ok) {
            box.innerHTML = `<div class="gr-b me"><p>${esc(b.textContent)}</p><span class="gr-av" aria-hidden="true">${pip(34)}</span></div><div class="gr-tip ok">${esc(b.dataset.fb)}</div>`;
            say(b.textContent);
            n++;
            setTimeout(turn, 900);
          } else {
            b.classList.add('soft');
            b.disabled = true;
            $('#grtip').textContent = b.dataset.fb;
            $('#grtip').hidden = false;
          }
        }),
    );
    window.scrollTo({ top: document.body.scrollHeight, behavior: calmMotion() ? 'auto' : 'smooth' });
  };
  $('#page').innerHTML = growShell(
    S.t,
    'learn-grow-talk',
    `<div class="gr-chatw"><div class="gr-chh"><span class="gr-av" aria-hidden="true">${doo('🧒')}</span><div><b>Kai</b><small>is chatting with you</small></div><span class="chip" data-notr>${S.turns.length} parts</span></div><div class="gr-chat" id="grchat"></div><div class="gr-tip" id="grtip" hidden aria-live="polite"></div></div>`,
    { e: S.e, sub: 'Pick the kind reply.', c: '--brand2' },
  );
  turn();
}

function lifeList() {
  const dn = LIFE.filter(x => growDone('life', x.id)).length;
  $('#page').innerHTML = growShell(
    'Daily life',
    'learn',
    `<div class="gr-list">${LIFE.map((s, i) => growCard('learn-grow-life-' + s.id, s.e, s.t, s.steps.length + ' steps', growDone('life', s.id), i)).join('')}</div>`,
    { e: '🏡', sub: 'Pick a routine. Tick each step as you do it.', c: '--kb', done: dn, total: LIFE.length },
  );
}

function lifeRoutine(id) {
  const S = LIFE.find(x => x.id === id);
  if (!S) return lifeList();
  const done = new Set();
  const draw = () => {
    const f = done.size === S.steps.length,
      nx = [...Array(S.steps.length).keys()].find(x => !done.has(x));
    $('#page').innerHTML = growShell(
      S.t,
      'learn-grow-life',
      `<div class="gr-seg">${S.steps.map((_, k) => `<i style="--w:${done.has(k) ? 100 : 0}%"></i>`).join('')}</div>
     <ol class="gr-sched">${S.steps.map(([e, t], k) => `<li><button class="gr-s ${done.has(k) ? 'on' : ''} ${k === nx ? 'next' : ''}" data-k="${k}" aria-pressed="${done.has(k)}"><span class="gr-se" aria-hidden="true">${doo(e)}</span><span class="gr-sx"><small data-notr>Step ${k + 1}</small><b class="gr-st">${esc(t)}</b></span>${k === nx ? '<span class="gr-nx">Next</span>' : ''}<span class="gr-sc" aria-hidden="true">${done.has(k) ? ic('check', 22) : ''}</span></button></li>`).join('')}</ol>
     <div class="row"><button class="btn" id="grhear">${ic('vol', 16)} Hear the steps</button></div>
     ${f ? `<div class="gr-win"><span aria-hidden="true">${pip(70)}</span><div class="stack" style="gap:2px"><strong>All done! Great job.</strong><span id="grpts"></span></div><div class="row" style="margin-left:auto"><button class="btn pri" data-go="learn-grow-life">More routines</button><button class="btn ghost" id="grre">Do it again</button></div></div>` : ''}`,
      { e: S.e, sub: done.size + ' of ' + S.steps.length + ' steps done', c: '--kb', done: done.size, total: S.steps.length },
    );
    $$('.gr-s').forEach(
      b =>
        (b.onclick = () => {
          const k = +b.dataset.k;
          if (done.has(k)) done.delete(k);
          else {
            done.add(k);
            sfxPop && sfxPop();
            say(S.steps[k][1]);
          }
          const y = scrollY;
          draw();
          scrollTo(0, y);
        }),
    );
    $('#grhear').onclick = () => hear(S.steps.map((s, k) => k + 1 + '. ' + s[1]).join('. '));
    if (f) {
      const first = growMark('life', S.id, 3);
      $('#grpts').textContent = first ? starTxt() : 'Well done.';
      if (first) {
        sfxStar(5, true);
        confettiAt(innerWidth / 2, innerHeight / 3);
      }
      const r = $('#grre');
      r.onclick = () => {
        done.clear();
        draw();
      };
    }
  };
  draw();
}

export function init() {
  dooSeg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;
}
