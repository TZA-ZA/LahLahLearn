import { KIDS } from '../billing/prices.js';
import { portalGet } from '../care/portal.js';
import { BUDDIES, BUD_NEED, budOpen, buddySVG, sp } from '../core/buddy.js';
import { $, $$, clamp, esc, lsGet, lsSet, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { newG, save } from '../core/progress.js';
import { go, setCareNext } from '../core/router.js';
import { R, cur, teardowns } from '../core/routes.js';
import { G, P, setSession, set_G, set_P } from '../core/state.js';
import { applyA11y, applySat, calmMotion, satVal, setStyle, styleKey } from '../core/theme.js';
import { ageNow, ageOf, kidNewId, kidPut, kidsAfterOb, kidsSync } from '../family/children.js';
import { curName, curPlace, curRead } from '../learn/course-state.js';
import { sfxPop, sfxStar } from '../sound/effects.js';
import { sndBind, sndBtn } from '../sound/music.js';
import { say } from '../voice/say.js';

const QN = [
  {
    id: 'name',
    type: 'name3',
    q: "What is your child's full name?",
    h: 'First and last name are required. Middle name is optional. Names are only ever shown to others if you switch the Hall of Fame on.',
  },
  {
    id: 'age',
    type: 'one',
    q: 'How old is your child?',
    h: 'Pick their age today. It goes up by one by itself every new year.',
    opts: [
      ['3', '3 years old'],
      ['4', '4 years old'],
      ['5', '5 years old'],
      ['6', '6 years old'],
      ['7', '7 years old'],
      ['8', '8 years old'],
    ],
  },
  {
    id: 'gender',
    type: 'one',
    q: 'Is your child a girl or a boy?',
    h: 'This only picks the first colours. You can change them any time.',
    opts: [
      ['girl', 'Girl'],
      ['boy', 'Boy'],
      ['na', 'Prefer not to say'],
    ],
  },
  {
    id: 'react',
    type: 'many',
    max: 4,
    q: 'When things do not go their way, what does your child do?',
    h: 'Pick any that fit. There are no wrong answers.',
    opts: [
      ['tantrum', 'Throws a tantrum'],
      ['irritable', 'Gets irritated easily'],
      ['meltdown', 'Cries or shuts down'],
      ['hit', 'Hits, throws or kicks'],
      ['calm', 'Usually stays calm'],
    ],
  },
  {
    id: 'energy',
    type: 'many',
    max: 3,
    q: 'How would you describe their energy?',
    opts: [
      ['impulsive', 'Acts before thinking'],
      ['restless', 'Hard to sit still'],
      ['distracted', 'Easily distracted'],
      ['wander', 'Wanders off or runs away'],
      ['hyper', 'Gets very focused on favourite things'],
    ],
  },
  {
    id: 'social',
    type: 'many',
    max: 4,
    q: 'How does your child play and talk with others?',
    h: 'Pick any that fit.',
    opts: [
      ['alone', 'Prefers to play alone'],
      ['turns', 'Finds it hard to take turns'],
      ['call', 'Does not always look or answer when called'],
      ['start', 'Rarely starts a conversation'],
      ['repeat', 'Repeats words or phrases'],
      ['same', 'Plays the same thing again and again'],
    ],
  },
  {
    id: 'sens',
    type: 'many',
    max: 4,
    q: 'What bothers your child?',
    h: 'We will adjust sound, colour and motion to match.',
    opts: [
      ['sound', 'Loud or sudden sounds'],
      ['light', 'Bright or flashing colours'],
      ['busy', 'Busy places with lots to look at'],
      ['change', 'Changes and surprises'],
      ['touch', 'Certain clothes, foods or textures'],
    ],
  },
  {
    id: 'routine',
    type: 'many',
    max: 4,
    q: 'Which parts of the day are hard?',
    opts: [
      ['trans', 'Stopping one thing to start another'],
      ['dress', 'Getting dressed or brushing teeth'],
      ['meal', 'Mealtimes'],
      ['sleep', 'Bedtime and sleep'],
      ['out', 'Going out or new places'],
      ['none', 'None of these'],
    ],
  },
  {
    id: 'comm',
    type: 'one',
    q: 'How does your child usually tell you what they want?',
    opts: [
      ['speaks', 'In sentences'],
      ['words', 'With some words'],
      ['cards', 'With pictures or a device'],
      ['point', 'By pointing or pulling my hand'],
      ['sign', 'With sign language'],
    ],
  },
  {
    id: 'abc',
    type: 'one',
    q: 'Does your child know the alphabet?',
    h: 'Singing the ABC song or naming letters both count.',
    opts: [
      ['none', 'Not yet'],
      ['some', 'Some letters'],
      ['all', 'All the letters'],
    ],
  },
  {
    id: 'words',
    type: 'one',
    q: 'How many words can your child read?',
    h: 'Like "cat", "sun" or their own name.',
    opts: [
      ['none', 'None yet'],
      ['few', 'A few small words'],
      ['many', 'Lots of words'],
    ],
  },
  {
    id: 'sentence',
    type: 'one',
    q: 'Can your child read a short sentence, like "The cat is on the mat"?',
    opts: [
      ['no', 'Not yet'],
      ['help', 'With some help'],
      ['yes', 'Yes, on their own'],
    ],
  },
  {
    id: 'world',
    type: 'one',
    q: 'Does your child ask about the world, like animals, water or keeping the planet clean?',
    opts: [
      ['no', 'Not really'],
      ['little', 'Sometimes'],
      ['lots', 'All the time'],
    ],
  },
  {
    id: 'num',
    type: 'one',
    q: 'Where is your child with numbers?',
    opts: [
      ['pre', 'Not counting yet'],
      ['five', 'Counts to 5'],
      ['ten', 'Counts to 10 or more'],
      ['add', 'Adds small numbers'],
    ],
  },
  {
    id: 'att',
    type: 'one',
    q: 'How long can your child usually focus on one activity?',
    h: 'This sets lesson length and break reminders.',
    opts: [
      [2, 'About 2 minutes'],
      [3, 'About 3 minutes'],
      [5, 'About 5 minutes'],
      [10, '10 minutes or more'],
    ],
  },
  {
    id: 'time',
    type: 'one',
    q: 'When does learning usually go best?',
    opts: [
      ['morning', 'Morning'],
      ['afternoon', 'Afternoon'],
      ['evening', 'Evening'],
      ['any', 'It varies'],
    ],
  },
  {
    id: 'interests',
    type: 'many',
    max: 5,
    q: 'What does your child love?',
    h: 'We use these in counting and pictures. Pick up to 5.',
    opts: [
      ['animals', 'Animals'],
      ['dinosaurs', 'Dinosaurs'],
      ['space', 'Space'],
      ['vehicles', 'Vehicles'],
      ['sea', 'The sea'],
      ['music', 'Music'],
      ['trains', 'Trains'],
      ['robots', 'Robots'],
      ['art', 'Drawing'],
      ['building', 'Building'],
      ['football', 'Football'],
      ['cooking', 'Cooking'],
    ],
  },
  {
    id: 'tone',
    type: 'one',
    q: 'How should Pip talk?',
    opts: [
      ['gentle', 'Soft and quiet'],
      ['cheerful', 'Warm and playful'],
      ['simple', 'Short and simple'],
    ],
  },
  {
    id: 'lview',
    type: 'one',
    q: 'How does your child like their learning screens?',
    h: 'You can switch any time with the button on the Learn page.',
    opts: [
      ['simple', 'Pictures: big pictures, no words (recommended)'],
      ['full', 'Detailed: pictures with words and explanations'],
    ],
  },
  {
    id: 'prefs',
    type: 'toggles',
    q: 'Choose comfort settings',
    h: 'We pre-selected these from your answers. Change anything you like, now or later.',
  },
  {
    id: 'sat',
    type: 'sat',
    q: 'How strong should colours be?',
    h: 'Slide until it feels comfortable for your child. You can change this later in Settings.',
  },
];

export const PREFS = [
  ['dys', 'Easy-read font', 'Wider spacing and a clearer typeface.'],
  ['big', 'Larger text', 'Bigger letters everywhere.'],
  ['calm', 'Calm motion', 'No animation or moving effects.'],
  ['contrast', 'Stronger contrast', 'Darker text and clearer outlines.'],
  ['voice', 'Read questions aloud', 'Uses your device voice. Every question also shows on screen.'],
  ['greet', 'Spoken and written greeting', 'A welcome message such as Good night when the app opens. Off by default.'],
  ['first', 'Show First-Then schedule', 'A visual plan for the day on the home page.'],
  ['lb', 'Hall of Fame', 'Show a nickname, stars and streak to other children. Off by default.'],
];

export const OB = {
  live: false,
  i: 0,
  a: {},
  back: false,
  done: false,
  addKid: false,
  start(old) {
    this.live = true;
    this.i = 0;
    this.back = false;
    this.done = false;
    this.touched = false;
    this.a = old
      ? {
          name: old.name,
          firstName: old.firstName || old.name || '',
          middleName: old.middleName || '',
          lastName: old.lastName || '',
          age: ageNow(old) ? String(ageNow(old)) : '',
          gender: old.gender,
          react: (old.traits && old.traits.react) || [],
          energy: (old.traits && old.traits.energy) || [],
          social: (old.traits && old.traits.social) || [],
          routine: (old.traits && old.traits.routine) || [],
          diffs: old.diffs || [],
          sens: old.sens || [],
          comm: old.comm,
          read: old.read,
          abc: old.abc || { pre: 'none', letters: 'some', words: 'all', sent: 'all' }[old.read] || 'none',
          words: old.words || { pre: 'none', letters: 'none', words: 'few', sent: 'many' }[old.read] || 'none',
          sentence: old.sentence || (old.read === 'sent' ? 'yes' : 'no'),
          world: old.world || 'little',
          num: old.num,
          att: old.att,
          time: old.time,
          interests: old.interests || [],
          tone: old.tone,
          lview: (old.prefs && old.prefs.lview) || 'simple',
          prefs: Object.assign({}, old.prefs),
        }
      : { diffs: [], sens: [], interests: [], prefs: null };
    go(old ? 'onboard' : 'pick');
  },
};

function deriveFlags(a) {
  const r = a.react || [],
    en = a.energy || [],
    so = a.social || [],
    sn = a.sens || [],
    ro = (a.routine || []).filter(x => x !== 'none');
  const big = r.some(x => ['tantrum', 'irritable', 'meltdown', 'hit'].includes(x));
  const diffs = [];
  if (so.length + ro.length + (sn.includes('change') ? 1 : 0) + (r.includes('meltdown') ? 1 : 0) >= 3) diffs.push('autism');
  if (en.filter(x => ['impulsive', 'restless', 'distracted', 'wander'].includes(x)).length >= 2) diffs.push('adhd');
  if (a.comm === 'sign') diffs.push('hearing');
  if (a.comm === 'cards' || a.comm === 'point') diffs.push('speech');
  return {
    big,
    diffs,
    imp: en.includes('impulsive') || en.includes('wander'),
    dist: en.includes('distracted') || en.includes('restless'),
    soc: so.length > 0,
    rout: ro.length > 0,
  };
}

function defaultPrefs(a) {
  const f = deriveFlags(a),
    s = a.sens || [],
    young = ageOf(a.age) === '3-4';
  return {
    dys: false,
    big: young,
    calm: s.length > 0 || f.big,
    soft: s.includes('light') || s.includes('busy'),
    contrast: false,
    voice: false,
    first: f.rout || s.includes('change') || f.diffs.includes('autism'),
    lb: false,
  };
}

export function featLines() {
  const f = TF(),
    t = (P && P.traits) || {},
    o = [];
  if (f.big) o.push('Calm button always on screen', 'Pip offers a break sooner');
  if (f.imp) o.push('Think-first pause');
  if (f.dist) o.push('Shorter lessons');
  if (f.rout) o.push('Daily routine cards');
  if (f.soc) o.push('Talking practice');
  if ((t.sens || []).length) o.push('Gentle sound and colour');
  if (P && P.age === '3-4') o.push('Extra simple for little ones');
  return o;
}

export const TF = () => {
  const t = P && P.traits;
  return t ? deriveFlags(t) : { big: false, diffs: [], imp: false, dist: false, soc: false, rout: false };
};

/* questions in one lesson, by how many minutes a child likes to sit */
const QCOUNT = { 2: 3, 3: 4, 5: 5, 10: 8 };

export const qCount = () => {
  let n = QCOUNT[P && P.att] || 5;
  if (P && P.age === '3-4') n = Math.min(n, 3);
  if (TF().dist) n = Math.min(n, 4);
  return n;
};

/* age-based syllabus: how far a child's lesson difficulty is allowed to climb, by age group.
   3-4: counting and matching only (never subtraction, rhyming or multi-step reasoning).
   5-6: adds simple addition, letter sounds and short patterns.
   7-8: the full range, including subtraction and rhyming. */
const AGE_LVL_CAP = { '3-4': 2, '5-6': 3, '7-8': 4 };

export const ageLvlCap = () => AGE_LVL_CAP[P && P.age] || 4;

function obValid(q) {
  const v = OB.a[q.id];
  if (q.type === 'text') return !!(v && v.trim());
  if (q.type === 'name3') return !!(OB.a.firstName && OB.a.firstName.trim()) && !!(OB.a.lastName && OB.a.lastName.trim());
  return true;
}

/* small drawings of the two Learn page looks, used in sign-up */
function lvPreview(v) {
  const t = (x, y, c, h) => `<rect x="${x}" y="${y}" width="34" height="${h || 34}" rx="9" fill="${c}"/>`,
    ln = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="4" rx="2" fill="#9aa8a0"/>`;
  return `<svg class="lvp" viewBox="0 0 120 70" aria-hidden="true"><rect width="120" height="70" rx="12" fill="#eef7f0"/>${
    v === 'simple'
      ? t(10, 18, '#7fc8a0') +
        t(43, 18, '#f2c14e') +
        t(76, 18, '#7fb7e6') +
        '<circle cx="27" cy="35" r="7" fill="#fff"/><path d="M57 29l8 6-8 6z" fill="#fff"/><path d="M86 35h14M93 28v14" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'
      : t(10, 10, '#7fc8a0', 20) + ln(50, 14, 54) + ln(50, 22, 40) + t(10, 40, '#f2c14e', 20) + ln(50, 44, 50) + ln(50, 52, 34)
  }</svg>`;
}

function obDraw() {
  const q = QN[OB.i],
    a = OB.a,
    n = QN.length;
  if ((q.type === 'toggles' || q.type === 'sat') && !a.prefs) a.prefs = defaultPrefs(a);
  $('#page').innerHTML = `<div class="ob"><div class="obtop"><i style="width:${(OB.i / n) * 100}%"></i></div>
   <div class="wrap obbody"><div class="obq ${OB.back ? 'back' : ''}">
    <div class="row between"><span class="chip">Question ${OB.i + 1} of ${n}</span><span class="row" style="gap:8px;flex-wrap:nowrap">${sndBtn()}<button class="btn sm ghost" id="obSkip" ${q.type === 'text' || q.type === 'name3' ? 'style="visibility:hidden"' : ''}>Skip</button></span></div>
    <h2>${esc(q.q)}</h2>${q.h ? `<p class="muted" style="margin-top:-8px">${esc(q.h)}</p>` : ''}<div id="obin"></div>
    <details class="ob-why"${OB.i === 0 ? ' open' : ''}><summary>${ic('spark', 16)} Why we ask</summary><p>Your answers help us set the right level, features and comfort settings for your child. They are not a diagnosis, an assessment or a treatment plan, and they never label your child. You can change every answer later.</p></details></div></div>
   <div class="wrap obfoot"><div class="row between" style="width:min(780px,100%);margin-inline:auto"><button class="btn ghost" id="obPrev" ${OB.i ? '' : 'style="visibility:hidden"'}>Back</button><button class="btn pri lg" id="obNext">${OB.i === n - 1 ? 'Finish' : 'Next'} ${ic('arrow', 18)}</button></div></div></div>`;
  const box = $('#obin');
  {
    const rd = () => {
      try {
        say(q.q);
      } catch (e) {}
    };
    sndBind(rd);
    clearTimeout(obDraw.t);
    obDraw.t = setTimeout(() => {
      if (QN[OB.i] === q && cur === 'onboard') rd();
    }, 450);
  }
  if (q.type === 'text') {
    box.innerHTML = `<input class="in" id="obt" placeholder="Type a name" value="${esc(a.name || '')}" autocomplete="off" aria-label="Child's name">`;
    const i = $('#obt');
    i.oninput = () => {
      a.name = i.value;
      $('#obNext').disabled = !obValid(q);
    };
    setTimeout(() => i.focus(), 400);
  }
  if (q.type === 'name3') {
    box.innerHTML = `<div class="stack" style="gap:12px">
     <label class="stack" style="gap:4px"><span class="muted small">First name</span><input class="in" id="obFirst" placeholder="First name" autocomplete="given-name" value="${esc(a.firstName || '')}" aria-label="Child's first name"></label>
     <label class="stack" style="gap:4px"><span class="muted small">Middle name (optional)</span><input class="in" id="obMiddle" placeholder="Middle name" autocomplete="additional-name" value="${esc(a.middleName || '')}" aria-label="Child's middle name"></label>
     <label class="stack" style="gap:4px"><span class="muted small">Last name</span><input class="in" id="obLast" placeholder="Last name" autocomplete="family-name" value="${esc(a.lastName || '')}" aria-label="Child's last name"></label>
    </div>`;
    const sync = () => {
      a.firstName = $('#obFirst').value;
      a.middleName = $('#obMiddle').value;
      a.lastName = $('#obLast').value;
      a.name = [a.firstName, a.middleName, a.lastName]
        .map(x => (x || '').trim())
        .filter(Boolean)
        .join(' ');
      $('#obNext').disabled = !obValid(q);
    };
    $('#obFirst').oninput = sync;
    $('#obMiddle').oninput = sync;
    $('#obLast').oninput = sync;
    sync();
    setTimeout(() => $('#obFirst').focus(), 400);
  }
  if (q.type === 'one' || q.type === 'many') {
    const sel = v => (q.type === 'one' ? String(a[q.id]) === String(v) : (a[q.id] || []).includes(v));
    box.innerHTML = `<div class="stts${q.id === 'lview' ? ' ob-lv' : ''}">${q.opts.map(([v, l]) => `<button class="tile ${sel(v) ? 'on' : ''}" data-v="${v}">${q.id === 'lview' ? lvPreview(v) : ''}<b>${esc(l)}</b></button>`).join('')}</div>${q.type === 'many' ? `<p class="muted small" style="margin-top:10px">Pick up to ${q.max}.</p>` : ''}`;
    $$('.tile', box).forEach(
      b =>
        (b.onclick = () => {
          const v = b.dataset.v;
          try {
            sfxPop('tick');
          } catch (e) {}
          if (q.type === 'one') {
            a[q.id] = q.id === 'att' ? +v : v;
            $$('.tile', box).forEach(x => x.classList.toggle('on', x === b));
            setTimeout(() => {
              if (QN[OB.i] === q) obNext();
            }, 380);
          } else {
            const l = a[q.id] || (a[q.id] = []);
            const k = l.indexOf(v);
            if (k >= 0) l.splice(k, 1);
            else {
              if (l.length >= q.max) l.shift();
              l.push(v);
            }
            $$('.tile', box).forEach(x => x.classList.toggle('on', l.includes(x.dataset.v)));
          }
        }),
    );
  }
  if (q.type === 'toggles') {
    box.innerHTML = `<div class="stack" style="gap:12px">${PREFS.map(([k, l, d]) => `<button class="card flat row" style="flex-wrap:nowrap;justify-content:space-between;text-align:left;padding:16px 18px" data-k="${k}" role="switch" aria-checked="${!!a.prefs[k]}"><span class="stack"><b>${l}</b><span class="muted small">${d}</span></span><i class="sw ${a.prefs[k] ? 'on' : ''}"></i></button>`).join('')}</div>`;
    $$('button', box).forEach(
      b =>
        (b.onclick = () => {
          const k = b.dataset.k;
          a.prefs[k] = !a.prefs[k];
          $('.sw', b).classList.toggle('on', a.prefs[k]);
          b.setAttribute('aria-checked', a.prefs[k]);
          document.body.classList.toggle('dys', !!a.prefs.dys);
          document.body.classList.toggle('big', !!a.prefs.big);
          document.body.classList.toggle('noanim', !!a.prefs.calm);
          applySat(a.prefs);
          document.documentElement.dataset.contrast = a.prefs.contrast ? '1' : '0';
        }),
    );
  }
  if (q.type === 'sat') {
    const PRE = [
        [55, 'Calmer'],
        [100, 'Normal'],
        [150, 'Brighter'],
      ],
      v0 = satVal(a.prefs);
    box.innerHTML = `<div class="obsat">
     <div class="obsat-pv" aria-hidden="true"><span>${buddySVG('fox', 120, 'hello')}</span><span><img src="assets/img/pip-hello.webp" alt=""></span><span>${buddySVG('cloud', 120, 'hello')}</span><i style="background:#e8604f"></i><i style="background:#f2b84a"></i><i style="background:#4fa565"></i><i style="background:#5c8fd0"></i><i style="background:#c08ad6"></i></div>
     <div class="obsat-pre" role="group" aria-label="Quick choices">${PRE.map(([v, l]) => `<button class="tile" data-sv="${v}"><b>${l}</b></button>`).join('')}</div>
     <div class="row between"><b>Colour intensity</b><span class="tn" id="obsv" style="font-weight:700">${v0}%</span></div>
     <input type="range" id="obsr" min="20" max="200" step="5" value="${v0}" aria-label="Colour intensity" style="width:100%;accent-color:var(--brand)">
     <div class="row between muted small"><span>Calmer</span><span>Brighter</span></div></div>`;
    const set = v => {
      v = +v;
      a.prefs.sat = v;
      delete a.prefs.soft;
      applySat(a.prefs);
      $('#obsv').textContent = v + '%';
      $('#obsr').value = v;
      $$('[data-sv]', box).forEach(b => b.classList.toggle('on', +b.dataset.sv === v));
    };
    $$('[data-sv]', box).forEach(b => {
      b.classList.toggle('on', +b.dataset.sv === v0);
      b.onclick = () => set(b.dataset.sv);
    });
    $('#obsr').oninput = e => set(e.target.value);
    applySat(a.prefs);
  }
  $('#obNext').disabled = !obValid(q);
  $('#obNext').onclick = obNext;
  const pv = $('#obPrev');
  if (pv)
    pv.onclick = () => {
      OB.i--;
      OB.back = true;
      obDraw();
    };
  $('#obSkip').onclick = obNext;
  const kd = e => {
    if (e.key === 'Enter' && !e.target.matches('button') && obValid(q)) {
      obNext();
    }
  };
  addEventListener('keydown', kd);
  teardowns.push(() => removeEventListener('keydown', kd));
}

function obNext() {
  if (OB.done) return;
  const q = QN[OB.i];
  if (!obValid(q)) return;
  if (OB.i < QN.length - 1) {
    OB.i++;
    OB.back = false;
    obDraw();
  } else obFinish();
}

function obFinish() {
  OB.done = true;
  const a = OB.a;
  const adding = !!OB.addKid;
  OB.addKid = false;
  const prev = P;
  if (adding && prev && prev.kid) {
    kidsSync();
    const c = KIDS && KIDS.list.find(k => k.id === prev.kid);
    if (c) c.style = styleKey();
    kidPut(prev.kid, prev, G);
  }
  set_P({
    v: 1,
    vx: 1,
    name: a.name.trim(),
    firstName: (a.firstName || '').trim(),
    middleName: (a.middleName || '').trim(),
    lastName: (a.lastName || '').trim(),
    age: ageOf(a.age) || '5-6',
    ageN: /^\d+$/.test(String(a.age || '')) ? +a.age : undefined,
    ageYr: /^\d+$/.test(String(a.age || '')) ? new Date().getFullYear() : undefined,
    gender: a.gender || 'na',
    diffs: deriveFlags(a).diffs,
    traits: {
      react: a.react || [],
      energy: a.energy || [],
      social: a.social || [],
      routine: a.routine || [],
      sens: a.sens || [],
      comm: a.comm || 'words',
      age: ageOf(a.age) || '5-6',
    },
    sens: a.sens || [],
    comm: a.comm || 'words',
    read: a.read || curRead(a),
    cl: curPlace(a),
    abc: a.abc,
    words: a.words,
    sentence: a.sentence,
    world: a.world,
    num: a.num || 'pre',
    att: a.att || 3,
    time: a.time || 'any',
    interests: a.interests || [],
    tone: a.tone || 'gentle',
    prefs: Object.assign(a.prefs || defaultPrefs(a), { lview: a.lview || 'simple' }),
    plan: (prev && prev.plan) || 'free',
    buddy: a.buddy || (adding ? 'pip' : lsGet('lala_buddy')) || (prev && prev.buddy) || undefined,
    kid: !prev || adding || !prev.kid ? kidNewId() : prev.kid,
  });
  if (prev && prev.trial) P.trial = prev.trial;
  const RM = { pre: 15, letters: 35, words: 58, sent: 80 },
    NM = { pre: 15, five: 35, ten: 58, add: 80 },
    AM = { 2: 20, 3: 30, 5: 45, 10: 65 },
    CM = { speaks: 75, words: 50, cards: 30, point: 25, sign: 45 };
  const AGE_NUDGE = { '3-4': -10, '5-6': 0, '7-8': 8 }[P.age] || 0;
  const m = {
    read: clamp(RM[P.read] + AGE_NUDGE, 5, 95),
    num: clamp(NM[P.num] + AGE_NUDGE, 5, 95),
    att: AM[P.att] || 30,
    talk: CM[P.comm] || 40,
  };
  if (!G || !prev || adding) set_G(newG(m));
  else {
    Object.assign(G.mastery, m);
  }
  setSession(true);
  lsSet('ll1.session', '1');
  applyA11y();
  if (!prev || adding || (prev.gender || 'na') !== P.gender)
    setStyle(P.gender === 'girl' ? 'candy' : P.gender === 'boy' ? 'lagoon' : 'sunmoon');
  kidsAfterOb();
  save(true);
  const steps = [
    'Choosing a starting level',
    'Setting lesson length',
    'Adjusting sound, colour and motion',
    'Getting your adventure ready',
  ];
  $('#page').innerHTML =
    `<div class="ob"><div class="obtop"><i style="width:100%"></i></div><div class="wrap obbody"><div class="obq stack" style="align-items:center;text-align:center;gap:30px"><h2 id="obh">Getting ready for ${esc(P.name)}</h2><div class="scan">${steps.map(s => `<div><i>✓</i>${s}</div>`).join('')}</div><div id="obsum" style="width:100%"></div></div></div></div>`;
  $$('.scan div').forEach((r, i) => setTimeout(() => r.classList.add('on'), (calmMotion() ? 60 : 600) * (i + 1)));
  setTimeout(
    () => {
      $('#obh').textContent = P.name + ' is ready';
      const L = [
        curName() + ' level',
        P.att + ' minute lessons',
        ...featLines(),
        ...Object.keys(P.prefs)
          .filter(k => P.prefs[k] && k !== 'sat' && k !== 'soft')
          .map(k => {
            const f = PREFS.find(x => x[0] === k);
            return f ? f[1] : '';
          })
          .filter(Boolean),
      ];
      $('#obsum').innerHTML =
        `<div class="row" style="justify-content:center;margin-bottom:24px">${L.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div><button class="btn pri lg" id="obGo">Meet Pip ${ic('arrow', 18)}</button>`;
      $('#obGo').onclick = () => {
        OB.live = false;
        if (adding) {
          toast(P.name + ' has been added');
          go('dashboard');
          return;
        }
        if (!portalGet().acc.length) {
          setCareNext('dashboard');
          go('care');
        } else go('dashboard');
      };
    },
    (calmMotion() ? 100 : 600) * 5,
  );
}

function pageOnboard() {
  if (!OB.live) {
    go('auth');
    return;
  }
  obDraw();
}

function pagePick() {
  if (!OB.live) {
    go('auth');
    return;
  }
  let sel = OB.a.buddy || (OB.addKid ? 'pip' : lsGet('lala_buddy')) || 'pip';
  if (!BUDDIES.some(b => b[0] === sel) || !budOpen(sel)) sel = 'pip';
  const WHO = {
    pip: 'A leafy bunny who loves to cheer you on.',
    fox: 'A cosy little fox who is always up for an adventure.',
    cloud: 'A sleepy cloud bunny who floats along beside you.',
  };
  $('#page').innerHTML =
    `<div class="ob"><div class="obtop"><i style="width:0%"></i></div><div class="wrap obbody" style="max-width:980px"><div class="obq stack" style="gap:26px;align-items:center;text-align:center">
   <span class="chip">Step 1</span><h2>${sp('Choose your buddy')}</h2><p class="muted" style="margin-top:-10px">Who would you like to learn with? You can change this any time in Settings.</p>
   <div class="pkgrid" role="radiogroup" aria-label="Choose a buddy">${BUDDIES.map(([k, n, d], i) => {
     const op = budOpen(k);
     return `<button class="pkcard ${sel === k ? 'on' : ''} ${op ? '' : 'lk'}" data-k="${k}" role="radio" aria-checked="${sel === k}" ${op ? '' : 'aria-disabled="true"'} style="--d:${i}"><span class="pkart lkw">${buddySVG(k, 190, 'hello')}${op ? '' : '<span class="lkb" aria-hidden="true">' + ic('lock', 34) + '</span>'}</span><b>${n}</b><span class="muted">${op ? WHO[k] : 'Unlocks at ' + BUD_NEED[k] + ' stars. Play, learn and collect stars to meet ' + n + '.'}</span><span class="pkok" aria-hidden="true">${ic('check', 18)}</span></button>`;
   }).join('')}</div></div></div>
   <div class="wrap obfoot"><div class="row between" style="width:min(780px,100%);margin-inline:auto"><button class="btn ghost" id="pkBack">Back</button><button class="btn pri lg" id="pkGo">Continue ${ic('arrow', 18)}</button></div></div></div>`;
  $$('.pkcard').forEach(
    b =>
      (b.onclick = () => {
        if (!budOpen(b.dataset.k)) {
          toast(BUDDIES.find(x => x[0] === b.dataset.k)[1] + ' unlocks at ' + BUD_NEED[b.dataset.k] + ' stars.');
          return;
        }
        sel = b.dataset.k;
        $$('.pkcard').forEach(x => {
          const on = x === b;
          x.classList.toggle('on', on);
          x.setAttribute('aria-checked', on);
        });
        try {
          sfxStar(1 + Math.floor(Math.random() * 5));
        } catch (e) {}
      }),
  );
  $('#pkBack').onclick = () => {
    OB.live = false;
    if (OB.addKid) {
      OB.addKid = false;
      go(KIDS && KIDS.list.length > 1 ? 'who' : 'profile-learning');
      return;
    }
    go('auth-register');
  };
  $('#pkGo').onclick = () => {
    OB.a.buddy = sel;
    lsSet('lala_buddy', sel);
    OB.i = 0;
    OB.back = false;
    go('onboard');
  };
}

export function init() {
  R.onboard = pageOnboard;
  R.pick = pagePick;
}
