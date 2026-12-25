import { TF } from '../account/onboarding.js';
import { $, $$, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { P } from '../core/state.js';
import { hear, say } from '../voice/say.js';
import { QXM } from '../world/my-world.js';
import { explainQ } from './explain.js';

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
  $('#qhear').onclick = () => hear(q.spoken || q.prompt);
  $('#qhint').onclick = () => {
    if (done) return;
    const e = explainQ(q, null);
    $('#qex').innerHTML = `<div class="qx hint"><span aria-hidden="true">💡</span><p>${esc(e.hint)}</p></div>`;
    hear(e.hint);
  };
  if (P.prefs.voice) setTimeout(() => say(q.spoken), 350);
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
          if (!ok && P.prefs && P.prefs.voice) setTimeout(() => say((e.wrong || '') + ' ' + e.why), 600);
        }
        onDone(ok, ms, msg => {
          $('#qfb').innerHTML = msg;
        });
      }),
  );
  return { tone };
}
