import { TF } from '../account/onboarding.js';
import { pip } from '../core/buddy.js';
import { $, $$, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { P, TOP, lvlOf } from '../core/state.js';
import { MK_HUB } from '../create/content.js';
import { growOrder } from '../grow/grow.js';
import { DISC, DISC_ORDER } from './discover.js';
import { explainQ } from './explain.js';
import { topM } from './topic-icons.js';
import { hear, say } from '../voice/say.js';
import { QXM } from '../world/my-world.js';
import { tr } from '../i18n/translate.js';

/* the sound each letter makes, written so a voice can say it (b says buh, s says sss) */
export const LSN2 = {
  a: 'aah',
  b: 'buh',
  c: 'kuh',
  d: 'duh',
  e: 'eh',
  f: 'fff',
  g: 'guh',
  h: 'hhh',
  i: 'ih',
  j: 'juh',
  k: 'kuh',
  l: 'lll',
  m: 'mmm',
  n: 'nnn',
  o: 'oh',
  p: 'puh',
  q: 'kwuh',
  r: 'rrr',
  s: 'sss',
  t: 'tuh',
  u: 'uh',
  v: 'vvv',
  w: 'wuh',
  x: 'ks',
  y: 'yuh',
  z: 'zzz',
};

export function askQ(box, q, { head = '', onDone, explain = true }) {
  const t0 = performance.now(),
    tone = P.tone || 'gentle';
  let done = false;
  box.innerHTML = `${head}<h2 class="qtext" id="qp">${esc(q.prompt)}</h2><div class="abv">${q.vis}</div>
   <div class="opts" id="qo">${q.opts.map(o => `<button class="qopt" data-id="${esc(o.id)}" aria-label="${esc(o.label)}">${o.html}</button>`).join('')}</div>
   <div class="row"><button class="btn sm ghost" id="qhear">${ic('vol', 16)} Hear it</button><button class="btn sm ghost" id="qhint">💡 Hint</button></div><div id="qex" aria-live="polite"></div><div id="qfb" aria-live="polite"></div>`;
  $('#qhear').onclick = () => hear(tr(q.spoken || q.prompt));
  $('#qhint').onclick = () => {
    if (done) return;
    const e = explainQ(q, null);
    $('#qex').innerHTML = `<div class="qx hint"><span aria-hidden="true">💡</span><p>${esc(e.hint)}</p></div>`;
    hear(tr(e.hint));
  };
  if (P.prefs.voice) setTimeout(() => say(tr(q.spoken)), 350);
  if (TF().imp) {
    const bs = $$('.qopt', box);
    bs.forEach(b => (b.disabled = true));
    $('#qfb').innerHTML = '<div class="fb thinkf"><span>Look first. Then tap.</span></div>';
    setTimeout(() => {
      if (done) return;
      bs.forEach(b => (b.disabled = false));
      const f = $('#qfb');
      if (f && f.querySelector('.thinkf')) f.innerHTML = '';
    }, 1600);
  }
  $$('.qopt', box).forEach(
    b =>
      (b.onclick = () => {
        if (done) return;
        done = true;
        const ok = b.dataset.id === q.ans,
          ms = performance.now() - t0;
        $$('.qopt', box).forEach(x => {
          x.disabled = true;
          if (x.dataset.id === q.ans && !ok) x.classList.add('right');
        });
        b.classList.add(ok ? 'right' : 'soft');
        $('#qhint').disabled = true;
        if (explain) {
          const pk = q.opts.find(o => o.id === b.dataset.id),
            e = explainQ(q, ok ? null : pk && pk.label),
            rl = (q.opts.find(o => o.id === q.ans) || {}).label || '';
          $('#qex').innerHTML = ok
            ? e.why
              ? `<div class="qx ok"><i class="qxm" aria-hidden="true">${QXM.ok}</i><p>${esc(e.why)}</p></div>`
              : ''
            : `<div class="qx no"><i class="qxm" aria-hidden="true">${QXM.no}</i><p>${esc(e.wrong || 'Not quite.')}</p></div><div class="qx ok"><i class="qxm" aria-hidden="true">${QXM.ok}</i><p>${(() => {
                const L = String(rl)
                  .replace(/<[^>]+>/g, '')
                  .trim();
                return e.why && e.why.includes(L) ? esc(e.why) : `<b>${esc(L)}</b> ${esc(e.why)}`;
              })()}</p></div>`;
          if (!ok && P.prefs && P.prefs.voice) setTimeout(() => say(tr(e.wrong || '') + ' ' + tr(e.why)), 600);
        }
        onDone(ok, ms, msg => {
          $('#qfb').innerHTML = msg;
        });
      }),
  );
  return { tone };
}

export let L = null;

export let KLCAT = null;

/* the caption under a picture button: the whole name when it is short, otherwise its first one or two words */
export const shortL = n => {
  const all = String(n || '')
      .replace(/[^\p{L}\p{N}' ]/gu, ' ')
      .trim(),
    w = all.split(/\s+/),
    stop = /^(and|with|of|the|to|my|for|in|a|an|on|at|&)$/i;
  if (w.length < 2 || (w.length < 4 && all.length < 15)) return w.join(' ');
  return stop.test(w[1]) ? w[0] : w[0] + ' ' + w[1];
};

export function klItems() {
  const t = (P && P.traits) || {},
    f = TF(),
    comm = t.comm || (P && P.comm) || '',
    rd = (P && P.read) || t.read || '',
    nm = (P && P.num) || t.num || '',
    ints = (P && P.interests) || t.interests || [];
  const hear = f.signs || comm === 'sign',
    pic = comm === 'cards' || comm === 'point',
    spk = comm === 'speaks' || comm === 'words',
    young = !!P && P.age === '3-4';
  const out = [];
  growOrder().forEach(g =>
    out.push({
      cat: 'grow',
      n: g[1],
      d: g[2],
      ico: ic(g[3], 46),
      c: g[4],
      go: 'learn-grow-' + g[0],
      s: g[6] + (g[0] === 'talk' && (pic || comm === 'words') ? 1.5 : 0),
    }),
  );
  const DS = {
    abc: rd === 'pre' ? 0.6 : rd === 'letters' ? 1.8 : 2,
    num: nm === 'pre' ? 0.6 : nm === 'add' ? 1.4 : 2,
    col: young || rd === 'pre' ? 2.2 : 1.2,
    shp: young || nm === 'pre' ? 2.1 : 1.2,
    ani: 1.5 + (ints.includes('animals') ? 2 : 0),
    fee: f.big ? 2.6 : 1.1,
  };
  DISC_ORDER.forEach(k => {
    const D = DISC[k];
    out.push({ cat: 'discover', n: D.n, d: D.d, ico: ic(D.ic, 46), c: D.c, go: 'learn-discover-' + k, s: DS[k] || 1 });
  });
  const MS = {
    draw: 1.2 + (ints.includes('art') ? 2 : 0) + (pic ? 0.8 : 0),
    write: rd === 'pre' ? 0.3 : 1.6,
    story: rd === 'pre' ? 1.4 : 1.5 + (rd === 'sent' ? 0.8 : 0),
    sing: 0.9 + (ints.includes('music') ? 2.2 : 0) - (hear ? 0.9 : 0),
    dance: 0.9 + (ints.includes('music') ? 1 : 0) + (f.dist ? 1 : 0),
    act: 0.8 + (spk ? 0.6 : 0),
  };
  MK_HUB.forEach(g =>
    out.push({ cat: 'create', n: g[1], d: g[2], ico: ic(g[3], 46), c: g[4], go: 'learn-make-' + g[0], s: MS[g[0]] || 1 }),
  );
  TOP.forEach((x, i) => {
    const m = topM(x.id);
    out.push({
      cat: 'practice',
      n: x.n,
      d: x.d,
      ico: ic(x.e, 46),
      c: ['--coral', '--sun', '--brand2', '--kb'][i],
      go: 'learn-' + x.id,
      s: 1 + ((100 - m) / 100) * 1.4,
      lv: lvlOf(m),
    });
  });
  out.push(
    {
      cat: 'discover',
      n: 'Hand signs',
      d: 'Words, letters, numbers and a quiz.',
      ico: ic('hand', 46),
      c: '--kb',
      go: 'signs',
      s: hear ? 4 : pic ? 2.2 : 0.9,
    },
    {
      cat: 'practice',
      n: 'Our world',
      d: 'Climate, animals, food, safety and more.',
      ico: ic('globe', 46),
      c: '--brand2',
      go: 'world',
      s: 1,
    },
    { cat: 'practice', n: 'Lantern Quest', d: 'Help Pip find her light.', ico: pip(60), c: '--sun', go: 'learn-quest', s: 1.3 },
  );
  return out;
}

export function klPick(items) {
  const cnt = {},
    sorted = items
      .map((x, i) => [x, i])
      .sort((a, b) => b[0].s - a[0].s || a[1] - b[1])
      .map(a => a[0]),
    pick = [];
  sorted.forEach(x => {
    if (pick.length < 6 && (cnt[x.cat] || 0) < 3) {
      pick.push(x);
      cnt[x.cat] = (cnt[x.cat] || 0) + 1;
    }
  });
  sorted.forEach(x => {
    if (pick.length < 6 && !pick.includes(x)) pick.push(x);
  });
  pick.forEach(x => (x.rec = false));
  items.forEach(x => (x.rec = pick.includes(x)));
  return pick.map(x => Object.assign({}, x, { rec: false }));
}

export function set_L(value) {
  return (L = value);
}
export function set_KLCAT(value) {
  return (KLCAT = value);
}

export function init() {
  /* tapping the big letter in a lesson says its sound */
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.bigword');
    if (!b) return;
    const m = /^\s*([A-Z]) ([a-z])\s*$/.exec(b.textContent || '');
    if (m && LSN2[m[2]])
      try {
        hear(m[1] + ' says ' + LSN2[m[2]] + '.');
      } catch (_) {}
  });
}
